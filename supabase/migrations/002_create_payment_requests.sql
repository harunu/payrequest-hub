CREATE TABLE IF NOT EXISTS payment_requests (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_email  TEXT,
  recipient_phone  TEXT,
  amount           NUMERIC(12,2) NOT NULL
                     CHECK (amount > 0 AND amount <= 10000),
  note             TEXT CHECK (char_length(note) <= 200),
  status           TEXT NOT NULL DEFAULT 'PENDING'
                     CHECK (status IN ('PENDING','PAID','DECLINED','CANCELLED')),
  shareable_token  TEXT UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at       TIMESTAMPTZ NOT NULL
                     GENERATED ALWAYS AS (created_at + INTERVAL '7 days') STORED,
  paid_at          TIMESTAMPTZ,
  declined_at      TIMESTAMPTZ,
  cancelled_at     TIMESTAMPTZ,

  CONSTRAINT has_recipient
    CHECK (recipient_email IS NOT NULL OR recipient_phone IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_pr_sender    ON payment_requests(sender_id);
CREATE INDEX IF NOT EXISTS idx_pr_rec_email ON payment_requests(recipient_email);
CREATE INDEX IF NOT EXISTS idx_pr_rec_phone ON payment_requests(recipient_phone);
CREATE INDEX IF NOT EXISTS idx_pr_status    ON payment_requests(status);
CREATE INDEX IF NOT EXISTS idx_pr_expires   ON payment_requests(expires_at);
