// Subway Surfers–Style Premium Shop Catalog & Firebase Cloud State

import { BikeId } from './config';

export type BikeSkinId =
  | 'default'
  | 'red-fire'
  | 'blue-neon'
  | 'green-army'
  | 'pink-barbie'
  | 'black-panther'
  | 'golden-king'
  | 'pakistan-flag';

export interface ShopBikeItem {
  bikeId: BikeId;
  title: string;
  tagline: string;
  price: number;
  speedPct: number; // 0..100 for Speed Bar
  controlPct: number;
  badge?: string;
  accentGradient: string;
  freeViaDay7?: boolean;
  hasFireEffect?: boolean;
}

export const SHOP_BIKES: ShopBikeItem[] = [
  {
    bikeId: 'fzn-turbo',
    title: 'FZN TURBO',
    tagline: 'Blue Scooty · Free Starting Bike',
    price: 0,
    speedPct: 22,
    controlPct: 35,
    badge: 'FREE',
    accentGradient: 'from-blue-500 to-indigo-600',
  },
  {
    bikeId: 'v900-cx',
    title: 'V900 CX',
    tagline: 'Class F Street · Level 5',
    price: 5000,
    speedPct: 44,
    controlPct: 52,
    badge: 'CLASS F',
    accentGradient: 'from-red-500 to-rose-600',
  },
  {
    bikeId: 'ky-400t',
    title: 'KY 400T',
    tagline: 'Class F Sport-Tourer · Level 8',
    price: 7000,
    speedPct: 58,
    controlPct: 64,
    badge: 'POPULAR',
    accentGradient: 'from-orange-500 to-amber-600',
  },
  {
    bikeId: 'aura',
    title: 'AURA (Class S)',
    tagline: 'Red + Black Superbike · Fastest Bike',
    price: 2000000,
    speedPct: 97,
    controlPct: 94,
    badge: 'CLASS S',
    accentGradient: 'from-red-600 via-orange-500 to-amber-500',
    hasFireEffect: true,
  },
  {
    bikeId: 'toma',
    title: 'TOMA (Class A)',
    tagline: 'Titanium Hyper-Bike · 300+ Stats',
    price: 1500000,
    speedPct: 95,
    controlPct: 94,
    badge: 'CLASS A',
    accentGradient: 'from-slate-400 via-amber-400 to-slate-700',
    hasFireEffect: true,
  },
];

export interface BikeSkinSpec {
  id: BikeSkinId;
  name: string;
  subtitle: string;
  price: number;
  primaryColor: string;
  secondaryColor: string;
  stripeColor: string;
  jacketColor: string;
  glowColor?: string;
  badge?: string;
  cardGradient: string;
}

export const BIKE_SKINS: BikeSkinSpec[] = [
  {
    id: 'red-fire',
    name: 'Red Fire Skin',
    subtitle: 'Fiery Racing Look',
    price: 500,
    primaryColor: '#EF4444',
    secondaryColor: '#991B1B',
    stripeColor: '#F97316',
    jacketColor: '#B91C1C',
    glowColor: 'rgba(249, 115, 22, 0.55)',
    badge: 'HOT',
    cardGradient: 'from-red-600/90 to-orange-600/90',
  },
  {
    id: 'blue-neon',
    name: 'Blue Neon Skin',
    subtitle: 'Glows in the dark!',
    price: 800,
    primaryColor: '#0284C7',
    secondaryColor: '#0C4A6E',
    stripeColor: '#38BDF8',
    jacketColor: '#0369A1',
    glowColor: 'rgba(56, 189, 248, 0.72)',
    badge: 'NEON',
    cardGradient: 'from-sky-500/90 to-blue-700/90',
  },
  {
    id: 'green-army',
    name: 'Green Army Skin',
    subtitle: 'Army Commando Style',
    price: 1000,
    primaryColor: '#3F6212',
    secondaryColor: '#1A2E05',
    stripeColor: '#A3E635',
    jacketColor: '#365314',
    badge: 'TACTICAL',
    cardGradient: 'from-lime-700/90 to-emerald-900/90',
  },
  {
    id: 'pink-barbie',
    name: 'Pink Barbie Skin',
    subtitle: 'Stylish Pink Shine',
    price: 1200,
    primaryColor: '#EC4899',
    secondaryColor: '#9D174D',
    stripeColor: '#FBCFE8',
    jacketColor: '#DB2777',
    glowColor: 'rgba(244, 114, 182, 0.5)',
    badge: 'STYLE',
    cardGradient: 'from-pink-500/90 to-fuchsia-600/90',
  },
  {
    id: 'black-panther',
    name: 'Black Panther Skin',
    subtitle: 'Stealth Shadow Rider',
    price: 1500,
    primaryColor: '#0F172A',
    secondaryColor: '#020617',
    stripeColor: '#A855F7',
    jacketColor: '#1E1B4B',
    glowColor: 'rgba(168, 85, 247, 0.5)',
    badge: 'STEALTH',
    cardGradient: 'from-slate-800/95 to-purple-950/95',
  },
  {
    id: 'pakistan-flag',
    name: 'Pakistan Flag Skin',
    subtitle: 'Green + White · Pride of Pakistan',
    price: 2000,
    primaryColor: '#15803D',
    secondaryColor: '#052E16',
    stripeColor: '#FFFFFF',
    jacketColor: '#16A34A',
    glowColor: 'rgba(34, 197, 94, 0.55)',
    badge: 'PK 🇵🇰',
    cardGradient: 'from-emerald-600/90 via-green-700/90 to-emerald-900/90',
  },
  {
    id: 'golden-king',
    name: 'Golden King Skin',
    subtitle: 'VIP Look · 24K Gold Glow',
    price: 3000,
    primaryColor: '#FACC15',
    secondaryColor: '#A16207',
    stripeColor: '#FEF9C3',
    jacketColor: '#CA8A04',
    glowColor: 'rgba(250, 204, 21, 0.72)',
    badge: 'VIP',
    cardGradient: 'from-amber-400/90 via-yellow-500/90 to-amber-700/90',
  },
];

