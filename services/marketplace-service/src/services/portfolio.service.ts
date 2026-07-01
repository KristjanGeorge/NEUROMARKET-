import type { Pool } from 'pg';

export async function getPortfolio(pool: Pool, did: string) {
  const txResult = await pool.query(
    `SELECT t.*, ml.title, ml.asset_type, ml.token_id
     FROM marketplace.transactions t
     LEFT JOIN marketplace.listings ml ON ml.id = t.listing_id
     WHERE t.buyer_did = $1
     ORDER BY t.created_at DESC
     LIMIT 100`,
    [did],
  );

  const holdingsResult = await pool.query(
    `SELECT ml.id, ml.token_id, ml.title, ml.asset_type, ml.price_per_unit_micros,
            SUM(t.units) AS units_held,
            SUM(t.gross_amount_micros::NUMERIC) AS total_invested_micros
     FROM marketplace.transactions t
     JOIN marketplace.listings ml ON ml.id = t.listing_id
     WHERE t.buyer_did = $1
     GROUP BY ml.id, ml.token_id, ml.title, ml.asset_type, ml.price_per_unit_micros`,
    [did],
  );

  return {
    did,
    holdings: holdingsResult.rows,
    transactions: txResult.rows,
  };
}
