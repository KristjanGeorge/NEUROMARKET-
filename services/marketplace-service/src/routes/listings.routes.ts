import type { FastifyInstance } from 'fastify';
import { pool } from '../index.js';
import { getListings, getListingById, createListing } from '../services/listings.service.js';

export async function listingsRoutes(app: FastifyInstance) {
  app.get('/listings', async (req, reply) => {
    const { assetType, status, search, limit, offset } = req.query as Record<string, string>;
    const rows = await getListings(pool, {
      assetType,
      status: status ?? 'ACTIVE',
      search,
      limit: limit ? parseInt(limit) : 50,
      offset: offset ? parseInt(offset) : 0,
    });
    return { listings: rows, count: rows.length };
  });

  app.get('/listings/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const listing = await getListingById(pool, id);
    if (!listing) return reply.code(404).send({ error: 'Listing not found' });
    return listing;
  });

  app.post('/listings', async (req, reply) => {
    const body = req.body as Record<string, unknown>;
    const listing = await createListing(pool, body);
    return reply.code(201).send(listing);
  });
}
