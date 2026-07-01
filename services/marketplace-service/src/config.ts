import { z } from 'zod';

const configSchema = z.object({
  port: z.coerce.number().int().min(1).max(65535).default(3003),
  databaseUrl: z.string().url(),
  smartlabServiceUrl: z.string().url().default('http://smartlab-service:5000'),
  neuropayServiceUrl: z.string().url().default('http://neuropay-service:4000'),
  neuroIdServiceUrl: z.string().url().default('http://neuro-id-service:6000'),
  neurocoinServiceUrl: z.string().url().default('http://neurocoin-service:3001'),
  jwtSecret: z.string().min(32),
});

const parsed = configSchema.safeParse({
  port: process.env.PORT,
  databaseUrl: process.env.DATABASE_URL,
  smartlabServiceUrl: process.env.SMARTLAB_SERVICE_URL,
  neuropayServiceUrl: process.env.NEUROPAY_SERVICE_URL,
  neuroIdServiceUrl: process.env.NEURO_ID_SERVICE_URL,
  neurocoinServiceUrl: process.env.NEUROCOIN_SERVICE_URL,
  jwtSecret: process.env.JWT_SECRET,
});

if (!parsed.success) {
  console.error('Invalid configuration:', parsed.error.flatten());
  process.exit(1);
}

export const config = parsed.data;
