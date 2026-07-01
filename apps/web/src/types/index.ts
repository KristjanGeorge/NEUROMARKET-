export type AssetType = 'REAL_ESTATE' | 'INFRASTRUCTURE' | 'EMISSION_RIGHT' | 'EQUIPMENT' | 'FUND_UNIT' | 'OTHER';
export type ListingStatus = 'ACTIVE' | 'SOLD_OUT' | 'PAUSED' | 'EXPIRED' | 'DELISTED';
export type OfferStatus = 'OPEN' | 'FILLED' | 'CANCELLED' | 'EXPIRED';

export interface TokenListing {
  id: string;
  token_id: string;
  emission_workflow_id?: string;
  issuer_did: string;
  title: string;
  description?: string;
  asset_type: AssetType;
  asset_reference?: string;
  asset_location?: string;
  nominal_value_micros: string;
  total_supply: number;
  available_supply: number;
  price_per_unit_micros: string;
  currency: string;
  kyc_level_required: 1 | 2 | 3;
  cmf_registration_number?: string;
  iiot_asset_did?: string;
  images: string[];
  documents: Array<{ name: string; url: string }>;
  status: ListingStatus;
  listed_at: string;
  expires_at?: string;
}

export interface SecondaryOffer {
  id: string;
  listing_id: string;
  seller_did: string;
  units_offered: number;
  price_per_unit_micros: string;
  status: OfferStatus;
  expires_at?: string;
  created_at: string;
}

export interface MarketStats {
  totalListings: number;
  activeListings: number;
  totalVolumeMicros: string;
  totalTransactions: number;
  uniqueInvestors: number;
}

export interface UserPortfolio {
  did: string;
  holdings: Array<{
    id: string;
    token_id: string;
    title: string;
    asset_type: AssetType;
    price_per_unit_micros: string;
    units_held: string;
    total_invested_micros: string;
  }>;
  transactions: Array<{
    id: string;
    listing_id: string;
    type: 'PRIMARY' | 'SECONDARY';
    buyer_did: string;
    seller_did?: string;
    units: number;
    gross_amount_micros: string;
    lynxnode_commission_micros: string;
    escrow_commission_micros: string;
    net_amount_micros: string;
    neuropay_payment_id?: string;
    smartlab_contract_id?: string;
    created_at: string;
    title?: string;
    asset_type?: AssetType;
    token_id?: string;
  }>;
}

export interface CommissionBreakdown {
  grossMicros: string;
  lynxnodeMicros: string;
  escrowMicros: string;
  totalCommissionMicros: string;
  netMicros: string;
}
