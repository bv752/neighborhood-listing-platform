-- ============================================================================
-- Supabase PostgreSQL DDL
-- Tables: profiles, properties, sponsors, property_sponsors, inquiries
-- ============================================================================

-- 1. Reusable trigger function to maintain updated_at timestamps
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. profiles (linked 1:1 to Supabase auth.users)
-- ============================================================================
CREATE TABLE public.profiles (
  id          UUID        NOT NULL,
  email       TEXT        NOT NULL,
  full_name   TEXT        NOT NULL DEFAULT '',
  phone       TEXT        NOT NULL DEFAULT '',
  avatar_url  TEXT        NOT NULL DEFAULT '',
  role        TEXT        NOT NULL DEFAULT 'user',
  status      TEXT        NOT NULL DEFAULT 'pending',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT pk_profiles PRIMARY KEY (id),
  CONSTRAINT fk_profiles_auth_user
    FOREIGN KEY (id) REFERENCES auth.users (id) ON DELETE CASCADE,
  CONSTRAINT uq_profiles_email UNIQUE (email),
  CONSTRAINT chk_profiles_role
    CHECK (role IN ('user', 'sponsor', 'admin')),
  CONSTRAINT chk_profiles_status
    CHECK (status IN ('pending', 'approved', 'rejected'))
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 3. properties
-- ============================================================================
CREATE TABLE public.properties (
  id               UUID           NOT NULL DEFAULT gen_random_uuid(),
  owner_id         UUID           NOT NULL,
  title            TEXT           NOT NULL,
  description      TEXT           NOT NULL DEFAULT '',
  address          TEXT           NOT NULL,
  city             TEXT           NOT NULL,
  country          TEXT           NOT NULL,
  price            NUMERIC(14, 2) NOT NULL DEFAULT 0,
  bedrooms         INTEGER        NOT NULL DEFAULT 0,
  bathrooms        NUMERIC(4, 1)  NOT NULL DEFAULT 0,
  area_sqft        INTEGER        NOT NULL DEFAULT 0,
  available_units  INTEGER        NOT NULL DEFAULT 0,
  inquiry_count    INTEGER        NOT NULL DEFAULT 0,
  status           TEXT           NOT NULL DEFAULT 'pending',
  created_at       TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ    NOT NULL DEFAULT now(),

  CONSTRAINT pk_properties PRIMARY KEY (id),
  CONSTRAINT fk_properties_owner
    FOREIGN KEY (owner_id) REFERENCES public.profiles (id) ON DELETE RESTRICT,
  CONSTRAINT chk_properties_price_non_negative
    CHECK (price >= 0),
  CONSTRAINT chk_properties_bedrooms_non_negative
    CHECK (bedrooms >= 0),
  CONSTRAINT chk_properties_bathrooms_non_negative
    CHECK (bathrooms >= 0),
  CONSTRAINT chk_properties_area_sqft_non_negative
    CHECK (area_sqft >= 0),
  CONSTRAINT chk_properties_available_units_non_negative
    CHECK (available_units >= 0),
  CONSTRAINT chk_properties_inquiry_count_non_negative
    CHECK (inquiry_count >= 0),
  CONSTRAINT chk_properties_status
    CHECK (status IN ('pending', 'approved', 'rejected'))
);

CREATE INDEX idx_properties_owner_id ON public.properties (owner_id);
CREATE INDEX idx_properties_status ON public.properties (status);

CREATE TRIGGER trg_properties_updated_at
  BEFORE UPDATE ON public.properties
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 4. sponsors
-- ============================================================================
CREATE TABLE public.sponsors (
  id                         UUID           NOT NULL DEFAULT gen_random_uuid(),
  profile_id                 UUID           NOT NULL,
  company_name               TEXT           NOT NULL,
  contact_email              TEXT           NOT NULL,
  website_url                TEXT           NOT NULL DEFAULT '',
  logo_url                   TEXT           NOT NULL DEFAULT '',
  min_investment             NUMERIC(14, 2) NOT NULL DEFAULT 0,
  sponsored_properties_count INTEGER        NOT NULL DEFAULT 0,
  status                     TEXT           NOT NULL DEFAULT 'pending',
  created_at                 TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at                 TIMESTAMPTZ    NOT NULL DEFAULT now(),

  CONSTRAINT pk_sponsors PRIMARY KEY (id),
  CONSTRAINT fk_sponsors_profile
    FOREIGN KEY (profile_id) REFERENCES public.profiles (id) ON DELETE CASCADE,
  CONSTRAINT uq_sponsors_profile_id UNIQUE (profile_id),
  CONSTRAINT chk_sponsors_min_investment_non_negative
    CHECK (min_investment >= 0),
  CONSTRAINT chk_sponsors_property_count_non_negative
    CHECK (sponsored_properties_count >= 0),
  CONSTRAINT chk_sponsors_status
    CHECK (status IN ('pending', 'approved', 'rejected'))
);

CREATE INDEX idx_sponsors_status ON public.sponsors (status);

CREATE TRIGGER trg_sponsors_updated_at
  BEFORE UPDATE ON public.sponsors
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 5. property_sponsors (many-to-many junction table)
-- ============================================================================
CREATE TABLE public.property_sponsors (
  id                   UUID           NOT NULL DEFAULT gen_random_uuid(),
  property_id          UUID           NOT NULL,
  sponsor_id           UUID           NOT NULL,
  sponsorship_tier     TEXT           NOT NULL DEFAULT 'standard',
  contribution_amount  NUMERIC(14, 2) NOT NULL DEFAULT 0,
  display_order        INTEGER        NOT NULL DEFAULT 0,
  status               TEXT           NOT NULL DEFAULT 'pending',
  created_at           TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ    NOT NULL DEFAULT now(),

  CONSTRAINT pk_property_sponsors PRIMARY KEY (id),
  CONSTRAINT fk_property_sponsors_property
    FOREIGN KEY (property_id) REFERENCES public.properties (id) ON DELETE CASCADE,
  CONSTRAINT fk_property_sponsors_sponsor
    FOREIGN KEY (sponsor_id) REFERENCES public.sponsors (id) ON DELETE CASCADE,
  CONSTRAINT uq_property_sponsors_pair UNIQUE (property_id, sponsor_id),
  CONSTRAINT chk_property_sponsors_contribution_non_negative
    CHECK (contribution_amount >= 0),
  CONSTRAINT chk_property_sponsors_display_order_non_negative
    CHECK (display_order >= 0),
  CONSTRAINT chk_property_sponsors_status
    CHECK (status IN ('pending', 'approved', 'rejected'))
);

CREATE INDEX idx_property_sponsors_property_id ON public.property_sponsors (property_id);
CREATE INDEX idx_property_sponsors_sponsor_id ON public.property_sponsors (sponsor_id);
CREATE INDEX idx_property_sponsors_status ON public.property_sponsors (status);

CREATE TRIGGER trg_property_sponsors_updated_at
  BEFORE UPDATE ON public.property_sponsors
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 6. inquiries
-- ============================================================================
CREATE TABLE public.inquiries (
  id              UUID           NOT NULL DEFAULT gen_random_uuid(),
  property_id     UUID           NOT NULL,
  profile_id      UUID           NOT NULL,
  inquirer_name   TEXT           NOT NULL,
  inquirer_email  TEXT           NOT NULL,
  inquirer_phone  TEXT           NOT NULL DEFAULT '',
  message         TEXT           NOT NULL,
  offered_amount  NUMERIC(14, 2) NOT NULL DEFAULT 0,
  guest_count     INTEGER        NOT NULL DEFAULT 0,
  status          TEXT           NOT NULL DEFAULT 'pending',
  created_at      TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ    NOT NULL DEFAULT now(),

  CONSTRAINT pk_inquiries PRIMARY KEY (id),
  CONSTRAINT fk_inquiries_property
    FOREIGN KEY (property_id) REFERENCES public.properties (id) ON DELETE CASCADE,
  CONSTRAINT fk_inquiries_profile
    FOREIGN KEY (profile_id) REFERENCES public.profiles (id) ON DELETE CASCADE,
  CONSTRAINT chk_inquiries_offered_amount_non_negative
    CHECK (offered_amount >= 0),
  CONSTRAINT chk_inquiries_guest_count_non_negative
    CHECK (guest_count >= 0),
  CONSTRAINT chk_inquiries_status
    CHECK (status IN ('pending', 'approved', 'rejected'))
);

CREATE INDEX idx_inquiries_property_id ON public.inquiries (property_id);
CREATE INDEX idx_inquiries_profile_id ON public.inquiries (profile_id);
CREATE INDEX idx_inquiries_status ON public.inquiries (status);

CREATE TRIGGER trg_inquiries_updated_at
  BEFORE UPDATE ON public.inquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 7. Enable Row Level Security (RLS) for Supabase
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_sponsors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;