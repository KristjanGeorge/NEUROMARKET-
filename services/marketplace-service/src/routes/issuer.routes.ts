import type { FastifyInstance } from 'fastify';
import { pool } from '../index.js';
import { submitEmission } from '../services/issuer.service.js';

export async function issuerRoutes(app: FastifyInstance) {
  app.post('/issuer/submit', async (req, reply) => {
    let issuerDid: string;
    try {
      const decoded = await req.jwtVerify() as { did: string };
      issuerDid = decoded.did;
    } catch {
      return reply.code(401).send({ error: 'Unauthorized' });
    }

    const body = req.body as Record<string, unknown>;
    const result = await submitEmission(pool, { issuerDid, ...body });
    return reply.code(201).send(result);
  });
}
