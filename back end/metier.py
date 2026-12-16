"""Règles de gestion et correspondances entre les formulaires et le MPD."""

import json
import math
import re
from datetime import date, datetime
from decimal import Decimal
from hashlib import sha256


class Invalid(Exception):
    pass


def require(ok, message="Données invalides. Vérifiez les champs."):
    if not ok:
        raise Invalid(message)


# Les noms SQL proviennent exclusivement de cette liste interne.
TABLE = {
    "clients": "client",
    "models": "modele",
    "cars": "vehicule",
    "contracts": "contrat",
    "maintenance": "maintenance",
}
COLUMNS = {
    "clients": {
        "first": "prenom",
        "last": "nom",
        "cin": "cin",
        "phone": "telephone",
        "email": "email",
        "address": "adresse",
        "license": "numero_permis",
        "expires": "date_expiration_permis",
    },
    "models": {
        "brand": "marque",
        "model": "nom_modele",
        "category": "categorie",
        "fuel": "carburant",
        "gear": "transmission",
        "seats": "nombre_places",
        "price": "tarif_journalier",
    },
    "cars": {
        "plate": "immatriculation",
        "mid": "id_modele",
        "km": "kilometrage_actuel",
        "since": "date_mise_circulation",
        "color": "couleur",
        "admin": "etat_administratif",
        "oil": "km_prochaine_vidange",
        "visit": "date_prochaine_visite",
    },
    "contracts": {
        "start": "date_debut_prevue",
        "finish": "date_fin_prevue",
        "price": "tarif_journalier_applique",
        "limit": "kilometrage_autorise",
        "extra": "tarif_km_supplementaire",
        "late": "tarif_penalite_retard",
        "client": "id_client",
        "car": "id_vehicule",
    },
    "maintenance": {
        "start": "date_debut",
        "finish": "date_fin_prevue",
        "type": "type_maintenance",
        "description": "description",
        "car": "id_vehicule",
    },
    "inspection": {
        "time": "date_heure",
        "km": "kilometrage",
        "level": "niveau_carburant",
        "outside": "etat_exterieur",
        "inside": "etat_interieur",
        "notes": "observations",
    },
    "done": {
        "km": "kilometrage_intervention",
        "cost": "cout",
        "actual": "date_fin_reelle",
    },
}
ENUM = {
    "ESSENCE": "Essence",
    "DIESEL": "Diesel",
    "ELECTRIQUE": "Électrique",
    "HYBRIDE": "Hybride",
    "MANUELLE": "Manuelle",
    "AUTOMATIQUE": "Automatique",
    "ACTIF": "Actif",
    "SUSPENDU": "Suspendu",
    "RETIRE": "Retiré",
    "PLANIFIE": "Planifié",
    "EN_COURS": "En cours",
    "CLOTURE": "Clôturé",
    "ANNULE": "Annulé",
    "PLANIFIEE": "Planifiée",
    "TERMINEE": "Terminée",
    "ANNULEE": "Annulée",
}
CHOICES = {
    "fuel": ["ESSENCE", "DIESEL", "ELECTRIQUE", "HYBRIDE"],
    "gear": ["MANUELLE", "AUTOMATIQUE"],
    "admin": ["ACTIF", "SUSPENDU", "RETIRE"],
}
LENGTHS = {
    "first": 50,
    "last": 50,
    "cin": 20,
    "phone": 20,
    "email": 150,
    "address": 255,
    "license": 30,
    "brand": 50,
    "model": 80,
    "category": 40,
    "plate": 20,
    "color": 30,
    "type": 60,
}


