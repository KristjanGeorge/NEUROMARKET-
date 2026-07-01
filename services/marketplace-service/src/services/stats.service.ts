import type { Pool } from 'pg';

export async function getMarketStats(pool: Pool) {
  const [listingsResult, volumeResult, investorsResult] = await Promise.all([
    pool.query(`SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE status = 'ACTIVE') AS active FROM marketplace.listings`),
    pool.query(`SELECT COALESCE(SUM(gross_amount_micros::NUMERIC), 0) AS total_volume_micros, COUNT(*) AS total_transactions FROM marketplace.transactions`),
    pool.query(`SELECT COUNT(DISTINCT buyer_did) AS unique_investors FROM marketplace.transactions`),
  ]);

  return {
    totalListings: parseInt(listingsResult.rows[0].total),
    activeListings: parseInt(listingsResult.rows[0].active),
    totalVolumeMicros: listingsResult.rows[0].total_volume_micros ?? '0',
    totalTransactions: parseInt(volumeResult.rows[0].total_transactions),
    uniqueInvestors: parseInt(investorsResult.rows[0].unique_investors),
  };
}
