-- Schema for the Eretz Ir backend (applied to the Neon project; kept here for reference).
CREATE TABLE IF NOT EXISTS ei_presence (
  sid       text NOT NULL,            -- per-tab session id chosen by the client
  room      text NOT NULL,            -- 'lobby' or a game id (g + 3..12 chars)
  name      text NOT NULL DEFAULT '',
  last_seen timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (sid, room)
);
CREATE INDEX IF NOT EXISTS ei_presence_room_idx ON ei_presence (room, last_seen);

CREATE TABLE IF NOT EXISTS ei_events (
  id         bigserial PRIMARY KEY,
  room       text NOT NULL,
  type       text NOT NULL,
  sender     text NOT NULL,           -- sid of the sender
  data       jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ei_events_created_idx ON ei_events (created_at);
