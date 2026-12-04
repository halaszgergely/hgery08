-- HGWS linkrövidítő – D1 adatbázis. Telepítés: lásd README.md
CREATE TABLE IF NOT EXISTS linkek (
  kod        TEXT PRIMARY KEY,
  url        TEXT NOT NULL,
  letrehozva INTEGER NOT NULL,            -- ms
  ip         TEXT                         -- a létrehozó IP-címének sózott hash-e (visszaélés esetére)
);
CREATE TABLE IF NOT EXISTS kattintasok (  -- napi bontású, összevont számlálók
  kod     TEXT NOT NULL,
  nap     TEXT NOT NULL,                  -- ÉÉÉÉ-HH-NN (UTC)
  orszag  TEXT NOT NULL DEFAULT '??',
  forras  TEXT NOT NULL DEFAULT '',       -- a hivatkozó oldal domainje ('' = közvetlen)
  db      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (kod, nap, orszag, forras)
);
CREATE INDEX IF NOT EXISTS kattintasok_kod ON kattintasok(kod);
CREATE TABLE IF NOT EXISTS korlat (       -- rate limit: létrehozás IP-nként, időablakonként
  kulcs TEXT PRIMARY KEY,
  db    INTEGER NOT NULL,
  lejar INTEGER NOT NULL
);
