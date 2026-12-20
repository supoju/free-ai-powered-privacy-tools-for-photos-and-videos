CREATE TABLE IF NOT EXISTS billing_orders (
 id TEXT PRIMARY KEY, owner TEXT NOT NULL, project TEXT NOT NULL, mode TEXT NOT NULL,
 tier TEXT NOT NULL, amount INTEGER NOT NULL, currency TEXT NOT NULL, interval TEXT NOT NULL,
 price TEXT NOT NULL, product TEXT NOT NULL, session TEXT UNIQUE, customer TEXT, subscription TEXT UNIQUE,
 state TEXT NOT NULL DEFAULT 'pending', created INTEGER NOT NULL, checked INTEGER DEFAULT 0, attribution TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS billing_buyer ON billing_orders(owner,created);
CREATE TABLE IF NOT EXISTS billing_receipts (id TEXT PRIMARY KEY, order_key TEXT NOT NULL, created INTEGER NOT NULL);
