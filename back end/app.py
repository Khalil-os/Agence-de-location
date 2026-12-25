"""Motora — application locale Flask / Waitress / MySQL."""

import secrets
import threading
import time
from collections import deque
from contextlib import contextmanager
import logging
from pathlib import Path

import mysql.connector
from config import connect, load
from flask import Flask, abort, jsonify, redirect, request, send_from_directory
from metier import Invalid, availability, change, daily_alerts, parse, snapshot
from waitress import serve
from werkzeug.security import check_password_hash

FRONT = Path(__file__).resolve().parents[1] / "front end"
COOKIE = "motora_sid"
IDLE = 30 * 60
ABSOLUTE = 8 * 3600
LOCK_NAME = "motora_v2_write"
app = Flask(__name__, static_folder=None)
app.config.update(
    MAX_CONTENT_LENGTH=128 * 1024, TRUSTED_HOSTS=["127.0.0.1", "localhost"]
)
sessions = {}
attempts = deque()
auth_lock = threading.Lock()
db_lock = threading.Lock()


def logged_in():
    token = request.cookies.get(COOKIE)
    with auth_lock:
        now = time.monotonic()
        for key in list(sessions):
            if sessions[key][1] < now or sessions[key][2] < now:
                del sessions[key]
        if token in sessions:
            sessions[token][1] = now + IDLE
            return sessions[token][0]
    return None


@app.before_request
def guard():
    if request.method == "POST":
        if request.headers.get(
            "Origin", request.host_url.rstrip("/")
        ) != request.host_url.rstrip("/"):
            abort(403)
        if not request.is_json or request.headers.get("X-Motora") != "1":
            abort(403)
    if (
        request.path.startswith("/api/")
        and request.path != "/api/login"
        and not logged_in()
    ):
        return jsonify(error="Votre session a expiré. Reconnectez-vous."), 401


@app.after_request
def headers(response):
    response.headers["Cache-Control"] = (
        "no-store"
        if response.mimetype in ("application/json", "text/html")
        else "no-cache"
    )
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; "
        "frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
    )
    return response


@app.get("/")
@app.get("/index.html")
def welcome():
    return (
        redirect("/agence")
        if logged_in()
        else send_from_directory(FRONT, "connexion.html")
    )


@app.get("/agence")
def dashboard():
    return send_from_directory(FRONT, "index.html") if logged_in() else redirect("/")


@app.get("/<name>")
def asset(name):
    if name not in {
        "style.css",
        "themes.css",
        "connexion.css",
        "session.js",
        "connexion.js",
        "app.js",
        "forms.js",
        "data.js",
        "insights.js",
        "garage.png",
        "flotte.png",
        "logo.svg",
    }:
        abort(404)
    return send_from_directory(FRONT, name)


@app.post("/api/login")
def login():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        abort(400)
    password = data.get("password")
    cfg = load()
    with auth_lock:
        now = time.monotonic()
        while attempts and attempts[0] < now - 60:
            attempts.popleft()
        if len(attempts) >= 6:
            return jsonify(error="Trop de tentatives. Réessayez dans une minute."), 429
        if (
            not isinstance(password, str)
            or len(password) > 256
            or not check_password_hash(cfg["hash"], password)
            or data.get("login") != cfg["login"]
        ):
            attempts.append(now)
            return jsonify(error="Identifiant ou mot de passe incorrect."), 401
        attempts.clear()
        sessions.pop(request.cookies.get(COOKIE), None)
        token = secrets.token_urlsafe(32)
        sessions[token] = [cfg["login"], now + IDLE, now + ABSOLUTE]
    response = jsonify(ok=True)
    response.set_cookie(COOKIE, token, httponly=True, samesite="Strict")
    return response


@app.post("/api/logout")
def logout():
    with auth_lock:
        sessions.pop(request.cookies.get(COOKIE), None)
    response = jsonify(ok=True)
    response.delete_cookie(COOKIE)
    return response


class Busy(Exception):
    pass


@contextmanager
def transaction(write=False):
    """Lock global de cette petite flotte, même entre plusieurs processus Flask.
    Les accès SQL externes doivent passer par les mêmes règles (ou être en lecture seule).
    """
    with connect() as cn, cn.cursor(dictionary=True) as cur:
        acquired = False
        try:
            if write:
                cur.execute("SELECT GET_LOCK(%s, 8) AS ok", (LOCK_NAME,))
                acquired = cur.fetchone()["ok"] == 1
                if not acquired:
                    raise Busy()
            yield cur
            cn.commit()
        except Exception:
            cn.rollback()
            raise
        finally:
            if acquired:
                cur.execute("SELECT RELEASE_LOCK(%s) AS released", (LOCK_NAME,))
                cur.fetchone()


def sync_alerts():
    with db_lock, transaction(write=True) as cur:
        daily_alerts(cur)


def start_alert_worker():
    """Indépendant des GET; les triggers assurent en plus les changements de compteur."""
    def run():
        while True:
            try:
                sync_alerts()
            except Exception:
                logging.exception("Synchronisation des alertes impossible")
            time.sleep(60)
    threading.Thread(target=run, name="motora-alerts", daemon=True).start()


@app.get("/health")
def health():
    return jsonify(service="motora-v2", ok=True)


@app.get("/api/availability")
def available():
    dates = parse(["start", "finish"], dict(request.args))
    with transaction() as cur:
        state = snapshot(cur)
        return jsonify(ids=availability(state, dates["start"], dates["finish"],
                                        rental=request.args.get("kind") != "maintenance"))


@app.get("/api/state")
@app.post("/api/change")
def api():
    write = request.method == "POST"
    payload = request.get_json(silent=True) if write else {}
    if not isinstance(payload, dict):
        abort(400)
    user = logged_in()
    if not user:
        abort(401)
    with transaction(write=write) as cur:
        # Relecture transactionnelle sous verrou; le jeton détecte les formulaires périmés.
        state = snapshot(cur, lock=write)
        idx = None
        if write:
            if payload.get("version") != state["version"]:
                return jsonify(error="Données modifiées. Liste actualisée, vérifiez la fiche.",
                               state=state, user=user), 409
            daily_alerts(cur)
            idx = change(cur, state, payload)
            state = snapshot(cur)
        return jsonify(state=state, user=user, id=idx)


@app.errorhandler(Busy)
def busy(error):
    return jsonify(error="Une autre opération est en cours. Réessayez."), 409


@app.errorhandler(Invalid)
def validation(error):
    return jsonify(error=str(error)), 422


@app.errorhandler(mysql.connector.Error)
def database_error(error):
    messages = {
        1062: "Doublon. Vérifiez la plaque, la pièce d’identité ou le numéro de permis.",
        1451: "Cette fiche est utilisée dans un autre dossier.",
        1452: "La référence indiquée est introuvable.",
        1406: "Un champ dépasse la longueur autorisée.",
        3819: "Valeur incompatible avec les règles de la base.",
        1644: "Opération interdite par une règle de la base.",
        1213: "Conflit concurrent. Actualisez puis réessayez.",
        1205: "Base occupée. Actualisez puis réessayez.",
    }
    print("MySQL", error.errno, flush=True)
    return jsonify(
        error=messages.get(
            error.errno, "MySQL indisponible. Vérifiez le service et la configuration."
        )
    ), 422 if error.errno in messages else 503


if __name__ == "__main__":
    print("Motora  |  http://127.0.0.1:5050  |  Ctrl+C pour arrêter", flush=True)
    start_alert_worker()
    serve(app, host="127.0.0.1", port=5050, threads=4, max_request_body_size=131072)
