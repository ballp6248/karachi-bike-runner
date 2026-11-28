// Karachi Bike Runner — Levels (1-5 + Endless Mode), 25-Bike Traffic Rider Garage, Player Level & Persistence

export type LevelTheme = 'saddar' | 'tariq' | 'clifton' | 'night' | 'highway';
export type GameMode = 'level' | 'endless';
export type WeatherType = 'sunny' | 'rainy' | 'night';

export type BikeClass = 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
export type BikeBodyStyle =
  | 'scooty'
  | 'street'
  | 'cruiser'
  | 'naked'
  | 'sport'
  | 'superbike'
  | 'gold-king';

export type GarageBikeId =
  // F - STARTING
  | 'fzn-turbo'
  | 'v900-cx'
  | 'ky-400t'
  // E - LIGHT
  | 'cx-750f'
  | 'vx95-night'
  | 'kbx-250'
  // D - MEDIUM
  | 'shadow-b'
  | 'pars-220'
  | 'nj-350'
  | 'zx-700'
  // C - FAST
  | 'chef-lt'
  | 'y-max-1400'
  | 'zzf-1400'
  // B - SUPER
  | 'rocker-ss'
  | 'sk-1200'
  | 'cbn-1000r'
  | 'sr-1000'
  | 'gsx-1300'
  // A - PRO
  | 'fx-105'
  | 'oct-k4'
  | 'ags-4f'
  | 'frod-x'
  | 'toma'
  // S - KING
  | 'aura'
  | 'valkyrie'
  | 'golden-aura';

export type LegacyBikeId =
  | '70cc-red'
  | '70cc-black'
  | '125cc-red'
  | '125cc-black'
  | 'heavy-250'
  | 'super-1000'
  | 'golden-bike'
  | 'bp-fire-bike'
  | 'bp-thunder-bike'
  | 'bp-police-bike'
  | 'bp-pk-bike'
  | 'bp-s1-king';

export type BikeId = GarageBikeId | LegacyBikeId;

export type EngineProfile = '70cc' | '125cc' | 'heavy' | 'super';

export interface LevelConfig {
  id: number; // 1..5
  name: string;
  shortName: string;
  subtitle: string;
  targetMeters: number;
  maxSpeedKmh: number;
  theme: LevelTheme;
  isNight: boolean;
  trafficMinInterval: number;
  trafficMaxInterval: number;
  pairTrafficChance: number;
  unlockNotice: string;
}

