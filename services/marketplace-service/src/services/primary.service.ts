import type { Pool } from 'pg';
import axios from 'axios';
import { config } from '../config.js';
import { getListingById, decrementAvailableSupply } from './listings.service.js';

interface PrimaryBuyInput {
  buyerDid: string;
  listingId: string;
  units: number;
}

export async function executePrimaryBuy(pool: Pool, input: PrimaryBuyInput) {
  const listing = await getListingById(pool, input.listingId);
  if (!listing) throw Object.assign(new Error('Listing not found'), { httpStatus: 404 });
  if (listing.status !== 'ACTIVE') throw Object.assign(new Error('Listing not active'), { httpStatus: 409 });
  if (BigInt(listing.available_supply) < BigInt(input.units)) {
    throw Object.assign(new Error('Insufficient supply'), { httpStatus: 409 });
  }

  const grossMicros = BigInt(listing.price_per_unit_micros) * BigInt(input.units);

  const smartlabRes = await axios.post(`${config.smartlabServiceUrl}/v1/marketplace/primary/purchase`, {
    buyerDid: input.buyerDid,
    issuerDid: listing.issuer_did,
    listingId: listing.id,
    tokenId: listing.token_id,
    units: input.units,
    grossAmountMicros: grossMicros.toString(),
  });

  const { contractId, neuropayPaymentId, commission } = smartlabRes.data;

  await decrementAvailableSupply(pool, listing.id, input.units);

  const txResult = await pool.query(
    `INSERT INTO marketplace.transactions
      (listing_id, type, buyer_did, seller_did, units, gross_amount_micros,
       lynxnode_commission_micros, escrow_commission_micros, net_amount_micros,
       neuropay_payment_id, smartlab_contract_id)
     VALUES ($1,'PRIMARY',$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
    [
      listing.id, input.buyerDid, listing.issuer_did, input.units,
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
    listing: { id: listing.id, tokenId: listing.token_id, title: listing.title },
  };
}
