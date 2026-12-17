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

-- Word judge verdicts, so each word is sent to the model only once.
CREATE TABLE IF NOT EXISTS ei_words (
  lang       text NOT NULL,           -- he | en
  cat        text NOT NULL,           -- category name as the client sends it
  word       text NOT NULL,           -- normalized (see wordKey in core.js)
  ok         boolean NOT NULL,
  why        text NOT NULL DEFAULT '',
  model      text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (lang, cat, word)
);

-- Daily call counters for the paid model routes (see takeQuota in core.js).
CREATE TABLE IF NOT EXISTS ei_usage (
  day  date NOT NULL,
  kind text NOT NULL,                 -- judge | opponent
  n    integer NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind)
);
