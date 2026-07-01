# NEUROMARKET

**Token Marketplace — NEUROTOKEN Platform**

IEEE P1451.99-compliant marketplace for Real World Asset (RWA) tokens. Lists all tokens that have completed the SmartLab 7-step emission workflow. Built as a pnpm monorepo: Next.js 14 web app + Fastify 4 backend.

---

## 1. Introduction

NEUROMARKET is the public marketplace interface for the NEUROTOKEN platform. It allows investors to discover, purchase, and trade tokens backed by verified real-world assets (real estate, infrastructure, carbon credits, equipment). All transactions route through SmartLab (KYC/AML compliance + XML smart contracts) and NEUROPAY (1.4% commission: 0.9% LynxNode Trust + 0.5% Escrow Bank).

## 2. Architecture

```
Browser (port 3010)
    │  HTTPS
    ▼
marketplace-web (Next.js 14, port 3010)
    │  fetch
    ▼
marketplace-service (Fastify 4, port 3003)
    ├──► SmartLab:5000   (primary/secondary purchase, KYC assert)
    ├──► NEUROPAY:4000   (payment execution)
    ├──► NEURO-ID:6000   (identity, wallet balance)
    └──► PostgreSQL:5432  (marketplace schema)
```

## 3. Functional Requirements

| ID | Requirement |
|----|-------------|
| RF-01 | List all ACTIVE token listings with asset type, price, supply, KYC level |
| RF-02 | Filter listings by asset type and full-text search |
| RF-03 | Token detail page with IIoT status, secondary order book, CMF registration |
| RF-04 | Primary market purchase via SmartLab (requires KYC level 2) |
| RF-05 | Secondary market: create sell offer, buy from offer (requires KYC level 1) |
| RF-06 | Issuer submission: 3-step form → SmartLab emission workflow |
| RF-07 | Portfolio: holdings aggregation + transaction history per DID |
| RF-08 | Authentication: email+password (NEURO-ID) or QR scan (NEURO-ID app) |
| RF-09 | Commission breakdown shown on every purchase: 0.9% + 0.5% = 1.4% |

## 4. Services

### marketplace-service (port 3003)

| Route | Method | Description |
|-------|--------|-------------|
| `/health` | GET | Health check |
| `/v1/listings` | GET | All listings (`?assetType=`, `?search=`, `?status=`) |
| `/v1/listings/:id` | GET | Single listing by id or token_id |
| `/v1/listings` | POST | Create listing (issuer) |
| `/v1/primary/buy` | POST | Buy from primary market (JWT auth) |
| `/v1/secondary/:listingId` | GET | Open sell offers for a listing |
| `/v1/secondary/offer` | POST | Create sell offer (JWT auth) |
| `/v1/secondary/buy` | POST | Buy from secondary offer (JWT auth) |
| `/v1/issuer/submit` | POST | Submit RWA for tokenization → SmartLab |
| `/v1/portfolio/:did` | GET | Holdings + transactions for a DID |
| `/v1/stats` | GET | Market statistics |

### marketplace-web (port 3010)

| Path | Page |
|------|------|
| `/` | Home: hero + stats + featured tokens |
| `/tokens` | All listings with filters |
| `/tokens/:id` | Token detail + buy panel + IIoT + order book |
| `/market/primary` | Primary market listings |
| `/market/secondary` | All secondary offers table |
| `/issuer/submit` | 3-step issuer submission form |
| `/portfolio` | User portfolio + transactions |
| `/auth` | Login (email or QR) |

## 5. Database Schema

Schema: `marketplace` in `neuron_platform`

Tables:
- `listings` — token listings with supply, price, KYC level, status
- `secondary_offers` — P2P sell offers referencing listings
- `transactions` — all purchases with BigInt commission breakdown

Run `infra/postgres/001_marketplace.sql` to initialize.

## 6. Commission Model

All transactions apply the NEUROTOKEN 1.4% commission via NEUROPAY:

| Recipient | Rate | Basis Points |
|-----------|------|-------------|
| LynxNode Trust | 0.9% | 90 bps |
| Escrow Bank | 0.5% | 50 bps |
| **Total** | **1.4%** | **140 bps** |
| Net to seller | 98.6% | — |

Arithmetic: `cL = floor(G × 90 / 10000)`, `cE = floor(G × 50 / 10000)`, `net = G - cL - cE`. Invariant: `net + cL + cE === G`.

## 7. Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Start marketplace-service (dev)
pnpm --filter marketplace-service dev

# 3. Start web (dev)
pnpm --filter neuromarket-web dev

# 4. Docker (requires neuron-net network from neurotoken-platform)
docker compose up -d --build
```

**Required env vars for marketplace-service:**
```
DATABASE_URL=postgresql://neuron:neuron_dev_secret@localhost:5432/neuron_platform
JWT_SECRET=<min 32 chars>
SMARTLAB_SERVICE_URL=http://localhost:5000
NEUROPAY_SERVICE_URL=http://localhost:4000
NEURO_ID_SERVICE_URL=http://localhost:6000
```

## 8. Repository

Part of the NEUROTOKEN ecosystem:
- **SmartLab**: https://github.com/KristjanGeorge/NEURO_CONTRACT
- **NEUROPAY**: https://github.com/KristjanGeorge/NEUROPAY
- **NEURO-ID**: https://github.com/KristjanGeorge/NEURO-ID
- **Platform monorepo**: https://github.com/KristjanGeorge/neurotoken-platform

## 9. License

MIT — LynxNode Trust, Santiago, Chile, 2026
