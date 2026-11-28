// Universal Inventory & Collection Catalog — Helmets, Jackets, Character Skins & Trails
import { BpHelmetId, BpJacketId, BpTrailId, CharacterSkinId } from './battlePass';

export interface CollectionHelmetItem {
  id: BpHelmetId;
  name: string;
  subtitle: string;
  icon: string;
  accentColor: string;
  unlockLabel: string;
  coinPrice?: number;
  diamondPrice?: number;
  isDefault?: boolean;
}

export interface CollectionJacketItem {
  id: BpJacketId;
  name: string;
  subtitle: string;
  icon: string;
  primaryColor: string;
  accentColor: string;
  unlockLabel: string;
  coinPrice?: number;
  diamondPrice?: number;
  isDefault?: boolean;
}

export interface CollectionCharacterSkinItem {
  id: CharacterSkinId;
  name: string;
  subtitle: string;
  icon: string;
  primaryColor: string;
  accentColor: string;
  badge?: string;
  unlockLabel: string;
  coinPrice?: number;
  diamondPrice?: number;
  isDefault?: boolean;
}

export interface CollectionTrailItem {
  id: BpTrailId;
  name: string;
  subtitle: string;
  gradient: string;
  unlockLabel: string;
  coinPrice?: number;
  diamondPrice?: number;
  isDefault?: boolean;
}

export const COLLECTION_HELMETS: CollectionHelmetItem[] = [
  {
    id: 'black-gold-helmet',
    name: 'Black + Gold Visor',
    subtitle: 'Full-Face Carbon Helmet · Golden Visor',
    icon: '🪖',
    accentColor: '#FACC15',
    unlockLabel: 'FREE DEFAULT',
    isDefault: true,
  },
  {
    id: 'none',
    name: 'No Helmet (Karachi Hair)',
    subtitle: 'Classic Rider · Stylish Black Hair',
    icon: '🕶️',
    accentColor: '#94A3B8',
    unlockLabel: 'FREE DEFAULT',
    isDefault: true,
  },
  {
    id: 'emerald-karachi-helmet',
    name: 'Karachi Green Pro',
    subtitle: 'Metallic Emerald Shell · White Racing Visor',
    icon: '💚',
    accentColor: '#22C55E',
    unlockLabel: '600 COINS',
    coinPrice: 600,
  },
  {
    id: 'neon-cyber-helmet',
    name: 'Neon Cyber Helmet',
    subtitle: 'Electric Cyan Glow · Future Visor',
    icon: '⚡',
    accentColor: '#38BDF8',
    unlockLabel: '25 DIAMONDS',
    diamondPrice: 25,
  },
  {
    id: 'fire-helmet',
    name: 'Fire Flame Helmet',
    subtitle: 'Crimson Flames · Burning Racing Crest',
    icon: '🔥',
    accentColor: '#EF4444',
    unlockLabel: 'RP 15 / 1,500 COINS',
    coinPrice: 1500,
  },
  {
    id: 'golden-helmet',
    name: '24K Golden Helmet',
    subtitle: 'Pure Gold Shell · VIP Karachi Glow',
    icon: '✨',
    accentColor: '#FACC15',
    unlockLabel: 'RP 25 / 35 DIAMONDS',
    diamondPrice: 35,
  },
  {
    id: 'king-crown-helmet',
    name: 'King Crown Helmet',
    subtitle: 'Royal Golden Crown · King Crown Helmet',
    icon: '👑',
    accentColor: '#F59E0B',
    unlockLabel: 'ROYAL PASS 60 / 100',
  },
];