def parse(keys, data):
    require(isinstance(data, dict))
    result = {}
    for k in keys:
        v = data.get(k)
        if isinstance(v, str):
            v = v.strip()
        if k in ("notes", "email", "address", "description", "visit") and not v:
            v = None
        elif k in ("price", "extra", "late", "cost"):
            require(type(v) in (int, float) and 0 <= v < 10**8)
            v = Decimal(str(v))
            require(
                v == round(v, 2) and (k != "price" or v > 0),
                "Tarif ou montant incorrect.",
            )
        elif k in ("km", "oil", "limit", "seats", "level", "client", "mid", "car"):
            require(type(v) is int and 0 <= v <= 2147483647)
            if k == "level":
                require(v <= 100)
            if k == "seats":
                require(0 < v <= 255)
        elif k in ("since", "visit", "expires", "start", "finish", "time", "actual"):
            require(isinstance(v, str))
            try:
                if k in ("since", "visit", "expires"):
                    v = date.fromisoformat(v)
                else:
                    v = datetime.strptime(v, "%Y-%m-%dT%H:%M")
                require(v.year >= 1000)
            except ValueError:
                raise Invalid("Date invalide.")
        elif k in CHOICES:
            v = next((code for code in CHOICES[k] if ENUM[code] == v), None)
            require(v)
        else:
            require(
                isinstance(v, str) and 0 < len(v) <= LENGTHS.get(k, 8000),
                "Champ vide ou trop long : " + k,
            )
            if k == "email":
                require(re.fullmatch(r"\S+@\S+\.\S+", v), "E-mail invalide.")
        result[k] = v
    return result


def serialize(v):
    if isinstance(v, datetime):
        return v.isoformat(timespec="minutes")
    if isinstance(v, date):
        return v.isoformat()
    if isinstance(v, Decimal):
        return float(v)
    return v


def project(kind, row):
    return {
        key: ENUM[row[col]] if key in CHOICES else serialize(row[col])
        for key, col in COLUMNS[kind].items()
    }


def snapshot(cur, lock=False):
    state = {}
    for kind, table in TABLE.items():
        order = "DESC" if kind in ("contracts", "maintenance") else "ASC"
        cur.execute(
            f"SELECT * FROM {table} ORDER BY id_{table} {order}"
            + (" FOR UPDATE" if lock else "")
        )
        items = []
        for row in cur.fetchall():
            item = dict(id=row["id_" + table], **project(kind, row))
            if "statut" in row:
                item["status"] = ENUM[row["statut"]]
            if kind == "contracts":
                item["created"] = serialize(row["date_creation"])
            if kind == "maintenance":
                item.update(project("done", row))
            items.append(item)
        state[kind] = items
    contracts = {x["id"]: x for x in state["contracts"]}
    cur.execute("SELECT * FROM etat_des_lieux")
    for row in cur.fetchall():
        key = "departure" if row["type_etat"] == "DEPART" else "arrival"
        contracts[row["id_contrat"]][key] = project("inspection", row)
    cur.execute("SELECT * FROM motora_factures")
    for f in cur.fetchall():
        contracts[f["id_contrat"]].update(
            number=f["numero_facture"],
            issued=serialize(f["date_emission"]),
            paid=f["statut_paiement"] == "PAYEE",
            bill={
                "duration": int(f["jours"]),
                "delay": int(f["retard"]),
                "excess": int(f["km"]),
                "delayCost": float(f["frais_retard"]),
                "extraCost": float(f["frais_km"]),
                "total": float(f["total"]),
            },
        )
    cur.execute(
        "SELECT id_vehicule,type_alerte FROM alerte WHERE statut='OUVERTE' ORDER BY id_alerte"
    )
    state["alerts"] = [
        {"car": x["id_vehicule"], "type": x["type_alerte"]} for x in cur.fetchall()
    ]
    state["version"] = sha256(json.dumps(state, sort_keys=True).encode()).hexdigest()
    return state


def daily_alerts(cur):
    # Une visite peut approcher sans que le véhicule ait été modifié.
    cur.execute("""INSERT INTO alerte(type_alerte,message,id_vehicule)
        SELECT 'VISITE_TECHNIQUE','Visite technique à prévoir',v.id_vehicule
        FROM vehicule v WHERE v.etat_administratif <> 'RETIRE'
        AND v.date_prochaine_visite <= CURDATE() + INTERVAL 15 DAY
        AND NOT EXISTS (SELECT 1 FROM alerte a WHERE a.id_vehicule=v.id_vehicule
            AND a.statut='OUVERTE' AND a.type_alerte='VISITE_TECHNIQUE')""")


