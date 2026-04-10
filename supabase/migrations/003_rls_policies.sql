-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_requests ENABLE ROW LEVEL SECURITY;

-- Users can read their own profile
DO $$ BEGIN
  CREATE POLICY "users_select_own"
    ON users FOR SELECT
    USING (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Users can update their own profile
DO $$ BEGIN
  CREATE POLICY "users_update_own"
    ON users FOR UPDATE
    USING (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Payment requests: sender can see their sent requests
DO $$ BEGIN
  CREATE POLICY "pr_select_sender"
    ON payment_requests FOR SELECT
    USING (auth.uid() = sender_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Payment requests: recipient can see received requests
DO $$ BEGIN
  CREATE POLICY "pr_select_recipient"
    ON payment_requests FOR SELECT
    USING (
      recipient_email = (SELECT email FROM users WHERE id = auth.uid())
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Only sender can insert
DO $$ BEGIN
  CREATE POLICY "pr_insert_sender"
    ON payment_requests FOR INSERT
    WITH CHECK (auth.uid() = sender_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Sender or recipient can update status
DO $$ BEGIN
  CREATE POLICY "pr_update_own"
    ON payment_requests FOR UPDATE
    USING (
      auth.uid() = sender_id
      OR recipient_email = (SELECT email FROM users WHERE id = auth.uid())
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
