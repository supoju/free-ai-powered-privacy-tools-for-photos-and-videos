CREATE TABLE IF NOT EXISTS billing_guest_identity (order_id TEXT PRIMARY KEY, email_hash TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS guest_lookup ON billing_guest_identity(email_hash);