export interface BikeConfig {
  id: GarageBikeId;
  name: string;
  shortLabel: string;
  bikeClass: BikeClass;
  classLabel: string;
  bodyStyle: BikeBodyStyle;
  colorLabel: string;
  primaryColor: string;
  secondaryColor: string;
  stripeColor: string;
  wheelAccent: string;
  plateCode: string;
  backNumber: string;
  engineProfile: EngineProfile;
  soundLabel: string;
  // Core Traffic Rider Garage Stats
  powerStat: number; // 20..330
  handlingStat: number; // 35..320
  brakingStat: number; // 25..330
  requiredPlayerLevel: number; // 1..60
  coinPrice: number; // 0 for FZN TURBO, up to 2,500,000
  // Derived gameplay & legacy UI fields
  speedBonus: number;
  maxKmh: number;
  speedRating: number; // 1..5
  powerRating: number; // 1..5
  controlRating: number; // 1..5
  category: 'free' | 'coins' | 'royal_pass';
  rpLevel?: number;
  tagline: string;
  isLimitedS1?: boolean;
  requiredCompletedLevel: number; // 0 only for FZN TURBO, 99 for coin/level locked bikes
  unlockHint: string;
  hasFireEffect?: boolean;
  isGoldKing?: boolean;
}

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: 'Level 1: Saddar',
    shortName: 'Saddar',
    subtitle: 'Easy · Less traffic',
    targetMeters: 500,
    maxSpeedKmh: 60,
    theme: 'saddar',
    isNight: false,
    trafficMinInterval: 1.45,
    trafficMaxInterval: 2.15,
    pairTrafficChance: 0.08,
    unlockNotice: 'Level 2: Tariq Road Unlocked!',
  },
  {
    id: 2,
    name: 'Level 2: Tariq Road',
    shortName: 'Tariq Road',
    subtitle: 'More traffic · Faster',
    targetMeters: 1000,
    maxSpeedKmh: 80,
    theme: 'tariq',
    isNight: false,
    trafficMinInterval: 1.05,
    trafficMaxInterval: 1.6,
    pairTrafficChance: 0.26,
    unlockNotice: 'Level 3: Sea View Clifton Unlocked!',
  },
  {
    id: 3,
    name: 'Level 3: Sea View Clifton',
    shortName: 'Sea View',
    subtitle: 'Coastal · Heavy traffic',
    targetMeters: 1500,
    maxSpeedKmh: 100,
    theme: 'clifton',
    isNight: false,
    trafficMinInterval: 0.78,
    trafficMaxInterval: 1.24,
    pairTrafficChance: 0.44,
    unlockNotice: 'Level 4: Night Mode Unlocked!',
  },
  {
    id: 4,
    name: 'Level 4: Night Mode',
    shortName: 'Night Mode',
    subtitle: 'Karachi Night · Headlight On',
    targetMeters: 2000,
    maxSpeedKmh: 120,
    theme: 'night',
    isNight: true,
    trafficMinInterval: 0.78,
    trafficMaxInterval: 1.24,
    pairTrafficChance: 0.45,
    unlockNotice: 'Level 5: Super Highway Unlocked!',
  },
  {
    id: 5,
    name: 'Level 5: Super Highway',
    shortName: 'Super Highway',
    subtitle: 'M-9 High Speed · Extreme',
    targetMeters: 3000,
    maxSpeedKmh: 130,
    theme: 'highway',
    isNight: false,
    trafficMinInterval: 0.64,
    trafficMaxInterval: 1.06,
    pairTrafficChance: 0.54,
    unlockNotice: 'Endless Mode Unlocked!',
  },
];

export const MAX_STAT_POWER = 330;
export const MAX_STAT_HANDLING = 320;
export const MAX_STAT_BRAKING = 330;

export const BIKE_CLASS_META: Record<
  BikeClass,
  {
    label: string;
    tierName: string;
    badgeBg: string;
    badgeText: string;
    accentHex: string;
  }
> = {
  F: {
    label: 'CLASS F',
    tierName: 'STARTING',
    badgeBg: 'from-slate-500 to-slate-700',
    badgeText: 'text-white',
    accentHex: '#94A3B8',
  },
  E: {
    label: 'CLASS E',
    tierName: 'LIGHT',
    badgeBg: 'from-sky-500 to-blue-700',
    badgeText: 'text-white',
    accentHex: '#38BDF8',
  },
  D: {
    label: 'CLASS D',
    tierName: 'MEDIUM',
    badgeBg: 'from-emerald-500 to-green-700',
    badgeText: 'text-white',
    accentHex: '#34D399',
  },
  C: {
    label: 'CLASS C',
    tierName: 'FAST',
    badgeBg: 'from-violet-500 to-purple-700',
    badgeText: 'text-white',
    accentHex: '#A78BFA',
  },
  B: {
    label: 'CLASS B',
    tierName: 'SUPER',
    badgeBg: 'from-amber-500 to-orange-600',
    badgeText: 'text-slate-950',
    accentHex: '#F59E0B',
  },
  A: {
    label: 'CLASS A',
    tierName: 'PRO',
    badgeBg: 'from-rose-500 to-red-700',
    badgeText: 'text-white',
    accentHex: '#FB7185',
  },
  S: {
    label: 'CLASS S',
    tierName: 'KING',
    badgeBg: 'from-yellow-300 via-amber-400 to-orange-500',
    badgeText: 'text-slate-950',
    accentHex: '#FACC15',
  },
};

