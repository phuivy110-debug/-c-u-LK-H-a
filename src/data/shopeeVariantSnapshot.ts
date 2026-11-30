export interface ShopeeVariantTier {
  n: string;
  o: string[];
}

export interface ShopeeVariantSnapshot {
  i: string;
  v: ShopeeVariantTier[];
  u: number[][];
}

/**
 * Public-safe fallback. Account-specific Shopee snapshots are kept out of
 * the public repository and can be supplied through the private runtime path.
 */
export const SHOPEE_VARIANT_SNAPSHOT: ShopeeVariantSnapshot[] = [];
