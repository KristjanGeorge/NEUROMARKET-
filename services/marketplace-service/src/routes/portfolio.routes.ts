import type { FastifyInstance } from 'fastify';
import { pool } from '../index.js';
import { getPortfolio } from '../services/portfolio.service.js';

export async function portfolioRoutes(app: FastifyInstance) {
  app.get('/portfolio/:did', async (req, reply) => {
    const { did } = req.params as { did: string };
    const portfolio = await getPortfolio(pool, did);
    return portfolio;
  });
}