function createBike(spec: {
  id: GarageBikeId;
  name: string;
  shortLabel: string;
  bikeClass: BikeClass;
  bodyStyle: BikeBodyStyle;
  colorLabel: string;
  primaryColor: string;
  secondaryColor: string;
  stripeColor: string;
  wheelAccent: string;
  plateCode: string;
  backNumber: string;
  engineProfile: EngineProfile;
  soundLabel: string;
  powerStat: number;
  handlingStat: number;
  brakingStat: number;
  coinPrice: number;
  requiredPlayerLevel: number;
  tagline: string;
  hasFireEffect?: boolean;
  isGoldKing?: boolean;
}): BikeConfig {
  const powerNorm = Math.max(0, Math.min(1, (spec.powerStat - 20) / (MAX_STAT_POWER - 20)));
  const handlingNorm = Math.max(0, Math.min(1, (spec.handlingStat - 35) / (MAX_STAT_HANDLING - 35)));
  const maxKmh = Math.round(78 + powerNorm * 162); // 78 km/h (FZN TURBO) -> 240 km/h (VALKYRIE)
  const speedBonus = Number((0.92 + powerNorm * 0.65).toFixed(2));
  const speedRating = Math.max(1, Math.min(5, Math.ceil((spec.powerStat / MAX_STAT_POWER) * 5)));
  const powerRating = speedRating;
  const controlRating = Math.max(1, Math.min(5, Math.ceil(handlingNorm * 4 + 1)));

  return {
    ...spec,
    classLabel: BIKE_CLASS_META[spec.bikeClass].tierName,
    speedBonus,
    maxKmh,
    speedRating,
    powerRating,
    controlRating,
    category: spec.coinPrice === 0 ? 'free' : 'coins',
    requiredCompletedLevel: spec.coinPrice === 0 && spec.requiredPlayerLevel <= 1 ? 0 : 99,
    unlockHint:
      spec.coinPrice === 0
        ? 'FREE Starting Bike'
        : `Requires Level ${spec.requiredPlayerLevel} · ${spec.coinPrice.toLocaleString()} Coins`,
  };
}

