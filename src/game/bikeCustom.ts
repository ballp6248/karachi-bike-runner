import { BikeId, normalizeBikeId } from './config';

export type BikeCustomCurrency = 'coins' | 'diamonds';

export type BikeCustomFinish = 'shiny' | 'matte';

export type BikeCustomStickerId =
  | 'none'
  | 'pakistan-flag'
  | '786'
  | 'fire'
  | 'lightning';

export type BikeCustomTyreType = 'thin' | 'thick';

export type BikeCustomRimColor = 'silver' | 'black' | 'golden';

export type BikeCustomHornId = 'normal' | 'truck' | 'sport';

export type BikeCustomLightColor = 'white' | 'blue' | 'red';

export type BikeCustomColorId =
  | 'default'
  | 'red'
  | 'blue'
  | 'black'
  | 'golden'
  | 'green'
  | 'pink'
  | 'white'
  | 'orange'
  | 'cyan'
  | 'purple'
  | 'lime'
  | 'navy'
  | 'silver'
  | 'bronze'
  | 'magenta'
  | 'teal'
  | 'yellow'
  | 'burgundy'
  | 'gunmetal'
  | 'mint';

export interface BikeCustomColorSpec {
  id: BikeCustomColorId;
  name: string;
  primary: string;
  secondary: string;
  stripe: string;
  price: number;
  currency: BikeCustomCurrency;
}

export interface BikeCustomOptionSpec<T extends string> {
  id: T;
  name: string;
  subtitle: string;
  price: number;
  currency: BikeCustomCurrency;
  swatchHex?: string;
}

export interface BikeCustomConfig {
  colorId: BikeCustomColorId;
  finish: BikeCustomFinish;
  stickerId: BikeCustomStickerId;
  jacketName: string;
  numberPlate: string;
  tyreType: BikeCustomTyreType;
  rimColor: BikeCustomRimColor;
  hornSound: BikeCustomHornId;
  lightColor: BikeCustomLightColor;
}

export interface BikeCustomState {
  unlockedOptionIds: string[];
  byBike: Record<string, BikeCustomConfig>;
}

export const DEFAULT_BIKE_CUSTOM: BikeCustomConfig = {
  colorId: 'default',
  finish: 'shiny',
  stickerId: 'none',
  jacketName: '',
  numberPlate: '',
  tyreType: 'thin',
  rimColor: 'silver',
  hornSound: 'normal',
  lightColor: 'white',
};

/**
 * 20 Custom Bike Colors (plus Default stock paint)
 */
