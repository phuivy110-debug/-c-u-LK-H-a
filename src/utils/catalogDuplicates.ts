import type { Product } from '../types';

const CHEAP_MG_SLUG = 'lk-hoa-bo-2-san-pham-can-cheap-va-may-daiwa-mg-bo-2-can-chuyen-cau-lure';
const CHEAP_MG_AFFILIATE_URL = 'https://s.shopee.vn/60SbEIXsrC';

export function removeDuplicateCheapMgCombo(products: Product[]): Product[] {
  let keptCombo = false;
  return products.filter((product) => {
    const isSameListing = product.shopeeUrl === CHEAP_MG_AFFILIATE_URL
      && product.slug.replace(/-\d+$/, '') === CHEAP_MG_SLUG;
    if (!isSameListing) return true;
    if (keptCombo) return false;
    keptCombo = true;
    return true;
  });
}
