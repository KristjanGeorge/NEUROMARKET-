-- NEUROMARKET — Marketplace Schema
-- Todos los montos en TEXT (BigInt-safe, unidad: micros NCN)

CREATE SCHEMA IF NOT EXISTS marketplace;

CREATE TABLE IF NOT EXISTS marketplace.listings (
  id                    UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  token_id              TEXT        NOT NULL UNIQUE,
  emission_workflow_id  UUID,
  issuer_did            TEXT        NOT NULL,
  title                 TEXT        NOT NULL,
  description           TEXT,
  asset_type            TEXT        NOT NULL
                        CHECK (asset_type IN ('REAL_ESTATE','INFRASTRUCTURE','EMISSION_RIGHT','EQUIPMENT','FUND_UNIT','OTHER')),
  asset_reference       TEXT,
  asset_location        TEXT,
  nominal_value_micros  TEXT        NOT NULL,
  total_supply          BIGINT      NOT NULL,
  available_supply      BIGINT      NOT NULL,
  price_per_unit_micros TEXT        NOT NULL,
  currency              TEXT        NOT NULL DEFAULT 'NCN',
  kyc_level_required    SMALLINT    NOT NULL DEFAULT 2,
  cmf_registration_number TEXT,
  iiot_asset_did        TEXT,
  images                JSONB       NOT NULL DEFAULT '[]',
  documents             JSONB       NOT NULL DEFAULT '[]',
  status                TEXT        NOT NULL DEFAULT 'ACTIVE'
                        CHECK (status IN ('ACTIVE','SOLD_OUT','PAUSED','EXPIRED','DELISTED')),
  listed_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at            TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS marketplace.secondary_offers (
  id                    UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id            UUID        NOT NULL REFERENCES marketplace.listings(id),
  seller_did            TEXT        NOT NULL,
  units_offered         BIGINT      NOT NULL CHECK (units_offered > 0),
  price_per_unit_micros TEXT        NOT NULL,
  status                TEXT        NOT NULL DEFAULT 'OPEN'
                        CHECK (status IN ('OPEN','FILLED','CANCELLED','EXPIRED')),
  expires_at            TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS marketplace.transactions (
  id                          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id                  UUID        REFERENCES marketplace.listings(id),
  offer_id                    UUID        REFERENCES marketplace.secondary_offers(id),
  type                        TEXT        NOT NULL CHECK (type IN ('PRIMARY','SECONDARY')),
  buyer_did                   TEXT        NOT NULL,
  seller_did                  TEXT,
  units                       BIGINT      NOT NULL,
  gross_amount_micros         TEXT        NOT NULL,
  lynxnode_commission_micros  TEXT        NOT NULL,
  escrow_commission_micros    TEXT        NOT NULL,
  net_amount_micros           TEXT        NOT NULL,
  neuropay_payment_id         TEXT,
  smartlab_contract_id        TEXT,
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS marketplace_listings_type_idx    ON marketplace.listings (asset_type);
CREATE INDEX IF NOT EXISTS marketplace_listings_status_idx  ON marketplace.listings (status);
CREATE INDEX IF NOT EXISTS marketplace_listings_issuer_idx  ON marketplace.listings (issuer_did);
CREATE INDEX IF NOT EXISTS marketplace_listings_date_idx    ON marketplace.listings (listed_at DESC);
CREATE INDEX IF NOT EXISTS marketplace_offers_listing_idx   ON marketplace.secondary_offers (listing_id);
CREATE INDEX IF NOT EXISTS marketplace_offers_status_idx    ON marketplace.secondary_offers (status);
CREATE INDEX IF NOT EXISTS marketplace_tx_buyer_idx         ON marketplace.transactions (buyer_did);
CREATE INDEX IF NOT EXISTS marketplace_tx_listing_idx       ON marketplace.transactions (listing_id);
CREATE INDEX IF NOT EXISTS marketplace_tx_date_idx          ON marketplace.transactions (created_at DESC);

-- ── Seed data — 3 sample listings ────────────────────────────────────────────
INSERT INTO marketplace.listings
  (token_id, issuer_did, title, description, asset_type, asset_reference, asset_location,
   nominal_value_micros, total_supply, available_supply, price_per_unit_micros,
   kyc_level_required, cmf_registration_number, status)
VALUES
  ('NTK-RE-001', 'did:neuron:cl:issuer-001',
   'Edificio Comercial Las Condes',
   'Edificio de oficinas clase A en Las Condes, 5.200 m² de superficie, con certificación LEED Gold y 98% de ocupación. Arrendatarios de largo plazo incluyen firmas financieras y tecnológicas.',
   'REAL_ESTATE', 'ROL-7660021-0', 'Las Condes, Santiago, Chile',
   '1000000000000', 10000, 8500, '100000000',
   2, 'CMF-2026-001', 'ACTIVE'),

  ('NTK-INF-001', 'did:neuron:cl:issuer-002',
   'Planta Solar Atacama I',
   'Planta fotovoltaica de 50 MW en la Región de Antofagasta. Contrato PPA de 15 años con distribuidora nacional. Capacidad de generación anual: 120 GWh. Certificada por DNV.',
   'INFRASTRUCTURE', 'DGA-SOL-2024-0342', 'Antofagasta, Chile',
   '5000000000000', 50000, 50000, '100000000',
   2, 'CMF-2026-002', 'ACTIVE'),

  ('NTK-ER-001', 'did:neuron:cl:issuer-003',
   'Bonos de Carbono Patagonia',
   'Créditos de carbono certificados VCS/Gold Standard de proyectos de conservación forestal en la Región de Aysén. 10.000 tCO₂e verificadas. Registro en Gold Standard Registry.',
   'EMISSION_RIGHT', 'SEREMI-MMA-2024-0891', 'Aysén, Chile',
   '500000000000', 10000, 10000, '50000000',
   1, 'CMF-2026-003', 'ACTIVE')
ON CONFLICT (token_id) DO NOTHING;