export const BIKE_CUSTOM_COLORS: BikeCustomColorSpec[] = [
  {
    id: 'default',
    name: 'Stock Paint',
    primary: '#64748B',
    secondary: '#1E293B',
    stripe: '#E2E8F0',
    price: 0,
    currency: 'coins',
  },
  {
    id: 'red',
    name: 'Red',
    primary: '#DC2626',
    secondary: '#7F1D1D',
    stripe: '#FCA5A5',
    price: 250,
    currency: 'coins',
  },
  {
    id: 'blue',
    name: 'Blue',
    primary: '#2563EB',
    secondary: '#1E3A8A',
    stripe: '#93C5FD',
    price: 250,
    currency: 'coins',
  },
  {
    id: 'black',
    name: 'Black',
    primary: '#18181B',
    secondary: '#09090B',
    stripe: '#A1A1AA',
    price: 300,
    currency: 'coins',
  },
  {
    id: 'golden',
    name: 'Golden',
    primary: '#FACC15',
    secondary: '#A16207',
    stripe: '#FEF08A',
    price: 500,
    currency: 'coins',
  },
  {
    id: 'green',
    name: 'Green',
    primary: '#16A34A',
    secondary: '#14532D',
    stripe: '#86EFAC',
    price: 250,
    currency: 'coins',
  },
  {
    id: 'pink',
    name: 'Pink',
    primary: '#EC4899',
    secondary: '#831843',
    stripe: '#FBCFE8',
    price: 300,
    currency: 'coins',
  },
  {
    id: 'white',
    name: 'White',
    primary: '#F8FAFC',
    secondary: '#94A3B8',
    stripe: '#FFFFFF',
    price: 300,
    currency: 'coins',
  },
  {
    id: 'orange',
    name: 'Orange',
    primary: '#F97316',
    secondary: '#9A3412',
    stripe: '#FDBA74',
    price: 250,
    currency: 'coins',
  },
  {
    id: 'cyan',
    name: 'Electric Cyan',
    primary: '#06B6D4',
    secondary: '#164E63',
    stripe: '#67E8F9',
    price: 350,
    currency: 'coins',
  },
  {
    id: 'purple',
    name: 'Royal Purple',
    primary: '#9333EA',
    secondary: '#4C1D95',
    stripe: '#D8B4FE',
    price: 350,
    currency: 'coins',
  },
  {
    id: 'lime',
    name: 'Neon Lime',
    primary: '#84CC16',
    secondary: '#3F6212',
    stripe: '#D9F99D',
    price: 350,
    currency: 'coins',
  },
  {
    id: 'navy',
    name: 'Midnight Navy',
    primary: '#1D4ED8',
    secondary: '#0F172A',
    stripe: '#60A5FA',
    price: 300,
    currency: 'coins',
  },
  {
    id: 'silver',
    name: 'Chrome Silver',
    primary: '#CBD5E1',
    secondary: '#475569',
    stripe: '#FFFFFF',
    price: 400,
    currency: 'coins',
  },
  {
    id: 'bronze',
    name: 'Copper Bronze',
    primary: '#D97706',
    secondary: '#78350F',
    stripe: '#FDE68A',
    price: 400,
    currency: 'coins',
  },
  {
    id: 'magenta',
    name: 'Rose Magenta',
    primary: '#D946EF',
    secondary: '#701A75',
    stripe: '#F5D0FE',
    price: 400,
    currency: 'coins',
  },
  {
    id: 'teal',
    name: 'Ocean Teal',
    primary: '#0D9488',
    secondary: '#134E4A',
    stripe: '#5EEAD4',
    price: 300,
    currency: 'coins',
  },
  {
    id: 'yellow',
    name: 'Racing Yellow',
    primary: '#EAB308',
    secondary: '#854D0E',
    stripe: '#FEF9C3',
    price: 300,
    currency: 'coins',
  },
  {
    id: 'burgundy',
    name: 'Deep Burgundy',
    primary: '#9F1239',
    secondary: '#4C0519',
    stripe: '#FDA4AF',
    price: 400,
    currency: 'coins',
  },
  {
    id: 'gunmetal',
    name: 'Gunmetal Grey',
    primary: '#475569',
    secondary: '#0F172A',
    stripe: '#94A3B8',
    price: 350,
    currency: 'coins',
  },
  {
    id: 'mint',
    name: 'Emerald Mint',
    primary: '#10B981',
    secondary: '#064E3B',
    stripe: '#A7F3D0',
    price: 450,
    currency: 'coins',
  },
];

export const BIKE_CUSTOM_FINISHES: BikeCustomOptionSpec<BikeCustomFinish>[] = [
  {
    id: 'shiny',
    name: 'Shiny Gloss',
    subtitle: 'Clearcoat metallic reflections',
    price: 0,
    currency: 'coins',
  },
  {
    id: 'matte',
    name: 'Matte Finish',
    subtitle: 'Stealth flat satin wrap',
    price: 300,
    currency: 'coins',
  },
];

export const BIKE_CUSTOM_STICKERS: BikeCustomOptionSpec<BikeCustomStickerId>[] = [
  {
    id: 'none',
    name: 'No Sticker',
    subtitle: 'Clean stock fairing',
    price: 0,
    currency: 'coins',
  },
  {
    id: 'pakistan-flag',
    name: 'Pakistan Flag',
    subtitle: 'Green & White crescent flag',
    price: 100,
    currency: 'diamonds',
    swatchHex: '#15803D',
  },
  {
    id: '786',
    name: '786 Emblem',
    subtitle: 'Golden 786 lucky badge',
    price: 50,
    currency: 'diamonds',
    swatchHex: '#FACC15',
  },
  {
    id: 'fire',
    name: 'Fire Design',
    subtitle: 'Blazing street flame decal',
    price: 800,
    currency: 'coins',
    swatchHex: '#F97316',
  },
  {
    id: 'lightning',
    name: 'Lightning Design',
    subtitle: 'Electric neon thunder bolt',
    price: 75,
    currency: 'diamonds',
    swatchHex: '#38BDF8',
  },
];