export const BIKES: BikeConfig[] = [
  // ==================== F - STARTING ====================
  createBike({
    id: 'fzn-turbo',
    name: 'FZN TURBO',
    shortLabel: 'FZN',
    bikeClass: 'F',
    bodyStyle: 'scooty',
    colorLabel: 'Blue Scooty',
    primaryColor: '#2563EB',
    secondaryColor: '#1E3A8A',
    stripeColor: '#93C5FD',
    wheelAccent: '#60A5FA',
    plateCode: 'KHI-01',
    backNumber: '01',
    engineProfile: '70cc',
    soundLabel: 'Smooth Scooty Hum',
    powerStat: 20,
    handlingStat: 35,
    brakingStat: 25,
    coinPrice: 0,
    requiredPlayerLevel: 1,
    tagline: 'Blue Scooty · Starting Bike',
  }),
  createBike({
    id: 'v900-cx',
    name: 'V900 CX',
    shortLabel: 'V900',
    bikeClass: 'F',
    bodyStyle: 'street',
    colorLabel: 'Crimson',
    primaryColor: '#DC2626',
    secondaryColor: '#7F1D1D',
    stripeColor: '#FDE047',
    wheelAccent: '#EF4444',
    plateCode: 'KHI-90',
    backNumber: '90',
    engineProfile: '70cc',
    soundLabel: 'Classic Street Thump',
    powerStat: 60,
    handlingStat: 60,
    brakingStat: 70,
    coinPrice: 5000,
    requiredPlayerLevel: 5,
    tagline: 'City Commuter · Reliable Grip',
  }),
  createBike({
    id: 'ky-400t',
    name: 'KY 400T',
    shortLabel: '400T',
    bikeClass: 'F',
    bodyStyle: 'street',
    colorLabel: 'Blaze Orange',
    primaryColor: '#EA580C',
    secondaryColor: '#7C2D12',
    stripeColor: '#FEF08A',
    wheelAccent: '#FB923C',
    plateCode: 'KHI-400',
    backNumber: '40',
    engineProfile: '125cc',
    soundLabel: 'Punchy Twin Bark',
    powerStat: 85,
    handlingStat: 70,
    brakingStat: 80,
    coinPrice: 7000,
    requiredPlayerLevel: 8,
    tagline: 'Torquey Street Tourer',
  }),

  // ==================== E - LIGHT ====================
  createBike({
    id: 'cx-750f',
    name: 'CX 750F',
    shortLabel: '750F',
    bikeClass: 'E',
    bodyStyle: 'naked',
    colorLabel: 'Cobalt Blue',
    primaryColor: '#0284C7',
    secondaryColor: '#0C4A6E',
    stripeColor: '#E0F2FE',
    wheelAccent: '#38BDF8',
    plateCode: 'KHI-750',
    backNumber: '75',
    engineProfile: '125cc',
    soundLabel: 'Crisp Street Growl',
    powerStat: 90,
    handlingStat: 100,
    brakingStat: 100,
    coinPrice: 30000,
    requiredPlayerLevel: 11,
    tagline: 'Nimble Light Streetfighter',
  }),
  createBike({
    id: 'vx95-night',
    name: 'VX95 NIGHT',
    shortLabel: 'VX95',
    bikeClass: 'E',
    bodyStyle: 'cruiser',
    colorLabel: 'Stealth Night',
    primaryColor: '#1E293B',
    secondaryColor: '#020617',
    stripeColor: '#38BDF8',
    wheelAccent: '#94A3B8',
    plateCode: 'NGT-95',
    backNumber: '95',
    engineProfile: '125cc',
    soundLabel: 'Deep Night Rumble',
    powerStat: 75,
    handlingStat: 105,
    brakingStat: 105,
    coinPrice: 40000,
    requiredPlayerLevel: 13,
    tagline: 'Midnight Cruiser · Razor Handling',
  }),
  createBike({
    id: 'kbx-250',
    name: 'KBX 250',
    shortLabel: '250',
    bikeClass: 'E',
    bodyStyle: 'naked',
    colorLabel: 'Emerald',
    primaryColor: '#16A34A',
    secondaryColor: '#14532D',
    stripeColor: '#BBF7D0',
    wheelAccent: '#4ADE80',
    plateCode: 'KBX-250',
    backNumber: '25',
    engineProfile: 'heavy',
    soundLabel: 'Balanced 250 Roar',
    powerStat: 100,
    handlingStat: 100,
    brakingStat: 100,
    coinPrice: 50000,
    requiredPlayerLevel: 15,
    tagline: 'All-Round 100/100/100 Street Beast',
  }),

  // ==================== D - MEDIUM ====================
  createBike({
    id: 'shadow-b',
    name: 'SHADOW B',
    shortLabel: 'SHDW',
    bikeClass: 'D',
    bodyStyle: 'cruiser',
    colorLabel: 'Gunmetal',
    primaryColor: '#334155',
    secondaryColor: '#0F172A',
    stripeColor: '#F43F5E',
    wheelAccent: '#CBD5E1',
    plateCode: 'SHD-08',
    backNumber: '08',
    engineProfile: 'heavy',
    soundLabel: 'Dark Chopper Growl',
    powerStat: 100,
    handlingStat: 110,
    brakingStat: 95,
    coinPrice: 65000,
    requiredPlayerLevel: 17,
    tagline: 'Low-Slung Shadow Cruiser',
  }),
  createBike({
    id: 'pars-220',
    name: 'PARS 220',
    shortLabel: 'P220',
    bikeClass: 'D',
    bodyStyle: 'naked',
    colorLabel: 'Pearl Red',
    primaryColor: '#E11D48',
    secondaryColor: '#881337',
    stripeColor: '#FFFFFF',
    wheelAccent: '#FB7185',
    plateCode: 'PRS-220',
    backNumber: '22',
    engineProfile: 'heavy',
    soundLabel: 'Sharp 220 Bark',
    powerStat: 110,
    handlingStat: 115,
    brakingStat: 110,
    coinPrice: 80000,
    requiredPlayerLevel: 18,
    tagline: 'Agile Traffic Carver',
  }),
  createBike({
    id: 'nj-350',
    name: 'NJ 350',
    shortLabel: 'NJ350',
    bikeClass: 'D',
    bodyStyle: 'sport',
    colorLabel: 'Acid Lime',
    primaryColor: '#22C55E',
    secondaryColor: '#052E16',
    stripeColor: '#ECFCCB',
    wheelAccent: '#86EFAC',
    plateCode: 'NJ-350',
    backNumber: '35',
    engineProfile: 'heavy',
    soundLabel: 'Sport 350 Scream',
    powerStat: 120,
    handlingStat: 110,
    brakingStat: 115,
    coinPrice: 90000,
    requiredPlayerLevel: 19,
    tagline: 'Track-Bred Midweight Sport',
  }),
  createBike({
    id: 'zx-700',
    name: 'ZX 700',
    shortLabel: 'ZX700',
    bikeClass: 'D',
    bodyStyle: 'sport',
    colorLabel: 'Racing Teal',
    primaryColor: '#0D9488',
    secondaryColor: '#134E4A',
    stripeColor: '#FDE047',
    wheelAccent: '#2DD4BF',
    plateCode: 'ZX-700',
    backNumber: '70',
    engineProfile: 'heavy',
    soundLabel: 'High-Rev 700 Howl',
    powerStat: 135,
    handlingStat: 100,
    brakingStat: 110,
    coinPrice: 100000,
    requiredPlayerLevel: 20,
    tagline: 'High-Torque Highway Sprinter',
  }),

  // ==================== C - FAST ====================
  createBike({
    id: 'chef-lt',
    name: 'CHEF LT',
    shortLabel: 'CHEF',
    bikeClass: 'C',
    bodyStyle: 'cruiser',
    colorLabel: 'Burgundy Chrome',
    primaryColor: '#9F1239',
    secondaryColor: '#4C0519',
    stripeColor: '#FDE68A',
    wheelAccent: '#FBBF24',
    plateCode: 'CHF-01',
    backNumber: '11',
    engineProfile: 'heavy',
    soundLabel: 'Heavy V-Twin Thunder',
    powerStat: 105,
    handlingStat: 140,
    brakingStat: 145,
    coinPrice: 110000,
    requiredPlayerLevel: 21,
    tagline: 'Luxury Precision Tourer',
  }),
  createBike({
    id: 'y-max-1400',
    name: 'Y-MAX 1400',
    shortLabel: 'YMAX',
    bikeClass: 'C',
    bodyStyle: 'naked',
    colorLabel: 'Royal Blue',
    primaryColor: '#1D4ED8',
    secondaryColor: '#172554',
    stripeColor: '#38BDF8',
    wheelAccent: '#60A5FA',
    plateCode: 'YMX-14',
    backNumber: '14',
    engineProfile: 'heavy',
    soundLabel: '1400cc Muscle Roar',
    powerStat: 160,
    handlingStat: 180,
    brakingStat: 180,
    coinPrice: 160000,
    requiredPlayerLevel: 22,
    tagline: 'Brutal Acceleration · Sharp Brakes',
  }),
  createBike({
    id: 'zzf-1400',
    name: 'ZZF 1400',
    shortLabel: 'ZZF',
    bikeClass: 'C',
    bodyStyle: 'sport',
    colorLabel: 'Ultra Violet',
    primaryColor: '#7C3AED',
    secondaryColor: '#2E1065',
    stripeColor: '#DDD6FE',
    wheelAccent: '#A78BFA',
    plateCode: 'ZZF-14',
    backNumber: '44',
    engineProfile: 'super',
    soundLabel: 'Hyper Tourer Scream',
    powerStat: 165,
    handlingStat: 175,
    brakingStat: 170,
    coinPrice: 180000,
    requiredPlayerLevel: 24,
    tagline: 'Aero Sport Missile',
  }),

  // ==================== B - SUPER ====================
  createBike({
    id: 'rocker-ss',
    name: 'ROCKER SS',
    shortLabel: 'SS',
    bikeClass: 'B',
    bodyStyle: 'sport',
    colorLabel: 'Solar Yellow',
    primaryColor: '#EAB308',
    secondaryColor: '#713F12',
    stripeColor: '#0F172A',
    wheelAccent: '#FACC15',
    plateCode: 'RCK-SS',
    backNumber: '88',
    engineProfile: 'super',
    soundLabel: 'Super Sport Growl',
    powerStat: 190,
    handlingStat: 195,
    brakingStat: 195,
    coinPrice: 250000,
    requiredPlayerLevel: 27,
    tagline: 'Street Stunt Super-Racer',
  }),
  createBike({
    id: 'sk-1200',
    name: 'SK 1200',
    shortLabel: 'SK12',
    bikeClass: 'B',
    bodyStyle: 'naked',
    colorLabel: 'Titanium',
    primaryColor: '#64748B',
    secondaryColor: '#1E293B',
    stripeColor: '#F97316',
    wheelAccent: '#FB923C',
    plateCode: 'SK-1200',
    backNumber: '12',
    engineProfile: 'super',
    soundLabel: 'Raw 1200cc Bark',
    powerStat: 170,
    handlingStat: 160,
    brakingStat: 140,
    coinPrice: 290000,
    requiredPlayerLevel: 29,
    tagline: 'Stripped-Back 1200cc Powerhouse',
  }),
  createBike({
    id: 'cbn-1000r',
    name: 'CBN 1000R',
    shortLabel: '1000R',
    bikeClass: 'B',
    bodyStyle: 'sport',
    colorLabel: 'HRC Red',
    primaryColor: '#EF4444',
    secondaryColor: '#1E3A8A',
    stripeColor: '#FFFFFF',
    wheelAccent: '#F87171',
    plateCode: 'CBN-1K',
    backNumber: '10',
    engineProfile: 'super',
    soundLabel: 'Inline-4 Track Wail',
    powerStat: 180,
    handlingStat: 200,
    brakingStat: 210,
    coinPrice: 350000,
    requiredPlayerLevel: 31,
    tagline: 'Circuit-Spec Cornering Master',
  }),
  createBike({
    id: 'sr-1000',
    name: 'SR 1000',
    shortLabel: 'SR1K',
    bikeClass: 'B',
    bodyStyle: 'superbike',
    colorLabel: 'Alpine White',
    primaryColor: '#F1F5F9',
    secondaryColor: '#1E40AF',
    stripeColor: '#EF4444',
    wheelAccent: '#38BDF8',
    plateCode: 'SR-1000',
    backNumber: '07',
    engineProfile: 'super',
    soundLabel: 'Race-Exhaust Shriek',
    powerStat: 190,
    handlingStat: 200,
    brakingStat: 220,
    coinPrice: 400000,
    requiredPlayerLevel: 33,
    tagline: 'Carbon Brembo Track Weapon',
  }),
  createBike({
    id: 'gsx-1300',
    name: 'GSX 1300',
    shortLabel: 'GSX',
    bikeClass: 'B',
    bodyStyle: 'superbike',
    colorLabel: 'Falcon Blue',
    primaryColor: '#0369A1',
    secondaryColor: '#0F172A',
    stripeColor: '#E2E8F0',
    wheelAccent: '#38BDF8',
    plateCode: 'GSX-13',
    backNumber: '13',
    engineProfile: 'super',
    soundLabel: '1300cc Jet Turbine',
    powerStat: 210,
    handlingStat: 200,
    brakingStat: 170,
    coinPrice: 450000,
    requiredPlayerLevel: 35,
    tagline: 'Aerodynamic Speed Falcon',
  }),

  // ==================== A - PRO ====================
  createBike({
    id: 'fx-105',
    name: 'FX 105',
    shortLabel: 'FX105',
    bikeClass: 'A',
    bodyStyle: 'superbike',
    colorLabel: 'Electric Cyan',
    primaryColor: '#06B6D4',
    secondaryColor: '#164E63',
    stripeColor: '#FDE047',
    wheelAccent: '#22D3EE',
    plateCode: 'FX-105',
    backNumber: '05',
    engineProfile: 'super',
    soundLabel: 'Pro Superbike Howl',
    powerStat: 250,
    handlingStat: 230,
    brakingStat: 240,
    coinPrice: 500000,
    requiredPlayerLevel: 37,
    tagline: 'Pro-Tier Highway Rocket',
  }),
  createBike({
    id: 'oct-k4',
    name: 'OCT K4',
    shortLabel: 'K4',
    bikeClass: 'A',
    bodyStyle: 'superbike',
    colorLabel: 'Carbon Orange',
    primaryColor: '#F97316',
    secondaryColor: '#09090B',
    stripeColor: '#FDBA74',
    wheelAccent: '#FB923C',
    plateCode: 'OCT-K4',
    backNumber: '04',
    engineProfile: 'super',
    soundLabel: 'V4 Titanium Scream',
    powerStat: 260,
    handlingStat: 260,
    brakingStat: 260,
    coinPrice: 750000,
    requiredPlayerLevel: 40,
    tagline: 'Perfect 260/260/260 Apex Machine',
  }),
  createBike({
    id: 'ags-4f',
    name: 'AGS 4F',
    shortLabel: 'AGS4',
    bikeClass: 'A',
    bodyStyle: 'superbike',
    colorLabel: 'Corsa Red',
    primaryColor: '#B91C1C',
    secondaryColor: '#18181B',
    stripeColor: '#E2E8F0',
    wheelAccent: '#F87171',
    plateCode: 'AGS-4F',
    backNumber: '46',
    engineProfile: 'super',
    soundLabel: 'Italian V4 Symphony',
    powerStat: 270,
    handlingStat: 280,
    brakingStat: 280,
    coinPrice: 1000000,
    requiredPlayerLevel: 43,
    tagline: 'Exotic Track Prototype',
  }),
  createBike({
    id: 'frod-x',
    name: 'FROD X',
    shortLabel: 'FRODX',
    bikeClass: 'A',
    bodyStyle: 'superbike',
    colorLabel: 'Phantom Magenta',
    primaryColor: '#C026D3',
    secondaryColor: '#1E1B4B',
    stripeColor: '#38BDF8',
    wheelAccent: '#E879F9',
    plateCode: 'FRD-X1',
    backNumber: '99',
    engineProfile: 'super',
    soundLabel: 'Turbocharged Banshee',
    powerStat: 280,
    handlingStat: 230,
    brakingStat: 260,
    coinPrice: 1200000,
    requiredPlayerLevel: 45,
    tagline: 'Experimental Drag Superbike',
  }),
  createBike({
    id: 'toma',
    name: 'TOMA',
    shortLabel: 'TOMA',
    bikeClass: 'A',
    bodyStyle: 'superbike',
    colorLabel: 'Obsidian Chrome',
    primaryColor: '#CBD5E1',
    secondaryColor: '#020617',
    stripeColor: '#F59E0B',
    wheelAccent: '#FBBF24',
    plateCode: 'TOMA-1',
    backNumber: '00',
    engineProfile: 'super',
    soundLabel: 'V10 Hyper-Bike Thunder',
    powerStat: 300,
    handlingStat: 300,
    brakingStat: 310,
    coinPrice: 1500000,
    requiredPlayerLevel: 48,
    tagline: '300+ Stat Monster · Titanium Beast',
    hasFireEffect: true,
  }),

  // ==================== S - KING (SAB SE MEHNGI) ====================
  createBike({
    id: 'aura',
    name: 'AURA',
    shortLabel: 'AURA',
    bikeClass: 'S',
    bodyStyle: 'superbike',
    colorLabel: 'Red + Black',
    primaryColor: '#DC2626',
    secondaryColor: '#09090B',
    stripeColor: '#F97316',
    wheelAccent: '#EF4444',
    plateCode: 'AURA-S',
    backNumber: 'S1',
    engineProfile: 'super',
    soundLabel: 'Blazing Superbike Roar',
    powerStat: 320,
    handlingStat: 300,
    brakingStat: 310,
    coinPrice: 2000000,
    requiredPlayerLevel: 53,
    tagline: 'Red + Black Superbike · Fastest Bike',
    hasFireEffect: true,
  }),
  createBike({
    id: 'valkyrie',
    name: 'VALKYRIE',
    shortLabel: 'KING',
    bikeClass: 'S',
    bodyStyle: 'gold-king',
    colorLabel: '24K Gold',
    primaryColor: '#FACC15',
    secondaryColor: '#713F12',
    stripeColor: '#FEF9C3',
    wheelAccent: '#FDE047',
    plateCode: 'KING-1',
    backNumber: '01',
    engineProfile: 'super',
    soundLabel: 'Golden King Hyper Roar',
    powerStat: 330,
    handlingStat: 320,
    brakingStat: 330,
    coinPrice: 2500000,
    requiredPlayerLevel: 60,
    tagline: 'Golden Superbike · King Bike',
    hasFireEffect: true,
    isGoldKing: true,
  }),
  createBike({
    id: 'golden-aura',
    name: 'GOLDEN AURA',
    shortLabel: 'G-AURA',
    bikeClass: 'S',
    bodyStyle: 'superbike',
    colorLabel: '24K Gold + Black',
    primaryColor: '#FACC15',
    secondaryColor: '#09090B',
    stripeColor: '#FEF08A',
    wheelAccent: '#FDE047',
    plateCode: 'G-AURA',
    backNumber: 'GA',
    engineProfile: 'super',
    soundLabel: '24K Golden Superbike Roar',
    powerStat: 325,
    handlingStat: 315,
    brakingStat: 320,
    coinPrice: 2250000,
    requiredPlayerLevel: 55,
    tagline: '24K Golden AURA · Ultimate Edition',
    hasFireEffect: true,
    isGoldKing: true,
  }),
];

