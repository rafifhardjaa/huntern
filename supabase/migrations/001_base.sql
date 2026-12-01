-- Migration 001: base schema for a fresh Supabase project.
-- Everything here used to live in the original project's dashboard; the
-- other migrations assume it already existed.

-- ============ 1. JOB APPLICATIONS ============
CREATE TABLE IF NOT EXISTS public.job_applications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  company_name TEXT NOT NULL,
  position_title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'wishlist'
    CHECK (status IN ('wishlist', 'applied', 'interview', 'offered', 'rejected')),
  job_description TEXT,
  ai_cover_letter TEXT,
  interview_date TIMESTAMPTZ,
  deadline TIMESTAMPTZ,
  reminder_sent BOOLEAN NOT NULL DEFAULT FALSE,
  last_reminder_at TIMESTAMPTZ,
  custom_resume_bullets TEXT,
  interview_prep_questions JSONB,
  interview_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_job_applications_user_created
  ON public.job_applications (user_id, created_at DESC);

ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own applications" ON public.job_applications;
CREATE POLICY "Users manage own applications"
ON public.job_applications FOR ALL TO authenticated
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

GRANT ALL ON public.job_applications TO anon, authenticated, service_role;

-- Keep updated_at accurate for every edit path.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_job_applications_updated_at ON public.job_applications;
CREATE TRIGGER trg_job_applications_updated_at
BEFORE UPDATE ON public.job_applications
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ 2. DOCUMENT STORAGE ============
-- Private bucket; access is granted per user folder by migration 003.
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;