export const BIKE_CUSTOM_TYRES: BikeCustomOptionSpec<BikeCustomTyreType>[] = [
  {
    id: 'thin',
    name: 'Thin Tyre',
    subtitle: 'Classic sleek street profile',
    price: 0,
    currency: 'coins',
  },
  {
    id: 'thick',
    name: 'Thick Tyre',
    subtitle: 'Wide racing grip rear tyre',
    price: 400,
    currency: 'coins',
  },
];

export const BIKE_CUSTOM_RIMS: BikeCustomOptionSpec<BikeCustomRimColor>[] = [
  {
    id: 'silver',
    name: 'Silver Rim',
    subtitle: 'Polished chrome alloy',
    price: 0,
    currency: 'coins',
    swatchHex: '#E2E8F0',
  },
  {
    id: 'black',
    name: 'Black Rim',
    subtitle: 'Stealth carbon matte alloy',
    price: 300,
    currency: 'coins',
    swatchHex: '#1E293B',
  },
  {
    id: 'golden',
    name: 'Golden Rim',
    subtitle: '24K anodized racing rim',
    price: 500,
    currency: 'coins',
    swatchHex: '#FACC15',
  },
];

export const BIKE_CUSTOM_HORNS: BikeCustomOptionSpec<BikeCustomHornId>[] = [
  {
    id: 'normal',
    name: 'Normal Horn',
    subtitle: 'Classic Karachi bike beep',
    price: 0,
    currency: 'coins',
  },
  {
    id: 'truck',
    name: 'Truck Horn',
    subtitle: 'Deep highway brass air-horn',
    price: 600,
    currency: 'coins',
  },
  {
    id: 'sport',
    name: 'Sport Horn',
    subtitle: 'Sharp twin-tone superbike blast',
    price: 80,
    currency: 'diamonds',
  },
];

export const BIKE_CUSTOM_LIGHTS: BikeCustomOptionSpec<BikeCustomLightColor>[] = [
  {
    id: 'white',
    name: 'White Light',
    subtitle: 'Bright crystal LED glow',
    price: 0,
    currency: 'coins',
    swatchHex: '#F8FAFC',
  },
  {
    id: 'blue',
    name: 'Blue Light',
    subtitle: 'Neon ice-blue night glow',
    price: 400,
    currency: 'coins',
    swatchHex: '#38BDF8',
  },
  {
    id: 'red',
    name: 'Red Light',
    subtitle: 'Demon crimson night glow',
    price: 400,
    currency: 'coins',
    swatchHex: '#EF4444',
  },
];

const VALID_COLOR_IDS = new Set<string>(BIKE_CUSTOM_COLORS.map((c) => c.id));
const VALID_STICKER_IDS = new Set<string>(BIKE_CUSTOM_STICKERS.map((s) => s.id));
const VALID_FINISH_IDS = new Set<string>(['shiny', 'matte']);
const VALID_TYRE_IDS = new Set<string>(['thin', 'thick']);
const VALID_RIM_IDS = new Set<string>(['silver', 'black', 'golden']);
const VALID_HORN_IDS = new Set<string>(['normal', 'truck', 'sport']);
const VALID_LIGHT_IDS = new Set<string>(['white', 'blue', 'red']);

export function getCustomOptionKey(
  category: 'color' | 'finish' | 'sticker' | 'tyre' | 'rim' | 'horn' | 'light',
  id: string
): string {
  return `${category}:${id}`;
}

export function getBikeCustomColorSpec(
  colorId: BikeCustomColorId | undefined
): BikeCustomColorSpec | null {
  if (!colorId || colorId === 'default') return null;
  return BIKE_CUSTOM_COLORS.find((c) => c.id === colorId) ?? null;
}

export function sanitizeJacketName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[^A-Za-z0-9 ]/g, '')
    .trim()
    .toUpperCase()
    .slice(0, 8);
}

