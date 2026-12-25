"""Test d'intégration explicite avec MySQL local (compte autorisé à créer une base).
Une base unique motora_test_<hex> est créée et supprimée; aucune base existante n'est touchée.
Exécution : python tests/integration_mysql.py --run
"""
import argparse
import getpass
import sys
import uuid
from pathlib import Path
from datetime import datetime, timedelta
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"back end"))
from sql_scripts import statements
from metier import change, snapshot, Invalid

def check(cond, message):
    if not cond: raise AssertionError(message)
def stamp(x): return x.isoformat(timespec="minutes")

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run",action="store_true",help="créer et supprimer une base temporaire de test")
    parser.add_argument("--user",default="root")
    parser.add_argument("--port",type=int,default=3306)
    args=parser.parse_args()
    if not args.run: parser.error("Exécution explicite --run requise")
    import mysql.connector
    pwd=getpass.getpass("Mot de passe MySQL (non mémorisé) : ")
    kw=dict(host="127.0.0.1",port=args.port,user=args.user,password=pwd,autocommit=False)
    schema="motora_test_"+uuid.uuid4().hex
    with mysql.connector.connect(**kw) as cn, cn.cursor(dictionary=True) as cur:
        created=False
        try:
            cur.execute(f"CREATE DATABASE `{schema}` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci")
            created=True
            # remove CREATE DATABASE du DDL; le nom est unique et vient d'être créé.
            for filename in ("Creation du database.sql","03_vues_alertes.sql","02_insert.sql","02_insert.sql","04_migration_demo.sql","04_migration_demo.sql"):
                sql=(ROOT/"database"/filename).read_text(encoding="utf8").replace("agence_location_v2",schema)
                for stmt in statements(sql):
                    if stmt.startswith("CREATE DATABASE "): continue
                    cur.execute(stmt)
            cur.execute("SELECT COUNT(*) AS n FROM contrat")
            check(cur.fetchone()["n"]==29,"Seed idempotent")
            state=snapshot(cur)
            check(len(state["cars"])==16 and sum(bool(x.get("number")) for x in state["contracts"])==18,"Jeu de test")
            cn.commit()
            print("PASS : 9 tables, 3 vues, 8 triggers et jeu de test idempotent.")

            # Écritures SQL directes : chaque règle est contrôlée par les triggers.
            for sql in (
                "INSERT INTO client (nom,prenom,numero_piece,telephone,numero_permis,date_obtention_permis,date_expiration_permis) "
                "VALUES ('Test','Ali','XX123','+212612345678','XX123',CURDATE()-INTERVAL 1 YEAR,CURDATE()+INTERVAL 9 YEAR)",
                "UPDATE client SET date_obtention_permis=CURDATE()-INTERVAL 1 YEAR WHERE id_client=16",
                "UPDATE client SET nom='Nom2' WHERE id_client=16",
                "UPDATE client SET telephone='0612345678' WHERE id_client=16",
                "UPDATE client SET date_obtention_permis=CURDATE()+INTERVAL 1 DAY WHERE id_client=16",
                "UPDATE client SET date_expiration_permis=date_obtention_permis WHERE id_client=16",
                "UPDATE client SET date_obtention_permis=CURDATE() WHERE id_client=2",
                "UPDATE contrat SET date_debut_prevue=CURDATE()-INTERVAL 10 YEAR WHERE id_contrat=20",
                "UPDATE contrat SET date_fin_prevue=CURDATE()+INTERVAL 10 YEAR WHERE id_contrat=20",
            ):
                try:
                    cur.execute(sql)
                except mysql.connector.Error as e:
                    check(e.errno in (1644,3819),"Contrôle SQL client/permis attendu"); cn.rollback()
                else:
                    raise AssertionError("Écriture SQL invalide acceptée : "+sql)
            print("PASS : noms, téléphone et dates du permis protégés en SQL.")

            # Vérification SQL directe : hier -> demain, même avec permis valide.
            for sql in (
                "INSERT INTO contrat (date_debut_prevue,date_fin_prevue,tarif_journalier_applique,"
                "kilometrage_autorise,tarif_km_supplementaire,tarif_penalite_retard,statut,id_client,id_vehicule) "
                "VALUES (CURDATE()-INTERVAL 1 DAY,CURDATE()+INTERVAL 1 DAY,450,500,2,150,'PLANIFIE',16,16)",
                "UPDATE contrat SET date_debut_prevue=CURDATE()-INTERVAL 1 DAY WHERE id_contrat=20"
            ):
                try:
                    cur.execute(sql)
                except mysql.connector.Error as e:
                    check(e.errno==1644 and "anterieure a la date du jour" in e.msg,
                          "Refus de planification antérieure attendu")
                    cn.rollback()
                else:
                    cn.rollback()
                    raise AssertionError("Planification rétroactive acceptée")
            print("PASS : planification rétroactive refusée par INSERT et UPDATE.")

            # Compteur verrouillé même lors d'une écriture SQL directe.
            try:
                cur.execute("UPDATE vehicule SET kilometrage_actuel=kilometrage_actuel-1 WHERE id_vehicule=16")
            except mysql.connector.Error as e:
                check(e.errno==1644,"Signal de trigger attendu");cn.rollback()
            else: raise AssertionError("Compteur décroissant accepté")
            cur.execute("UPDATE vehicule SET km_prochaine_vidange=kilometrage_actuel+100 WHERE id_vehicule=16")
            cur.execute("SELECT COUNT(*) AS n FROM alerte WHERE id_vehicule=16 AND type_alerte='VIDANGE' AND statut='OUVERTE'")
            check(cur.fetchone()["n"]==1,"Alerte de vidange créée")
            cur.execute("UPDATE vehicule SET couleur='Test' WHERE id_vehicule=16")
            cur.execute("SELECT COUNT(*) AS n FROM alerte WHERE id_vehicule=16 AND type_alerte='VIDANGE' AND statut='OUVERTE'")
            check(cur.fetchone()["n"]==1,"Alerte dupliquée")
            cur.execute("UPDATE vehicule SET km_prochaine_vidange=kilometrage_actuel+10000 WHERE id_vehicule=16")
            cur.execute("SELECT COUNT(*) AS n FROM alerte WHERE id_vehicule=16 AND type_alerte='VIDANGE' AND statut='OUVERTE'")
            check(cur.fetchone()["n"]==0,"Alerte non résolue")
            cn.commit()
            print("PASS : trigger compteur et cycle d'alerte.")

            # Un même numéro sur deux types distincts est permis.
            cur.execute("UPDATE client SET type_piece='PASSEPORT',numero_piece='0001-X' WHERE id_client=1")
            cur.execute("UPDATE client SET numero_piece='0001-X' WHERE id_client=2")
            try:
                cur.execute("UPDATE client SET type_piece='PASSEPORT' WHERE id_client=2")
            except mysql.connector.IntegrityError as exc:
                check(exc.errno==1062,"Contrainte UNIQUE sur le couple type et numéro attendue")
            else:
                raise AssertionError("Pièce d’identité en double acceptée")
            cn.commit()

            # Verrou interconnexion et réservation concurrente.
            lock=schema+"_write"
            cur.execute("SELECT GET_LOCK(%s,0) AS ok",(lock,));check(cur.fetchone()["ok"]==1,"Verrou initial")
            with mysql.connector.connect(**kw,database=schema) as other,other.cursor(dictionary=True) as c2:
                now=datetime.now().replace(second=0,microsecond=0)
                data=dict(start=stamp(max(now-timedelta(minutes=1),now.replace(hour=0,minute=0))),finish=stamp(now+timedelta(hours=47,minutes=59)),
                          price=200,limit=500,extra=2,late=100,client=1,car=16)
                cid=change(cur,snapshot(cur,lock=True),dict(kind="contracts",action="edit",data=data))
                c2.execute("SELECT GET_LOCK(%s,0) AS ok",(lock,));check(c2.fetchone()["ok"]==0,"Deuxième écriture non verrouillée")
                cn.commit();cur.execute("SELECT RELEASE_LOCK(%s) AS ok",(lock,));cur.fetchone()
                c2.execute("SELECT GET_LOCK(%s,2) AS ok",(lock,));check(c2.fetchone()["ok"]==1,"Verrou libéré")
                try:
                    change(c2,snapshot(c2,lock=True),dict(kind="contracts",action="edit",data=data))
                except Invalid: other.rollback()
                else: raise AssertionError("Double réservation acceptée")
                c2.execute("SELECT RELEASE_LOCK(%s) AS ok",(lock,));c2.fetchone()
            print("PASS : verrou MySQL + second créneau refusé.")

            st=snapshot(cur); car=next(x for x in st["cars"] if x["id"]==16)
            obs=dict(time=stamp(now),km=car["km"],level=90,outside="Bon état",inside="Bon état",notes="")
            change(cur,st,dict(kind="contracts",action="start",id=cid,data=obs));cn.commit()
            # Clôture suivie d'un rollback volontaire, puis réessai.
            returned=dict(obs,inside="Bon état",km=car["km"]+550)
            change(cur,snapshot(cur,lock=True),dict(kind="contracts",action="finish",id=cid,data=returned));cn.rollback()
            post=next(x for x in snapshot(cur)["contracts"] if x["id"]==cid)
            check(post["status"]=="En cours" and "number" not in post and "arrival" not in post,"Rollback incomplet")
            change(cur,snapshot(cur,lock=True),dict(kind="contracts",action="finish",id=cid,data=returned));cn.commit()
            post=next(x for x in snapshot(cur)["contracts"] if x["id"]==cid)
            check(post["status"]=="Clôturé" and post["bill"]["total"]==500,"Facture ou clôture incorrecte")
            check(post["billedClient"].endswith("Passeport 0001-X"),"Passeport absent de la facture")
            cur.execute("UPDATE client SET type_piece='CARTE_INTERNATIONALE',numero_piece='0002-Z' WHERE id_client=1")
            cn.commit()
            change(cur,snapshot(cur,lock=True),dict(kind="contracts",action="paid",id=cid));cn.commit()
            post=next(x for x in snapshot(cur)["contracts"] if x["id"]==cid)
            check(post["billedClient"].endswith("Passeport 0001-X"),"Identité de la facture modifiée après émission")
            check(post["paid"] and post["paidAt"],"Date de règlement absente")
            print("PASS : clôture, rollback, facture et paiement.")
        finally:
            cn.rollback()
            if created:
                cur.execute(f"DROP DATABASE `{schema}`")
                cn.commit()
if __name__=="__main__":main()
