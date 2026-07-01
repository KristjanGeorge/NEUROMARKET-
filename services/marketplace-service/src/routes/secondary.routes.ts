import type { FastifyInstance } from 'fastify';
import { pool } from '../index.js';
import { getSecondaryOffers, createOffer, executeSecondaryBuy } from '../services/secondary.service.js';

export async function secondaryRoutes(app: FastifyInstance) {
  app.get('/secondary/:listingId', async (req, reply) => {
    const { listingId } = req.params as { listingId: string };
    const offers = await getSecondaryOffers(pool, listingId);
    return { offers };
  });

  app.post('/secondary/offer', async (req, reply) => {
    let sellerDid: string;
    try {
      const decoded = await req.jwtVerify() as { did: string };
      sellerDid = decoded.did;
    } catch {
      return reply.code(401).send({ error: 'Unauthorized' });
    }

    const { listingId, unitsOffered, pricePerUnitMicros, expiresAt } =
      req.body as { listingId: string; unitsOffered: number; pricePerUnitMicros: string; expiresAt?: string };

    const offer = await createOffer(pool, { sellerDid, listingId, unitsOffered, pricePerUnitMicros, expiresAt });
    return reply.code(201).send(offer);
  });

  app.post('/secondary/buy', async (req, reply) => {
    let buyerDid: string;
    try {
      const decoded = await req.jwtVerify() as { did: string };
      buyerDid = decoded.did;
    } catch {
      return reply.code(401).send({ error: 'Unauthorized' });
    }

    const { offerId, units } = req.body as { offerId: string; units: number };
    const result = await executeSecondaryBuy(pool, { buyerDid, offerId, units });
    return reply.code(201).send(result);
  });
}