export function sanitizeNumberPlate(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[^A-Za-z0-9\- ]/g, '')
    .trim()
    .toUpperCase()
    .slice(0, 10);
}

export function sanitizeBikeCustomConfig(raw: unknown): BikeCustomConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_BIKE_CUSTOM };
  }
  const obj = raw as Record<string, unknown>;
  return {
    colorId:
      typeof obj.colorId === 'string' && VALID_COLOR_IDS.has(obj.colorId)
        ? (obj.colorId as BikeCustomColorId)
        : 'default',
    finish:
      typeof obj.finish === 'string' && VALID_FINISH_IDS.has(obj.finish)
        ? (obj.finish as BikeCustomFinish)
        : 'shiny',
    stickerId:
      typeof obj.stickerId === 'string' && VALID_STICKER_IDS.has(obj.stickerId)
        ? (obj.stickerId as BikeCustomStickerId)
        : 'none',
    jacketName: sanitizeJacketName(obj.jacketName),
    numberPlate: sanitizeNumberPlate(obj.numberPlate),
    tyreType:
      typeof obj.tyreType === 'string' && VALID_TYRE_IDS.has(obj.tyreType)
        ? (obj.tyreType as BikeCustomTyreType)
        : 'thin',
    rimColor:
      typeof obj.rimColor === 'string' && VALID_RIM_IDS.has(obj.rimColor)
        ? (obj.rimColor as BikeCustomRimColor)
        : 'silver',
    hornSound:
      typeof obj.hornSound === 'string' && VALID_HORN_IDS.has(obj.hornSound)
        ? (obj.hornSound as BikeCustomHornId)
        : 'normal',
    lightColor:
      typeof obj.lightColor === 'string' && VALID_LIGHT_IDS.has(obj.lightColor)
        ? (obj.lightColor as BikeCustomLightColor)
        : 'white',
  };
}

export function loadBikeCustomState(): BikeCustomState {
  return {
    unlockedOptionIds: [],
    byBike: {},
  };
}

export function sanitizeBikeCustomState(raw: unknown): BikeCustomState {
  if (!raw || typeof raw !== 'object') return loadBikeCustomState();
  const obj = raw as Record<string, unknown>;
  const unlockedOptionIds = Array.isArray(obj.unlockedOptionIds)
    ? Array.from(
        new Set(
          obj.unlockedOptionIds
            .filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 40)
            .slice(0, 60)
        )
      )
    : [];
  const byBike: Record<string, BikeCustomConfig> = {};
  if (obj.byBike && typeof obj.byBike === 'object') {
    const entries = Object.entries(obj.byBike as Record<string, unknown>).slice(0, 30);
    for (const [bikeKey, val] of entries) {
      if (typeof bikeKey !== 'string' || !bikeKey.trim()) continue;
      const normKey = normalizeBikeId(bikeKey);
      byBike[normKey] = sanitizeBikeCustomConfig(val);
    }
  }
  return { unlockedOptionIds, byBike };
}

export function getBikeCustomForBike(
  state: BikeCustomState | undefined | null,
  bikeId: BikeId
): BikeCustomConfig {
  if (!state) return { ...DEFAULT_BIKE_CUSTOM };
  const norm = normalizeBikeId(bikeId);
  const found = state.byBike[norm];
  return found ? { ...DEFAULT_BIKE_CUSTOM, ...found } : { ...DEFAULT_BIKE_CUSTOM };
}

export function isCustomOptionUnlocked(
  state: BikeCustomState | undefined | null,
  optionKey: string,
  price: number
): boolean {
  if (price <= 0) return true;
  return Boolean(state?.unlockedOptionIds.includes(optionKey));
}

export function hasAnyBikeCustom(cfg: BikeCustomConfig | undefined | null): boolean {
  if (!cfg) return false;
  return (
    cfg.colorId !== 'default' ||
    cfg.finish !== 'shiny' ||
    cfg.stickerId !== 'none' ||
    cfg.jacketName.trim().length > 0 ||
    cfg.numberPlate.trim().length > 0 ||
    cfg.tyreType !== 'thin' ||
    cfg.rimColor !== 'silver' ||
    cfg.hornSound !== 'normal' ||
    cfg.lightColor !== 'white'
  );
}
