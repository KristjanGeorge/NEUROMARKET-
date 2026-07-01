import type { Pool } from 'pg';
import axios from 'axios';
import { config } from '../config.js';

export async function submitEmission(pool: Pool, data: Record<string, unknown>) {
  const res = await axios.post(`${config.smartlabServiceUrl}/v1/token/emit`, {
    issuerDid: data.issuerDid,
    assetType: data.assetType,
    assetReference: data.assetReference,
    assetLocation: data.assetLocation,
    friendlyName: data.title,
    nominalValueMicros: data.nominalValueMicros,
    maxSupply: data.maxSupply,
    currency: 'NCN',
  });

  return {
    workflowId: res.data.workflowId,
    step: res.data.step,
    message: 'Emission workflow initiated. Proceed to KYC verification.',
  };
}
