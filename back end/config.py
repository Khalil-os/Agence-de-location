"""Local Windows configuration. The project contains no passwords."""

import ctypes as ct
import json
import os
from ctypes import wintypes
from pathlib import Path

import mysql.connector

FILE = Path(os.environ["LOCALAPPDATA"]) / "MotoraV2" / "config.dpapi"
DATABASE = "agence_location_v2"


class Blob(ct.Structure):
    _fields_ = [("size", wintypes.DWORD), ("data", ct.c_void_p)]


def dpapi(raw, encrypt):
    buf = ct.create_string_buffer(raw)
    src, dst = Blob(len(raw), ct.addressof(buf)), Blob()
    crypt = ct.windll.crypt32
    func = crypt.CryptProtectData if encrypt else crypt.CryptUnprotectData
    if not func(ct.byref(src), None, None, None, None, 1, ct.byref(dst)):
        raise ct.WinError()
    try:
        return ct.string_at(dst.data, dst.size)
    finally:
        ct.windll.kernel32.LocalFree(ct.c_void_p(dst.data))


def store(data):
    FILE.parent.mkdir(exist_ok=True, parents=True)
    tmp = FILE.with_suffix(".tmp")
    tmp.write_bytes(dpapi(json.dumps(data).encode(), True))
    tmp.replace(FILE)


def load():
    return json.loads(dpapi(FILE.read_bytes(), False))


def connect(cfg=None, schema=DATABASE):
    cfg = load() if cfg is None else cfg
    return mysql.connector.connect(
        user=cfg["user"],
        password=cfg["password"],
        host="127.0.0.1",
        port=3306,
        database=schema,
        autocommit=False,
        charset="utf8mb4",
        connection_timeout=5,
        allow_local_infile=False,
        use_pure=True,
    )
