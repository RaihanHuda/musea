CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY,
 name TEXT NOT NULL,
 email TEXT NOT NULL COLLATE NOCASE UNIQUE,
 password_hash TEXT,
 role TEXT NOT NULL CHECK(role IN ('seniman','kafe','pembeli')),
 city TEXT NOT NULL,
 bio TEXT NOT NULL DEFAULT '',
 contact TEXT NOT NULL DEFAULT '',
 demo INTEGER NOT NULL DEFAULT 0
);

-- Satu entri ruang mewakili satu posisi pajang yang dapat dipesan.
CREATE TABLE IF NOT EXISTS listings (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 owner INTEGER NOT NULL REFERENCES users(id),
 kind TEXT NOT NULL CHECK(kind IN ('karya','ruang')),
 title TEXT NOT NULL,
 category TEXT NOT NULL,
 description TEXT NOT NULL,
 photo TEXT NOT NULL,
 city TEXT NOT NULL,
 w INTEGER NOT NULL CHECK(w>0),
 h INTEGER NOT NULL CHECK(h>0),
 tags TEXT NOT NULL,
 price INTEGER NOT NULL DEFAULT 0,
 commission INTEGER NOT NULL DEFAULT 0 CHECK(commission BETWEEN 0 AND 100),
 available_from TEXT NOT NULL,
 available_to TEXT NOT NULL,
 area TEXT,
 status TEXT NOT NULL DEFAULT 'tersedia' CHECK(status IN ('tersedia','terjual','arsip')),
 CHECK (available_from <= available_to)
);
CREATE INDEX IF NOT EXISTS by_owner ON listings(owner);
CREATE TABLE IF NOT EXISTS proposals (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 art INTEGER NOT NULL REFERENCES listings(id),
 room INTEGER NOT NULL REFERENCES listings(id),
 sender INTEGER NOT NULL REFERENCES users(id),
 recipient INTEGER NOT NULL REFERENCES users(id),
 date_from TEXT NOT NULL,
 date_to TEXT NOT NULL,
 commission INTEGER NOT NULL,
 price INTEGER NOT NULL,
 note TEXT NOT NULL,
 state TEXT NOT NULL DEFAULT 'menunggu' CHECK(state IN ('menunggu','diterima','ditolak','dibatalkan','selesai')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK (date_from <= date_to AND sender <> recipient)
);
CREATE INDEX IF NOT EXISTS booking ON proposals(state,art,room,date_from,date_to);
CREATE UNIQUE INDEX IF NOT EXISTS pending ON proposals(art,room) WHERE state='menunggu';
CREATE TABLE IF NOT EXISTS saved (
 owner INTEGER NOT NULL REFERENCES users(id),
 listing INTEGER NOT NULL REFERENCES listings(id),
 PRIMARY KEY(owner,listing)
);
