ALTER TABLE public.sponsors
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS placement TEXT NOT NULL DEFAULT 'detail_banner'
    CHECK (placement IN ('listing_card', 'detail_banner', 'search_top')),
  ADD COLUMN IF NOT EXISTS start_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS end_date TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '30 days'),
  ADD COLUMN IF NOT EXISTS priority INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS target_zips TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS internal_notes TEXT;

-- Privacy-safe impression log (intentionally omits IP, user agent, and user ID)
CREATE TABLE IF NOT EXISTS public.sponsor_impressions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sponsor_id UUID NOT NULL REFERENCES public.sponsors(id) ON DELETE CASCADE,
  placement TEXT NOT NULL,
  page_context TEXT NOT NULL, -- coarse context only, e.g. 'zip:90026' or 'detail_page'
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.sponsor_impressions ENABLE ROW LEVEL SECURITY;

-- Composite partial index justified by the eligibility query below
CREATE INDEX IF NOT EXISTS idx_sponsors_eligible_lookup
  ON public.sponsors (placement, start_date, end_date)
  WHERE approval_status = 'approved' AND is_active = true;