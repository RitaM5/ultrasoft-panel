CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  -- 'user' = registered but NO panel access. 'admin' = approved. 'super_admin' = approves others.
  role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin','super_admin')),
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE,
  color      TEXT NOT NULL DEFAULT 'emerald',  -- emerald | sky | amber | violet | rose
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS customers (
  id               SERIAL PRIMARY KEY,
  product_id       INT NOT NULL REFERENCES products(id),
  company_name     TEXT NOT NULL,
  name             TEXT,
  email            TEXT,
  mobile           TEXT NOT NULL,
  office_address   TEXT,
  licence_email    TEXT,
  licence_password TEXT,
  device_id        TEXT,
  device           TEXT,
  sales_person     TEXT,
  amount           NUMERIC(12,2) NOT NULL DEFAULT 0,
  active_date      DATE,
  renew_date       DATE NOT NULL,
  created_by       INT REFERENCES users(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_customers_renew_date ON customers(renew_date);
CREATE INDEX IF NOT EXISTS idx_customers_product ON customers(product_id);

CREATE TABLE IF NOT EXISTS renewals (
  id             SERIAL PRIMARY KEY,
  customer_id    INT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  old_renew_date DATE NOT NULL,
  new_renew_date DATE NOT NULL,
  amount         NUMERIC(12,2) NOT NULL DEFAULT 0,
  renewed_by     INT REFERENCES users(id) ON DELETE SET NULL,
  renewed_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One-time password reset links (only the SHA-256 hash of the token is stored)
CREATE TABLE IF NOT EXISTS password_resets (
  id         SERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Cancel support (safe to re-run): customers who will not renew are cancelled manually
ALTER TABLE customers ADD COLUMN IF NOT EXISTS status        TEXT NOT NULL DEFAULT 'active';
ALTER TABLE customers ADD COLUMN IF NOT EXISTS cancelled_at  DATE;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS cancel_reason TEXT;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS cancelled_by  INT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS domain       TEXT;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS hosting_link TEXT;
-- Every customer field is optional now
ALTER TABLE customers ALTER COLUMN company_name DROP NOT NULL;
ALTER TABLE customers ALTER COLUMN mobile       DROP NOT NULL;
ALTER TABLE customers ALTER COLUMN product_id   DROP NOT NULL;
ALTER TABLE customers ALTER COLUMN renew_date   DROP NOT NULL;
CREATE INDEX IF NOT EXISTS idx_customers_status ON customers(status);
CREATE INDEX IF NOT EXISTS idx_renewals_renewed_at ON renewals(renewed_at);