export const COLLECTION_JACKETS: CollectionJacketItem[] = [
  {
    id: 'none',
    name: 'Classic Karachi Leather',
    subtitle: 'Black Leather · Emerald Green Lining',
    icon: '🧥',
    primaryColor: '#1E2636',
    accentColor: '#22C55E',
    unlockLabel: 'FREE DEFAULT',
    isDefault: true,
  },
  {
    id: 'street-emerald-jacket',
    name: 'Clifton Green Bomber',
    subtitle: 'Deep Emerald Leather · White Pro Stripes',
    icon: '🟢',
    primaryColor: '#15803D',
    accentColor: '#F8FAFC',
    unlockLabel: '800 COINS',
    coinPrice: 800,
  },
  {
    id: 'neon-rider-jacket',
    name: 'Neon Cyber Jacket',
    subtitle: 'Midnight Violet · Glowing Cyan LEDs',
    icon: '🌌',
    primaryColor: '#312E81',
    accentColor: '#22D3EE',
    unlockLabel: '30 DIAMONDS',
    diamondPrice: 30,
  },
  {
    id: 'thunder-jacket',
    name: 'Thunder Electric Jacket',
    subtitle: 'Cobalt Storm Armor · Blue Lightning Trim',
    icon: '⚡',
    primaryColor: '#0C4A6E',
    accentColor: '#38BDF8',
    unlockLabel: 'RP 35 / 2,000 COINS',
    coinPrice: 2000,
  },
  {
    id: 'fire-jacket',
    name: 'Fire Inferno Jacket',
    subtitle: 'Blazing Crimson Leather · Molten Flame Back',
    icon: '🔥',
    primaryColor: '#991B1B',
    accentColor: '#FB923C',
    unlockLabel: 'RP 55 / 40 DIAMONDS',
    diamondPrice: 40,
  },
  {
    id: 'king-jacket',
    name: 'Karachi King Gold Jacket',
    subtitle: '24K Gold Royal Armor · Champion Crest',
    icon: '👑',
    primaryColor: '#A16207',
    accentColor: '#FEF08A',
    unlockLabel: 'ROYAL PASS 100 / MYTHIC',
  },
];

export const COLLECTION_CHARACTER_SKINS: CollectionCharacterSkinItem[] = [
  {
    id: 'default',
    name: 'Karachi Rider',
    subtitle: 'Classic Denim Jeans · Black Riding Boots',
    icon: '🏍️',
    primaryColor: '#1E2D45',
    accentColor: '#22C55E',
    unlockLabel: 'FREE DEFAULT',
    isDefault: true,
  },
  {
    id: 'karachi-street',
    name: 'Clifton Street Star',
    subtitle: 'White Street Cargo · Gold Sneakers · Pro Gloves',
    icon: '⭐',
    primaryColor: '#0F766E',
    accentColor: '#FDE047',
    badge: 'STREET',
    unlockLabel: '1,200 COINS',
    coinPrice: 1200,
  },
  {
    id: 'neon-cyber',
    name: 'Cyber Ghost Rider',
    subtitle: 'Neon Cyber Exo-Suit · Hologram Rim Glow',
    icon: '🤖',
    primaryColor: '#4C1D95',
    accentColor: '#22D3EE',
    badge: 'CYBER',
    unlockLabel: '45 DIAMONDS',
    diamondPrice: 45,
  },
  {
    id: 'dragon-rider',
    name: 'Dragon Rider Skin',
    subtitle: 'Crimson Dragon Armor · Golden Wings & Embers',
    icon: '🐉',
    primaryColor: '#991B1B',
    accentColor: '#FACC15',
    badge: 'EPIC',
    unlockLabel: 'ROYAL PASS 65 / 60 💎',
    diamondPrice: 60,
  },
  {
    id: 'karachi-king-mythic',
    name: 'King of Karachi (Mythic)',
    subtitle: '24K Gold Emperor Suit · Flowing Royal Cape & Aura',
    icon: '👑',
    primaryColor: '#B45309',
    accentColor: '#FEF08A',
    badge: 'MYTHIC',
    unlockLabel: 'ROYAL PASS 100 / MYTHIC',
  },
];

export const COLLECTION_TRAILS: CollectionTrailItem[] = [
  {
    id: 'none',
    name: 'Classic Exhaust Smoke',
    subtitle: 'Clean realistic Karachi bike smoke',
    gradient: 'from-slate-500 to-slate-700',
    unlockLabel: 'FREE DEFAULT',
    isDefault: true,
  },
  {
    id: 'small-trail',
    name: 'Spark Wind Trail',
    subtitle: 'Light blue speed streak behind tire',
    gradient: 'from-sky-400 to-cyan-500',
    unlockLabel: 'RP 5 / 700 COINS',
    coinPrice: 700,
  },
  {
    id: 'fire-trail',
    name: 'Fire Blaze Trail',
    subtitle: 'Roaring flames shooting behind your bike',
    gradient: 'from-yellow-400 via-orange-500 to-red-600',
    unlockLabel: 'RP 50 / 30 DIAMONDS',
    diamondPrice: 30,
  },
  {
    id: 'rainbow-trail',
    name: 'Rainbow Light Trail',
    subtitle: '7-color neon streaks across the road',
    gradient: 'from-rose-500 via-amber-400 to-sky-500',
    unlockLabel: 'RP 65',
  },
  {
    id: 'diamond-trail',
    name: 'Diamond Crystal Trail',
    subtitle: 'Sparkling diamond shards behind rear wheel',
    gradient: 'from-cyan-300 via-white to-sky-400',
    unlockLabel: 'RP 80',
  },
];
