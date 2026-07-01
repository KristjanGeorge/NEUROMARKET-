import type { FastifyInstance } from 'fastify';
import { pool } from '../index.js';
import { executePrimaryBuy } from '../services/primary.service.js';

export async function primaryRoutes(app: FastifyInstance) {
  app.post('/primary/buy', async (req, reply) => {
    let buyerDid: string;
    try {
      const decoded = await req.jwtVerify() as { did: string };
      buyerDid = decoded.did;
    } catch {
      return reply.code(401).send({ error: 'Unauthorized' });
    }

    const { listingId, units } = req.body as { listingId: string; units: number };
    if (!listingId || !units || units < 1) {
      return reply.code(400).send({ error: 'listingId and units required' });
    }

    const result = await executePrimaryBuy(pool, { buyerDid, listingId, units });
    return reply.code(201).send(result);
  });
}
