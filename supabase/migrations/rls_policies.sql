-- Enable RLS on all exposed tables (default deny)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_sponsors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;

-- Public Read Policies
CREATE POLICY "Public can read approved properties"
  ON public.properties FOR SELECT
  USING (status = 'approved');

CREATE POLICY "Public can read active sponsors"
  ON public.sponsors FOR SELECT
  USING (is_active = true);

CREATE POLICY "Public can read sponsor links for approved properties"
  ON public.property_sponsors FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = property_id AND p.status = 'approved'
    )
  );

-- Authenticated Owner Policies
CREATE POLICY "Owners can read own properties regardless of status"
  ON public.properties FOR SELECT
  TO authenticated
  USING (auth.uid() = owner_id);

CREATE POLICY "Owners can insert own unapproved properties"
  ON public.properties FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_id AND status = 'pending');

CREATE POLICY "Owners can update only own unapproved properties"
  ON public.properties FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id AND status <> 'approved')
  WITH CHECK (auth.uid() = owner_id AND status <> 'approved');

-- Profiles & Inquiries
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Authenticated users can submit inquiries on approved properties"
  ON public.inquiries FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = property_id AND p.status = 'approved'
    )
  );