CREATE TABLE IF NOT EXISTS contact_mail_delivery (
  id TEXT PRIMARY KEY REFERENCES shipsite_contact_messages(id),
  state TEXT NOT NULL CHECK (state IN ('unconfirmed', 'failed', 'accepted')),
  provider_id TEXT
);
