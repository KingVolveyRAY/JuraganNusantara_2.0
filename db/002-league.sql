-- Profil dan data ranked terpisah dari ruang santai. Hanya hash kode akses yang disimpan.
CREATE TABLE IF NOT EXISTS public.juragan_players_v1 (
 id uuid PRIMARY KEY,
 access_hash text NOT NULL UNIQUE,
 profile jsonb NOT NULL CHECK (jsonb_typeof(profile)='object'),
 revision integer NOT NULL DEFAULT 1,
 rating integer NOT NULL DEFAULT 1000,
 wins integer NOT NULL DEFAULT 0,
 games integer NOT NULL DEFAULT 0,
 queued_at timestamptz,
 seen_at timestamptz,
 hero text,
 active_match uuid,
 last_result jsonb,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS juragan_queue ON public.juragan_players_v1(queued_at) WHERE queued_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS juragan_board ON public.juragan_players_v1(rating DESC,wins DESC,id) WHERE games>0;
CREATE TABLE IF NOT EXISTS public.juragan_ranked_v1 (
 id uuid PRIMARY KEY,
 p1 uuid NOT NULL REFERENCES public.juragan_players_v1(id),
 p2 uuid NOT NULL REFERENCES public.juragan_players_v1(id),
 revision integer NOT NULL DEFAULT 1,
 state jsonb NOT NULL,
 deadline timestamptz NOT NULL,
 ended_at timestamptz,
 CHECK(p1 <> p2)
);
CREATE INDEX IF NOT EXISTS juragan_archive ON public.juragan_ranked_v1(ended_at);
GRANT SELECT, INSERT, UPDATE ON public.juragan_players_v1 TO juragan_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.juragan_ranked_v1 TO juragan_app;