const LEGACY_TO_GARAGE_ID: Record<LegacyBikeId, GarageBikeId> = {
  '70cc-red': 'fzn-turbo',
  '70cc-black': 'v900-cx',
  '125cc-red': 'ky-400t',
  '125cc-black': 'cx-750f',
  'heavy-250': 'kbx-250',
  'super-1000': 'aura',
  'golden-bike': 'valkyrie',
  'bp-fire-bike': 'aura',
  'bp-thunder-bike': 'oct-k4',
  'bp-police-bike': 'rocker-ss',
  'bp-pk-bike': 'gsx-1300',
  'bp-s1-king': 'valkyrie',
};

const VALID_GARAGE_IDS: Set<string> = new Set(BIKES.map((b) => b.id));

export function normalizeBikeId(id: string | null | undefined): GarageBikeId {
  if (!id) return 'fzn-turbo';
  if (VALID_GARAGE_IDS.has(id)) return id as GarageBikeId;
  if (id in LEGACY_TO_GARAGE_ID) {
    return LEGACY_TO_GARAGE_ID[id as LegacyBikeId];
  }
  return 'fzn-turbo';
}

export function getBikeConfig(id: BikeId): BikeConfig {
  const normalized = normalizeBikeId(id);
  return BIKES.find((b) => b.id === normalized) ?? BIKES[0];
}

