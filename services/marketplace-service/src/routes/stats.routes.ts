import type { FastifyInstance } from 'fastify';
import { pool } from '../index.js';
import { getMarketStats } from '../services/stats.service.js';

export async function statsRoutes(app: FastifyInstance) {
  app.get('/stats', async () => {
    return getMarketStats(pool);
  });
}
