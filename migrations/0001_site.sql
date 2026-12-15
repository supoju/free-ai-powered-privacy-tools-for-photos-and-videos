CREATE TABLE IF NOT EXISTS shipsite_events(id TEXT PRIMARY KEY,name TEXT,path TEXT,props TEXT,occurred_at TEXT,sid TEXT);
CREATE TABLE IF NOT EXISTS shipsite_contact_messages(id TEXT PRIMARY KEY,path TEXT,payload TEXT,created_at TEXT);
CREATE TABLE IF NOT EXISTS shipsite_sessions(id TEXT PRIMARY KEY,token_hash TEXT UNIQUE,user_sub TEXT,user_email TEXT,expires_at TEXT);
CREATE TABLE IF NOT EXISTS oauth_states(state TEXT PRIMARY KEY,expires INTEGER);
CREATE TABLE IF NOT EXISTS rate_windows(bucket TEXT PRIMARY KEY,hits INTEGER,expires INTEGER);
CREATE TABLE IF NOT EXISTS subscriptions(user_sub TEXT PRIMARY KEY,plan TEXT,started TEXT,expires TEXT);
CREATE TABLE IF NOT EXISTS batches(id TEXT PRIMARY KEY,owner TEXT,request_id TEXT,period TEXT,reserved INTEGER,expires TEXT,status TEXT,charged INTEGER DEFAULT 0,UNIQUE(owner,request_id));
