import tkinter as tk
from tkinter import messagebox, ttk

import mysql.connector
from config import DATABASE, FILE, connect, store
from werkzeug.security import generate_password_hash


def configure():
    root = tk.Tk()
    root.title("Motora  •  Configuration locale")
    root.resizable(False, False)
    root.attributes("-topmost", True)
    root.after(1500, lambda: root.attributes("-topmost", False))
    panel = ttk.Frame(root, padding=26)
    panel.pack()
    ttk.Label(
        panel, text="Motora", font=("Segoe UI", 22, "bold"), foreground="#d02930"
    ).pack(anchor="w")
    ttk.Label(panel, text="MySQL local   •   agence_location_v2   •   port 3306").pack(
        anchor="w", pady=(0, 8)
    )

    def line(title, default="", masked=False):
        ttk.Label(panel, text=title).pack(anchor="w", pady=(9, 3))
        field = ttk.Entry(
            panel, show="*" if masked else "", width=40, font=("Segoe UI", 11)
        )
        field.insert(0, default)
        field.pack(fill="x")
        return field

    user = line("Utilisateur MySQL (compte dédié recommandé)", "motora_app")
    password = line("Mot de passe MySQL actuel", masked=True)
    ttk.Separator(panel).pack(fill="x", pady=15)
    ttk.Label(
        panel, text="Créez votre compte Motora", font=("Segoe UI", 12, "bold")
    ).pack(anchor="w")
    login = line("Identifiant de connexion au site", "riad")
    secret = line("Nouveau mot de passe Motora (8 caractères minimum)", masked=True)
    repeat = line("Confirmez le mot de passe Motora", masked=True)
    info = tk.StringVar(value="Configuration chiffrée pour votre compte Windows.")
    ttk.Label(panel, textvariable=info, wraplength=370, foreground="#614a43").pack(
        pady=12
    )

    def submit(event=None):
        if (
            not login.get().strip()
            or not user.get().strip()
            or len(login.get().strip()) > 64
        ):
            return info.set("Vérifiez vos identifiants.")
        if (
            len(secret.get()) < 8
            or repeat.get() != secret.get()
            or len(secret.get()) > 256
        ):
            return info.set(
                "Choisissez et confirmez un mot de passe de 8 à 256 caractères."
            )
        if secret.get() == password.get():
            return info.set("Choisissez un mot de passe différent de celui de MySQL.")
        cfg = {
            "user": user.get().strip(),
            "password": password.get(),
            "login": login.get().strip(),
        }
        try:
            with connect(cfg, schema=None) as cn, cn.cursor() as cur:
                cur.execute(
                    "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=%s",
                    (DATABASE,),
                )
                print("Connexion OK. Tables:", cur.fetchone()[0], flush=True)
        except mysql.connector.Error as err:
            return info.set(
                "Accès refusé. Vérifiez vos identifiants MySQL."
                if err.errno == 1045
                else f"Connexion MySQL impossible. Code {err.errno}. Vérifiez le service."
            )
        if FILE.exists() and not messagebox.askyesno(
            "Motora", "Remplacer la configuration et le compte Motora locaux ?"
        ):
            return
        cfg["hash"] = generate_password_hash(secret.get(), method="scrypt")
        store(cfg)
        root.destroy()

    ttk.Button(panel, text="Vérifier et enregistrer", command=submit).pack(
        fill="x", ipady=5
    )
    root.bind("<Return>", submit)
    password.focus_set()
    root.eval("tk::PlaceWindow . center")
    root.mainloop()


if __name__ == "__main__":
    configure()