def record(cur, table, columns, row_id=None):
    values = list(columns.values())
    if row_id is None:
        fields = ",".join(columns)
        marks = ",".join(["%s"] * len(columns))
        cur.execute(f"INSERT INTO {table} ({fields}) VALUES ({marks})", values)
        return cur.lastrowid
    fields = ",".join(k + "=%s" for k in columns)
    cur.execute(f"UPDATE {table} SET {fields} WHERE id_{table}=%s", values + [row_id])
    return row_id


def mapped(kind, values):
    return {col: values[k] for k, col in COLUMNS[kind].items()}


def find(state, kind, idx):
    for item in state[kind]:
        if item["id"] == idx:
            return item
    raise Invalid("Fiche introuvable. Actualisez la page.")


def check_slot(state, car, start, finish, old=None, starting=False):
    require(car["admin"] == "Actif", "Véhicule non actif.")
    require(start < finish, "La fin doit suivre le début.")
    for item in state["contracts"] + state["maintenance"]:
        if (
            item is old
            or item["car"] != car["id"]
            or item["status"].startswith("Annul")
        ):
            continue
        left = datetime.fromisoformat(
            item.get("departure", {}).get("time", item["start"])
        )
        right = datetime.fromisoformat(
            item.get("arrival", {}).get("time") or item.get("actual") or item["finish"]
        )
        if item["status"] == "En cours" and (starting or start <= datetime.now()):
            raise Invalid("Terminez d’abord l’opération en cours.")
        require(
            start >= right or finish <= left,
            "Le véhicule est occupé sur cette période.",
        )


def edit(cur, state, kind, old, data):
    v = parse(COLUMNS[kind], data)
    if kind == "cars":
        find(state, "models", v["mid"])
        require(v["since"] <= date.today(), "Mise en circulation future.")
        if old:
            require(v["km"] >= old["km"], "Le kilométrage ne peut pas diminuer.")
            if v["admin"] != "ACTIF" or v["mid"] != old["mid"]:
                require(
                    not any(
                        x["car"] == old["id"]
                        and x["status"] in ("En cours", "Planifié", "Planifiée")
                        for x in state["contracts"] + state["maintenance"]
                    ),
                    "Véhicule engagé.",
                )
    if kind in ("contracts", "maintenance"):
        check_slot(state, find(state, "cars", v["car"]), v["start"], v["finish"], old)
        if kind == "contracts":
            client = find(state, "clients", v["client"])
            require(
                date.fromisoformat(client["expires"]) >= v["finish"].date(),
                "Permis expiré avant la fin.",
            )
    return record(cur, TABLE[kind], mapped(kind, v), old["id"] if old else None)


def inspect_car(cur, state, x, car, starting, data):
    v = parse(COLUMNS["inspection"], data)
    require(v["time"] <= datetime.now(), "Date réelle dans le futur.")
    require(v["km"] >= car["km"], "Le kilométrage ne peut pas diminuer.")
    finish = datetime.fromisoformat(x["finish"])
    if starting:
        check_slot(state, car, v["time"], finish, x, True)
        require(
            find(state, "clients", x["client"])["expires"] >= x["finish"][:10],
            "Permis expiré.",
        )
    else:
        require(
            "departure" in x
            and v["time"] >= datetime.fromisoformat(x["departure"]["time"]),
            "Retour antérieur au départ.",
        )
        delay = math.ceil((v["time"] - finish).total_seconds() / 86400)
        extra = v["km"] - x["departure"]["km"] - x["limit"]
        for reason, qty, rate in [
            ("RETARD", delay, x["late"]),
            ("KILOMETRAGE", extra, x["extra"]),
        ]:
            if qty > 0:
                record(
                    cur,
                    "penalite",
                    {
                        "type_penalite": reason,
                        "quantite": qty,
                        "montant_unitaire": rate,
                        "id_contrat": x["id"],
                    },
                )
        record(
            cur,
            "facture",
            {
                "numero_facture": f"FAC-{date.today().year}-{x['id']:05d}",
                "id_contrat": x["id"],
            },
        )
    record(
        cur,
        "etat_des_lieux",
        dict(
            **mapped("inspection", v),
            id_contrat=x["id"],
            type_etat="DEPART" if starting else "RETOUR",
        ),
    )
    record(cur, "vehicule", {"kilometrage_actuel": v["km"]}, car["id"])
    record(cur, "contrat", {"statut": "EN_COURS" if starting else "CLOTURE"}, x["id"])


