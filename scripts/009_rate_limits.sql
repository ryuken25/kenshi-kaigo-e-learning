-- 009: pembatas laju yang tahan lintas instance.
-- Sebelumnya batas kirim tautan masuk cuma disimpan di memori tiap instance
-- serverless, jadi batas efektifnya = batas x jumlah instance yang sedang hidup.
-- Tabel ini satu sumber kebenaran untuk semua instance. `key` selalu berupa hash
-- (email/IP) atau id user, tidak pernah alamat mentah.
BEGIN;
CREATE TABLE IF NOT EXISTS rate_limits (
  key          text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  hits         int NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON rate_limits (window_start);
COMMIT;
