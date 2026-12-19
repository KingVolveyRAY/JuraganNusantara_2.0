-- Jalankan sekali sebagai pemilik database. Aplikasi hanya membutuhkan DML.
CREATE TABLE IF NOT EXISTS public.juragan_rooms_v1 (
  code text PRIMARY KEY CHECK (code ~ '^[A-F0-9]{6}$'),
  revision bigint NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  state jsonb NOT NULL CHECK (jsonb_typeof(state) = 'object')
);
CREATE INDEX IF NOT EXISTS juragan_rooms_v1_activity ON public.juragan_rooms_v1(updated_at);
