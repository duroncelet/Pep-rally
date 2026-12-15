CREATE TABLE trip_chat_rooms (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  invite_hash TEXT UNIQUE,
  invite_expires INTEGER
);

CREATE TABLE trip_chat_members (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES trip_chat_rooms(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','approved','removed')),
  UNIQUE (room_id, user_id)
);

CREATE TABLE trip_chat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT NOT NULL REFERENCES trip_chat_rooms(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  sender TEXT NOT NULL,
  body TEXT NOT NULL,
  created INTEGER NOT NULL
);

CREATE INDEX trip_chat_messages_room ON trip_chat_messages(room_id, id DESC);
CREATE INDEX trip_chat_message_rate ON trip_chat_messages(room_id, user_id, created);
