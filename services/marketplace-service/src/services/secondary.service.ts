import type { Pool } from 'pg';
import axios from 'axios';
import { config } from '../config.js';

export async function getSecondaryOffers(pool: Pool, listingId: string) {
  const result = await pool.query(
    `SELECT * FROM marketplace.secondary_offers
     WHERE listing_id = $1 AND status = 'OPEN'
     ORDER BY price_per_unit_micros::NUMERIC ASC`,
    [listingId],
  );
  return result.rows;
}

export async function createOffer(
  pool: Pool,
  input: { sellerDid: string; listingId: string; unitsOffered: number; pricePerUnitMicros: string; expiresAt?: string },
) {
  const result = await pool.query(
    `INSERT INTO marketplace.secondary_offers
      (listing_id, seller_did, units_offered, price_per_unit_micros, expires_at)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [input.listingId, input.sellerDid, input.unitsOffered, input.pricePerUnitMicros, input.expiresAt ?? null],
  );
  return result.rows[0];
}

export async function executeSecondaryBuy(
  pool: Pool,
  input: { buyerDid: string; offerId: string; units: number },
) {
  const offerResult = await pool.query(
    `SELECT so.*, ml.issuer_did, ml.token_id, ml.title
     FROM marketplace.secondary_offers so
     JOIN marketplace.listings ml ON ml.id = so.listing_id
     WHERE so.id = $1 AND so.status = 'OPEN'`,
    [input.offerId],
  );
  const offer = offerResult.rows[0];
  if (!offer) throw Object.assign(new Error('Offer not found or closed'), { httpStatus: 404 });
  if (BigInt(offer.units_offered) < BigInt(input.units)) {
    throw Object.assign(new Error('Insufficient units in offer'), { httpStatus: 409 });
  }

  const grossMicros = BigInt(offer.price_per_unit_micros) * BigInt(input.units);

  const smartlabRes = await axios.post(`${config.smartlabServiceUrl}/v1/marketplace/secondary/trade`, {
    buyerDid: input.buyerDid,
    sellerDid: offer.seller_did,
    listingId: offer.listing_id,
    offerId: input.offerId,
    units: input.units,
    grossAmountMicros: grossMicros.toString(),
  });

  const { contractId, neuropayPaymentId, commission } = smartlabRes.data;

  const remaining = BigInt(offer.units_offered) - BigInt(input.units);
  await pool.query(
    `UPDATE marketplace.secondary_offers
     SET units_offered = $1, status = CASE WHEN $1 = 0 THEN 'FILLED' ELSE status END
     WHERE id = $2`,
    [remaining.toString(), input.offerId],
  );

  const txResult = await pool.query(
    `INSERT INTO marketplace.transactions
      (listing_id, offer_id, type, buyer_did, seller_did, units,
       gross_amount_micros, lynxnode_commission_micros, escrow_commission_micros,
       net_amount_micros, neuropay_payment_id, smartlab_contract_id)
     VALUES ($1,$2,'SECONDARY',$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
    [
      offer.listing_id, input.offerId, input.buyerDid, offer.seller_did, input.units,
      grossMicros.toString(),
      commission?.lynxnodeMicros ?? '0', commission?.escrowMicros ?? '0',
      commission?.netMicros ?? grossMicros.toString(),
      neuropayPaymentId ?? null, contractId ?? null,
    ],
  );

  return {
    transactionId: txResult.rows[0].id,
    contractId,
    neuropayPaymentId,
    grossAmountMicros: grossMicros.toString(),
    commission,
  };
}
