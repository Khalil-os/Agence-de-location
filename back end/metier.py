"""Règles de gestion et correspondances entre les formulaires et le MPD."""

import json
import math
import re
from datetime import date, datetime, timedelta
from decimal import Decimal
from hashlib import sha256
from client_rules import PHONE_COUNTRIES, valid_name, valid_phone, phone_parts, permit_dates, permit_period


class Invalid(Exception):
    pass


def require(ok, message="Données invalides. Vérifiez les champs."):
    if not ok:
        raise Invalid(message)


DOCUMENT_TYPES = {
    "CIN_CNIE": "CIN / CNIE",
    "PASSEPORT": "Passeport",
    "CARTE_INTERNATIONALE": "Carte d’identité internationale",
}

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
        "documentType": "type_piece",
        "documentNumber": "numero_piece",
        "phone": "telephone",
        "email": "email",
        "address": "adresse",
        "license": "numero_permis",
        "obtained": "date_obtention_permis",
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
    "VIDANGE": "Vidange",
    "VISITE_TECHNIQUE": "Visite technique",
    "REPARATION": "Réparation",
    "PNEUMATIQUES": "Pneumatiques",
    "AUTRE": "Autre",
}
CHOICES = {
    "fuel": ["ESSENCE", "DIESEL", "ELECTRIQUE", "HYBRIDE"],
    "gear": ["MANUELLE", "AUTOMATIQUE"],
    "admin": ["ACTIF", "SUSPENDU", "RETIRE"],
    "type": ["VIDANGE", "VISITE_TECHNIQUE", "REPARATION", "PNEUMATIQUES", "AUTRE"],
}
LENGTHS = {
    "first": 20,
    "last": 20,
    "documentNumber": 30,
    "phone": 16,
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
            if k in ("client", "car", "mid"):
                require(v > 0, "Référence obligatoire.")
            if k == "level":
                require(v <= 100)
            if k == "seats":
                require(0 < v <= 255)
        elif k in ("since", "visit", "obtained", "expires", "start", "finish", "time", "actual"):
            require(isinstance(v, str))
            try:
                if k in ("since", "visit", "obtained", "expires"):
                    v = date.fromisoformat(v)
                else:
                    v = datetime.strptime(v, "%Y-%m-%dT%H:%M")
                require(v.year >= 1000)
            except ValueError:
                raise Invalid("Date invalide.")
        elif k == "documentType":
            require(isinstance(v, str) and v in DOCUMENT_TYPES, "Choisissez une pièce d’identité valide.")
        elif k == "documentNumber":
            require(isinstance(v, str) and 0 < len(v) <= LENGTHS[k] and v.isprintable(),
                    "Numéro de pièce obligatoire, 30 caractères maximum.")
        elif k in CHOICES:
            v = next((code for code in CHOICES[k] if ENUM[code] == v), None)
            require(v)
        else:
            require(
                isinstance(v, str) and 0 < len(v) <= LENGTHS.get(k, 8000),
                "Champ vide ou trop long : " + k,
            )
            if k in ("first", "last"):
                require(valid_name(v), "Nom et prénom : 1 à 20 lettres uniquement.")
            if k == "phone":
                require(valid_phone(v, data.get("phoneRegion")), "Téléphone international invalide : vérifiez le pays et le numéro national (15 chiffres maximum).")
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
            if kind == "clients":
                item["phoneRegion"], item["nationalPhone"] = phone_parts(item["phone"])
                item["needsCorrection"] = bool(client_reason(item))
            if kind == "cars":
                item["repair"] = bool(row["reparation_requise"])
            if "statut" in row:
                item["status"] = ENUM[row["statut"]]
            if kind == "contracts":
                item["created"] = serialize(row["date_creation"])
            if kind == "maintenance":
                item.update(project("done", row))
                item["actualStart"] = serialize(row["date_debut_reelle"])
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
            paidAt=serialize(f["date_paiement"]),
            billedClient=f["nom_client_facture"],
            billedCar=f["vehicule_facture"],
            bill={
                "duration": int(f["jours"]),
                "delay": int(f["retard"]),
                "excess": int(f["km"]),
                "baseCost": float(f["montant_location"]),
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
    # Les alertes de planning dépendent de l’heure : ne pas les inclure dans le jeton de version.
    state["version"] = sha256(json.dumps(state, sort_keys=True).encode()).hexdigest()
    state["conflicts"] = planning_conflicts(state)
    state["phoneCountries"] = PHONE_COUNTRIES
    state["documentTypes"] = DOCUMENT_TYPES
    return state


def daily_alerts(cur):
    """Réconcilie les deux alertes; la date peut changer sans UPDATE de vehicule."""
    for code, condition, message in (
        ("VISITE_TECHNIQUE", "v.date_prochaine_visite IS NOT NULL AND v.date_prochaine_visite <= CURDATE() + INTERVAL 15 DAY", "Visite technique à prévoir"),
        ("VIDANGE", "v.km_prochaine_vidange <= v.kilometrage_actuel + 500", "Vidange à prévoir"),
    ):
        eligible = "v.etat_administratif <> 'RETIRE' AND (" + condition + ")"
        cur.execute(f"""UPDATE alerte a JOIN vehicule v USING (id_vehicule)
            SET a.statut='RESOLUE', a.date_resolution=NOW()
            WHERE a.statut='OUVERTE' AND a.type_alerte=%s AND NOT ({eligible})""", (code,))
        cur.execute(f"""INSERT INTO alerte(type_alerte,message,id_vehicule)
            SELECT %s,%s,v.id_vehicule FROM vehicule v WHERE {eligible}
            AND NOT EXISTS (SELECT 1 FROM alerte a WHERE a.id_vehicule=v.id_vehicule
               AND a.statut='OUVERTE' AND a.type_alerte=%s)
            ON DUPLICATE KEY UPDATE id_alerte=alerte.id_alerte""", (code,message,code))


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


def operation_window(item):
    """Périodes semi-ouvertes [début, fin), réelles si connues."""
    left = item.get("departure", {}).get("time") or item.get("actualStart") or item["start"]
    right = item.get("arrival", {}).get("time") or item.get("actual") or item["finish"]
    return datetime.fromisoformat(left), datetime.fromisoformat(right)


def overlaps(start, finish, left, right):
    return start < right and left < finish


INSPECTION_CHOICES = {
    "outside": ("Bon état", "Rayure", "Bosse", "Vitre cassée", "Accident", "Autre dommage"),
    "inside": ("Bon état", "Tache", "Siège déchiré", "Équipement cassé", "Autre dommage"),
}


def licence_error(client, start, finish):
    return permit_period(client_date(client.get("obtained")), client_date(client.get("expires")),
                         start.date(), finish.date())


def critical_reason(car, planned_end):
    if car.get("repair"):
        return "Réparation requise après le retour. Terminez une intervention de type Réparation."
    if car["km"] >= car["oil"]:
        return "Vidange échue : effectuez la maintenance avant une location."
    if car.get("visit") and date.fromisoformat(car["visit"]) < planned_end.date():
        return "Visite technique échue avant la fin prévue du contrat."
    return None


def expired_plan(item, now):
    return (item["status"].startswith("Planifi")
            and datetime.fromisoformat(item["finish"]) <= now)


def engaged(item, now):
    return item["status"] == "En cours" or (
        item["status"].startswith("Planifi") and not expired_plan(item, now)
    )


def check_slot(state, car, start, finish, old=None, starting=False, rental=True, now=None):
    now = now or datetime.now()
    require(car["admin"] == "Actif", "Véhicule non actif.")
    require(start < finish, "La fin doit suivre le début.")
    require(start.date() >= date.fromisoformat(car["since"]),
            "Période antérieure à la mise en circulation.")
    if starting:
        require(finish > now, "Période expirée. Replanifiez ou annulez.")
    if rental:
        reason = critical_reason(car, max(finish, now))
        require(not reason, reason)
    for item in state["contracts"] + state["maintenance"]:
        if (item is old or item["car"] != car["id"]
                or item["status"].startswith("Annul") or expired_plan(item, now)):
            continue
        left, right = operation_window(item)
        if item["status"] == "En cours":
            if starting:
                raise Invalid("Terminez d’abord l’opération en cours.")
            # Au-delà de la fin prévue, l'heure de libération n'est plus connue.
            if right <= now and finish > left:
                raise Invalid("Retour ou fin d’intervention incertaine : véhicule indisponible.")
            if start <= now < finish:
                raise Invalid("Véhicule encore engagé.")
        require(not overlaps(start, finish, left, right), "Le véhicule est occupé sur cette période.")


def validate_period(start, finish, now):
    require(start < finish, "La fin doit suivre le début.")
    require(start.date() >= now.date(),
            "Le début prévu ne peut pas être antérieur à aujourd’hui.")


def availability(state, start, finish, rental=True, now=None):
    now = now or datetime.now()
    validate_period(start, finish, now)
    available = []
    for car in state["cars"]:
        try:
            check_slot(state, car, start, finish, rental=rental, now=now)
        except Invalid:
            continue
        available.append(car["id"])
    return available


def client_date(value):
    return date.fromisoformat(value) if isinstance(value, str) else value


def client_reason(client):
    if not all(valid_name(client.get(k)) for k in ("first", "last")):
        return "Nom ou prénom invalide : régularisez la fiche client."
    if not valid_phone(client.get("phone")):
        return "Téléphone international invalide : régularisez la fiche client."
    return permit_dates(client_date(client.get("obtained")), client_date(client.get("expires")))


def rental_reason(client, start, finish):
    return client_reason(client) or licence_error(client, start, finish)


def planning_conflicts(state, now=None):
    """Signale les réservations à replanifier; ne bloque jamais un retour réel."""
    now = now or datetime.now()
    conflicts = []
    operations = [("contracts", x) for x in state["contracts"]] + [
        ("maintenance", x) for x in state["maintenance"]]
    for kind, plan in operations:
        if not plan["status"].startswith("Planifi"):
            continue
        start, finish = operation_window(plan)
        car = find(state, "cars", plan["car"])
        reason = None
        if expired_plan(plan, now):
            reason = "Période expirée. Replanifiez ou annulez cette opération."
        elif start.date() < date.fromisoformat(car["since"]):
            reason = "Période antérieure à la mise en circulation. Modifiez les dates."
        elif kind == "contracts":
            reason = critical_reason(car, max(finish, now)) or rental_reason(
                find(state, "clients", plan["client"]), start, finish)
        if not reason:
            for _, other in operations:
                if (other is plan or other["car"] != plan["car"]
                        or other["status"].startswith("Annul") or expired_plan(other, now)):
                    continue
                left, right = operation_window(other)
                if (other["status"] == "En cours" and right <= now and finish > left) or overlaps(start, finish, left, right):
                    reason = "Conflit de planning : véhicule à réaffecter ou période à modifier."
                    break
        if reason:
            conflicts.append({"kind": kind, "id": plan["id"], "car": plan["car"], "reason": reason})
    return conflicts


def invoice_values(state, x, car, actual_time, actual_km):
    departure = x["departure"]
    planned_start, planned_end = datetime.fromisoformat(x["start"]), datetime.fromisoformat(x["finish"])
    duration = math.ceil((planned_end - planned_start).total_seconds() / 86400)
    delay = max(0, math.ceil((actual_time - planned_end).total_seconds() / 86400))
    extra = max(0, actual_km - departure["km"] - x["limit"])
    price, late, rate = (Decimal(str(x[key])) for key in ("price", "late", "extra"))
    client = find(state, "clients", x["client"])
    model = find(state, "models", car["mid"])
    return {
        "nom_client_facture": (f"{client['first']} {client['last']} · "
                               f"{DOCUMENT_TYPES[client['documentType']]} {client['documentNumber']}"),
        "vehicule_facture": f"{model['brand']} {model['model']} · {car['plate']}",
        "jours_factures": duration, "jours_retard": delay, "km_supplementaires": extra,
        "montant_location": duration * price, "montant_retard": delay * late, "montant_km": extra * rate,
    }


def edit(cur, state, kind, old, data):
    now = datetime.now()
    v = parse(COLUMNS[kind], data)
    if kind == "cars":
        find(state, "models", v["mid"])
        require(v["since"] <= date.today(), "Mise en circulation future.")
        if not old and v["visit"]:
            require(v["visit"] >= now.date(), "La prochaine visite ne peut pas être passée.")
        if v["visit"]:
            require(v["visit"] >= v["since"], "La visite précède la mise en circulation.")
        if old:
            require(v["km"] >= old["km"], "Le kilométrage ne peut pas diminuer.")
            operations = [x for x in state["contracts"] + state["maintenance"]
                          if x["car"] == old["id"]]
            require(v["km"] == old["km"] or not any(
                x["status"] == "En cours" for x in operations
            ), "Compteur verrouillé pendant une location ou une intervention.")
            require(v["oil"] == old["oil"] and serialize(v["visit"]) == old["visit"],
                    "Modifiez les échéances à la clôture de la maintenance correspondante.")
            if serialize(v["since"]) != old["since"]:
                require(all(v["since"] <= datetime.fromisoformat(x["start"]).date()
                            for x in operations if not x["status"].startswith("Annul")
                            and not expired_plan(x, now)),
                        "Une opération précède cette date de mise en circulation.")
            if v["admin"] != "ACTIF" or v["mid"] != old["mid"]:
                require(
                    not any(engaged(x, now) for x in operations),
                    "Véhicule engagé.",
                )
    if kind == "clients":
        reason = client_reason(v)
        require(not reason, reason)
        if old:
            for x in state["contracts"]:
                if x["client"] == old["id"] and x["status"] in ("Planifié", "En cours"):
                    reason = rental_reason(v, datetime.fromisoformat(x["start"]),
                                           datetime.fromisoformat(x["finish"]))
                    require(not reason, "Contrat engagé : " + str(reason))
    if kind in ("contracts", "maintenance"):
        require(v["finish"] > now, "La période est déjà terminée.")
        validate_period(v["start"], v["finish"], now)
        check_slot(state, find(state, "cars", v["car"]), v["start"], v["finish"], old,
                   rental=kind == "contracts", now=now)
        if kind == "contracts":
            client = find(state, "clients", v["client"])
            reason = rental_reason(client, v["start"], v["finish"])
            require(not reason, reason)
    return record(cur, TABLE[kind], mapped(kind, v), old["id"] if old else None)


def inspect_car(cur, state, x, car, starting, data):
    v = parse(COLUMNS["inspection"], data)
    # Les deux constats utilisent le même vocabulaire ; la réparation reste une règle du retour.
    for key, choices in INSPECTION_CHOICES.items():
        require(v[key] in choices,
                "Sélectionnez les deux états du véhicule " + ("au départ." if starting else "au retour."))
    require(v["time"] <= datetime.now(), "Date réelle dans le futur.")
    require(v["km"] >= car["km"], "Le kilométrage ne peut pas diminuer.")
    finish = datetime.fromisoformat(x["finish"])
    if starting:
        require(datetime.fromisoformat(x["start"]) <= v["time"] < finish,
                "Le départ doit se situer dans la période réservée.")
        require(datetime.fromisoformat(x["start"]).date() >= date.fromisoformat(car["since"]),
                "Corrigez la période antérieure à la mise en circulation.")
        check_slot(state, car, v["time"], finish, x, True)
        require(v["time"].date() >= date.today(), "Le départ ne peut pas être antérieur à aujourd’hui.")
        require(v["km"] < car["oil"], "Vidange échue au kilométrage de départ.")
        reason = rental_reason(find(state, "clients", x["client"]),
                               datetime.fromisoformat(x["start"]), finish)
        require(not reason, reason)
    else:
        require(
            "departure" in x
            and v["time"] >= datetime.fromisoformat(x["departure"]["time"]),
            "Retour antérieur au départ.",
        )
        require(v["km"] >= x["departure"]["km"], "Kilométrage inférieur au départ.")
    # Le fait réel doit être enregistré même si le retour chevauche une prochaine réservation.
    record(cur, "etat_des_lieux", dict(**mapped("inspection", v),
           id_contrat=x["id"], type_etat="DEPART" if starting else "RETOUR"))
    if not starting:
        invoice = invoice_values(state, x, car, v["time"], v["km"])
        for reason, qty, rate in [
            ("RETARD", invoice["jours_retard"], x["late"]),
            ("KILOMETRAGE", invoice["km_supplementaires"], x["extra"]),
        ]:
            if qty > 0:
                record(cur, "penalite", {
                    "type_penalite": reason, "quantite": qty,
                    "montant_unitaire": Decimal(str(rate)), "id_contrat": x["id"],
                })
        record(cur, "facture", dict(invoice,
            numero_facture=f"FAC-{date.today().year}-{x['id']:05d}", id_contrat=x["id"]))
    vehicle = {"kilometrage_actuel": v["km"]}
    if not starting and any(v[k] != "Bon état" for k in INSPECTION_CHOICES):
        vehicle["reparation_requise"] = 1
    record(cur, "vehicule", vehicle, car["id"])
    record(cur, "contrat", {"statut": "EN_COURS" if starting else "CLOTURE"}, x["id"])


def service(cur, state, x, car, starting, data):
    start = datetime.fromisoformat(x["start"])
    if starting:
        finish = datetime.fromisoformat(x["finish"])
        require(
            start <= datetime.now() < finish, "Modifiez les dates de l’intervention."
        )
        actual_start = datetime.now().replace(second=0, microsecond=0)
        require(start <= actual_start < finish, "Modifiez les dates de l’intervention.")
        require(start.date() >= date.fromisoformat(car["since"]),
                "Corrigez la période antérieure à la mise en circulation.")
        check_slot(state, car, actual_start, finish, x, True, rental=False)
        record(cur, "maintenance", {"statut": "EN_COURS", "date_debut_reelle": actual_start}, x["id"])
        return
    v = parse(COLUMNS["done"], data)
    require(x.get("actualStart") and datetime.fromisoformat(x["actualStart"]) <= v["actual"] <= datetime.now(), "Fin réelle incorrecte.")
    require(v["km"] >= car["km"], "Vérifiez le kilométrage.")
    updates = {"kilometrage_actuel": v["km"]}
    if x["type"] == "Réparation" and car.get("repair"):
        require(data.get("restored") in ("Oui", "Non"), "Confirmez l’état après réparation.")
        if data["restored"] == "Oui":
            updates["reparation_requise"] = 0
    if x["type"] == "Vidange":
        oil = parse(["oil"], data)["oil"]
        require(oil > v["km"], "Vérifiez la prochaine vidange.")
        updates["km_prochaine_vidange"] = oil
    if x["type"] == "Visite technique":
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
            require(kind not in ("contracts", "maintenance"),
                    "Annulez l’opération pour conserver son historique.")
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
            "UPDATE facture SET statut_paiement='PAYEE', date_paiement=NOW() WHERE id_contrat=%s AND statut_paiement='NON_PAYEE'", (idx,)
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
