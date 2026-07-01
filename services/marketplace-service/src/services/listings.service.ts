import type { Pool } from 'pg';

interface ListingFilters {
  assetType?: string;
  status?: string;
  search?: string;
  limit: number;
  offset: number;
}

export async function getListings(pool: Pool, filters: ListingFilters) {
  const conditions: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (filters.status) {
    conditions.push(`status = $${idx++}`);
    params.push(filters.status);
  }
  if (filters.assetType) {
    conditions.push(`asset_type = $${idx++}`);
    params.push(filters.assetType);
  }
  if (filters.search) {
    conditions.push(`(title ILIKE $${idx} OR description ILIKE $${idx})`);
    params.push(`%${filters.search}%`);
    idx++;
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  params.push(filters.limit, filters.offset);

  const result = await pool.query(
    `SELECT * FROM marketplace.listings ${where} ORDER BY listed_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
    params,
  );
  return result.rows;
}

export async function getListingById(pool: Pool, id: string) {
  const result = await pool.query(
    'SELECT * FROM marketplace.listings WHERE id = $1 OR token_id = $1',
    [id],
  );
  return result.rows[0] ?? null;
}

export async function createListing(pool: Pool, data: Record<string, unknown>) {
  const result = await pool.query(
    `INSERT INTO marketplace.listings
      (token_id, emission_workflow_id, issuer_did, title, description, asset_type,
       asset_reference, asset_location, nominal_value_micros, total_supply, available_supply,
       price_per_unit_micros, kyc_level_required, cmf_registration_number, iiot_asset_did, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'ACTIVE')
     RETURNING *`,
    [
      data.tokenId, data.emissionWorkflowId ?? null, data.issuerDid, data.title,
      data.description ?? null, data.assetType, data.assetReference ?? null,
      data.assetLocation ?? null, data.nominalValueMicros, data.totalSupply,
      data.totalSupply, data.pricePerUnitMicros,
      data.kycLevelRequired ?? 2, data.cmfRegistrationNumber ?? null, data.iiotAssetDid ?? null,
    ],
  );
  return result.rows[0];
}

export async function decrementAvailableSupply(pool: Pool, listingId: string, units: number) {
  await pool.query(
    `UPDATE marketplace.listings SET available_supply = available_supply - $1,
     status = CASE WHEN available_supply - $1 <= 0 THEN 'SOLD_OUT' ELSE status END,
     updated_at = NOW() WHERE id = $2`,
    [units, listingId],
  );
}
