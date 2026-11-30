import type { ServiceId } from '../types/freshdrop.ts';

export const ASSET_IMAGES = {
  hero: '/src/assets/images/hero_freshdrop_laundry_1796017919301.jpg',
  pickup: '/src/assets/images/tirupati_pickup_delivery_1796017920102.jpg',
  services: {
    ironing: '/src/assets/images/service_steam_ironing_1796017919850.jpg',
    wash_fold: '/src/assets/images/service_wash_fold_1796017919514.jpg',
    dry_clean: '/src/assets/images/service_dry_cleaning_1796017919222.jpg',
    premium: '/src/assets/images/service_premium_saree_1796017919949.jpg',
    wash_iron: '',
  } as Record<ServiceId, string>,
};
