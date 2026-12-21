-- Semua nilai dalam rupiah. Di ruang, rent adalah anggaran per bulan.
ALTER TABLE listings ADD COLUMN rent INTEGER NOT NULL DEFAULT 200000 CHECK(rent > 0);
UPDATE listings SET rent = CASE id WHEN 1 THEN 150000 WHEN 2 THEN 220000 WHEN 3 THEN 180000 WHEN 4 THEN 100000 WHEN 5 THEN 130000 WHEN 6 THEN 250000 WHEN 7 THEN 300000 ELSE 250000 END WHERE owner IN (SELECT id FROM users WHERE demo=1);

ALTER TABLE proposals ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
ALTER TABLE proposals ADD COLUMN terms TEXT NOT NULL DEFAULT '{}';
ALTER TABLE proposals ADD COLUMN stage TEXT NOT NULL DEFAULT 'menunggu';
ALTER TABLE proposals ADD COLUMN current_slot INTEGER NOT NULL DEFAULT 0;
ALTER TABLE proposals ADD COLUMN incident INTEGER REFERENCES users(id);
ALTER TABLE proposals ADD COLUMN cancel_by INTEGER REFERENCES users(id);

CREATE TABLE rental_slots (
  proposal INTEGER NOT NULL REFERENCES proposals(id),
  seq INTEGER NOT NULL,
  art INTEGER NOT NULL REFERENCES listings(id),
  date_from TEXT NOT NULL,
  date_to TEXT NOT NULL,
  PRIMARY KEY(proposal, seq),
  CHECK(date_from <= date_to)
);
CREATE INDEX slot_overlap ON rental_slots(art,date_from,date_to);
INSERT INTO rental_slots SELECT id,0,art,date_from,date_to FROM proposals;

CREATE TABLE rental_events (
  id INTEGER PRIMARY KEY,
  proposal INTEGER NOT NULL REFERENCES proposals(id),
  actor INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  terms TEXT,
  slot INTEGER NOT NULL DEFAULT 0,
  at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX event_history ON rental_events(proposal,id);
PRAGMA user_version=2;