export function getSkinSpec(skinId: BikeSkinId): BikeSkinSpec | null {
  if (skinId === 'default') return null;
  return BIKE_SKINS.find((s) => s.id === skinId) ?? null;
}

export type PowerUpShopId =
  | 'shield_1'
  | 'shield_5'
  | 'nitro_1'
  | 'magnet_1'
  | 'petrol_1'
  | 'extra_heart';

export interface PowerUpShopItem {
  id: PowerUpShopId;
  name: string;
  subtitle: string;
  price: number;
  inventoryKey: 'shield' | 'nitro' | 'magnet' | 'petrolFull' | 'extraHeart';
  grantAmount: number;
  badge?: string;
  accentClass: string;
}

export const POWERUP_SHOP_ITEMS: PowerUpShopItem[] = [
  {
    id: 'shield_1',
    name: 'Shield x1',
    subtitle: '5s Golden Safety Shield',
    price: 200,
    inventoryKey: 'shield',
    grantAmount: 1,
    accentClass: 'from-amber-400 to-yellow-500',
  },
  {
    id: 'shield_5',
    name: 'Shield x5 Pack',
    subtitle: '5 Shields · Best Value',
    price: 800,
    inventoryKey: 'shield',
    grantAmount: 5,
    badge: 'SAVE 200',
    accentClass: 'from-yellow-400 via-amber-500 to-orange-500',
  },
  {
    id: 'nitro_1',
    name: 'Nitro x1',
    subtitle: '140km/h Rocket Boost',
    price: 250,
    inventoryKey: 'nitro',
    grantAmount: 1,
    accentClass: 'from-red-500 to-orange-500',
  },
  {
    id: 'magnet_1',
    name: 'Magnet x1',
    subtitle: 'Pulls Coins Toward Your Bike',
    price: 300,
    inventoryKey: 'magnet',
    grantAmount: 1,
    accentClass: 'from-sky-500 to-blue-600',
  },
  {
    id: 'petrol_1',
    name: 'Petrol Full',
    subtitle: 'Auto Full Tank Backup',
    price: 150,
    inventoryKey: 'petrolFull',
    grantAmount: 1,
    accentClass: 'from-emerald-500 to-green-600',
  },
  {
    id: 'extra_heart',
    name: 'Extra Heart ❤️',
    subtitle: 'Start Race With 4 Hearts!',
    price: 400,
    inventoryKey: 'extraHeart',
    grantAmount: 1,
    badge: '4 HEARTS',
    accentClass: 'from-rose-500 to-pink-600',
  },
];

export type OfferId = 'daily_super_bike' | 'starter_pack' | 'lucky_box';

export interface ShopState {
  ownedSkins: BikeSkinId[];
  equippedSkin: BikeSkinId;
  starterPackClaimed: boolean;
  hasVisitedShop: boolean;
}

const DEFAULT_SHOP_STATE: ShopState = {
  ownedSkins: ['default'],
  equippedSkin: 'default',
  starterPackClaimed: false,
  hasVisitedShop: false,
};

export function loadShopState(): ShopState {
  return { ...DEFAULT_SHOP_STATE, ownedSkins: ['default'] };
}

export function saveShopState(_state: ShopState) {
  // Persisted strictly in Firebase Firestore
}
