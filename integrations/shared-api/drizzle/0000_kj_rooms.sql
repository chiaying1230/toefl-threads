CREATE TABLE kj_rooms (code text PRIMARY KEY NOT NULL, owner_uid text NOT NULL, revision integer NOT NULL, data text NOT NULL, created_at integer NOT NULL);
--> statement-breakpoint
CREATE INDEX kj_owner_created ON kj_rooms (owner_uid, created_at);
--> statement-breakpoint
CREATE TABLE kj_events (id text PRIMARY KEY NOT NULL, code text NOT NULL, actor_uid text NOT NULL, payload text NOT NULL, created_at integer NOT NULL);
--> statement-breakpoint
CREATE INDEX kj_event_room_time ON kj_events (code, created_at);