export function isBikeUnlocked(id: BikeId, _maxCompletedLevel = 0): boolean {
  const cfg = getBikeConfig(id);
  return cfg.coinPrice === 0 && cfg.requiredPlayerLevel <= 1;
}

/**
 * Career Rider Level (Level 1 .. Level 99) used for Garage bike unlocks (up to Level 60).
 * New players start at Level 1 (FZN TURBO unlocked free) and level up smoothly as they race.
 */
export function getPlayerLevel(rankTotalScore: number, maxCompletedLevel: number): number {
  const safeScore = Number.isFinite(rankTotalScore) && rankTotalScore > 0 ? rankTotalScore : 0;
  const safeRoadLvl =
    Number.isFinite(maxCompletedLevel) && maxCompletedLevel > 0 ? maxCompletedLevel : 0;
  const scoreLevels = Math.floor(safeScore / 450);
  return Math.max(1, Math.min(99, 1 + scoreLevels + safeRoadLvl * 2));
}

export function getLevelConfig(levelId: number): LevelConfig {
  return LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
}

export function loadSavedProgress(ownedBikes?: BikeId[]): {
  highScore: number;
  maxCompletedLevel: number;
  selectedBike: GarageBikeId;
  hasSeenSwipeHint: boolean;
} {
  const normalizedOwned = new Set((ownedBikes ?? []).map((id) => normalizeBikeId(id)));
  normalizedOwned.add('fzn-turbo');

  return {
    highScore: 0,
    maxCompletedLevel: 0,
    selectedBike: 'fzn-turbo',
    hasSeenSwipeHint: false,
  };
}

export function saveHighScore(_score: number) {
  // Persisted strictly in Firebase Firestore
}

export function saveCompletedLevel(_levelId: number) {
  // Persisted strictly in Firebase Firestore
}

export function saveSelectedBike(_bikeId: BikeId) {
  // Persisted strictly in Firebase Firestore
}

export function markSwipeHintSeen() {
  // Persisted strictly in Firebase Firestore
}

export function loadSavedWeather(): WeatherType {
  return 'night';
}

export function saveSelectedWeather(_weather: WeatherType) {
  // Persisted strictly in Firebase Firestore
}

export function loadBestEndlessDistance(): number {
  return 0;
}

export function saveBestEndlessDistance(_meters: number) {
  // Persisted strictly in Firebase Firestore
}


