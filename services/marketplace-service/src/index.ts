import Fastify from 'fastify';
import helmet from '@fastify/helmet';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import jwt from '@fastify/jwt';
import { Pool } from 'pg';
import { config } from './config.js';
import { listingsRoutes } from './routes/listings.routes.js';
import { primaryRoutes } from './routes/primary.routes.js';
import { secondaryRoutes } from './routes/secondary.routes.js';
import { issuerRoutes } from './routes/issuer.routes.js';
import { portfolioRoutes } from './routes/portfolio.routes.js';
import { statsRoutes } from './routes/stats.routes.js';

const app = Fastify({ logger: true });

export const pool = new Pool({ connectionString: config.databaseUrl });

async function start() {
  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(cors, { origin: true });
  await app.register(rateLimit, { max: 300, timeWindow: '1 minute' });
  await app.register(jwt, { secret: config.jwtSecret });

  app.get('/health', async () => ({
    status: 'ok',
    service: 'marketplace-service',
    version: '1.0.0',
  }));

  await app.register(listingsRoutes, { prefix: '/v1' });
  await app.register(primaryRoutes, { prefix: '/v1' });
  await app.register(secondaryRoutes, { prefix: '/v1' });
  await app.register(issuerRoutes, { prefix: '/v1' });
  await app.register(portfolioRoutes, { prefix: '/v1' });
  await app.register(statsRoutes, { prefix: '/v1' });

  await app.listen({ port: config.port, host: '0.0.0.0' });
  app.log.info(`marketplace-service listening on port ${config.port}`);
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