def service(cur, state, x, car, starting, data):
    start = datetime.fromisoformat(x["start"])
    if starting:
        finish = datetime.fromisoformat(x["finish"])
        require(
            start <= datetime.now() < finish, "Modifiez les dates de l’intervention."
        )
        check_slot(state, car, start, finish, x, True)
        record(cur, "maintenance", {"statut": "EN_COURS"}, x["id"])
        return
    v = parse(COLUMNS["done"], data)
    require(start <= v["actual"] <= datetime.now(), "Fin réelle incorrecte.")
    require(v["km"] >= car["km"], "Vérifiez le kilométrage.")
    updates = {"kilometrage_actuel": v["km"]}
    if x["type"].casefold() == "vidange":
        oil = parse(["oil"], data)["oil"]
        require(oil > v["km"], "Vérifiez la prochaine vidange.")
        updates["km_prochaine_vidange"] = oil
    if x["type"].casefold() == "visite technique":
        visit = parse(["visit"], data)["visit"]
        require(visit and visit > date.today(), "Vérifiez la prochaine visite.")
        updates["date_prochaine_visite"] = visit
    record(cur, "vehicule", updates, car["id"])
    record(cur, "maintenance", dict(**mapped("done", v), statut="TERMINEE"), x["id"])


def change(cur, state, payload):
    kind, action, idx = payload.get("kind"), payload.get("action"), payload.get("id")
    require(
        isinstance(kind, str) and kind in TABLE and (idx is None or type(idx) is int)
    )
    old = find(state, kind, idx) if idx is not None else None
    data = payload.get("data", {})
    if action in ("edit", "delete", "cancel"):
        require(
            not old
            or old.get("status", "").startswith("Planifi")
            or "status" not in old,
            "Seules les opérations planifiées sont modifiables.",
        )
        if action == "edit":
            return edit(cur, state, kind, old, data)
        require(old)
        table = TABLE[kind]
        if action == "delete":
            if kind == "cars":
                # Les alertes dépendent du véhicule : les retirer avant sa suppression.
                cur.execute("DELETE FROM alerte WHERE id_vehicule=%s", (idx,))
            cur.execute(f"DELETE FROM {table} WHERE id_{table}=%s", (idx,))
        else:
            require(kind in ("contracts", "maintenance"))
            record(
                cur,
                table,
                {"statut": "ANNULE" if kind == "contracts" else "ANNULEE"},
                idx,
            )
    elif action == "paid":
        require(kind == "contracts" and old and old.get("number") and not old["paid"])
        cur.execute(
            "UPDATE facture SET statut_paiement='PAYEE' WHERE id_contrat=%s", (idx,)
        )
    else:
        require(
            old
            and kind in ("contracts", "maintenance")
            and action in ("start", "finish")
        )
        starting = action == "start"
        require(
            old["status"].startswith("Planifi")
            if starting
            else old["status"] == "En cours",
            "Statut incompatible.",
        )
        handler = inspect_car if kind == "contracts" else service
        handler(cur, state, old, find(state, "cars", old["car"]), starting, data)
    return idx
