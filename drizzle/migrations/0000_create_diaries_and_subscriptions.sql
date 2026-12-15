CREATE TABLE public.diaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  content text NOT NULL,
  ai_comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX diaries_user_created_idx ON public.diaries (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.diaries TO authenticated;
GRANT ALL ON public.diaries TO service_role;
ALTER TABLE public.diaries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own diaries select" ON public.diaries FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Own diaries insert" ON public.diaries FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND ai_comment IS NULL);
CREATE POLICY "Own diaries delete" ON public.diaries FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.subscriptions (
  user_id uuid PRIMARY KEY,
  status text NOT NULL DEFAULT 'inactive',
  stripe_customer_id text,
  stripe_subscription_id text,
  current_period_end timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX subscriptions_customer_idx ON public.subscriptions (stripe_customer_id);
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own subscription select" ON public.subscriptions FOR SELECT TO authenticated USING (user_id = (select auth.uid()));