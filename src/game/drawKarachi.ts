// Karachi art & 2.5D perspective renderer:
// 5 Themes (Saddar, Tariq Road, Sea View Clifton, Night Mode, Super Highway M-9)
// 6 Bikes (70cc Red, 70cc Black, 125cc Red, 125cc Black, Heavy Bike 250cc, Super Bike 1000cc Golden)

import { BikeId, LevelTheme, WeatherType, getBikeConfig } from './config';
import { BikeSkinId, getSkinSpec } from './shop';
import { BpCosmeticsLoadout } from './battlePass';
import { BikeCustomConfig, BikeCustomLightColor, getBikeCustomColorSpec } from './bikeCustom';
import karachiNightBgUrl from '../assets/images/karachi_night_bg_1795498294343.jpg';
import karachiSunnyBgUrl from '../assets/images/karachi_sunny_bg_1795498294779.jpg';
import karachiRainyBgUrl from '../assets/images/karachi_rainy_bg_1795498294879.jpg';

const HOME_BG_URLS: Record<WeatherType, string> = {
  night: karachiNightBgUrl,
  sunny: karachiSunnyBgUrl,
  rainy: karachiRainyBgUrl,
};

const homeBackdropCache: Partial<Record<WeatherType, HTMLImageElement>> = {};

function getHomeBackdropImage(weather: WeatherType): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  let img = homeBackdropCache[weather];
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = HOME_BG_URLS[weather];
    homeBackdropCache[weather] = img;
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export interface HomeSceneOptions {
  riderName?: string;
  bikeId?: BikeId;
  skinId?: BikeSkinId;
  bpCosmetics?: BpCosmeticsLoadout;
  bikeCenterX?: number;
  bikeCustom?: BikeCustomConfig;
}

export const ROAD_PERSP_K = 0.055;

// Exact 4-lane road positions: Lane 0 = 15%, Lane 1 = 38%, Lane 2 = 62%, Lane 3 = 85% of full road width
// Normalized road coordinates u in [-1, +1]: u = 2 * pct - 1 => [-0.70, -0.24, +0.24, +0.70]
const LANE_U_STOPS = [-0.7, -0.24, 0.24, 0.7] as const;

export function laneToRoadU(lane: number): number {
  if (lane <= 0) return LANE_U_STOPS[0] + lane * 0.46;
  if (lane >= 3) return LANE_U_STOPS[3] + (lane - 3) * 0.46;
  const idx = Math.floor(lane);
  const frac = lane - idx;
  return LANE_U_STOPS[idx] + (LANE_U_STOPS[idx + 1] - LANE_U_STOPS[idx]) * frac;
}

export type LeftPropType =
  | 'date_palms'
  | 'shop_biryani'
  | 'shop_chai'
  | 'shop_mobile'
  | 'shop_clothes'
  | 'masjid'
  | 'bus_stop'
  | 'parking_cycle'
  | 'highway_hill';

export type RightPropType =
  | 'landmark_mazar'
  | 'landmark_dotalwar'
  | 'landmark_oceanmall'
  | 'neem_walkers'
  | 'sign_welcome'
  | 'sign_seaview'
  | 'sign_saddar'
  | 'sign_highway'
  | 'vendor_fruit'
  | 'vendor_chai'
  | 'vendor_thela'
  | 'seaview_palms'
  | 'highway_hill';

export type RoadsidePropType = LeftPropType | RightPropType;

export interface BuildingSpec {
  id: number;
  side: -1 | 1;
  z: number;
  height: number;
  width: number;
  depth: number;
  facadeColor: string;
  sideColor: string;
  trimColor: string;
  awningColor: string;
  shutterColor: string;
  floors: number;
  hasClockArch: boolean;
  hasPalm: boolean;
  hasLamp: boolean;
  propType: RoadsidePropType;
  landmark?: 'mazar' | 'dotalwar' | 'seaview' | 'oceanmall';
  shopSign?: {
    title: string;
    bg: string;
    text: string;
    border: string;
  };
}

const LEFT_SHOP_SIGNS: Record<'shop_biryani' | 'shop_chai' | 'shop_mobile' | 'shop_clothes', { title: string; bg: string; text: string; border: string }[]> = {
  shop_biryani: [
    { title: 'BIRYANI HOUSE', bg: '#DC2626', text: '#FEF08A', border: '#FACC15' },
    { title: 'STUDENT BIRYANI', bg: '#B91C1C', text: '#FFFFFF', border: '#FDE047' },
  ],
  shop_chai: [
    { title: 'TEA CAFE', bg: '#15803D', text: '#FEF9C3', border: '#FACC15' },
    { title: 'QUETTA TEA', bg: '#047857', text: '#FFFFFF', border: '#FDE047' },
  ],
  shop_mobile: [
    { title: 'MOBILE SHOP', bg: '#0284C7', text: '#FFFFFF', border: '#38BDF8' },
    { title: 'SADDAR MOBILES', bg: '#1D4ED8', text: '#FEF08A', border: '#60A5FA' },
  ],
  shop_clothes: [
    { title: 'TARIQ FABRICS', bg: '#BE185D', text: '#FEF9C3', border: '#F472B6' },
    { title: 'KARACHI SUITS', bg: '#7C3AED', text: '#FFFFFF', border: '#C084FC' },
    { title: 'FASHION MARKET', bg: '#DB2777', text: '#FEF08A', border: '#FDE047' },
    { title: 'SILK & LAWN', bg: '#0F766E', text: '#FEF9C3', border: '#2DD4BF' },
  ],
};

const LEFT_LOOPS: Record<LevelTheme, LeftPropType[]> = {
  saddar: ['shop_biryani', 'date_palms', 'bus_stop', 'shop_chai', 'masjid', 'shop_mobile', 'parking_cycle', 'date_palms'],
  tariq: ['shop_clothes', 'date_palms', 'shop_clothes', 'bus_stop', 'shop_chai', 'masjid', 'shop_clothes', 'parking_cycle'],
  clifton: ['date_palms', 'shop_chai', 'date_palms', 'bus_stop', 'masjid', 'date_palms', 'parking_cycle', 'shop_biryani'],
  night: ['shop_biryani', 'date_palms', 'shop_mobile', 'bus_stop', 'masjid', 'shop_chai', 'parking_cycle', 'shop_clothes'],
  highway: ['highway_hill', 'date_palms', 'shop_chai', 'highway_hill', 'masjid', 'parking_cycle', 'highway_hill', 'bus_stop'],
};

const RIGHT_LOOPS: Record<LevelTheme, RightPropType[]> = {
  saddar: ['vendor_fruit', 'neem_walkers', 'sign_saddar', 'landmark_mazar', 'vendor_chai', 'neem_walkers', 'sign_welcome', 'landmark_oceanmall', 'vendor_thela', 'landmark_dotalwar'],
  tariq: ['landmark_oceanmall', 'neem_walkers', 'vendor_chai', 'sign_welcome', 'landmark_dotalwar', 'vendor_fruit', 'neem_walkers', 'landmark_mazar', 'vendor_thela'],
  clifton: ['seaview_palms', 'sign_seaview', 'vendor_chai', 'landmark_dotalwar', 'seaview_palms', 'vendor_fruit', 'landmark_oceanmall', 'seaview_palms', 'neem_walkers'],
  night: ['landmark_oceanmall', 'sign_welcome', 'vendor_chai', 'landmark_mazar', 'neem_walkers', 'sign_seaview', 'landmark_dotalwar', 'vendor_fruit', 'sign_saddar'],
  highway: ['highway_hill', 'sign_highway', 'neem_walkers', 'highway_hill', 'vendor_chai', 'sign_welcome', 'highway_hill', 'landmark_mazar'],
};

export interface PuffParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
}

const SADDAR_PALETTES = [
  { facade: '#F5E4C8', side: '#DFC7A2', trim: '#FFF8EB', awning: '#16A34A', shutter: '#1B6B58' },
  { facade: '#F3D8BA', side: '#DBBA96', trim: '#FDF4E7', awning: '#E11D48', shutter: '#1E5B4C' },
  { facade: '#F8EFE0', side: '#E1D3BE', trim: '#FFFFFF', awning: '#0284C7', shutter: '#0F766E' },
  { facade: '#EED3A7', side: '#D6B785', trim: '#FAF0DC', awning: '#EA580C', shutter: '#245849' },
  { facade: '#E3F0F2', side: '#C6DCE0', trim: '#F8FDFF', awning: '#CA8A04', shutter: '#155E75' },
  { facade: '#F4DCD4', side: '#DCBEB5', trim: '#FFF5F2', awning: '#15803D', shutter: '#1E6050' },
];

const TARIQ_PALETTES = [
  { facade: '#FFF1F2', side: '#FFE4E6', trim: '#FFFFFF', awning: '#E11D48', shutter: '#0284C7' },
  { facade: '#FEF3C7', side: '#FDE68A', trim: '#FFFBEB', awning: '#7C3AED', shutter: '#1D4ED8' },
  { facade: '#E0F2FE', side: '#BAE6FD', trim: '#F0F9FF', awning: '#16A34A', shutter: '#0F766E' },
  { facade: '#FCE7F3', side: '#FBCFE8', trim: '#FDF2F8', awning: '#DB2777', shutter: '#0369A1' },
  { facade: '#ECFDF5', side: '#D1FAE5', trim: '#FFFFFF', awning: '#CA8A04', shutter: '#0F766E' },
];

const CLIFTON_PALETTES = [
  { facade: '#FFFFFF', side: '#E0F2FE', trim: '#F8FAFC', awning: '#0284C7', shutter: '#0EA5E9' },
  { facade: '#F0F9FF', side: '#DBEAFE', trim: '#FFFFFF', awning: '#14B8A6', shutter: '#0284C7' },
  { facade: '#FEF9C3', side: '#FDE68A', trim: '#FFFFFF', awning: '#F59E0B', shutter: '#0369A1' },
  { facade: '#F8FAFC', side: '#CBD5E1', trim: '#FFFFFF', awning: '#16A34A', shutter: '#0E7490' },
];

const HIGHWAY_PALETTES = [
  { facade: '#F3E5D0', side: '#DFC9A8', trim: '#FFFFFF', awning: '#16A34A', shutter: '#0369A1' },
  { facade: '#E2E8F0', side: '#CBD5E1', trim: '#F8FAFC', awning: '#EA580C', shutter: '#334155' },
  { facade: '#FEF3C7', side: '#FDE68A', trim: '#FFFFFF', awning: '#0284C7', shutter: '#0F766E' },
];

const NIGHT_PALETTES = [
  { facade: '#162544', side: '#0F1B33', trim: '#29406B', awning: '#1D4ED8', shutter: '#FDE047' },
  { facade: '#1B2B4B', side: '#111F3A', trim: '#324B7A', awning: '#0F766E', shutter: '#FBBF24' },
  { facade: '#18233C', side: '#0E172A', trim: '#2A3B63', awning: '#9333EA', shutter: '#FEF08A' },
  { facade: '#1E293B', side: '#0F172A', trim: '#334155', awning: '#BE123C', shutter: '#FDE68A' },
];

export function createBuilding(
  id: number,
  side: -1 | 1,
  z: number,
  theme: LevelTheme = 'saddar'
): BuildingSpec {
  const paletteList =
    theme === 'night'
      ? NIGHT_PALETTES
      : theme === 'tariq'
        ? TARIQ_PALETTES
        : theme === 'clifton'
          ? CLIFTON_PALETTES
          : theme === 'highway'
            ? HIGHWAY_PALETTES
            : SADDAR_PALETTES;

  const palette = paletteList[id % paletteList.length];
  const seed = ((id * 9301 + 49297) % 233280) / 233280;
  const seed2 = (((id + 7) * 9301 + 49297) % 233280) / 233280;

  const sideIndex = Math.floor(id / 2);
  const propType: RoadsidePropType =
    side === -1
      ? LEFT_LOOPS[theme][sideIndex % LEFT_LOOPS[theme].length]
      : RIGHT_LOOPS[theme][sideIndex % RIGHT_LOOPS[theme].length];

  const landmark: BuildingSpec['landmark'] =
    propType === 'landmark_mazar'
      ? 'mazar'
      : propType === 'landmark_dotalwar'
        ? 'dotalwar'
        : propType === 'landmark_oceanmall'
          ? 'oceanmall'
          : propType === 'seaview_palms'
            ? 'seaview'
            : undefined;

  let shopSign: BuildingSpec['shopSign'] = undefined;
  if (
    propType === 'shop_biryani' ||
    propType === 'shop_chai' ||
    propType === 'shop_mobile' ||
    propType === 'shop_clothes'
  ) {
    const signList = LEFT_SHOP_SIGNS[propType];
    shopSign = signList[sideIndex % signList.length];
  }

  return {
    id,
    side,
    z,
    height:
      propType === 'landmark_dotalwar' || propType === 'landmark_oceanmall'
        ? 1.52
        : propType === 'landmark_mazar' || propType === 'masjid'
          ? 1.32
          : propType === 'highway_hill'
            ? 0.95 + seed * 0.45
            : theme === 'highway'
              ? 0.62 + seed * 0.28
              : 0.88 + seed * 0.42,
    width: landmark || propType === 'masjid' ? 1.24 : 0.96 + seed2 * 0.3,
    depth: landmark ? 2.25 : 2.0,
    facadeColor: palette.facade,
    sideColor: palette.side,
    trimColor: palette.trim,
    awningColor: palette.awning,
    shutterColor: palette.shutter,
    floors: theme === 'highway' ? 2 : 2 + (id % 3),
    hasClockArch: theme === 'saddar' && id % 4 === 0,
    hasPalm: propType === 'date_palms' || propType === 'seaview_palms' || theme === 'clifton',
    hasLamp: sideIndex % 2 === 0 || theme === 'night' || theme === 'tariq',
    propType,
    landmark,
    shopSign,
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function drawKarachiSky(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  time: number,
  theme: LevelTheme = 'saddar',
  weather: WeatherType = 'sunny'
) {
  const isNight = weather === 'night' || theme === 'night';
  const isRainy = !isNight && weather === 'rainy';

  if (isNight) {
    // Deep photorealistic Karachi midnight sky
    const nightGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    nightGrad.addColorStop(0, '#020611');
    nightGrad.addColorStop(0.45, '#071329');
    nightGrad.addColorStop(0.82, '#0F2448');
    nightGrad.addColorStop(1, '#1B365E');
    ctx.fillStyle = nightGrad;
    ctx.fillRect(0, 0, w, horizonY + 4);

    // Crisp twinkling Karachi night stars
    for (let i = 0; i < 62; i++) {
      const sx = ((i * 197.37 + 0.13) % 1) * w;
      const sy = ((i * 73.19 + 0.05) % 0.82) * horizonY;
      const twinkle = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(time * (1.8 + (i % 4) * 0.7) + i * 2.3));
      const starR = i % 9 === 0 ? 1.55 : i % 3 === 0 ? 1.1 : 0.75;
      ctx.fillStyle = `rgba(241, 245, 249, ${twinkle.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, starR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Realistic glowing full moon with soft atmospheric halo & subtle lunar craters
    const moonX = w * 0.78;
    const moonY = Math.max(48, horizonY * 0.3);
    const moonR = Math.min(w, h) * 0.044;

    const outerHalo = ctx.createRadialGradient(moonX, moonY, moonR * 0.6, moonX, moonY, moonR * 4.4);
    outerHalo.addColorStop(0, 'rgba(226, 232, 240, 0.42)');
    outerHalo.addColorStop(0.35, 'rgba(148, 163, 184, 0.16)');
    outerHalo.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = outerHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 4.4, 0, Math.PI * 2);
    ctx.fill();

    const moonDisc = ctx.createRadialGradient(
      moonX - moonR * 0.25,
      moonY - moonR * 0.25,
      moonR * 0.1,
      moonX,
      moonY,
      moonR
    );
    moonDisc.addColorStop(0, '#FFFFFF');
    moonDisc.addColorStop(0.65, '#F1F5F9');
    moonDisc.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = moonDisc;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle realistic lunar maria shading
    ctx.fillStyle = 'rgba(100, 116, 139, 0.22)';
    ctx.beginPath();
    ctx.arc(moonX - moonR * 0.22, moonY - moonR * 0.12, moonR * 0.28, 0, Math.PI * 2);
    ctx.arc(moonX + moonR * 0.26, moonY + moonR * 0.18, moonR * 0.22, 0, Math.PI * 2);
    ctx.arc(moonX + moonR * 0.08, moonY - moonR * 0.34, moonR * 0.16, 0, Math.PI * 2);
    ctx.fill();

    const skyLineBase = horizonY + 1;

    // Distant warm Karachi city horizon glow
    const cityGlow = ctx.createLinearGradient(0, horizonY - 42, 0, horizonY + 4);
    cityGlow.addColorStop(0, 'rgba(251, 191, 36, 0)');
    cityGlow.addColorStop(0.65, 'rgba(251, 191, 36, 0.12)');
    cityGlow.addColorStop(1, 'rgba(245, 158, 11, 0.24)');
    ctx.fillStyle = cityGlow;
    ctx.fillRect(0, horizonY - 42, w, 46);

    // Distant Sea View coastal shimmering lights (left horizon)
    for (let s = 0; s < 26; s++) {
      const lx = w * (0.01 + s * 0.0115);
      const ly = skyLineBase - 2 - (s % 3) * 1.4;
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + s * 1.3);
      ctx.fillStyle = s % 3 === 0 ? `rgba(254, 240, 138, ${0.45 + pulse * 0.45})` : `rgba(251, 146, 60, ${0.35 + pulse * 0.4})`;
      ctx.beginPath();
      ctx.arc(lx, ly, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant Karachi high-rise silhouette
    const towers = [
      { x: 0.04, w: 0.06, h: 0.11 },
      { x: 0.11, w: 0.05, h: 0.16 },
      { x: 0.17, w: 0.06, h: 0.13 },
      { x: 0.69, w: 0.07, h: 0.19 },
      { x: 0.77, w: 0.08, h: 0.24 },
      { x: 0.87, w: 0.09, h: 0.16 },
    ];
    for (let idx = 0; idx < towers.length; idx++) {
      const t = towers[idx];
      const bh = horizonY * t.h;
      const bx = t.x * w;
      const bw = t.w * w;
      ctx.fillStyle = '#0A1529';
      ctx.fillRect(bx, skyLineBase - bh, bw, bh);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.48)';
      for (let wy = skyLineBase - bh + 4; wy < skyLineBase - 4; wy += 6) {
        for (let wx = bx + 3; wx < bx + bw - 4; wx += 5.5) {
          if ((Math.floor(wx) + Math.floor(wy) + idx) % 3 !== 0) {
            ctx.fillRect(wx, wy, 2.2, 2.4);
          }
        }
      }
    }

    // Mazar-e-Quaid subtle luminous white marble dome in background (left-center)
    const mqX = w * 0.34;
    const mqW = Math.min(w * 0.12, 64);
    const mqH = Math.min(horizonY * 0.22, 46);
    const mqGlow = ctx.createRadialGradient(mqX, skyLineBase - mqH * 0.55, 4, mqX, skyLineBase - mqH * 0.55, mqW * 1.15);
    mqGlow.addColorStop(0, 'rgba(254, 249, 195, 0.32)');
    mqGlow.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = mqGlow;
    ctx.beginPath();
    ctx.arc(mqX, skyLineBase - mqH * 0.55, mqW * 1.15, 0, Math.PI * 2);
    ctx.fill();

    const domeGrad = ctx.createLinearGradient(mqX - mqW * 0.3, skyLineBase - mqH, mqX + mqW * 0.3, skyLineBase);
    domeGrad.addColorStop(0, '#E2E8F0');
    domeGrad.addColorStop(0.5, '#FEF9C3');
    domeGrad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = domeGrad;
    // Mausoleum base
    ctx.beginPath();
    ctx.moveTo(mqX - mqW * 0.48, skyLineBase);
    ctx.lineTo(mqX - mqW * 0.42, skyLineBase - mqH * 0.52);
    ctx.lineTo(mqX + mqW * 0.42, skyLineBase - mqH * 0.52);
    ctx.lineTo(mqX + mqW * 0.48, skyLineBase);
    ctx.closePath();
    ctx.fill();
    // White marble dome
    ctx.beginPath();
    ctx.arc(mqX, skyLineBase - mqH * 0.52, mqW * 0.27, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    // Dark Moorish arch entrance
    ctx.fillStyle = '#0B162C';
    ctx.beginPath();
    ctx.arc(mqX, skyLineBase - mqH * 0.14, mqW * 0.09, Math.PI, 0);
    ctx.lineTo(mqX + mqW * 0.09, skyLineBase);
    ctx.lineTo(mqX - mqW * 0.09, skyLineBase);
    ctx.closePath();
    ctx.fill();

    // Do Talwar illuminated Clifton twin towers & curved twin-sword monument (right-center)
    const dtX = w * 0.61;
    const dtH = Math.min(horizonY * 0.3, 68);
    const dtW = Math.min(w * 0.032, 16);
    for (const side of [-1, 1]) {
      const tx = dtX + side * (dtW * 1.15);
      const tGrad = ctx.createLinearGradient(tx, skyLineBase - dtH, tx, skyLineBase);
      tGrad.addColorStop(0, '#1E293B');
      tGrad.addColorStop(0.55, '#334155');
      tGrad.addColorStop(1, '#FDE68A');
      ctx.fillStyle = tGrad;
      ctx.fillRect(tx - dtW * 0.45, skyLineBase - dtH, dtW * 0.9, dtH);
      // Warm illuminated window strips
      ctx.fillStyle = 'rgba(254, 240, 138, 0.68)';
      for (let wy = skyLineBase - dtH + 4; wy < skyLineBase - 6; wy += 5) {
        ctx.fillRect(tx - dtW * 0.3, wy, dtW * 0.6, 1.8);
      }
    }
    // Glowing white Do Talwar twin curved swords silhouette at base
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(dtX - dtW * 0.4, skyLineBase);
    ctx.quadraticCurveTo(dtX - dtW * 0.7, skyLineBase - dtH * 0.25, dtX - dtW * 0.15, skyLineBase - dtH * 0.46);
    ctx.moveTo(dtX + dtW * 0.4, skyLineBase);
    ctx.quadraticCurveTo(dtX + dtW * 0.7, skyLineBase - dtH * 0.25, dtX + dtW * 0.15, skyLineBase - dtH * 0.46);
    ctx.stroke();

    const mist = ctx.createLinearGradient(0, horizonY - 16, 0, horizonY + 8);
    mist.addColorStop(0, 'rgba(15, 23, 42, 0)');
    mist.addColorStop(1, 'rgba(30, 58, 138, 0.28)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, horizonY - 16, w, 24);
    return;
  }

  // DAYLIGHT OR RAINY MONSOON SKY GRADIENTS
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  if (isRainy) {
    skyGrad.addColorStop(0, '#334155');
    skyGrad.addColorStop(0.5, '#475569');
    skyGrad.addColorStop(0.85, '#64748B');
    skyGrad.addColorStop(1, '#94A3B8');
  } else if (theme === 'highway') {
    skyGrad.addColorStop(0, '#0284C7');
    skyGrad.addColorStop(0.5, '#38BDF8');
    skyGrad.addColorStop(0.84, '#BAE6FD');
    skyGrad.addColorStop(1, '#FEF3C7');
  } else if (theme === 'tariq') {
    skyGrad.addColorStop(0, '#38BDF8');
    skyGrad.addColorStop(0.55, '#7DD3FC');
    skyGrad.addColorStop(0.88, '#E0F2FE');
    skyGrad.addColorStop(1, '#FEF3C7');
  } else if (theme === 'clifton') {
    skyGrad.addColorStop(0, '#0EA5E9');
    skyGrad.addColorStop(0.52, '#38BDF8');
    skyGrad.addColorStop(0.84, '#BAE6FD');
    skyGrad.addColorStop(1, '#E0F2FE');
  } else {
    skyGrad.addColorStop(0, '#22A8F0');
    skyGrad.addColorStop(0.52, '#6CCDFB');
    skyGrad.addColorStop(0.86, '#CBEFFD');
    skyGrad.addColorStop(1, '#FEF7D6');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, horizonY + 4);

  if (!isRainy) {
    const sunX = w * 0.82;
    const sunY = Math.max(44, horizonY * 0.34);
    const sunR = Math.min(w, h) * 0.058;

    const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 3.2);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.88)');
    glow.addColorStop(0.42, 'rgba(254, 249, 195, 0.38)');
    glow.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(time * 0.14);
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.lineWidth = Math.max(2, sunR * 0.14);
    ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * sunR * 1.28, Math.sin(a) * sunR * 1.28);
      ctx.lineTo(Math.cos(a) * sunR * 1.72, Math.sin(a) * sunR * 1.72);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(sunX - sunR * 0.18, sunY - sunR * 0.18, sunR * 0.52, 0, Math.PI * 2);
    ctx.fill();
  }

  const clouds = isRainy
    ? [
        { base: 0.08, y: 0.22, scale: 1.35, speed: 16 },
        { base: 0.34, y: 0.18, scale: 1.45, speed: 13 },
        { base: 0.62, y: 0.26, scale: 1.3, speed: 15 },
        { base: 0.86, y: 0.2, scale: 1.25, speed: 12 },
        { base: 0.22, y: 0.44, scale: 1.15, speed: 10 },
      ]
    : [
        { base: 0.14, y: 0.28, scale: 1.0, speed: 6 },
        { base: 0.48, y: 0.2, scale: 0.85, speed: 4.5 },
        { base: 0.72, y: 0.48, scale: 0.72, speed: 5.2 },
        { base: 0.26, y: 0.56, scale: 0.65, speed: 3.8 },
      ];
  for (const c of clouds) {
    const cx = ((c.base * w + time * c.speed) % (w + 180)) - 90;
    const cy = horizonY * c.y;
    const r = Math.min(w, h) * 0.036 * c.scale;
    ctx.fillStyle = isRainy ? 'rgba(51, 65, 85, 0.82)' : 'rgba(255, 255, 255, 0.86)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.95, cy - r * 0.28, r * 0.88, 0, Math.PI * 2);
    ctx.arc(cx + r * 1.85, cy, r * 0.76, 0, Math.PI * 2);
    ctx.arc(cx - r * 0.82, cy + r * 0.12, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
  }

  const skyLineBase = horizonY + 1;

  if (theme === 'clifton') {
    const seaH = Math.max(20, horizonY * 0.16);
    const seaGrad = ctx.createLinearGradient(0, skyLineBase - seaH, 0, skyLineBase);
    seaGrad.addColorStop(0, '#0369A1');
    seaGrad.addColorStop(0.55, '#0284C7');
    seaGrad.addColorStop(1, '#38BDF8');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, skyLineBase - seaH, w, seaH);

    // Sparkling Arabian Sea wave crests
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let i = 0; i < 18; i++) {
      const wx = (i * 83 + time * 20) % w;
      const wy = skyLineBase - seaH * (0.2 + (i % 4) * 0.19);
      ctx.fillRect(wx, wy, 16 + (i % 3) * 6, 1.8);
    }

    // Gentle coastal sea breeze (Hawa) wisps drifting in sky
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let b = 0; b < 4; b++) {
      const bx = ((b * 0.27 * w + time * (48 + b * 8)) % (w + 140)) - 70;
      const by = horizonY * (0.58 + b * 0.08);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + 28, by - 5, bx + 56, by + 2);
      ctx.stroke();
    }
    return;
  }

  if (theme === 'highway') {
    // Dramatic multi-layered Sindh Pahaar (rocky mountain ranges) along M-9 Super Highway horizon
    // Back distant hazy range
    ctx.fillStyle = isRainy ? '#475569' : '#94A3B8';
    ctx.beginPath();
    ctx.moveTo(0, skyLineBase);
    ctx.lineTo(w * 0.08, skyLineBase - horizonY * 0.22);
    ctx.lineTo(w * 0.21, skyLineBase - horizonY * 0.34);
    ctx.lineTo(w * 0.34, skyLineBase - horizonY * 0.17);
    ctx.lineTo(w * 0.47, skyLineBase - horizonY * 0.28);
    ctx.lineTo(w * 0.62, skyLineBase - horizonY * 0.15);
    ctx.lineTo(w * 0.76, skyLineBase - horizonY * 0.36);
    ctx.lineTo(w * 0.91, skyLineBase - horizonY * 0.24);
    ctx.lineTo(w, skyLineBase - horizonY * 0.14);
    ctx.lineTo(w, skyLineBase);
    ctx.closePath();
    ctx.fill();

    // Mid rugged Sindh ochre/terracotta mountains
    const mtnGrad = ctx.createLinearGradient(0, skyLineBase - horizonY * 0.28, 0, skyLineBase);
    mtnGrad.addColorStop(0, isRainy ? '#64748B' : '#B48358');
    mtnGrad.addColorStop(1, isRainy ? '#475569' : '#8C5F3C');
    ctx.fillStyle = mtnGrad;
    ctx.beginPath();
    ctx.moveTo(0, skyLineBase);
    ctx.lineTo(w * 0.05, skyLineBase - horizonY * 0.15);
    ctx.lineTo(w * 0.16, skyLineBase - horizonY * 0.26);
    ctx.lineTo(w * 0.29, skyLineBase - horizonY * 0.11);
    ctx.lineTo(w * 0.41, skyLineBase - horizonY * 0.21);
    ctx.lineTo(w * 0.56, skyLineBase - horizonY * 0.08);
    ctx.lineTo(w * 0.69, skyLineBase - horizonY * 0.25);
    ctx.lineTo(w * 0.84, skyLineBase - horizonY * 0.14);
    ctx.lineTo(w * 0.95, skyLineBase - horizonY * 0.22);
    ctx.lineTo(w, skyLineBase - horizonY * 0.09);
    ctx.lineTo(w, skyLineBase);
    ctx.closePath();
    ctx.fill();

    // Warm sunlit mountain ridge highlights
    if (!isRainy) {
      ctx.fillStyle = 'rgba(254, 243, 199, 0.22)';
      ctx.beginPath();
      ctx.moveTo(w * 0.16, skyLineBase - horizonY * 0.26);
      ctx.lineTo(w * 0.22, skyLineBase - horizonY * 0.16);
      ctx.lineTo(w * 0.18, skyLineBase - horizonY * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w * 0.69, skyLineBase - horizonY * 0.25);
      ctx.lineTo(w * 0.77, skyLineBase - horizonY * 0.14);
      ctx.lineTo(w * 0.72, skyLineBase - horizonY * 0.14);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  ctx.fillStyle = theme === 'tariq' ? '#D6E4EE' : '#D9E5EC';
  const blocks = [
    { x: 0.02, w: 0.1, h: 0.11 },
    { x: 0.11, w: 0.12, h: 0.16 },
    { x: 0.22, w: 0.09, h: 0.12 },
    { x: 0.31, w: 0.11, h: 0.15 },
    { x: 0.58, w: 0.1, h: 0.13 },
    { x: 0.67, w: 0.12, h: 0.17 },
    { x: 0.79, w: 0.11, h: 0.13 },
    { x: 0.89, w: 0.12, h: 0.15 },
  ];
  for (const b of blocks) {
    const bh = horizonY * b.h;
    ctx.fillRect(b.x * w, skyLineBase - bh, b.w * w, bh);
  }

  if (theme === 'saddar') {
    const towerX = w * 0.5;
    const towerW = Math.min(w * 0.075, 42);
    const towerH = Math.min(horizonY * 0.34, 88);
    const wingW = towerW * 2.2;
    const wingH = towerH * 0.42;

    ctx.fillStyle = '#E8D5B7';
    ctx.fillRect(towerX - wingW * 0.5, skyLineBase - wingH, wingW, wingH);
    ctx.fillRect(towerX - towerW * 0.36, skyLineBase - towerH * 0.82, towerW * 0.72, towerH * 0.82);
    ctx.beginPath();
    ctx.moveTo(towerX - towerW * 0.44, skyLineBase - towerH * 0.8);
    ctx.lineTo(towerX, skyLineBase - towerH * 1.16);
    ctx.lineTo(towerX + towerW * 0.44, skyLineBase - towerH * 0.8);
    ctx.closePath();
    ctx.fillStyle = '#D5B88E';
    ctx.fill();

    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.arc(towerX, skyLineBase - towerH * 0.64, towerW * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9C7E54';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const hazeGrad = ctx.createLinearGradient(0, horizonY - 16, 0, horizonY + 8);
  hazeGrad.addColorStop(0, 'rgba(255, 250, 230, 0)');
  hazeGrad.addColorStop(1, 'rgba(255, 250, 230, 0.55)');
  ctx.fillStyle = hazeGrad;
  ctx.fillRect(0, horizonY - 16, w, 24);
}

function drawPalmTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  isNight = false,
  time = 0,
  windStrength = 1.0
) {
  if (scale < 0.07) return;
  const trunkH = 74 * scale;
  const sway = Math.sin(time * (2.1 + windStrength * 0.9) + x * 0.03) * 5.2 * scale * windStrength;

  ctx.save();
  ctx.translate(x, baseY);

  // Lush green grass tuft at base of date palm
  ctx.fillStyle = isNight ? '#0B3B24' : '#16A34A';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16 * scale, 4.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Curved textured Khajoor trunk
  ctx.strokeStyle = isNight ? '#3B2820' : '#8B5A2B';
  ctx.lineWidth = Math.max(1.6, 7.2 * scale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(5 * scale + sway * 0.35, -trunkH * 0.52, 2.5 * scale + sway, -trunkH);
  ctx.stroke();

  // Subtle bark notches
  if (scale > 0.26) {
    ctx.strokeStyle = isNight ? 'rgba(15, 23, 42, 0.45)' : 'rgba(92, 54, 24, 0.45)';
    ctx.lineWidth = Math.max(0.8, 1.5 * scale);
    for (let k = 1; k <= 5; k++) {
      const t = k / 6;
      const ny = -trunkH * t;
      const nx = 3.2 * scale + sway * t;
      ctx.beginPath();
      ctx.moveTo(nx - 3 * scale, ny);
      ctx.lineTo(nx + 3 * scale, ny);
      ctx.stroke();
    }
  }

  const topX = 2.5 * scale + sway;
  const topY = -trunkH;

  // Golden date (khajoor) clusters tucked under the crown
  if (scale > 0.2) {
    ctx.fillStyle = isNight ? '#A16207' : '#D97706';
    ctx.beginPath();
    ctx.arc(topX - 4.5 * scale, topY + 6 * scale, 3.4 * scale, 0, Math.PI * 2);
    ctx.arc(topX + 4.5 * scale, topY + 6.5 * scale, 3.2 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  const frondAngles = [-2.6, -2.1, -1.55, -1.0, -0.45, 0.1, 2.95];
  for (let i = 0; i < frondAngles.length; i++) {
    const a = frondAngles[i] + sway * 0.008;
    const len = (29 + (i % 2) * 7) * scale;
    const ex = topX + Math.cos(a) * len;
    const ey = topY + Math.sin(a) * len + 9.5 * scale;
    ctx.strokeStyle = isNight
      ? i % 2 === 0
        ? '#0D4A2E'
        : '#14532D'
      : i % 2 === 0
        ? '#15803D'
        : '#22C55E';
    ctx.lineWidth = Math.max(1.5, 5.4 * scale);
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(
      topX + Math.cos(a) * len * 0.55,
      topY + Math.sin(a) * len * 0.44 - 5 * scale,
      ex,
      ey
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawNeemTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  isNight = false
) {
  if (scale < 0.08) return;
  ctx.save();
  ctx.translate(x, baseY);

  // Soft shade shadow on footpath/grass
  ctx.fillStyle = isNight ? 'rgba(2, 6, 23, 0.45)' : 'rgba(15, 23, 42, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 1 * scale, 26 * scale, 6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sturdy brown Neem trunk + forked branches
  const trunkH = 54 * scale;
  ctx.strokeStyle = isNight ? '#2B1F19' : '#6B4423';
  ctx.lineWidth = Math.max(2, 9.5 * scale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -trunkH * 0.65);
  ctx.moveTo(0, -trunkH * 0.52);
  ctx.lineTo(-10 * scale, -trunkH * 0.92);
  ctx.moveTo(0, -trunkH * 0.56);
  ctx.lineTo(11 * scale, -trunkH * 0.9);
  ctx.stroke();

  // Multi-layered lush shady Neem foliage crown
  const puffs = [
    { dx: -15, dy: -60, r: 19, c: isNight ? '#0B3B24' : '#15803D' },
    { dx: 16, dy: -58, r: 18, c: isNight ? '#0E4429' : '#166534' },
    { dx: 0, dy: -74, r: 23, c: isNight ? '#115132' : '#16A34A' },
    { dx: -11, dy: -72, r: 15, c: isNight ? '#145A38' : '#22C55E' },
    { dx: 12, dy: -70, r: 14, c: isNight ? '#145A38' : '#4ADE80' },
  ];
  for (const p of puffs) {
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.arc(p.dx * scale, p.dy * scale, p.r * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStreetLamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  side: -1 | 1,
  isNight = false
) {
  if (scale < 0.08) return;
  const poleH = 92 * scale;
  const armLen = 24 * scale * -side;

  ctx.save();
  ctx.translate(x, baseY);

  // Metallic tapered Karachi boulevard street light pole
  const poleGrad = ctx.createLinearGradient(-3 * scale, 0, 3 * scale, 0);
  poleGrad.addColorStop(0, isNight ? '#1E293B' : '#475569');
  poleGrad.addColorStop(0.5, isNight ? '#64748B' : '#CBD5E1');
  poleGrad.addColorStop(1, isNight ? '#0F172A' : '#334155');
  ctx.strokeStyle = poleGrad;
  ctx.lineWidth = Math.max(1.4, 3.8 * scale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -poleH);
  ctx.quadraticCurveTo(0, -poleH - 8 * scale, armLen, -poleH - 4 * scale);
  ctx.stroke();

  // Concrete pedestal collar at footpath base
  ctx.fillStyle = isNight ? '#1E293B' : '#64748B';
  ctx.fillRect(-3.6 * scale, -6 * scale, 7.2 * scale, 6 * scale);

  // Lamp housing fixture
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(armLen, -poleH - 5 * scale, 6.2 * scale, 2.4 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Street Lights ON at Night, OFF during Daytime ("raat me jalti hain, din me band")
  if (!isNight) {
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.ellipse(armLen, -poleH - 3.2 * scale, 4.2 * scale, 1.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Nighttime bright volumetric beam onto road
  const coneGrad = ctx.createLinearGradient(armLen, -poleH - 2 * scale, armLen * 1.45, 2 * scale);
  coneGrad.addColorStop(0, 'rgba(254, 243, 199, 0.36)');
  coneGrad.addColorStop(0.55, 'rgba(253, 224, 71, 0.16)');
  coneGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(armLen - 4 * scale, -poleH - 2 * scale);
  ctx.lineTo(armLen + 4 * scale, -poleH - 2 * scale);
  ctx.lineTo(armLen + 44 * scale, 4 * scale);
  ctx.lineTo(armLen - 44 * scale, 4 * scale);
  ctx.closePath();
  ctx.fill();

  // Road asphalt warm light pool spilling into the outer lane
  const poolX = armLen + -side * 16 * scale;
  const poolRx = 52 * scale;
  const poolRy = 14 * scale;
  const poolGrad = ctx.createRadialGradient(poolX, 1 * scale, 2 * scale, poolX, 1 * scale, poolRx);
  poolGrad.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
  poolGrad.addColorStop(0.6, 'rgba(251, 191, 36, 0.14)');
  poolGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = poolGrad;
  ctx.beginPath();
  ctx.ellipse(poolX, 1 * scale, poolRx, poolRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glowing lamp bulb halo
  const haloR = 32 * scale;
  const halo = ctx.createRadialGradient(
    armLen,
    -poleH - 2 * scale,
    1 * scale,
    armLen,
    -poleH - 2 * scale,
    haloR
  );
  halo.addColorStop(0, 'rgba(255, 251, 235, 0.98)');
  halo.addColorStop(0.35, 'rgba(253, 224, 71, 0.45)');
  halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(armLen, -poleH - 2 * scale, haloR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFBEB';
  ctx.beginPath();
  ctx.ellipse(armLen, -poleH - 2.5 * scale, 4.8 * scale, 2.2 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const UMBRELLA_COLORS = ['#EF4444', '#FACC15', '#0EA5E9', '#16A34A', '#EC4899', '#8B5CF6'];
const KURTA_COLORS = ['#F8FAFC', '#0EA5E9', '#16A34A', '#F59E0B', '#EC4899', '#64748B', '#1E293B'];

function drawFootpathPedestrian(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  seedId: number,
  time: number,
  isWalking: boolean,
  isRainy: boolean
) {
  if (scale < 0.13) return;
  const s = scale * 0.92;
  const stride = isWalking ? Math.sin(time * 6.5 + seedId * 1.7) * 3.8 * s : 0;
  const kurtaColor = KURTA_COLORS[Math.abs(seedId) % KURTA_COLORS.length];

  ctx.save();
  ctx.translate(x, baseY);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 7 * s, 2.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs / Shalwar
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = Math.max(1.3, 2.6 * s);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2 * s, -12 * s);
  ctx.lineTo(-2.5 * s - stride, 0);
  ctx.moveTo(2 * s, -12 * s);
  ctx.lineTo(2.5 * s + stride, 0);
  ctx.stroke();

  // Kurta / Shirt torso
  ctx.fillStyle = kurtaColor;
  drawRoundedRect(ctx, -5.2 * s, -27 * s, 10.4 * s, 16 * s, 2.8 * s);
  ctx.fill();

  // Head + black hair
  ctx.fillStyle = '#C98B63';
  ctx.beginPath();
  ctx.arc(0, -31.5 * s, 4 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(0, -33 * s, 3.8 * s, Math.PI, 0);
  ctx.fill();

  if (isRainy) {
    const sway = Math.sin(time * 3.2 + seedId) * 2 * s;
    const umbrellaColor = UMBRELLA_COLORS[Math.abs(seedId) % UMBRELLA_COLORS.length];
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = Math.max(1, 1.6 * s);
    ctx.beginPath();
    ctx.moveTo(3.5 * s, -21 * s);
    ctx.lineTo(2 * s + sway * 0.5, -43 * s);
    ctx.stroke();

    ctx.fillStyle = umbrellaColor;
    ctx.beginPath();
    ctx.arc(sway * 0.5, -39 * s, 14.5 * s, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawMasjidMinar(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  baseY: number,
  scale: number,
  side: -1 | 1,
  isNight: boolean
) {
  if (scale < 0.06) return;
  const s = scale;
  const dir = side; // expands away from road!
  const wallW = 86 * s;
  const wallH = 54 * s;
  const baseLeft = dir < 0 ? anchorX - wallW : anchorX;
  const mCx = baseLeft + wallW * 0.5;

  ctx.save();
  // Mosque white marble courtyard facade
  const marbleGrad = ctx.createLinearGradient(baseLeft, baseY - wallH, baseLeft + wallW, baseY);
  marbleGrad.addColorStop(0, isNight ? '#1E293B' : '#FFFFFF');
  marbleGrad.addColorStop(0.55, isNight ? '#334155' : '#F8FAFC');
  marbleGrad.addColorStop(1, isNight ? '#0F172A' : '#CBD5E1');
  ctx.fillStyle = marbleGrad;
  ctx.fillRect(baseLeft, baseY - wallH, wallW, wallH);

  // Emerald green decorative frieze band
  ctx.fillStyle = isNight ? '#065F46' : '#059669';
  ctx.fillRect(baseLeft, baseY - wallH, wallW, 6.5 * s);

  // Arched prayer hall portals
  for (let a = 0; a < 3; a++) {
    const ax = baseLeft + wallW * (0.2 + a * 0.3);
    ctx.fillStyle = isNight ? 'rgba(254, 240, 138, 0.72)' : '#0F766E';
    ctx.beginPath();
    ctx.arc(ax, baseY - wallH * 0.42, 7.5 * s, Math.PI, 0);
    ctx.lineTo(ax + 7.5 * s, baseY);
    ctx.lineTo(ax - 7.5 * s, baseY);
    ctx.closePath();
    ctx.fill();
  }

  // Central Mosque Dome + Golden Crescent Finial
  const domeR = 24 * s;
  const domeGrad = ctx.createRadialGradient(
    mCx - domeR * 0.3,
    baseY - wallH - domeR * 0.45,
    domeR * 0.1,
    mCx,
    baseY - wallH,
    domeR
  );
  domeGrad.addColorStop(0, isNight ? '#34D399' : '#FFFFFF');
  domeGrad.addColorStop(0.6, isNight ? '#059669' : '#DCFCE7');
  domeGrad.addColorStop(1, isNight ? '#064E3B' : '#86EFAC');
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.arc(mCx, baseY - wallH + 1, domeR, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Golden spire on dome
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = Math.max(1.2, 2.2 * s);
  ctx.beginPath();
  ctx.moveTo(mCx, baseY - wallH - domeR);
  ctx.lineTo(mCx, baseY - wallH - domeR - 10 * s);
  ctx.stroke();

  // Tall Slender Masjid Minar (visible from far down the road!)
  const minarX = dir < 0 ? anchorX - 15 * s : anchorX + 15 * s;
  const minarW = 14 * s;
  const minarH = 148 * s;

  if (isNight) {
    const mHalo = ctx.createRadialGradient(minarX, baseY - minarH, 2 * s, minarX, baseY - minarH, 34 * s);
    mHalo.addColorStop(0, 'rgba(52, 211, 153, 0.55)');
    mHalo.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = mHalo;
    ctx.beginPath();
    ctx.arc(minarX, baseY - minarH, 34 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  const minarGrad = ctx.createLinearGradient(minarX - minarW * 0.5, 0, minarX + minarW * 0.5, 0);
  minarGrad.addColorStop(0, isNight ? '#334155' : '#FFFFFF');
  minarGrad.addColorStop(0.55, isNight ? '#475569' : '#F1F5F9');
  minarGrad.addColorStop(1, isNight ? '#1E293B' : '#CBD5E1');
  ctx.fillStyle = minarGrad;
  ctx.beginPath();
  ctx.moveTo(minarX - minarW * 0.55, baseY);
  ctx.lineTo(minarX - minarW * 0.36, baseY - minarH);
  ctx.lineTo(minarX + minarW * 0.36, baseY - minarH);
  ctx.lineTo(minarX + minarW * 0.55, baseY);
  ctx.closePath();
  ctx.fill();

  // Two carved Minar balconies
  ctx.fillStyle = isNight ? '#10B981' : '#059669';
  ctx.fillRect(minarX - minarW * 0.65, baseY - minarH * 0.55, minarW * 1.3, 4.5 * s);
  ctx.fillRect(minarX - minarW * 0.58, baseY - minarH * 0.85, minarW * 1.16, 4.5 * s);

  // Minar cupola cap + golden crescent
  ctx.fillStyle = isNight ? '#34D399' : '#10B981';
  ctx.beginPath();
  ctx.arc(minarX, baseY - minarH, minarW * 0.44, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = Math.max(1.2, 2.2 * s);
  ctx.beginPath();
  ctx.moveTo(minarX, baseY - minarH - minarW * 0.44);
  ctx.lineTo(minarX, baseY - minarH - minarW * 0.44 - 11 * s);
  ctx.stroke();

  ctx.restore();
}

function drawBusStop(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  baseY: number,
  scale: number,
  side: -1 | 1,
  isNight: boolean,
  isRainy: boolean,
  seedId: number,
  time: number
) {
  if (scale < 0.09) return;
  const s = scale;
  const wStop = 66 * s;
  const hStop = 52 * s;
  const left = side < 0 ? anchorX - wStop : anchorX;

  ctx.save();
  // Shelter back glass / steel panel
  ctx.fillStyle = isNight ? 'rgba(30, 58, 138, 0.62)' : 'rgba(186, 230, 253, 0.72)';
  ctx.fillRect(left + 4 * s, baseY - hStop + 8 * s, wStop - 8 * s, hStop - 10 * s);

  // Metal frame posts
  ctx.fillStyle = isNight ? '#475569' : '#334155';
  ctx.fillRect(left + 3 * s, baseY - hStop, 4 * s, hStop);
  ctx.fillRect(left + wStop - 7 * s, baseY - hStop, 4 * s, hStop);

  // Curved Karachi Bus Stop canopy roof
  ctx.fillStyle = '#0284C7';
  drawRoundedRect(ctx, left - 2 * s, baseY - hStop - 5 * s, wStop + 4 * s, 11 * s, 4 * s);
  ctx.fill();

  // Bench inside shelter
  ctx.fillStyle = '#92400E';
  ctx.fillRect(left + 10 * s, baseY - 14 * s, wStop - 20 * s, 4 * s);

  // Glowing BUS STOP signboard on roof
  if (scale > 0.16) {
    if (isNight) {
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = 9 * s;
    }
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = Math.max(1, 1.8 * s);
    drawRoundedRect(ctx, left + 8 * s, baseY - hStop - 17 * s, wStop - 16 * s, 13 * s, 3 * s);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#FEF08A';
    ctx.font = `900 ${Math.max(6, Math.min(11, 8.8 * s)).toFixed(1)}px "Barlow Condensed", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BUS STOP', left + wStop * 0.5, baseY - hStop - 10.5 * s, wStop - 20 * s);
  }

  // 2–3 Commuters waiting cleanly at the Bus Stop!
  drawFootpathPedestrian(ctx, left + wStop * 0.28, baseY, scale * 0.92, seedId + 1, time, false, isRainy);
  drawFootpathPedestrian(ctx, left + wStop * 0.54, baseY + 1 * s, scale * 0.95, seedId + 2, time, false, isRainy);
  drawFootpathPedestrian(ctx, left + wStop * 0.78, baseY, scale * 0.88, seedId + 3, time, false, isRainy);

  ctx.restore();
}

function drawParkingCycle(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  baseY: number,
  scale: number,
  side: -1 | 1,
  isNight: boolean
) {
  if (scale < 0.09) return;
  const s = scale;
  const poleX = anchorX + side * 12 * s;
  const bikeX = anchorX + side * 36 * s;

  ctx.save();
  // Green grass pad under parking zone
  ctx.fillStyle = isNight ? '#0B3B24' : '#22C55E';
  ctx.beginPath();
  ctx.ellipse(anchorX + side * 26 * s, baseY, 30 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Blue "P" Parking Signboard on steel post
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = Math.max(1.4, 3 * s);
  ctx.beginPath();
  ctx.moveTo(poleX, baseY);
  ctx.lineTo(poleX, baseY - 56 * s);
  ctx.stroke();

  const signSize = 20 * s;
  if (isNight) {
    ctx.shadowColor = '#38BDF8';
    ctx.shadowBlur = 8 * s;
  }
  ctx.fillStyle = '#1D4ED8';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(1.2, 2 * s);
  drawRoundedRect(ctx, poleX - signSize * 0.5, baseY - 68 * s, signSize, signSize, 3.5 * s);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  if (scale > 0.16) {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${Math.max(8, 14 * s).toFixed(1)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P', poleX, baseY - 58 * s);
  }

  // Parked Classic Pakistani Bicycle (Cycle khari hui)
  const wr = 9.5 * s;
  const w1x = bikeX - 12 * s;
  const w2x = bikeX + 12 * s;
  const wy = baseY - wr;

  ctx.strokeStyle = isNight ? '#CBD5E1' : '#1E293B';
  ctx.lineWidth = Math.max(1.2, 2.2 * s);
  ctx.beginPath();
  ctx.arc(w1x, wy, wr, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w2x, wy, wr, 0, Math.PI * 2);
  ctx.stroke();

  // Bicycle diamond frame (emerald/red classic Sohrab look)
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = Math.max(1.4, 2.5 * s);
  ctx.beginPath();
  ctx.moveTo(w1x, wy);
  ctx.lineTo(bikeX - 2 * s, wy - 12 * s);
  ctx.lineTo(bikeX + 9 * s, wy - 12 * s);
  ctx.lineTo(w2x, wy);
  ctx.moveTo(bikeX - 2 * s, wy - 12 * s);
  ctx.lineTo(bikeX, wy);
  ctx.lineTo(w1x, wy);
  ctx.moveTo(bikeX + 9 * s, wy - 12 * s);
  ctx.lineTo(bikeX + 7 * s, wy - 19 * s);
  ctx.stroke();

  // Saddle & Handlebars
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = Math.max(1.5, 2.6 * s);
  ctx.beginPath();
  ctx.moveTo(bikeX - 5 * s, wy - 14 * s);
  ctx.lineTo(bikeX + 1 * s, wy - 14 * s);
  ctx.moveTo(bikeX + 3 * s, wy - 19 * s);
  ctx.lineTo(bikeX + 11 * s, wy - 19 * s);
  ctx.stroke();

  ctx.restore();
}

function drawOceanMall(
  ctx: CanvasRenderingContext2D,
  frontInnerX: number,
  backInnerX: number,
  frontOuterX: number,
  frontY: number,
  backY: number,
  frontH: number,
  backH: number,
  scale: number,
  isNight: boolean
) {
  const fLeft = Math.min(frontInnerX, frontOuterX);
  const fW = Math.abs(frontOuterX - frontInnerX) * 1.15;
  const mH = frontH * 1.08;

  ctx.save();
  // 3D perspective glass side wall
  ctx.fillStyle = isNight ? '#0F172A' : '#1E3A5F';
  ctx.beginPath();
  ctx.moveTo(backInnerX, backY);
  ctx.lineTo(frontInnerX, frontY);
  ctx.lineTo(frontInnerX, frontY - mH);
  ctx.lineTo(backInnerX, backY - backH * 1.08);
  ctx.closePath();
  ctx.fill();

  // Main curved glass-and-steel tower facade
  const glassGrad = ctx.createLinearGradient(fLeft, frontY - mH, fLeft + fW, frontY);
  glassGrad.addColorStop(0, isNight ? '#0C4A6E' : '#0284C7');
  glassGrad.addColorStop(0.5, isNight ? '#1E3A8A' : '#38BDF8');
  glassGrad.addColorStop(1, isNight ? '#0F172A' : '#0369A1');
  ctx.fillStyle = glassGrad;
  ctx.fillRect(fLeft, frontY - mH, fW, mH);

  // Illuminated glass floor bands
  const step = Math.max(4, 10 * scale);
  ctx.fillStyle = isNight ? 'rgba(254, 240, 138, 0.78)' : 'rgba(224, 242, 254, 0.72)';
  for (let wy = frontY - mH + step * 1.6; wy < frontY - step; wy += step) {
    ctx.fillRect(fLeft + fW * 0.08, wy, fW * 0.84, Math.max(1.5, 3.2 * scale));
  }

  // Glowing "OCEAN MALL" rooftop signboard
  if (scale > 0.16) {
    const signH = Math.max(11, 18 * scale);
    const signY = frontY - mH - signH + 2 * scale;
    if (isNight) {
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = 12 * scale;
    }
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = Math.max(1.2, 2 * scale);
    drawRoundedRect(ctx, fLeft + 2 * scale, signY, fW - 4 * scale, signH, 3 * scale);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#FEF08A';
    ctx.font = `900 ${Math.max(6.5, Math.min(12, 9.5 * scale)).toFixed(1)}px "Barlow Condensed", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OCEAN MALL', fLeft + fW * 0.5, signY + signH * 0.53, fW - 8 * scale);
  }
  ctx.restore();
}

function drawRoadsideSignBoard(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  baseY: number,
  scale: number,
  side: -1 | 1,
  type: 'sign_welcome' | 'sign_seaview' | 'sign_saddar' | 'sign_highway',
  isNight: boolean
) {
  if (scale < 0.09) return;
  const s = scale;
  const boardW = 86 * s;
  const boardH = 34 * s;
  const left = side < 0 ? anchorX - boardW - 4 * s : anchorX + 4 * s;
  const boardY = baseY - 76 * s;

  const styleMap = {
    sign_welcome: {
      line1: 'KARACHI',
      line2: 'WELCOMES YOU',
      bg: '#065F46',
      border: '#34D399',
      text: '#FFFFFF',
      sub: '#FEF08A',
    },
    sign_seaview: {
      line1: 'SEA VIEW 2KM',
      line2: 'CLIFTON BEACH →',
      bg: '#0369A1',
      border: '#38BDF8',
      text: '#FFFFFF',
      sub: '#BAE6FD',
    },
    sign_saddar: {
      line1: 'SADDAR MARKET',
      line2: 'EMPRESS MARKET',
      bg: '#9A3412',
      border: '#FACC15',
      text: '#FEF08A',
      sub: '#FFFFFF',
    },
    sign_highway: {
      line1: 'SUPER HIGHWAY M-9',
      line2: 'KARACHI → HYDERABAD',
      bg: '#064E3B',
      border: '#FACC15',
      text: '#FFFFFF',
      sub: '#A7F3D0',
    },
  };
  const cfg = styleMap[type];

  ctx.save();
  // Twin steel support posts firmly outside footpath
  ctx.fillStyle = isNight ? '#475569' : '#64748B';
  ctx.fillRect(left + boardW * 0.2, boardY + boardH - 2 * s, 4.2 * s, baseY - (boardY + boardH) + 2 * s);
  ctx.fillRect(left + boardW * 0.74, boardY + boardH - 2 * s, 4.2 * s, baseY - (boardY + boardH) + 2 * s);

  if (isNight) {
    ctx.shadowColor = cfg.border;
    ctx.shadowBlur = 14 * s;
  }
  ctx.fillStyle = cfg.bg;
  ctx.strokeStyle = cfg.border;
  ctx.lineWidth = Math.max(1.4, 2.6 * s);
  drawRoundedRect(ctx, left, boardY, boardW, boardH, 4.5 * s);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  if (scale > 0.14) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = cfg.text;
    ctx.font = `900 ${Math.max(6.5, Math.min(13, 10.5 * s)).toFixed(1)}px "Barlow Condensed", sans-serif`;
    ctx.fillText(cfg.line1, left + boardW * 0.5, boardY + boardH * 0.36, boardW - 8 * s);
    ctx.fillStyle = cfg.sub;
    ctx.font = `800 ${Math.max(5.5, Math.min(10, 7.6 * s)).toFixed(1)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(cfg.line2, left + boardW * 0.5, boardY + boardH * 0.72, boardW - 8 * s);
  }
  ctx.restore();
}

function drawKarachiVendor(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  baseY: number,
  scale: number,
  side: -1 | 1,
  type: 'vendor_fruit' | 'vendor_chai' | 'vendor_thela',
  isNight: boolean,
  time: number,
  seedId: number
) {
  if (scale < 0.1) return;
  const s = scale;
  const cartW = 54 * s;
  const left = side < 0 ? anchorX - cartW - 4 * s : anchorX + 4 * s;
  const cx = left + cartW * 0.5;

  ctx.save();
  // Vendor person standing behind the thela/stall
  drawFootpathPedestrian(ctx, cx, baseY - 6 * s, scale * 0.96, seedId + 5, time, false, false);

  // Wooden pushcart (Thela) deck
  const deckY = baseY - 22 * s;
  ctx.fillStyle = '#92400E';
  drawRoundedRect(ctx, left, deckY, cartW, 11 * s, 2.5 * s);
  ctx.fill();
  ctx.fillStyle = '#78350F';
  ctx.fillRect(left + 2 * s, deckY + 7 * s, cartW - 4 * s, 4 * s);

  // Spoked Thela wheels
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = Math.max(1.4, 2.6 * s);
  ctx.beginPath();
  ctx.arc(left + 12 * s, baseY - 8 * s, 7.5 * s, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(left + cartW - 12 * s, baseY - 8 * s, 7.5 * s, 0, Math.PI * 2);
  ctx.stroke();

  if (type === 'vendor_fruit') {
    // Colorful pyramids of Mangoes, Apples & Watermelons!
    const fruits = [
      { dx: 11, c: '#EF4444' },
      { dx: 20, c: '#FACC15' },
      { dx: 29, c: '#F97316' },
      { dx: 38, c: '#22C55E' },
      { dx: 45, c: '#EF4444' },
    ];
    for (const f of fruits) {
      ctx.fillStyle = f.c;
      ctx.beginPath();
      ctx.arc(left + f.dx * s, deckY - 3 * s, 4.5 * s, 0, Math.PI * 2);
      ctx.arc(left + f.dx * s - 2 * s, deckY - 7 * s, 3.6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    // Colorful shade umbrella over Fruit Thela
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = Math.max(1.2, 2.2 * s);
    ctx.beginPath();
    ctx.moveTo(cx, deckY);
    ctx.lineTo(cx, deckY - 34 * s);
    ctx.stroke();
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.arc(cx, deckY - 28 * s, 26 * s, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(cx, deckY - 28 * s, 14 * s, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'vendor_chai') {
    // Glowing brass chai kettle & stove + rising steam wisps!
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(left + 8 * s, deckY - 12 * s, 16 * s, 12 * s);
    // Warm night lamp/stove glow
    if (isNight) {
      const cg = ctx.createRadialGradient(cx, deckY - 10 * s, 2 * s, cx, deckY - 10 * s, 26 * s);
      cg.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
      cg.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, deckY - 10 * s, 26 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rising chai steam
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = Math.max(1, 1.8 * s);
    const puff = Math.sin(time * 5 + seedId) * 2.5 * s;
    ctx.beginPath();
    ctx.moveTo(left + 16 * s, deckY - 14 * s);
    ctx.quadraticCurveTo(left + 16 * s + puff, deckY - 22 * s, left + 16 * s - puff, deckY - 29 * s);
    ctx.stroke();

    // Small "CHAI" board canopy
    ctx.fillStyle = '#15803D';
    ctx.fillRect(left + 4 * s, deckY - 38 * s, cartW - 8 * s, 11 * s);
    if (scale > 0.18) {
      ctx.fillStyle = '#FEF08A';
      ctx.font = `900 ${Math.max(6, 8.5 * s).toFixed(1)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TEA STALL', cx, deckY - 32.5 * s);
    }
  } else {
    // Classic Karachi Snack / Samosa Thela with bright canopy
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(left + 6 * s, deckY - 10 * s, cartW - 12 * s, 10 * s);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1.1, 2 * s);
    ctx.beginPath();
    ctx.moveTo(left + 5 * s, deckY);
    ctx.lineTo(left + 5 * s, deckY - 32 * s);
    ctx.moveTo(left + cartW - 5 * s, deckY);
    ctx.lineTo(left + cartW - 5 * s, deckY - 32 * s);
    ctx.stroke();
    ctx.fillStyle = '#0284C7';
    drawRoundedRect(ctx, left - 2 * s, deckY - 37 * s, cartW + 4 * s, 9 * s, 3 * s);
    ctx.fill();
  }

  ctx.restore();
}

function drawHighwayHill(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  baseY: number,
  scale: number,
  side: -1 | 1,
  heightFactor: number,
  isNight: boolean
) {
  if (scale < 0.06) return;
  const s = scale;
  const hillW = 135 * s;
  const hillH = 88 * s * heightFactor;
  const startX = anchorX + side * 14 * s;
  const peakX = startX + side * hillW * 0.56;
  const endX = startX + side * hillW * 1.18;

  ctx.save();
  const hGrad = ctx.createLinearGradient(peakX, baseY - hillH, peakX, baseY);
  if (isNight) {
    hGrad.addColorStop(0, '#334155');
    hGrad.addColorStop(1, '#0F172A');
  } else {
    hGrad.addColorStop(0, '#C28B5B');
    hGrad.addColorStop(0.55, '#9A6B43');
    hGrad.addColorStop(1, '#784E2D');
  }
  ctx.fillStyle = hGrad;
  ctx.beginPath();
  ctx.moveTo(startX, baseY);
  ctx.quadraticCurveTo(startX + side * hillW * 0.28, baseY - hillH * 0.85, peakX, baseY - hillH);
  ctx.quadraticCurveTo(startX + side * hillW * 0.88, baseY - hillH * 0.65, endX, baseY);
  ctx.closePath();
  ctx.fill();

  // Roadside desert bush at foot of hill
  ctx.fillStyle = isNight ? '#14532D' : '#4D7C0F';
  ctx.beginPath();
  ctx.arc(startX + side * 8 * s, baseY - 3 * s, 8 * s, Math.PI, 0);
  ctx.arc(startX + side * 18 * s, baseY - 2 * s, 6 * s, Math.PI, 0);
  ctx.fill();
  ctx.restore();
}

export function drawPerspectiveBuilding(
  ctx: CanvasRenderingContext2D,
  b: BuildingSpec,
  w: number,
  h: number,
  horizonY: number,
  roadBottomHalfW: number,
  zNear: number,
  zFar: number,
  theme: LevelTheme = 'saddar',
  weather: WeatherType = 'sunny',
  time = 0
) {
  const isNight = weather === 'night' || theme === 'night';
  const isRainy = !isNight && weather === 'rainy';

  const project = (zVal: number) => {
    const p = (1 / zVal - 1 / zFar) / (1 / zNear - 1 / zFar);
    const y = horizonY + (h - horizonY) * p;
    const scale = Math.max(0.045, (p + ROAD_PERSP_K) / (1 + ROAD_PERSP_K));
    const roadHalf = roadBottomHalfW * scale;
    const footpathOuter = roadHalf * 1.28;
    return { p, y, roadHalf, footpathOuter, scale };
  };

  const zFront = Math.max(zNear * 0.55, b.z);
  const zBack = Math.min(zFar, b.z + b.depth);
  if (zFront >= zFar || zBack <= zNear * 0.45) return;

  const front = project(zFront);
  const back = project(zBack);
  const cx = w * 0.5;

  const baseUnitH = Math.min(w, h) * 0.42;
  const frontH = baseUnitH * b.height * front.scale;
  const backH = baseUnitH * b.height * back.scale;
  const frontW = Math.min(w, h) * 0.34 * b.width * front.scale;

  // Strictly outside the footpath so NO side decoration ever enters or overlaps the road!
  const frontInnerX = cx + b.side * front.footpathOuter;
  const backInnerX = cx + b.side * back.footpathOuter;
  const frontOuterX = frontInnerX + b.side * frontW;

  const frontY = front.y;
  const backY = back.y;
  const curbX = cx + b.side * (front.roadHalf * 1.11);
  const footpathMidX = cx + b.side * (front.roadHalf * 1.19);
  const propAnchorX = cx + b.side * (front.roadHalf * 1.3);

  // Smooth horizon atmospheric fade-in for crisp 3D depth perception
  const distAlpha = zFront > zFar - 6 ? Math.max(0.14, (zFar - zFront) / 6) : 1;
  ctx.save();
  ctx.globalAlpha = distAlpha;

  const windStrength = theme === 'clifton' ? 2.1 : 1.0;

  // --- RIGHT & LEFT SPECIAL KARACHI PROPS (100% outside footpath!) ---
  if (b.propType === 'date_palms') {
    // Khajoor ke darakht + lush green grass verge
    drawPalmTree(ctx, propAnchorX + b.side * 12 * front.scale, frontY, front.scale * 1.05, isNight, time, windStrength);
    drawPalmTree(ctx, propAnchorX + b.side * 46 * front.scale, frontY - 2 * front.scale, front.scale * 0.88, isNight, time + 1.2, windStrength);
    if (b.hasLamp || isNight) {
      drawStreetLamp(ctx, curbX, frontY, front.scale * 0.95, b.side, isNight);
    }
    ctx.restore();
    return;
  }

  if (b.propType === 'masjid') {
    drawMasjidMinar(ctx, propAnchorX, frontY, front.scale * 1.04, b.side, isNight);
    if (b.hasLamp || isNight) {
      drawStreetLamp(ctx, curbX, frontY, front.scale * 0.95, b.side, isNight);
    }
    ctx.restore();
    return;
  }

  if (b.propType === 'bus_stop') {
    drawBusStop(ctx, propAnchorX, frontY, front.scale * 1.02, b.side, isNight, isRainy, b.id, time);
    if (b.hasLamp || isNight) {
      drawStreetLamp(ctx, curbX, frontY, front.scale * 0.95, b.side, isNight);
    }
    ctx.restore();
    return;
  }

  if (b.propType === 'parking_cycle') {
    drawParkingCycle(ctx, propAnchorX, frontY, front.scale * 1.02, b.side, isNight);
    if (b.hasLamp || isNight) {
      drawStreetLamp(ctx, curbX, frontY, front.scale * 0.95, b.side, isNight);
    }
    ctx.restore();
    return;
  }

  if (b.propType === 'neem_walkers') {
    drawNeemTree(ctx, propAnchorX + b.side * 22 * front.scale, frontY, front.scale * 1.08, isNight);
    drawFootpathPedestrian(ctx, footpathMidX, frontY, front.scale * 0.96, b.id, time, true, isRainy);
    if (theme === 'saddar' || theme === 'tariq') {
      drawFootpathPedestrian(
        ctx,
        footpathMidX + b.side * 12 * front.scale,
        frontY - 2 * front.scale,
        front.scale * 0.9,
        b.id + 9,
        time + 0.8,
        true,
        isRainy
      );
    }
    if (b.hasLamp || isNight) {
      drawStreetLamp(ctx, curbX, frontY, front.scale * 0.95, b.side, isNight);
    }
    ctx.restore();
    return;
  }

  if (
    b.propType === 'sign_welcome' ||
    b.propType === 'sign_seaview' ||
    b.propType === 'sign_saddar' ||
    b.propType === 'sign_highway'
  ) {
    drawRoadsideSignBoard(ctx, propAnchorX, frontY, front.scale * 1.04, b.side, b.propType, isNight);
    if (b.hasLamp || isNight) {
      drawStreetLamp(ctx, curbX, frontY, front.scale * 0.95, b.side, isNight);
    }
    ctx.restore();
    return;
  }

  if (
    b.propType === 'vendor_fruit' ||
    b.propType === 'vendor_chai' ||
    b.propType === 'vendor_thela'
  ) {
    drawKarachiVendor(ctx, propAnchorX, frontY, front.scale * 1.04, b.side, b.propType, isNight, time, b.id);
    if (b.hasLamp || isNight) {
      drawStreetLamp(ctx, curbX, frontY, front.scale * 0.95, b.side, isNight);
    }
    ctx.restore();
    return;
  }

  if (b.propType === 'highway_hill') {
    drawHighwayHill(ctx, propAnchorX, frontY, front.scale * 1.15, b.side, b.height, isNight);
    if (b.hasLamp || isNight) {
      drawStreetLamp(ctx, curbX, frontY, front.scale * 0.95, b.side, isNight);
    }
    ctx.restore();
    return;
  }

  if (b.landmark === 'oceanmall') {
    drawOceanMall(ctx, frontInnerX, backInnerX, frontOuterX, frontY, backY, frontH, backH, front.scale, isNight);
    if (b.hasLamp || isNight) {
      drawStreetLamp(ctx, curbX, frontY, front.scale * 0.95, b.side, isNight);
    }
    ctx.restore();
    return;
  }

  // --- ICONIC APPROACHING 3D KARACHI LANDMARKS (Mazar-e-Quaid, Do Talwar, Sea View Promenade) ---
  if (b.landmark === 'mazar') {
    const fLeft = Math.min(frontInnerX, frontOuterX);
    const fW = Math.abs(frontOuterX - frontInnerX) * 1.25;
    const mCx = fLeft + fW * 0.5;
    const baseH = frontH * 0.56;
    const domeR = Math.min(fW * 0.38, frontH * 0.38);

    if (isNight) {
      const mGlow = ctx.createRadialGradient(mCx, frontY - baseH, domeR * 0.2, mCx, frontY - baseH, fW * 0.95);
      mGlow.addColorStop(0, 'rgba(254, 249, 195, 0.42)');
      mGlow.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = mGlow;
      ctx.beginPath();
      ctx.arc(mCx, frontY - baseH, fW * 0.95, 0, Math.PI * 2);
      ctx.fill();
    }

    const sideGrad = ctx.createLinearGradient(backInnerX, backY, frontInnerX, frontY);
    sideGrad.addColorStop(0, isNight ? '#64748B' : '#CBD5E1');
    sideGrad.addColorStop(1, isNight ? '#94A3B8' : '#E2E8F0');
    ctx.fillStyle = sideGrad;
    ctx.beginPath();
    ctx.moveTo(backInnerX, backY);
    ctx.lineTo(frontInnerX, frontY);
    ctx.lineTo(frontInnerX, frontY - baseH);
    ctx.lineTo(backInnerX, backY - backH * 0.56);
    ctx.closePath();
    ctx.fill();

    const marbleGrad = ctx.createLinearGradient(fLeft, frontY - baseH, fLeft + fW, frontY);
    marbleGrad.addColorStop(0, isNight ? '#CBD5E1' : '#FFFFFF');
    marbleGrad.addColorStop(0.55, isNight ? '#FEF9C3' : '#F8FAFC');
    marbleGrad.addColorStop(1, isNight ? '#64748B' : '#CBD5E1');
    ctx.fillStyle = marbleGrad;
    ctx.beginPath();
    ctx.moveTo(fLeft, frontY);
    ctx.lineTo(fLeft + fW * 0.08, frontY - baseH);
    ctx.lineTo(fLeft + fW * 0.92, frontY - baseH);
    ctx.lineTo(fLeft + fW, frontY);
    ctx.closePath();
    ctx.fill();

    const domeGrad = ctx.createRadialGradient(
      mCx - domeR * 0.28,
      frontY - baseH - domeR * 0.45,
      domeR * 0.1,
      mCx,
      frontY - baseH,
      domeR
    );
    domeGrad.addColorStop(0, '#FFFFFF');
    domeGrad.addColorStop(0.55, isNight ? '#FEF3C7' : '#F1F5F9');
    domeGrad.addColorStop(1, isNight ? '#475569' : '#94A3B8');
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.arc(mCx, frontY - baseH + 1, domeR, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isNight ? '#1E293B' : '#334155';
    ctx.beginPath();
    ctx.arc(mCx, frontY - baseH * 0.36, fW * 0.14, Math.PI, 0);
    ctx.lineTo(mCx + fW * 0.14, frontY);
    ctx.lineTo(mCx - fW * 0.14, frontY);
    ctx.closePath();
    ctx.fill();

    if (b.hasLamp || isNight) {
      drawStreetLamp(ctx, curbX, frontY, front.scale * 0.95, b.side, isNight);
    }
    ctx.restore();
    return;
  }

  if (b.landmark === 'dotalwar') {
    const fLeft = Math.min(frontInnerX, frontOuterX);
    const fW = Math.abs(frontOuterX - frontInnerX);
    const dtCx = fLeft + fW * 0.5;
    const tW = fW * 0.34;
    const tH = frontH * 1.04;

    for (const offset of [-0.28, 0.28]) {
      const tx = dtCx + offset * fW;
      const tGrad = ctx.createLinearGradient(tx - tW * 0.5, frontY - tH, tx + tW * 0.5, frontY);
      tGrad.addColorStop(0, isNight ? '#0F172A' : '#334155');
      tGrad.addColorStop(0.5, isNight ? '#1E293B' : '#64748B');
      tGrad.addColorStop(1, isNight ? '#090E1A' : '#1E293B');
      ctx.fillStyle = tGrad;
      ctx.fillRect(tx - tW * 0.5, frontY - tH, tW, tH);

      ctx.fillStyle = isNight ? 'rgba(254, 240, 138, 0.85)' : 'rgba(186, 230, 253, 0.72)';
      const step = Math.max(4, 9 * front.scale);
      for (let wy = frontY - tH + step; wy < frontY - step; wy += step) {
        ctx.fillRect(tx - tW * 0.38, wy, tW * 0.76, Math.max(1.5, 3 * front.scale));
      }
    }

    ctx.strokeStyle = isNight ? '#FEF9C3' : '#FFFFFF';
    ctx.lineWidth = Math.max(2, 5.2 * front.scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(dtCx - fW * 0.14, frontY);
    ctx.quadraticCurveTo(dtCx - fW * 0.3, frontY - frontH * 0.36, dtCx - fW * 0.04, frontY - frontH * 0.66);
    ctx.moveTo(dtCx + fW * 0.14, frontY);
    ctx.quadraticCurveTo(dtCx + fW * 0.3, frontY - frontH * 0.36, dtCx + fW * 0.04, frontY - frontH * 0.66);
    ctx.stroke();

    if (b.hasLamp || isNight) {
      drawStreetLamp(ctx, curbX, frontY, front.scale * 0.95, b.side, isNight);
    }
    ctx.restore();
    return;
  }

  if (b.landmark === 'seaview') {
    // Sea View Coastal Promenade wall + swaying coastal palms + promenade lights (lit at night)
    ctx.fillStyle = isNight ? '#1E293B' : '#CBD5E1';
    ctx.beginPath();
    ctx.moveTo(backInnerX, backY);
    ctx.lineTo(frontInnerX, frontY);
    ctx.lineTo(frontInnerX, frontY - 16 * front.scale);
    ctx.lineTo(backInnerX, backY - 16 * back.scale);
    ctx.closePath();
    ctx.fill();

    if (isNight) {
      for (let k = 0; k < 4; k++) {
        const u = k / 3;
        const lx = backInnerX + (frontInnerX - backInnerX) * u;
        const ly = backY + (frontY - backY) * u - (16 * (back.scale + (front.scale - back.scale) * u));
        const lr = Math.max(2, 5 * front.scale);
        const lg = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, lr * 2.5);
        lg.addColorStop(0, k % 2 === 0 ? 'rgba(56, 189, 248, 0.95)' : 'rgba(254, 240, 138, 0.95)');
        lg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, lr * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawPalmTree(ctx, propAnchorX + b.side * 10 * front.scale, frontY, front.scale * 1.08, isNight, time, 2.3);
    if (b.hasLamp || isNight) {
      drawStreetLamp(ctx, curbX, frontY, front.scale * 0.95, b.side, isNight);
    }
    ctx.restore();
    return;
  }

  // --- KARACHI SHOPS & BAZAAR BUILDINGS (Biryani House, Chai Dhaba, Mobile Shop, Tariq Road Clothes) ---
  const nightPal = NIGHT_PALETTES[b.id % NIGHT_PALETTES.length];
  const activeSideColor = isNight ? nightPal.side : b.sideColor;
  const activeFacadeColor = isNight ? nightPal.facade : b.facadeColor;
  const activeTrimColor = isNight ? nightPal.trim : b.trimColor;
  const activeShutterColor = isNight ? nightPal.shutter : b.shutterColor;

  ctx.fillStyle = activeSideColor;
  ctx.beginPath();
  ctx.moveTo(backInnerX, backY);
  ctx.lineTo(frontInnerX, frontY);
  ctx.lineTo(frontInnerX, frontY - frontH);
  ctx.lineTo(backInnerX, backY - backH);
  ctx.closePath();
  ctx.fill();

  if (front.scale > 0.14) {
    const rows = b.floors;
    for (let r = 0; r < rows; r++) {
      const v0 = 0.24 + (r / rows) * 0.62;
      const v1 = v0 + 0.14;
      for (let col = 0; col < 2; col++) {
        const u0 = 0.22 + col * 0.42;
        const u1 = u0 + 0.22;
        const xA = backInnerX + (frontInnerX - backInnerX) * u0;
        const xB = backInnerX + (frontInnerX - backInnerX) * u1;
        const baseA = backY + (frontY - backY) * u0;
        const baseB = backY + (frontY - backY) * u1;
        const hA = backH + (frontH - backH) * u0;
        const hB = backH + (frontH - backH) * u1;

        const isLit = !isNight || (b.id + r + col) % 3 !== 0;
        ctx.fillStyle = isNight
          ? isLit
            ? r === 0
              ? 'rgba(254, 240, 138, 0.92)'
              : 'rgba(253, 224, 71, 0.8)'
            : '#0B1324'
          : r === 0
            ? '#475569'
            : activeShutterColor;
        ctx.beginPath();
        ctx.moveTo(xA, baseA - hA * v0);
        ctx.lineTo(xB, baseB - hB * v0);
        ctx.lineTo(xB, baseB - hB * v1);
        ctx.lineTo(xA, baseA - hA * v1);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Shop awning (never protrudes into road)
    const awningTopA = backY - backH * 0.28;
    const awningTopB = frontY - frontH * 0.28;
    const awningOutA = backInnerX - b.side * 6 * back.scale;
    const awningOutB = frontInnerX - b.side * 8 * front.scale;
    ctx.fillStyle = isNight ? nightPal.awning : b.awningColor;
    ctx.beginPath();
    ctx.moveTo(backInnerX, awningTopA);
    ctx.lineTo(frontInnerX, awningTopB);
    ctx.lineTo(awningOutB, awningTopB + 9 * front.scale);
    ctx.lineTo(awningOutA, awningTopA + 7 * back.scale);
    ctx.closePath();
    ctx.fill();

    // Warm shop light spill onto footpath at night
    if (isNight) {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
      ctx.beginPath();
      ctx.moveTo(backInnerX, backY);
      ctx.lineTo(frontInnerX, frontY);
      ctx.lineTo(frontInnerX - b.side * 14 * front.scale, frontY);
      ctx.lineTo(backInnerX - b.side * 10 * back.scale, backY);
      ctx.closePath();
      ctx.fill();
    }
  }

  const fLeft = Math.min(frontInnerX, frontOuterX);
  const fWidth = Math.abs(frontOuterX - frontInnerX);

  ctx.fillStyle = activeFacadeColor;
  ctx.fillRect(fLeft, frontY - frontH, fWidth, frontH);

  ctx.fillStyle = activeTrimColor;
  const corniceH = Math.max(2, 7 * front.scale);
  ctx.fillRect(
    fLeft - 1.5 * front.scale,
    frontY - frontH - corniceH * 0.5,
    fWidth + 3 * front.scale,
    corniceH
  );

  // L2 Tariq Road: Colorful hanging clothes racks & festive fairy lights across storefront!
  if ((theme === 'tariq' || b.propType === 'shop_clothes') && front.scale > 0.16) {
    const bulbColors = ['#FACC15', '#EC4899', '#38BDF8', '#4ADE80', '#F97316'];
    const stringY = frontY - frontH * 0.54;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = Math.max(0.8, 1.2 * front.scale);
    ctx.beginPath();
    ctx.moveTo(fLeft, stringY);
    ctx.quadraticCurveTo(fLeft + fWidth * 0.5, stringY + 8 * front.scale, fLeft + fWidth, stringY);
    ctx.stroke();
    for (let k = 0; k < 5; k++) {
      const u = (k + 0.5) / 5;
      const bx = fLeft + fWidth * u;
      const by = stringY + Math.sin(u * Math.PI) * 5 * front.scale;
      ctx.fillStyle = bulbColors[(k + b.id) % bulbColors.length];
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(1.5, 2.8 * front.scale), 0, Math.PI * 2);
      ctx.fill();
    }
    // Colorful hanging Pakistani fabrics in lower window
    const fabricColors = ['#EC4899', '#F59E0B', '#10B981', '#06B6D4'];
    for (let f = 0; f < 4; f++) {
      ctx.fillStyle = fabricColors[(f + b.id) % fabricColors.length];
      ctx.fillRect(
        fLeft + fWidth * (0.12 + f * 0.2),
        frontY - frontH * 0.24,
        fWidth * 0.14,
        frontH * 0.18
      );
    }
  }

  if (b.hasClockArch && front.scale > 0.14) {
    ctx.fillStyle = activeTrimColor;
    ctx.beginPath();
    ctx.arc(fLeft + fWidth * 0.5, frontY - frontH, fWidth * 0.24, Math.PI, 0);
    ctx.fill();
  }

  if (front.scale > 0.13) {
    const cols = 2;
    for (let fl = 0; fl < b.floors; fl++) {
      const wy = frontY - frontH * (0.28 + (fl / b.floors) * 0.56);
      const wh = frontH * 0.13;
      const ww = fWidth * 0.22;
      for (let c = 0; c < cols; c++) {
        const wx = fLeft + fWidth * (0.18 + c * 0.42);
        const litWindow = !isNight || (b.id + fl + c) % 2 === 0;
        ctx.fillStyle = isNight
          ? litWindow
            ? activeShutterColor
            : '#0B1324'
          : fl === 0
            ? '#334155'
            : activeShutterColor;
        drawRoundedRect(ctx, wx, wy - wh, ww, wh, ww * 0.42);
        ctx.fill();
      }
    }
  }

  // Crisp Karachi Shop Signboard ("BIRYANI HOUSE", "CHAI DHABA", "MOBILE SHOP", "TARIQ FABRICS" + Neon glow at night!)
  if (b.shopSign && front.scale > 0.17 && fWidth > 26) {
    const signW = Math.min(fWidth * 0.96, Math.max(54, 108 * front.scale));
    const signH = Math.max(12, 20 * front.scale);
    const signX = b.side < 0 ? frontInnerX - signW - 2 * front.scale : frontInnerX + 2 * front.scale;
    const signY = frontY - frontH * 0.36 - signH;

    ctx.save();
    if (isNight || theme === 'tariq') {
      ctx.shadowColor = b.shopSign.border;
      ctx.shadowBlur = (isNight ? 14 : 6) * front.scale;
    }
    ctx.fillStyle = b.shopSign.bg;
    ctx.strokeStyle = b.shopSign.border;
    ctx.lineWidth = Math.max(1.3, 2.3 * front.scale);
    drawRoundedRect(ctx, signX, signY, signW, signH, Math.max(2, 4 * front.scale));
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    const fontPx = Math.max(6.5, Math.min(12.5, 10.2 * front.scale));
    ctx.fillStyle = b.shopSign.text;
    ctx.font = `900 ${fontPx.toFixed(1)}px "Barlow Condensed", "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.shopSign.title, signX + signW * 0.5, signY + signH * 0.52, signW - 6);
    ctx.restore();
  }

  if (b.hasLamp || isNight) {
    drawStreetLamp(ctx, curbX, frontY, front.scale * 0.95, b.side, isNight);
  }
  // Extra Karachi bazaar footpath shoppers on Saddar / Tariq Road / Rainy
  if ((theme === 'saddar' || theme === 'tariq' || isRainy) && b.id % 2 === 0) {
    drawFootpathPedestrian(ctx, footpathMidX, frontY, front.scale * 0.92, b.id, time, true, isRainy);
  }
  ctx.restore();
}

export function drawThreeLaneRoad(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  roadBottomHalfW: number,
  distance: number,
  theme: LevelTheme = 'saddar',
  weather: WeatherType = 'sunny',
  time = 0
) {
  const isNight = weather === 'night' || theme === 'night';
  const isRainy = !isNight && weather === 'rainy';
  const cx = w * 0.5;
  const topRatio = ROAD_PERSP_K / (1 + ROAD_PERSP_K);
  const roadTopHalfW = roadBottomHalfW * topRatio;

  const zNear = 1.0;
  const zFar = 36.0;
  const segLen = 1.65;
  const offset = distance % (segLen * 2);

  const projectZ = (z: number) => {
    const p = (1 / z - 1 / zFar) / (1 / zNear - 1 / zFar);
    const y = horizonY + (h - horizonY) * p;
    const sc = (p + ROAD_PERSP_K) / (1 + ROAD_PERSP_K);
    const roadHalf = roadBottomHalfW * sc;
    const curbOuter = roadHalf * 1.075;
    const fpOuter = roadHalf * 1.28;
    const grassOuter = roadHalf * 1.56;
    return { p, y, sc, roadHalf, curbOuter, fpOuter, grassOuter };
  };

  // 1. LUSH LEVEL-SPECIFIC OUTER TERRAIN (NO EMPTY SAND!)
  if (theme === 'clifton' && !isNight) {
    // Left side: Coastal lush green park lawn; Right side: Sparkling Arabian Sea (Samandar)!
    const parkGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    parkGrad.addColorStop(0, isRainy ? '#1E3A2F' : '#2E7D32');
    parkGrad.addColorStop(1, isRainy ? '#14532D' : '#15803D');
    ctx.fillStyle = parkGrad;
    ctx.fillRect(0, horizonY, cx, h - horizonY);

    const seaGrad = ctx.createLinearGradient(cx, horizonY, w, h);
    seaGrad.addColorStop(0, isRainy ? '#1E3A5F' : '#0284C7');
    seaGrad.addColorStop(0.55, isRainy ? '#0F2942' : '#0EA5E9');
    seaGrad.addColorStop(1, isRainy ? '#0B1E33' : '#0369A1');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(cx, horizonY, w - cx, h - horizonY);

    // Animated shimmering sea waves & white coastal foam lines along Sea View right side
    for (let wv = 0; wv < 14; wv++) {
      const phase = (distance * 0.08 + wv * 0.072) % 1;
      const wy = horizonY + (h - horizonY) * (phase * phase * 0.92 + 0.04);
      const sc = (phase * phase + ROAD_PERSP_K) / (1 + ROAD_PERSP_K);
      const startX = cx + roadBottomHalfW * sc * 1.32;
      if (startX < w) {
        const waveShift = Math.sin(time * 2.8 + wv * 1.4) * 14 * sc;
        ctx.fillStyle = `rgba(224, 242, 254, ${(0.28 + 0.25 * (1 - phase)).toFixed(2)})`;
        ctx.fillRect(startX + 10 * sc + waveShift, wy, Math.max(18, (w - startX) * 0.55), Math.max(1.4, 3.2 * sc));
      }
    }
  } else if (theme === 'highway') {
    // L5 Super Highway: Open verdant scrub + rich warm Sindh highway earth leading to hills
    const hwGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    if (isNight) {
      hwGrad.addColorStop(0, '#07131D');
      hwGrad.addColorStop(1, '#0F1F1A');
    } else {
      hwGrad.addColorStop(0, isRainy ? '#3F4E42' : '#6D8346');
      hwGrad.addColorStop(0.45, isRainy ? '#344438' : '#577339');
      hwGrad.addColorStop(1, isRainy ? '#26342A' : '#3F5E2A');
    }
    ctx.fillStyle = hwGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);
  } else if (isNight) {
    // L4 Night: Deep Karachi midnight urban parkway & illuminated district glow
    const nightGround = ctx.createLinearGradient(0, horizonY, 0, h);
    nightGround.addColorStop(0, '#050B18');
    nightGround.addColorStop(0.5, '#091529');
    nightGround.addColorStop(1, '#0D1E36');
    ctx.fillStyle = nightGround;
    ctx.fillRect(0, horizonY, w, h - horizonY);
  } else {
    // L1 Saddar / L2 Tariq Road: Rich lush green parkway & urban Karachi ground (zero bare sand!)
    const cityGround = ctx.createLinearGradient(0, horizonY, 0, h);
    if (isRainy) {
      cityGround.addColorStop(0, '#1E3A2F');
      cityGround.addColorStop(1, '#264638');
    } else if (theme === 'tariq') {
      cityGround.addColorStop(0, '#3F6212');
      cityGround.addColorStop(0.5, '#2E7D32');
      cityGround.addColorStop(1, '#166534');
    } else {
      cityGround.addColorStop(0, '#2F7A38');
      cityGround.addColorStop(0.5, '#228B3A');
      cityGround.addColorStop(1, '#15803D');
    }
    ctx.fillStyle = cityGround;
    ctx.fillRect(0, horizonY, w, h - horizonY);
  }

  // Scrolling 3D perspective depth bands across outer green grass so side motion feels genuinely fast!
  for (let z = zFar; z > zNear - segLen * 2; z -= segLen) {
    const z1 = Math.min(zFar, Math.max(zNear * 0.85, z - offset + segLen));
    const z0 = Math.min(zFar, Math.max(zNear * 0.85, z - offset));
    if (z1 <= z0 + 0.02) continue;
    const bandIndex = Math.floor((z + 100) / segLen) % 2;
    if (bandIndex !== 0) continue;
    const a = projectZ(z1);
    const b = projectZ(z0);
    ctx.fillStyle = isNight
      ? 'rgba(30, 58, 138, 0.14)'
      : theme === 'clifton'
        ? 'rgba(255, 255, 255, 0.06)'
        : 'rgba(134, 239, 172, 0.13)';
    ctx.fillRect(0, a.y, w, Math.max(1, b.y - a.y));
  }

  // 2. RAISED CONCRETE FOOTPATHS ON BOTH SIDES (clearly separated from the road)
  const fpTopHalf = roadTopHalfW * 1.28;
  const fpBotHalf = roadBottomHalfW * 1.28;
  const fpGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  if (isNight) {
    fpGrad.addColorStop(0, '#0F172A');
    fpGrad.addColorStop(1, '#1F2C40');
  } else if (isRainy) {
    fpGrad.addColorStop(0, '#475569');
    fpGrad.addColorStop(1, '#64748B');
  } else {
    fpGrad.addColorStop(0, '#CBD5E1');
    fpGrad.addColorStop(1, '#E2E8F0');
  }
  ctx.fillStyle = fpGrad;
  ctx.beginPath();
  ctx.moveTo(cx - fpTopHalf, horizonY);
  ctx.lineTo(cx + fpTopHalf, horizonY);
  ctx.lineTo(cx + fpBotHalf, h);
  ctx.lineTo(cx - fpBotHalf, h);
  ctx.closePath();
  ctx.fill();

  // 3. SOFT ELEVATION SHADOW UNDERNEATH THE ROAD (makes road feel raised above ground like a real track!)
  for (const side of [-1, 1]) {
    const shInTop = roadTopHalfW * 1.05;
    const shOutTop = roadTopHalfW * 1.19;
    const shInBot = roadBottomHalfW * 1.05;
    const shOutBot = roadBottomHalfW * 1.19;
    ctx.fillStyle = isNight ? 'rgba(0, 0, 0, 0.55)' : 'rgba(15, 23, 42, 0.32)';
    ctx.beginPath();
    ctx.moveTo(cx + side * shInTop, horizonY);
    ctx.lineTo(cx + side * shOutTop, horizonY);
    ctx.lineTo(cx + side * shOutBot, h);
    ctx.lineTo(cx + side * shInBot, h);
    ctx.closePath();
    ctx.fill();
  }

  // 4. WIDE 4-LANE REAL DARK BLACK ASPHALT ROAD
  const roadGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  if (isNight) {
    roadGrad.addColorStop(0, '#070B14');
    roadGrad.addColorStop(0.5, '#0D1320');
    roadGrad.addColorStop(1, '#121926');
  } else if (isRainy) {
    roadGrad.addColorStop(0, '#141B26');
    roadGrad.addColorStop(0.5, '#1D2634');
    roadGrad.addColorStop(1, '#151D29');
  } else {
    roadGrad.addColorStop(0, '#1A202B');
    roadGrad.addColorStop(0.55, '#252C38');
    roadGrad.addColorStop(1, '#171D26');
  }
  ctx.fillStyle = roadGrad;
  ctx.beginPath();
  ctx.moveTo(cx - roadTopHalfW, horizonY);
  ctx.lineTo(cx + roadTopHalfW, horizonY);
  ctx.lineTo(cx + roadBottomHalfW, h);
  ctx.lineTo(cx - roadBottomHalfW, h);
  ctx.closePath();
  ctx.fill();

  // 5. PERSPECTIVE SCROLLING ROAD BANDS, CURBS, FOOTPATH TILES & 3 CRISP WHITE DASHED LANE DIVIDERS (4 LANES!)
  for (let z = zFar; z > zNear - segLen * 2; z -= segLen) {
    const z1 = Math.min(zFar, Math.max(zNear * 0.85, z - offset + segLen));
    const z0 = Math.min(zFar, Math.max(zNear * 0.85, z - offset));
    if (z1 <= z0 + 0.02) continue;

    const a = projectZ(z1);
    const b = projectZ(z0);
    const bandIndex = Math.floor((z + 100) / segLen) % 2;

    // Subtle dark asphalt texture strips for real speed sense
    if (bandIndex === 0) {
      ctx.fillStyle = isNight
        ? 'rgba(30, 41, 59, 0.34)'
        : isRainy
          ? 'rgba(51, 65, 85, 0.32)'
          : 'rgba(255, 255, 255, 0.032)';
      ctx.beginPath();
      ctx.moveTo(cx - a.roadHalf, a.y);
      ctx.lineTo(cx + a.roadHalf, a.y);
      ctx.lineTo(cx + b.roadHalf, b.y);
      ctx.lineTo(cx - b.roadHalf, b.y);
      ctx.closePath();
      ctx.fill();
    }

    // Concrete footpath tile lines
    ctx.strokeStyle = isNight ? 'rgba(100, 116, 139, 0.28)' : 'rgba(71, 85, 105, 0.36)';
    ctx.lineWidth = Math.max(0.8, 1.5 * b.p);
    ctx.beginPath();
    ctx.moveTo(cx - b.fpOuter, b.y);
    ctx.lineTo(cx - b.curbOuter, b.y);
    ctx.moveTo(cx + b.curbOuter, b.y);
    ctx.lineTo(cx + b.fpOuter, b.y);
    ctx.stroke();

    // Raised beveled Karachi curb stones along outer edge of road
    const curbColor =
      bandIndex === 0
        ? isNight || theme === 'highway'
          ? '#FACC15'
          : '#F8FAFC'
        : '#1E293B';
    ctx.fillStyle = curbColor;

    ctx.beginPath();
    ctx.moveTo(cx - a.curbOuter, a.y);
    ctx.lineTo(cx - a.roadHalf, a.y);
    ctx.lineTo(cx - b.roadHalf, b.y);
    ctx.lineTo(cx - b.curbOuter, b.y);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx + a.roadHalf, a.y);
    ctx.lineTo(cx + a.curbOuter, a.y);
    ctx.lineTo(cx + b.curbOuter, b.y);
    ctx.lineTo(cx + b.roadHalf, b.y);
    ctx.closePath();
    ctx.fill();

    // 3 CRISP WHITE DASHED LINES DIVIDING THE 4 LANES (26.5%, 50%, 73.5% -> midpoints of 15%, 38%, 62%, 85%)
    if (bandIndex === 0) {
      ctx.fillStyle = isNight
        ? 'rgba(248, 250, 252, 0.78)'
        : isRainy
          ? 'rgba(226, 232, 240, 0.82)'
          : 'rgba(255, 255, 255, 0.9)';
      for (const laneEdge of [-0.47, 0, 0.47]) {
        const dashHalfA = Math.max(0.7, a.roadHalf * 0.015);
        const dashHalfB = Math.max(1.2, b.roadHalf * 0.015);
        const ax = cx + laneEdge * a.roadHalf;
        const bx = cx + laneEdge * b.roadHalf;
        ctx.beginPath();
        ctx.moveTo(ax - dashHalfA, a.y);
        ctx.lineTo(ax + dashHalfA, a.y);
        ctx.lineTo(bx + dashHalfB, b.y);
        ctx.lineTo(bx - dashHalfB, b.y);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // 6. PERIODIC ZEBRA CROSSING STRIPES SCROLLING ON THE 4-LANE ROAD
  const zebraPeriod = 34;
  const zebraZ = zebraPeriod - (distance % zebraPeriod);
  if (zebraZ > zNear * 0.9 && zebraZ < zFar - 2) {
    const zBack = Math.min(zFar, zebraZ + 1.55);
    const zFront = Math.max(zNear * 0.85, zebraZ);
    const za = projectZ(zBack);
    const zb = projectZ(zFront);
    const stripeCount = 8;
    ctx.fillStyle = isNight ? 'rgba(241, 245, 249, 0.68)' : 'rgba(255, 255, 255, 0.8)';
    for (let s = 0; s < stripeCount; s++) {
      const u0 = -0.86 + (s / stripeCount) * 1.72 + 0.035;
      const u1 = u0 + (1.72 / stripeCount) * 0.54;
      ctx.beginPath();
      ctx.moveTo(cx + u0 * za.roadHalf, za.y);
      ctx.lineTo(cx + u1 * za.roadHalf, za.y);
      ctx.lineTo(cx + u1 * zb.roadHalf, zb.y);
      ctx.lineTo(cx + u0 * zb.roadHalf, zb.y);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 7. THICK BRIGHT YELLOW SIDE LINES ALONG BOTH EDGES OF THE ROAD ("dono side Yellow line moti karo")
  if (isNight) {
    for (const side of [-1, 1]) {
      const gInTop = roadTopHalfW * 0.88;
      const gOutTop = roadTopHalfW * 1.0;
      const gInBot = roadBottomHalfW * 0.88;
      const gOutBot = roadBottomHalfW * 1.0;
      ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
      ctx.beginPath();
      ctx.moveTo(cx + side * gInTop, horizonY);
      ctx.lineTo(cx + side * gOutTop, horizonY);
      ctx.lineTo(cx + side * gOutBot, h);
      ctx.lineTo(cx + side * gInBot, h);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = isNight ? '#FDE047' : '#FACC15';
  for (const side of [-1, 1]) {
    const inTop = roadTopHalfW * 0.915;
    const outTop = roadTopHalfW * 0.988;
    const inBot = roadBottomHalfW * 0.915;
    const outBot = roadBottomHalfW * 0.988;
    ctx.beginPath();
    ctx.moveTo(cx + side * inTop, horizonY);
    ctx.lineTo(cx + side * outTop, horizonY);
    ctx.lineTo(cx + side * outBot, h);
    ctx.lineTo(cx + side * inBot, h);
    ctx.closePath();
    ctx.fill();
  }

  // 8. L3 SEA VIEW COASTAL BREEZE ("Hawa") RIBBONS
  if (theme === 'clifton' && !isRainy) {
    ctx.save();
    ctx.strokeStyle = isNight ? 'rgba(186, 230, 253, 0.2)' : 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let hIdx = 0; hIdx < 5; hIdx++) {
      const bx = ((hIdx * 0.24 * w + time * (115 + hIdx * 16)) % (w + 160)) - 80;
      const by = horizonY + 26 + ((hIdx * 0.17) % 0.65) * (h - horizonY);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + 32, by - 6, bx + 68, by + 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 9. WET ROAD GLOSSY WATER REFLECTION & PUDDLES IN RAINY WEATHER
  if (isRainy) {
    const sheenGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    sheenGrad.addColorStop(0, 'rgba(186, 230, 253, 0.2)');
    sheenGrad.addColorStop(0.5, 'rgba(148, 163, 184, 0.14)');
    sheenGrad.addColorStop(1, 'rgba(56, 189, 248, 0.12)');
    ctx.fillStyle = sheenGrad;
    ctx.beginPath();
    ctx.moveTo(cx - roadTopHalfW, horizonY);
    ctx.lineTo(cx + roadTopHalfW, horizonY);
    ctx.lineTo(cx + roadBottomHalfW, h);
    ctx.lineTo(cx - roadBottomHalfW, h);
    ctx.closePath();
    ctx.fill();

    for (let pIdx = 0; pIdx < 6; pIdx++) {
      const phase = ((distance * 0.16 + pIdx * 0.17) % 1);
      const y = horizonY + (h - horizonY) * (0.14 + phase * 0.82);
      const rHalf = roadBottomHalfW * (phase * 0.85 + 0.15);
      const lanePos = laneToRoadU(pIdx % 4);
      const px = cx + lanePos * rHalf;
      const pw = (14 + phase * 34);
      const ph = (3 + phase * 6.5);
      ctx.fillStyle = `rgba(186, 230, 253, ${0.14 + Math.sin(time * 5 + pIdx) * 0.05})`;
      ctx.beginPath();
      ctx.ellipse(px, y, pw, ph, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawNightHeadlightBeam(
  ctx: CanvasRenderingContext2D,
  bikeX: number,
  bikeGroundY: number,
  scale: number,
  jumpHeight: number,
  leanAngle: number,
  lightColor: BikeCustomLightColor = 'white'
) {
  ctx.save();
  const originY = bikeGroundY - jumpHeight - 54 * scale;
  const beamLen = 295 * scale;
  const shiftX = Math.sin(leanAngle) * 76 * scale;

  const grad = ctx.createLinearGradient(bikeX, originY, bikeX + shiftX, originY - beamLen);
  if (lightColor === 'blue') {
    grad.addColorStop(0, 'rgba(186, 230, 253, 0.78)');
    grad.addColorStop(0.35, 'rgba(56, 189, 248, 0.44)');
    grad.addColorStop(0.75, 'rgba(37, 99, 235, 0.16)');
    grad.addColorStop(1, 'rgba(37, 99, 235, 0)');
  } else if (lightColor === 'red') {
    grad.addColorStop(0, 'rgba(254, 202, 202, 0.78)');
    grad.addColorStop(0.35, 'rgba(239, 68, 68, 0.44)');
    grad.addColorStop(0.75, 'rgba(185, 28, 28, 0.16)');
    grad.addColorStop(1, 'rgba(185, 28, 28, 0)');
  } else {
    grad.addColorStop(0, 'rgba(254, 252, 232, 0.72)');
    grad.addColorStop(0.35, 'rgba(254, 240, 138, 0.34)');
    grad.addColorStop(0.75, 'rgba(254, 240, 138, 0.11)');
    grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(bikeX - 11 * scale, originY);
  ctx.lineTo(bikeX + 11 * scale, originY);
  ctx.lineTo(bikeX + shiftX + 102 * scale, originY - beamLen);
  ctx.lineTo(bikeX + shiftX - 102 * scale, originY - beamLen);
  ctx.closePath();
  ctx.fill();

  // Bright central hot-beam cone
  const coreGrad = ctx.createLinearGradient(bikeX, originY, bikeX + shiftX, originY - beamLen * 0.72);
  if (lightColor === 'blue') {
    coreGrad.addColorStop(0, 'rgba(224, 242, 254, 0.62)');
    coreGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  } else if (lightColor === 'red') {
    coreGrad.addColorStop(0, 'rgba(254, 226, 226, 0.62)');
    coreGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  } else {
    coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.54)');
    coreGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
  }
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.moveTo(bikeX - 5 * scale, originY);
  ctx.lineTo(bikeX + 5 * scale, originY);
  ctx.lineTo(bikeX + shiftX + 38 * scale, originY - beamLen * 0.72);
  ctx.lineTo(bikeX + shiftX - 38 * scale, originY - beamLen * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Renders falling rain drops, wet road splashes, lightning flashes, or subtle night atmosphere.
 */
export function drawWeatherOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  time: number,
  weather: WeatherType,
  lightningFlash = 0
) {
  if (weather === 'rainy') {
    ctx.save();
    // Slanted falling rain streaks ("screen pe barish girti hui dikhe")
    ctx.lineCap = 'round';
    const dropCount = w < 520 ? 78 : 112;
    for (let i = 0; i < dropCount; i++) {
      const seedX = ((i * 73.137) % 1);
      const speed = 560 + (i % 5) * 95;
      const len = 14 + (i % 4) * 5;
      const y = ((i * 47.9 + time * speed) % (h + 40)) - 20;
      const x = ((seedX * w - y * 0.14 + w * 2) % (w + 40)) - 20;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(224, 242, 254, 0.62)' : 'rgba(203, 213, 225, 0.44)';
      ctx.lineWidth = i % 4 === 0 ? 1.7 : 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - len * 0.16, y + len);
      ctx.stroke();
    }

    // Tiny raindrop splash rings on lower wet asphalt
    for (let s = 0; s < 14; s++) {
      const cycle = (time * 3.2 + s * 0.41) % 1;
      const sx = ((s * 131.7 + Math.floor(time * 3.2 + s * 0.41) * 53) % 1) * w;
      const sy = horizonY + (h - horizonY) * (0.28 + ((s * 0.19) % 0.68));
      const r = 2 + cycle * 6.5;
      ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - cycle) * 0.48})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(sx, sy, r, r * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Lightning flash + jagged bolt ("bijli chamke")
    if (lightningFlash > 0.02) {
      ctx.fillStyle = `rgba(224, 242, 254, ${Math.min(0.55, lightningFlash * 0.55)})`;
      ctx.fillRect(0, 0, w, h);

      if (lightningFlash > 0.35) {
        const boltX = w * 0.28;
        ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, lightningFlash)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(boltX, 0);
        ctx.lineTo(boltX - 18, horizonY * 0.32);
        ctx.lineTo(boltX + 10, horizonY * 0.52);
        ctx.lineTo(boltX - 14, horizonY * 0.88);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  if (weather === 'night') {
    ctx.save();
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.62, w * 0.25, w * 0.5, h * 0.55, Math.max(w, h) * 0.78);
    vig.addColorStop(0, 'rgba(7, 20, 42, 0)');
    vig.addColorStop(1, 'rgba(5, 13, 30, 0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

/**
 * Draws any of the 12 bikes & Real Karachi Boy rider from behind (zero cartoon outlines,
 * photorealistic 3D metallic clearcoat, gleaming chrome silencer, Black+Green leather jacket
 * with rider's name on back, Black gloves/shoes, Jeans, and Black+Golden visor real helmet).
 */
export function drawRearBikeAndRider(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  state: {
    jumpHeight: number;
    leanAngle: number;
    duckAmount: number;
    wheelSpin: number;
    engineTime: number;
    pitchLift: number;
  },
  bikeId: BikeId = 'fzn-turbo',
  isNight = false,
  skinId: BikeSkinId = 'default',
  bpCosmetics?: BpCosmeticsLoadout,
  riderName = 'HARIS',
  plateOverride?: string,
  heroStyle?: { goldenPlate?: boolean; jacketSubLabel?: string },
  bikeCustom?: BikeCustomConfig
) {
  const { jumpHeight, leanAngle, duckAmount, wheelSpin, engineTime, pitchLift } = state;
  const cfg = getBikeConfig(bikeId);
  const skin = getSkinSpec(skinId);
  const customColor = getBikeCustomColorSpec(bikeCustom?.colorId);
  const isMatteFinish = bikeCustom?.finish === 'matte';
  const customSticker = bikeCustom?.stickerId ?? 'none';
  const customTyreThick = bikeCustom?.tyreType === 'thick';
  const customRimColor = bikeCustom?.rimColor ?? 'silver';
  const customLightColor: BikeCustomLightColor = bikeCustom?.lightColor ?? 'white';

  const isBpFire = bikeId === 'bp-fire-bike' || cfg.id === 'aura';
  const isBpThunder = bikeId === 'bp-thunder-bike' || cfg.id === 'oct-k4';
  const isBpPolice = bikeId === 'bp-police-bike';
  const isBpPk = bikeId === 'bp-pk-bike';
  const isBpS1King = bikeId === 'bp-s1-king' || cfg.id === 'valkyrie';
  const isGoldenBike = bikeId === 'golden-bike' || Boolean(cfg.isGoldKing) || isBpS1King;
  const isSuper = cfg.engineProfile === 'super';
  const isHeavy = cfg.engineProfile === 'heavy';
  const isSport = isHeavy || isSuper || cfg.bodyStyle === 'sport' || cfg.bodyStyle === 'superbike';
  const is125 = cfg.engineProfile === '125cc';

  const bodyPrimary = customColor
    ? customColor.primary
    : skin
      ? skin.primaryColor
      : cfg.primaryColor;
  const bodySecondary = customColor
    ? customColor.secondary
    : skin
      ? skin.secondaryColor
      : cfg.secondaryColor;
  const bodyStripe = customColor
    ? customColor.stripe
    : skin
      ? skin.stripeColor
      : cfg.stripeColor;
  const charSkin =
    bpCosmetics?.characterSkin ?? (bpCosmetics?.dragonSkin ? 'dragon-rider' : 'default');
  const isKingMythicChar = charSkin === 'karachi-king-mythic';
  const isDragonChar = charSkin === 'dragon-rider' || Boolean(bpCosmetics?.dragonSkin);
  const isCyberChar = charSkin === 'neon-cyber';
  const isStreetChar = charSkin === 'karachi-street';

  const hasGoldAura = isGoldenBike || skinId === 'golden-king' || isKingMythicChar;
  const hasFireAura = skinId === 'red-fire' || Boolean(cfg.hasFireEffect) || isBpFire || isBpS1King || isDragonChar;
  const hasThunderAura = isBpThunder || isBpS1King;
  const hasBlueNeon = skinId === 'blue-neon' || isBpThunder || cfg.id === 'fx-105' || isCyberChar;
  const isPakistanFlag = skinId === 'pakistan-flag' || isBpPk;
  const hasDragonDesign = isDragonChar;

  if (isNight) {
    drawNightHeadlightBeam(ctx, x, groundY, scale, jumpHeight, leanAngle, customLightColor);
  } else {
    // Subtle realistic daytime headlight beam reflection on dark asphalt ahead
    ctx.save();
    ctx.globalAlpha = 0.24;
    drawNightHeadlightBeam(ctx, x, groundY, scale * 0.82, jumpHeight, leanAngle, customLightColor);
    ctx.restore();
  }

  const airFactor = Math.max(0.32, 1 - jumpHeight / 170);
  ctx.save();

  // Multi-layered realistic soft ground contact shadow (ambient occlusion + diffuse shadow)
  const shadowRx = (isSuper ? 42 : isHeavy ? 38 : 34) * scale * airFactor;
  const shadowRy = 11.5 * scale * airFactor;
  const shadowGrad = ctx.createRadialGradient(
    x,
    groundY + 3 * scale,
    2 * scale,
    x,
    groundY + 3 * scale,
    shadowRx
  );
  shadowGrad.addColorStop(0, `rgba(2, 6, 23, ${(isNight ? 0.72 : 0.56) * airFactor})`);
  shadowGrad.addColorStop(0.55, `rgba(2, 6, 23, ${(isNight ? 0.36 : 0.25) * airFactor})`);
  shadowGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 3 * scale, shadowRx, shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tight dark rubber tire contact shadow
  ctx.fillStyle = `rgba(0, 0, 0, ${0.75 * airFactor})`;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 2 * scale, 13 * scale * airFactor, 3.6 * scale * airFactor, 0, 0, Math.PI * 2);
  ctx.fill();

  // Battle Pass Trails (Fire Trail or 7-Color Rainbow Trail behind rear wheel)
  if (bpCosmetics?.trail === 'rainbow-trail') {
    const rainbow = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#38BDF8', '#6366F1', '#EC4899'];
    for (let idx = 0; idx < rainbow.length; idx++) {
      const offset = (idx - 3) * 4.2 * scale;
      const wave = Math.sin(engineTime * 18 + idx * 0.7) * 2.5 * scale;
      ctx.strokeStyle = rainbow[idx];
      ctx.globalAlpha = 0.76;
      ctx.lineWidth = 3.1 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + offset, groundY + 2 * scale);
      ctx.quadraticCurveTo(
        x + offset + wave,
        groundY + 22 * scale,
        x + offset * 1.5 - wave,
        groundY + 46 * scale
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (bpCosmetics?.trail === 'diamond-trail') {
    for (let idx = -1; idx <= 1; idx++) {
      const offX = idx * 9 * scale;
      const shimmerLen = (32 + Math.abs(Math.sin(engineTime * 22 + idx * 1.3)) * 16) * scale;
      const dGrad = ctx.createLinearGradient(x + offX, groundY, x + offX, groundY + shimmerLen);
      dGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      dGrad.addColorStop(0.45, 'rgba(103, 232, 249, 0.85)');
      dGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = dGrad;
      ctx.beginPath();
      ctx.moveTo(x + offX - 4.5 * scale, groundY + 1 * scale);
      ctx.lineTo(x + offX, groundY + shimmerLen);
      ctx.lineTo(x + offX + 4.5 * scale, groundY + 1 * scale);
      ctx.closePath();
      ctx.fill();
    }
  } else if (bpCosmetics?.trail === 'small-trail') {
    const sGrad = ctx.createLinearGradient(x, groundY, x, groundY + 26 * scale);
    sGrad.addColorStop(0, 'rgba(125, 211, 252, 0.82)');
    sGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.moveTo(x - 4 * scale, groundY + 1 * scale);
    ctx.lineTo(x, groundY + 26 * scale);
    ctx.lineTo(x + 4 * scale, groundY + 1 * scale);
    ctx.closePath();
    ctx.fill();
  } else if (bpCosmetics?.trail === 'fire-trail') {
    for (let idx = -1; idx <= 1; idx++) {
      const offX = idx * 8 * scale;
      const flameLen = (28 + Math.abs(Math.sin(engineTime * 28 + idx)) * 16) * scale;
      const fGrad = ctx.createLinearGradient(x + offX, groundY, x + offX, groundY + flameLen);
      fGrad.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
      fGrad.addColorStop(0.45, 'rgba(249, 115, 22, 0.78)');
      fGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.moveTo(x + offX - 5 * scale, groundY + 1 * scale);
      ctx.lineTo(x + offX, groundY + flameLen);
      ctx.lineTo(x + offX + 5 * scale, groundY + 1 * scale);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Blue Neon / Thunder underglow
  if (hasBlueNeon) {
    const pulse = 0.72 + Math.sin(engineTime * 9) * 0.22;
    const neonGrad = ctx.createRadialGradient(
      x,
      groundY + 2 * scale,
      4 * scale,
      x,
      groundY + 2 * scale,
      (isNight ? 56 : 42) * scale * airFactor
    );
    neonGrad.addColorStop(0, `rgba(56, 189, 248, ${(isNight ? 0.88 : 0.55) * pulse})`);
    neonGrad.addColorStop(0.55, `rgba(14, 165, 233, ${(isNight ? 0.45 : 0.25) * pulse})`);
    neonGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = neonGrad;
    ctx.beginPath();
    ctx.ellipse(
      x,
      groundY + 2 * scale,
      (isNight ? 56 : 42) * scale * airFactor,
      (isNight ? 18 : 13) * scale * airFactor,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Custom Underbody Neon Lights (glows brightly at Night!)
  if (bikeCustom && (isNight || customLightColor !== 'white')) {
    const glowRx = (isNight ? 54 : 34) * scale * airFactor;
    const glowRy = (isNight ? 17 : 10) * scale * airFactor;
    const ledGrad = ctx.createRadialGradient(
      x,
      groundY + 2 * scale,
      4 * scale,
      x,
      groundY + 2 * scale,
      glowRx
    );
    if (customLightColor === 'blue') {
      ledGrad.addColorStop(0, isNight ? 'rgba(56, 189, 248, 0.82)' : 'rgba(56, 189, 248, 0.35)');
      ledGrad.addColorStop(0.55, isNight ? 'rgba(37, 99, 235, 0.42)' : 'rgba(37, 99, 235, 0.14)');
      ledGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
    } else if (customLightColor === 'red') {
      ledGrad.addColorStop(0, isNight ? 'rgba(248, 113, 113, 0.85)' : 'rgba(239, 68, 68, 0.36)');
      ledGrad.addColorStop(0.55, isNight ? 'rgba(220, 38, 38, 0.44)' : 'rgba(220, 38, 38, 0.15)');
      ledGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    } else {
      ledGrad.addColorStop(0, isNight ? 'rgba(248, 250, 252, 0.62)' : 'rgba(248, 250, 252, 0.18)');
      ledGrad.addColorStop(0.55, isNight ? 'rgba(226, 232, 240, 0.25)' : 'rgba(226, 232, 240, 0.06)');
      ledGrad.addColorStop(1, 'rgba(226, 232, 240, 0)');
    }
    ctx.fillStyle = ledGrad;
    ctx.beginPath();
    ctx.ellipse(x, groundY + 2 * scale, glowRx, glowRy, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle realistic high-frequency Honda engine vibration
  const rumbleY =
    jumpHeight > 2 ? 0 : (Math.sin(engineTime * 42) * 0.75 + Math.sin(engineTime * 21) * 0.45) * scale;
  const rumbleX = jumpHeight > 2 ? 0 : Math.sin(engineTime * 31) * 0.35 * scale;
  const bikeY = groundY - jumpHeight + rumbleY;

  ctx.save();
  ctx.translate(x + rumbleX, bikeY);
  ctx.rotate(leanAngle);
  const scaleX = 1 + duckAmount * 0.04 - pitchLift * 0.03;
  const scaleY = 1 - duckAmount * 0.14 + pitchLift * 0.05;
  ctx.scale(scale * scaleX, scale * scaleY);

  // Special Skin & Bike Auras
  if (hasGoldAura) {
    const aura = ctx.createRadialGradient(0, -54, 8, 0, -54, isBpS1King ? 68 : 60);
    aura.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
    aura.addColorStop(0.55, isBpS1King ? 'rgba(249, 115, 22, 0.24)' : 'rgba(250, 204, 21, 0.2)');
    aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -54, isBpS1King ? 68 : 60, 0, Math.PI * 2);
    ctx.fill();
  } else if (hasBlueNeon) {
    const aura = ctx.createRadialGradient(0, -54, 6, 0, -54, isNight ? 62 : 48);
    aura.addColorStop(0, isNight ? 'rgba(125, 211, 252, 0.5)' : 'rgba(56, 189, 248, 0.3)');
    aura.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -54, isNight ? 62 : 48, 0, Math.PI * 2);
    ctx.fill();
  } else if (hasFireAura) {
    const flicker = 0.85 + Math.sin(engineTime * 28) * 0.15;
    const aura = ctx.createRadialGradient(0, -48, 6, 0, -48, 54 * flicker);
    aura.addColorStop(0, 'rgba(253, 186, 116, 0.4)');
    aura.addColorStop(0.55, 'rgba(239, 68, 68, 0.2)');
    aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -48, 54 * flicker, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin?.glowColor) {
    const aura = ctx.createRadialGradient(0, -54, 6, 0, -54, 46);
    aura.addColorStop(0, skin.glowColor);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -54, 46, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crackling Electric Thunder Lightning Arcs
  if (hasThunderAura) {
    ctx.save();
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 2;
    for (const side of [-1, 1]) {
      const jitter = Math.sin(engineTime * 42 + side * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(side * 22, -62);
      ctx.lineTo(side * (31 + jitter * 0.4), -46);
      ctx.lineTo(side * (24 - jitter * 0.3), -34);
      ctx.lineTo(side * (34 + jitter * 0.5), -18);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Police Siren Glow
  if (isBpPolice) {
    const sirenRed = Math.floor(engineTime * 9) % 2 === 0;
    const sGrad = ctx.createRadialGradient(sirenRed ? -14 : 14, -68, 2, sirenRed ? -14 : 14, -68, 28);
    sGrad.addColorStop(0, sirenRed ? 'rgba(239, 68, 68, 0.92)' : 'rgba(59, 130, 246, 0.92)');
    sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.arc(sirenRed ? -14 : 14, -68, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- GLEAMING 7-STOP CHROME SILENCER(S) ---
  const drawChromeExhaust = (side: -1 | 1) => {
    ctx.save();
    const exX = side > 0 ? (isSport ? 16 : 13.5) : -26.5;
    const exW = 11.5;
    const chromeGrad = ctx.createLinearGradient(exX, -35, exX + exW, -35);
    if (hasGoldAura) {
      chromeGrad.addColorStop(0, '#713F12');
      chromeGrad.addColorStop(0.28, '#FACC15');
      chromeGrad.addColorStop(0.48, '#FEF9C3');
      chromeGrad.addColorStop(0.75, '#CA8A04');
      chromeGrad.addColorStop(1, '#422006');
    } else if (isHeavy) {
      chromeGrad.addColorStop(0, '#090D14');
      chromeGrad.addColorStop(0.35, '#475569');
      chromeGrad.addColorStop(0.52, '#CBD5E1');
      chromeGrad.addColorStop(0.78, '#1E293B');
      chromeGrad.addColorStop(1, '#020617');
    } else {
      chromeGrad.addColorStop(0, '#1E293B');
      chromeGrad.addColorStop(0.2, '#94A3B8');
      chromeGrad.addColorStop(0.42, '#FFFFFF');
      chromeGrad.addColorStop(0.58, '#E2E8F0');
      chromeGrad.addColorStop(0.82, '#475569');
      chromeGrad.addColorStop(1, '#0F172A');
    }
    ctx.fillStyle = chromeGrad;
    drawRoundedRect(ctx, exX, -35, exW, 27, 5.5);
    ctx.fill();

    // Inner recessed dark exhaust bore & heat-tinted metallic lip
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.ellipse(exX + exW * 0.5, -12.5, 3.6, 3.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Fire jets on Super / Fire bikes
    if (hasFireAura) {
      const fLen = 11 + Math.abs(Math.sin(engineTime * 34 + side)) * 10;
      const fireGrad = ctx.createLinearGradient(0, -11, 0, -11 + fLen);
      fireGrad.addColorStop(0, '#FEF08A');
      fireGrad.addColorStop(0.45, '#F97316');
      fireGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = fireGrad;
      ctx.beginPath();
      ctx.moveTo(exX + 2.2, -11);
      ctx.lineTo(exX + exW * 0.5, -11 + fLen);
      ctx.lineTo(exX + exW - 2.2, -11);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };
  drawChromeExhaust(1);
  if (isSport) drawChromeExhaust(-1);

  // --- REAR TWIN CHROME COILOVER SHOCKS ---
  if (!isSport) {
    for (const side of [-1, 1]) {
      const shGrad = ctx.createLinearGradient(side * 10, -45, side * 16, -45);
      shGrad.addColorStop(0, '#334155');
      shGrad.addColorStop(0.5, '#F8FAFC');
      shGrad.addColorStop(1, '#1E293B');
      ctx.strokeStyle = shGrad;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(side * 12, -16);
      ctx.lineTo(side * 14.5, -45);
      ctx.stroke();

      // Chrome spring coils
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.lineWidth = 1.6;
      for (let k = 0; k < 5; k++) {
        const sy = -20 - k * 4.4;
        ctx.beginPath();
        ctx.moveTo(side * 10.6, sy);
        ctx.lineTo(side * 15.8, sy - 1.5);
        ctx.stroke();
      }
    }
  }

  // --- REAL SCULPTED RUBBER REAR TIRE (Supports Thin / Thick Custom Tyre + Custom Rim Accent) ---
  const baseTireW = isSuper ? 32 : isHeavy ? 29 : is125 ? 24 : 22;
  const tireW = customTyreThick ? Math.round(baseTireW * 1.28) : baseTireW;
  const tireGrad = ctx.createLinearGradient(-tireW / 2, -20, tireW / 2, -20);
  tireGrad.addColorStop(0, '#05080F');
  tireGrad.addColorStop(0.25, '#1E2430');
  tireGrad.addColorStop(0.5, '#2E3646');
  tireGrad.addColorStop(0.75, '#181E29');
  tireGrad.addColorStop(1, '#04060B');
  ctx.fillStyle = tireGrad;
  drawRoundedRect(ctx, -tireW / 2, -43, tireW, 45, 10.5);
  ctx.fill();

  // Visible Alloy Rim Side Flanges (Golden / Black / Silver Rim!)
  const rimOuterColor =
    customRimColor === 'golden'
      ? '#FACC15'
      : customRimColor === 'black'
        ? '#0F172A'
        : '#E2E8F0';
  const rimHighlightColor =
    customRimColor === 'golden'
      ? '#FEF08A'
      : customRimColor === 'black'
        ? '#475569'
        : '#FFFFFF';
  for (const side of [-1, 1]) {
    const rimX = side * (tireW * 0.5 + 1.2);
    ctx.fillStyle = rimOuterColor;
    drawRoundedRect(ctx, rimX - 2, -33, 4, 24, 1.8);
    ctx.fill();
    ctx.strokeStyle = rimHighlightColor;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(rimX, -30);
    ctx.lineTo(rimX, -12);
    ctx.stroke();
  }

  // Animated realistic chevron tire tread & subtle asphalt sheen
  ctx.save();
  drawRoundedRect(ctx, -tireW / 2 + 1, -42, tireW - 2, 43, 9.5);
  ctx.clip();
  const treadGap = 8.5;
  const treadShift = (wheelSpin * 28) % treadGap;
  ctx.strokeStyle = 'rgba(5, 8, 15, 0.72)';
  ctx.lineWidth = customTyreThick ? 2.9 : 2.4;
  for (let ty = -48 + treadShift; ty < 8; ty += treadGap) {
    ctx.beginPath();
    ctx.moveTo(-tireW * 0.45, ty);
    ctx.lineTo(0, ty + 3);
    ctx.lineTo(tireW * 0.45, ty);
    ctx.stroke();
  }
  const crownSheen = ctx.createLinearGradient(-5, -42, 5, -42);
  crownSheen.addColorStop(0, 'rgba(255,255,255,0)');
  crownSheen.addColorStop(0.5, 'rgba(255,255,255,0.12)');
  crownSheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = crownSheen;
  ctx.fillRect(-5, -42, 10, 43);
  ctx.restore();

  // --- REAR CHROME MUDGUARD / AERODYNAMIC SPORT TAIL ---
  if (isSport) {
    const tailGrad = ctx.createLinearGradient(-24, -68, 24, -36);
    tailGrad.addColorStop(0, bodySecondary);
    tailGrad.addColorStop(0.45, bodyPrimary);
    tailGrad.addColorStop(0.7, bodyPrimary);
    tailGrad.addColorStop(1, '#090D14');
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(-18, -34);
    ctx.lineTo(isSuper ? -27 : -22, -64);
    ctx.lineTo(0, isSuper ? -72 : -68);
    ctx.lineTo(isSuper ? 27 : 22, -64);
    ctx.lineTo(18, -34);
    ctx.closePath();
    ctx.fill();

    if (isSuper) {
      ctx.fillStyle = hasGoldAura ? '#FEF08A' : bodyStripe;
      ctx.beginPath();
      ctx.moveTo(-24, -60);
      ctx.lineTo(-33, -66);
      ctx.lineTo(-20, -66);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(24, -60);
      ctx.lineTo(33, -66);
      ctx.lineTo(20, -66);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Gleaming curved mudguard — visibly painted with Custom Color / Bike Skin, or classic Chrome by default
    const mudGrad = ctx.createLinearGradient(-15, -44, 15, -44);
    if (customColor || (skin && skinId !== 'default')) {
      mudGrad.addColorStop(0, bodySecondary);
      mudGrad.addColorStop(0.32, bodyPrimary);
      mudGrad.addColorStop(0.52, isMatteFinish ? bodyPrimary : bodyStripe);
      mudGrad.addColorStop(0.75, bodyPrimary);
      mudGrad.addColorStop(1, bodySecondary);
    } else {
      mudGrad.addColorStop(0, '#1E293B');
      mudGrad.addColorStop(0.28, '#CBD5E1');
      mudGrad.addColorStop(0.5, '#FFFFFF');
      mudGrad.addColorStop(0.74, '#94A3B8');
      mudGrad.addColorStop(1, '#0F172A');
    }
    ctx.fillStyle = mudGrad;
    ctx.beginPath();
    ctx.moveTo(-13.5, -30);
    ctx.quadraticCurveTo(-15.5, -53, 0, -56);
    ctx.quadraticCurveTo(15.5, -53, 13.5, -30);
    ctx.quadraticCurveTo(0, -34, -13.5, -30);
    ctx.closePath();
    ctx.fill();
  }

  // --- REAL NUMBER PLATE (Per-Bike Custom Plate > RP/Rank plateCode > override > bike default) ---
  const customPlate = bikeCustom?.numberPlate?.trim();
  const displayPlate = customPlate || bpCosmetics?.plateCode || plateOverride || cfg.plateCode;
  ctx.save();
  if (heroStyle?.goldenPlate) {
    // Gleaming 24K Golden Number Plate with warm glow
    ctx.shadowColor = 'rgba(250, 204, 21, 0.72)';
    ctx.shadowBlur = 7;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    drawRoundedRect(ctx, -15.5, -40.5, 31, 13.2, 2.6);
    ctx.fill();
    const plateGrad = ctx.createLinearGradient(-15, -41.5, 15, -28.5);
    plateGrad.addColorStop(0, '#FEF08A');
    plateGrad.addColorStop(0.32, '#FACC15');
    plateGrad.addColorStop(0.68, '#EAB308');
    plateGrad.addColorStop(1, '#A16207');
    ctx.fillStyle = plateGrad;
    drawRoundedRect(ctx, -15.5, -41.5, 31, 12.6, 2.4);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#FEF9C3';
    ctx.lineWidth = 0.85;
    drawRoundedRect(ctx, -15.2, -41.2, 30.4, 12, 2.2);
    ctx.stroke();
    ctx.fillStyle = '#422006';
    ctx.fillRect(-15, -41.2, 30, 2.6);
    ctx.fillStyle = '#1C1002';
    ctx.font = '900 7.2px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(displayPlate, 0, -31.2, 28);
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    drawRoundedRect(ctx, -14.5, -40, 29, 12.5, 2.4);
    ctx.fill();
    const plateGrad = ctx.createLinearGradient(0, -41, 0, -29);
    plateGrad.addColorStop(0, '#FFFFFF');
    plateGrad.addColorStop(1, '#E2E8F0');
    ctx.fillStyle = plateGrad;
    drawRoundedRect(ctx, -14.5, -41, 29, 12, 2.2);
    ctx.fill();
    ctx.fillStyle = '#15803D';
    ctx.fillRect(-14.5, -41, 29, 3.2);
    ctx.fillStyle = '#090D14';
    ctx.font = '900 6.5px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(displayPlate, 0, -31.5, 26);
  }
  ctx.restore();

  // --- SCULPTED METALLIC HONDA 125 TANK & REAR FAIRING ---
  const bodyW = isSuper ? 46 : isHeavy ? 42 : is125 ? 37 : 35;
  const tankGrad = ctx.createLinearGradient(-bodyW / 2, -66, bodyW / 2, -44);
  tankGrad.addColorStop(0, '#090D14');
  tankGrad.addColorStop(0.22, bodySecondary);
  tankGrad.addColorStop(0.48, bodyPrimary);
  tankGrad.addColorStop(0.68, bodyPrimary);
  tankGrad.addColorStop(0.9, bodySecondary);
  tankGrad.addColorStop(1, '#05070B');
  ctx.fillStyle = tankGrad;
  drawRoundedRect(ctx, -bodyW / 2, -66, bodyW, 22, 8.5);
  ctx.fill();

  // Metallic clearcoat specular highlight strip (Shiny vs Matte finish!)
  if (isMatteFinish) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    drawRoundedRect(ctx, -bodyW / 2, -66, bodyW, 22, 8.5);
    ctx.fill();
  } else {
    ctx.fillStyle = customColor ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.22)';
    drawRoundedRect(ctx, -bodyW * 0.36, -64, bodyW * 0.72, 4.2, 2);
    ctx.fill();
  }

  if (isPakistanFlag) {
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, -bodyW / 2 + 1, -65, bodyW * 0.28, 20, 6);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(bodyW * 0.16, -55.5, 4.2, 0.5, Math.PI * 1.65);
    ctx.stroke();
  } else {
    // Sleek Honda black & silver side accent panels
    ctx.fillStyle = '#0B0F17';
    drawRoundedRect(ctx, -bodyW / 2 + 1, -59, 8, 9, 2.5);
    ctx.fill();
    drawRoundedRect(ctx, bodyW / 2 - 9, -59, 8, 9, 2.5);
    ctx.fill();
    ctx.fillStyle = bodyStripe;
    ctx.fillRect(-bodyW / 2 + 2, -56, 6, 2.2);
    ctx.fillRect(bodyW / 2 - 8, -56, 6, 2.2);

    if (hasBlueNeon) {
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 1.3;
      drawRoundedRect(ctx, -bodyW / 2 + 1, -65, bodyW - 2, 20, 7.5);
      ctx.stroke();
    }
    if (hasDragonDesign) {
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-bodyW / 2 + 5, -52);
      ctx.lineTo(-4, -60);
      ctx.lineTo(4, -52);
      ctx.lineTo(bodyW / 2 - 5, -60);
      ctx.stroke();
    }
    if (isBpPolice) {
      const redLit = Math.floor(engineTime * 9) % 2 === 0;
      ctx.fillStyle = redLit ? '#EF4444' : '#7F1D1D';
      drawRoundedRect(ctx, -16, -69, 14, 5.5, 2.5);
      ctx.fill();
      ctx.fillStyle = redLit ? '#1E3A8A' : '#3B82F6';
      drawRoundedRect(ctx, 2, -69, 14, 5.5, 2.5);
      ctx.fill();
    }
  }

  // --- CUSTOM STICKER DECAL ON REAR FAIRING (Pakistan Flag / 786 / Fire / Lightning) ---
  if (customSticker !== 'none') {
    ctx.save();
    if (customSticker === 'pakistan-flag') {
      // Crisp Pakistan Flag badge on rear fairing
      drawRoundedRect(ctx, -11, -64.5, 22, 10, 2);
      ctx.fillStyle = '#15803D';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-11, -64.5, 5.5, 10);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(2.5, -59.5, 3, 0.55, Math.PI * 1.65);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(4.8, -60.8, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 0.7;
      drawRoundedRect(ctx, -11, -64.5, 22, 10, 2);
      ctx.stroke();
    } else if (customSticker === '786') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      drawRoundedRect(ctx, -11.5, -64.5, 23, 10, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 7.6px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('786', 0, -56.8);
    } else if (customSticker === 'fire') {
      const fGrad = ctx.createLinearGradient(0, -54, 0, -66);
      fGrad.addColorStop(0, '#EF4444');
      fGrad.addColorStop(0.55, '#F97316');
      fGrad.addColorStop(1, '#FEF08A');
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.moveTo(-12, -55);
      ctx.lineTo(-9, -63);
      ctx.lineTo(-4, -59);
      ctx.lineTo(0, -66);
      ctx.lineTo(4, -59);
      ctx.lineTo(9, -63);
      ctx.lineTo(12, -55);
      ctx.closePath();
      ctx.fill();
    } else if (customSticker === 'lightning') {
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = 5;
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(2, -65.5);
      ctx.lineTo(-6, -59.5);
      ctx.lineTo(-1, -59.5);
      ctx.lineTo(-4, -54);
      ctx.lineTo(6.5, -60.5);
      ctx.lineTo(1.5, -60.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Custom LED Night Accent Strip under Tail Light (Blue / Red / White)
  if (bikeCustom && (isNight || customLightColor !== 'white')) {
    ctx.save();
    const stripColor =
      customLightColor === 'blue'
        ? '#38BDF8'
        : customLightColor === 'red'
          ? '#EF4444'
          : '#F8FAFC';
    ctx.shadowColor = stripColor;
    ctx.shadowBlur = isNight ? 12 : 5;
    ctx.strokeStyle = stripColor;
    ctx.lineWidth = isNight ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.moveTo(-bodyW * 0.38, -45.5);
    ctx.lineTo(bodyW * 0.38, -45.5);
    ctx.stroke();
    ctx.restore();
  }

  // --- REAL LED TAIL LIGHT & AMBER INDICATORS ---
  for (const side of [-1, 1]) {
    const indGrad = ctx.createRadialGradient(side * (bodyW / 2 - 1), -48, 0.6, side * (bodyW / 2 - 1), -48, 4.2);
    indGrad.addColorStop(0, '#FEF08A');
    indGrad.addColorStop(0.55, '#F59E0B');
    indGrad.addColorStop(1, '#92400E');
    ctx.fillStyle = indGrad;
    ctx.beginPath();
    ctx.arc(side * (bodyW / 2 - 1), -48, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Volumetric ruby red tail-light glow
  const tailGlow = ctx.createRadialGradient(0, -49, 2, 0, -49, isNight ? 28 : 16);
  tailGlow.addColorStop(0, isNight ? 'rgba(239, 68, 68, 0.9)' : 'rgba(239, 68, 68, 0.42)');
  tailGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = tailGlow;
  ctx.beginPath();
  ctx.arc(0, -49, isNight ? 28 : 16, 0, Math.PI * 2);
  ctx.fill();

  const lensGrad = ctx.createLinearGradient(0, -55, 0, -44);
  lensGrad.addColorStop(0, '#FCA5A5');
  lensGrad.addColorStop(0.3, '#EF4444');
  lensGrad.addColorStop(1, '#7F1D1D');
  ctx.fillStyle = lensGrad;
  drawRoundedRect(ctx, isSport ? -11 : -8.5, -54.5, isSport ? 22 : 17, 9.5, 3);
  ctx.fill();

  // --- REAL CONTOURED BLACK LEATHER SEAT ---
  const seatGrad = ctx.createLinearGradient(-15, -73, 15, -60);
  seatGrad.addColorStop(0, '#070A10');
  seatGrad.addColorStop(0.5, '#1F2937');
  seatGrad.addColorStop(1, '#090D14');
  ctx.fillStyle = seatGrad;
  drawRoundedRect(ctx, -15.5, -73, 31, 14, 6);
  ctx.fill();

  // --- HANDLEBARS, GLOWING TWIN SPEEDOMETER & REAL SIDE MIRRORS ---
  const barY = (isSport ? -90 : -94) + duckAmount * 4;
  const barGrad = ctx.createLinearGradient(-30, barY - 2, 30, barY + 2);
  barGrad.addColorStop(0, '#475569');
  barGrad.addColorStop(0.35, hasGoldAura ? '#FEF08A' : '#F8FAFC');
  barGrad.addColorStop(0.7, hasGoldAura ? '#CA8A04' : '#94A3B8');
  barGrad.addColorStop(1, '#334155');
  ctx.strokeStyle = barGrad;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-30, barY);
  ctx.lineTo(30, barY);
  ctx.stroke();

  // Twin-dial Speedometer cluster peeking above handlebars
  for (const sSide of [-1, 1]) {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(sSide * 6.5, barY - 6.5, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isNight ? 'rgba(56, 189, 248, 0.72)' : 'rgba(148, 163, 184, 0.45)';
    ctx.beginPath();
    ctx.arc(sSide * 6.5, barY - 6.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    // Tiny speed needle
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sSide * 6.5, barY - 6.5);
    ctx.lineTo(sSide * 6.5 + 2.4, barY - 8.5);
    ctx.stroke();
  }

  // Rubber handlebar grips
  ctx.strokeStyle = '#090D14';
  ctx.lineWidth = 5.6;
  ctx.beginPath();
  ctx.moveTo(-34, barY + 1);
  ctx.lineTo(-22, barY);
  ctx.moveTo(22, barY);
  ctx.lineTo(34, barY + 1);
  ctx.stroke();

  // Sculpted Side Mirrors on chrome stalks
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(side * 22, barY);
    ctx.lineTo(side * 27, barY - 12);
    ctx.stroke();

    // Mirror housing + glass reflection
    ctx.fillStyle = '#0F172A';
    drawRoundedRect(ctx, side > 0 ? 22 : -35, barY - 18, 13, 7.5, 3);
    ctx.fill();
    const glassGrad = ctx.createLinearGradient(side * 23, barY - 17, side * 34, barY - 11);
    glassGrad.addColorStop(0, isNight ? '#1E3A8A' : '#BAE6FD');
    glassGrad.addColorStop(0.5, isNight ? '#334155' : '#E0F2FE');
    glassGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = glassGrad;
    drawRoundedRect(ctx, side > 0 ? 23.2 : -33.8, barY - 16.8, 10.6, 5.1, 2);
    ctx.fill();
  }

  // ===========================================================================
  // REAL KARACHI BOY RIDER (REAR VIEW — ZERO CARTOON OUTLINES!)
  // ===========================================================================
  const crouchDrop = duckAmount * 18 + 6; // Realistic forward-leaning riding stance!
  const windWave = Math.sin(engineTime * 16) * 1.6;

  // --- CHARACTER SKIN PANTS + RIDING BOOTS ---
  for (const side of [-1, 1]) {
    const jeanGrad = ctx.createLinearGradient(side * 6, -64, side * 24, -30);
    if (isKingMythicChar) {
      jeanGrad.addColorStop(0, '#422006');
      jeanGrad.addColorStop(0.45, '#CA8A04');
      jeanGrad.addColorStop(0.75, '#854D0E');
      jeanGrad.addColorStop(1, '#271203');
    } else if (isDragonChar) {
      jeanGrad.addColorStop(0, '#2B0707');
      jeanGrad.addColorStop(0.45, '#991B1B');
      jeanGrad.addColorStop(0.75, '#5C0B0B');
      jeanGrad.addColorStop(1, '#1A0404');
    } else if (isCyberChar) {
      jeanGrad.addColorStop(0, '#1E1B4B');
      jeanGrad.addColorStop(0.45, '#4C1D95');
      jeanGrad.addColorStop(0.75, '#2E1065');
      jeanGrad.addColorStop(1, '#0F172A');
    } else if (isStreetChar) {
      jeanGrad.addColorStop(0, '#CBD5E1');
      jeanGrad.addColorStop(0.45, '#F8FAFC');
      jeanGrad.addColorStop(0.75, '#94A3B8');
      jeanGrad.addColorStop(1, '#475569');
    } else {
      jeanGrad.addColorStop(0, '#0B1220');
      jeanGrad.addColorStop(0.45, '#1E2D45');
      jeanGrad.addColorStop(0.75, '#152033');
      jeanGrad.addColorStop(1, '#090E1A');
    }
    ctx.fillStyle = jeanGrad;
    ctx.beginPath();
    ctx.moveTo(side * 9, -68 + crouchDrop * 0.3);
    ctx.lineTo(side * 22.5, -52 + crouchDrop * 0.2);
    ctx.lineTo(side * 21.5, -30);
    ctx.lineTo(side * 12, -30);
    ctx.lineTo(side * 13, -49 + crouchDrop * 0.2);
    ctx.lineTo(side * 3, -62 + crouchDrop * 0.3);
    ctx.closePath();
    ctx.fill();

    // Cyber / Dragon / King armor knee trim
    if (isCyberChar || isKingMythicChar || isDragonChar) {
      ctx.strokeStyle = isCyberChar ? '#22D3EE' : '#FACC15';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(side * 17, -56 + crouchDrop * 0.2);
      ctx.lineTo(side * 17, -33);
      ctx.stroke();
    } else {
      // Subtle denim knee specular highlight
      ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.beginPath();
      ctx.ellipse(side * 17.5, -49 + crouchDrop * 0.2, 3.2, 5.5, side * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Riding Boots / Shoes tinted by Character Skin
    const bootGrad = ctx.createLinearGradient(side > 0 ? 12 : -24, -32, side > 0 ? 24 : -12, -24);
    if (isKingMythicChar) {
      bootGrad.addColorStop(0, '#FEF08A');
      bootGrad.addColorStop(0.5, '#D97706');
      bootGrad.addColorStop(1, '#451A03');
    } else if (isStreetChar) {
      bootGrad.addColorStop(0, '#FEF08A');
      bootGrad.addColorStop(0.45, '#0F766E');
      bootGrad.addColorStop(1, '#115E59');
    } else if (isCyberChar) {
      bootGrad.addColorStop(0, '#22D3EE');
      bootGrad.addColorStop(0.5, '#312E81');
      bootGrad.addColorStop(1, '#0F172A');
    } else {
      bootGrad.addColorStop(0, '#1F2937');
      bootGrad.addColorStop(0.45, '#0B0F17');
      bootGrad.addColorStop(1, '#020408');
    }
    ctx.fillStyle = bootGrad;
    drawRoundedRect(ctx, side > 0 ? 12 : -24.5, -32.5, 12.5, 8.2, 3.2);
    ctx.fill();
    // Rubber lug sole edge
    ctx.fillStyle = isCyberChar ? '#38BDF8' : isKingMythicChar ? '#FACC15' : '#334155';
    ctx.fillRect(side > 0 ? 12.5 : -24, -25.8, 11.5, 1.5);
  }

  // --- EQUIPPED JACKET + CHARACTER SKIN SUIT + RIDER NAME ON BACK ---
  const jacketId = bpCosmetics?.jacket ?? 'none';
  const hasEmeraldJacket = jacketId === 'street-emerald-jacket';
  const hasNeonJacket = jacketId === 'neon-rider-jacket';
  const hasThunderJacket = jacketId === 'thunder-jacket';
  const hasFireJacket = jacketId === 'fire-jacket';
  const hasKingJacket = jacketId === 'king-jacket';

  const liningColor = hasKingJacket
    ? '#FEF08A'
    : hasFireJacket
      ? '#FB923C'
      : hasThunderJacket
        ? '#38BDF8'
        : hasNeonJacket
          ? '#22D3EE'
          : hasEmeraldJacket
            ? '#FFFFFF'
            : isKingMythicChar
              ? '#FEF08A'
              : isDragonChar
                ? '#FACC15'
                : isCyberChar
                  ? '#22D3EE'
                  : isStreetChar
                    ? '#FDE047'
                    : hasGoldAura
                      ? '#FACC15'
                      : skin && skinId !== 'default'
                        ? skin.stripeColor
                        : '#22C55E';

  const jacketColors: [string, string, string, string] = hasKingJacket
    ? ['#713F12', '#EAB308', '#FACC15', '#422006']
    : hasFireJacket
      ? ['#450A0A', '#DC2626', '#EF4444', '#7F1D1D']
      : hasThunderJacket
        ? ['#082F49', '#0284C7', '#0EA5E9', '#0C4A6E']
        : hasNeonJacket
          ? ['#1E1B4B', '#4338CA', '#6366F1', '#312E81']
          : hasEmeraldJacket
            ? ['#052E16', '#16A34A', '#22C55E', '#14532D']
            : isKingMythicChar
              ? ['#78350F', '#D97706', '#F59E0B', '#451A03']
              : isDragonChar
                ? ['#3B0707', '#991B1B', '#B91C1C', '#450A0A']
                : isCyberChar
                  ? ['#1E1B4B', '#4C1D95', '#6D28D9', '#2E1065']
                  : isStreetChar
                    ? ['#0F766E', '#14B8A6', '#0D9488', '#115E59']
                    : ['#080B12', '#1E2636', '#263042', '#111622'];

  // Sculpted Leather Sleeves gripping handlebars + Gloves
  for (const side of [-1, 1]) {
    const sleeveGrad = ctx.createLinearGradient(side * 14, -104 + crouchDrop, side * 28, barY);
    sleeveGrad.addColorStop(0, jacketColors[1]);
    sleeveGrad.addColorStop(0.5, jacketColors[3]);
    sleeveGrad.addColorStop(1, jacketColors[0]);
    ctx.strokeStyle = sleeveGrad;
    ctx.lineWidth = 9.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(side * 16, -98 + crouchDrop);
    ctx.quadraticCurveTo(side * 25.5, -94 + crouchDrop * 0.55, side * 27, barY);
    ctx.stroke();

    // Accent jacket lining stripe along outer sleeve
    ctx.strokeStyle = liningColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(side * 18.5, -97 + crouchDrop);
    ctx.quadraticCurveTo(side * 27.2, -93 + crouchDrop * 0.55, side * 28, barY - 2);
    ctx.stroke();

    // Armored Riding Gloves wrapped on grips
    const gloveGrad = ctx.createRadialGradient(side * 27.5, barY - 1, 0.8, side * 27.5, barY, 5.2);
    gloveGrad.addColorStop(0, isCyberChar ? '#22D3EE' : isKingMythicChar ? '#FEF08A' : isStreetChar ? '#F8FAFC' : '#334155');
    gloveGrad.addColorStop(0.6, isKingMythicChar ? '#A16207' : '#0B0F17');
    gloveGrad.addColorStop(1, '#020408');
    ctx.fillStyle = gloveGrad;
    ctx.beginPath();
    ctx.arc(side * 27.5, barY, 4.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted Jacket Torso (broad realistic athletic V-taper)
  const torsoTop = -109 + crouchDrop;
  const torsoBot = -63 + crouchDrop * 0.45;
  const jacketGrad = ctx.createLinearGradient(-18, torsoTop, 18, torsoBot);
  jacketGrad.addColorStop(0, jacketColors[0]);
  jacketGrad.addColorStop(0.32, jacketColors[1]);
  jacketGrad.addColorStop(0.55, jacketColors[2]);
  jacketGrad.addColorStop(0.8, jacketColors[3]);
  jacketGrad.addColorStop(1, '#05070B');
  ctx.fillStyle = jacketGrad;
  ctx.beginPath();
  ctx.moveTo(-18.5, torsoTop + 5);
  ctx.quadraticCurveTo(0, torsoTop - 4, 18.5, torsoTop + 5);
  ctx.lineTo(15.5 + windWave * 0.35, torsoBot);
  ctx.quadraticCurveTo(0, torsoBot + 4.5, -15.5 + windWave * 0.35, torsoBot);
  ctx.closePath();
  ctx.fill();

  // Flowing Royal Cape behind rider when Karachi Ka King Mythic Character Skin is equipped!
  if (isKingMythicChar) {
    const capeSway = Math.sin(engineTime * 14) * 4.5;
    const capeGrad = ctx.createLinearGradient(0, torsoTop + 2, 0, torsoBot + 16);
    capeGrad.addColorStop(0, '#991B1B');
    capeGrad.addColorStop(0.6, '#DC2626');
    capeGrad.addColorStop(1, '#FACC15');
    ctx.fillStyle = capeGrad;
    ctx.beginPath();
    ctx.moveTo(-15, torsoTop + 4);
    ctx.lineTo(15, torsoTop + 4);
    ctx.lineTo(20 + capeSway, torsoBot + 12);
    ctx.quadraticCurveTo(capeSway * 0.6, torsoBot + 18, -20 + capeSway, torsoBot + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Glowing Golden Dragon Wings Emblem when Dragon Rider Character Skin is equipped!
  if (isDragonChar) {
    ctx.save();
    ctx.strokeStyle = '#FACC15';
    ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
    ctx.lineWidth = 1.6;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 4, torsoTop + 18);
      ctx.lineTo(side * 24, torsoTop + 4 + windWave * 0.5);
      ctx.lineTo(side * 21, torsoTop + 18 + windWave * 0.4);
      ctx.lineTo(side * 15, torsoTop + 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Fire Inferno Jacket glowing flame chevron on back
  if (hasFireJacket) {
    const flGrad = ctx.createLinearGradient(0, torsoBot, 0, torsoTop + 12);
    flGrad.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
    flGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.55)');
    flGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = flGrad;
    ctx.beginPath();
    ctx.moveTo(-13, torsoBot - 2);
    ctx.lineTo(-7, torsoTop + 24);
    ctx.lineTo(0, torsoTop + 34);
    ctx.lineTo(7, torsoTop + 24);
    ctx.lineTo(13, torsoBot - 2);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle top shoulder leather specular sheen catching moonlight/sunlight
  const sheenGrad = ctx.createLinearGradient(0, torsoTop - 3, 0, torsoTop + 14);
  sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheenGrad;
  ctx.beginPath();
  ctx.ellipse(0, torsoTop + 4, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Jacket Lining (collar + V-shoulder seams + waist trim)
  ctx.strokeStyle = liningColor;
  ctx.lineWidth = hasNeonJacket || isCyberChar ? 2.4 : 1.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-16.5, torsoTop + 8);
  ctx.lineTo(-12.5, torsoBot - 3);
  ctx.moveTo(16.5, torsoTop + 8);
  ctx.lineTo(12.5, torsoBot - 3);
  ctx.moveTo(-12, torsoTop + 2);
  ctx.quadraticCurveTo(0, torsoTop - 1, 12, torsoTop + 2);
  ctx.stroke();

  // Waist hem accent band
  ctx.fillStyle = liningColor;
  ctx.fillRect(-13.5, torsoBot - 2.5, 27, 2);

  // RIDER'S CUSTOM JACKET NAME (works on ALL jackets: Default, RP, Event, Gift) or Player Name!
  const customJacketName = bikeCustom?.jacketName?.trim();
  const cleanName = customJacketName
    ? customJacketName.toUpperCase().slice(0, 8)
    : (riderName && riderName.trim() !== 'Karachi Rider' ? riderName : 'HARIS')
        .trim()
        .split(/\s+/)[0]
        .toUpperCase()
        .slice(0, 10);
  ctx.fillStyle = hasKingJacket ? '#1C1002' : '#FFFFFF';
  ctx.font = '900 8.5px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cleanName, 0, torsoTop + 18.5, 27);

  // Sleek accent underline + bold CC badge beneath name ("70CC" / "250CC" / "1000CC")
  ctx.fillStyle = liningColor;
  ctx.fillRect(-9.5, torsoTop + 21.5, 19, 1.7);
  ctx.fillStyle = hasKingJacket ? '#FEF9C3' : '#FACC15';
  ctx.font = '900 6.8px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
  const ccBadgeText =
    heroStyle?.jacketSubLabel ??
    (cfg.engineProfile === 'heavy'
      ? '250CC'
      : cfg.engineProfile === 'super'
        ? '1000CC'
        : cfg.shortLabel.toUpperCase());
  ctx.fillText(ccBadgeText, 0, torsoTop + 30.2);

  // --- REAL NECK & HEAD / EQUIPPED HELMET ---
  const headY = -121 + crouchDrop * 1.15;
  const neckGrad = ctx.createLinearGradient(-5, headY + 7, 5, headY + 15);
  neckGrad.addColorStop(0, '#9E6340');
  neckGrad.addColorStop(0.5, '#C88961');
  neckGrad.addColorStop(1, '#7D4B2D');
  ctx.fillStyle = neckGrad;
  ctx.fillRect(-5, headY + 7, 10, 8.5);

  const bpHelmet = bpCosmetics?.helmet ?? 'black-gold-helmet';
  const wearingHelmet = bpHelmet !== 'none';

  if (wearingHelmet) {
    const isFireH = bpHelmet === 'fire-helmet';
    const isGoldH = bpHelmet === 'golden-helmet' || bpHelmet === 'king-crown-helmet';
    const isEmeraldH = bpHelmet === 'emerald-karachi-helmet';
    const isNeonH = bpHelmet === 'neon-cyber-helmet';

    const hGrad = ctx.createRadialGradient(-4, headY - 7, 2, 0, headY - 1, 17);
    if (isFireH) {
      hGrad.addColorStop(0, '#FED7AA');
      hGrad.addColorStop(0.35, '#EA580C');
      hGrad.addColorStop(0.75, '#B91C1C');
      hGrad.addColorStop(1, '#450A0A');
    } else if (isGoldH) {
      hGrad.addColorStop(0, '#FEF9C3');
      hGrad.addColorStop(0.35, '#FACC15');
      hGrad.addColorStop(0.78, '#A16207');
      hGrad.addColorStop(1, '#422006');
    } else if (isEmeraldH) {
      hGrad.addColorStop(0, '#86EFAC');
      hGrad.addColorStop(0.35, '#16A34A');
      hGrad.addColorStop(0.78, '#14532D');
      hGrad.addColorStop(1, '#052E16');
    } else if (isNeonH) {
      hGrad.addColorStop(0, '#A5F3FC');
      hGrad.addColorStop(0.3, '#4F46E5');
      hGrad.addColorStop(0.75, '#1E1B4B');
      hGrad.addColorStop(1, '#09071A');
    } else {
      // REAL Black + Golden Visor Full-Face Carbon Sport Helmet
      hGrad.addColorStop(0, '#475569');
      hGrad.addColorStop(0.28, '#1E2532');
      hGrad.addColorStop(0.7, '#0B0F17');
      hGrad.addColorStop(1, '#020408');
    }

    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.moveTo(-13.5, headY + 7);
    ctx.bezierCurveTo(-16.5, headY - 4, -14.5, headY - 16.5, 0, headY - 17);
    ctx.bezierCurveTo(14.5, headY - 16.5, 16.5, headY - 4, 13.5, headY + 7);
    ctx.quadraticCurveTo(0, headY + 12.5, -13.5, headY + 7);
    ctx.closePath();
    ctx.fill();

    // Visor wrap peeking cleanly around left & right helmet sides
    const visorEdge = ctx.createLinearGradient(0, headY - 6, 0, headY + 4);
    if (isNeonH) {
      visorEdge.addColorStop(0, '#A5F3FC');
      visorEdge.addColorStop(0.5, '#06B6D4');
      visorEdge.addColorStop(1, '#0E7490');
    } else if (isEmeraldH) {
      visorEdge.addColorStop(0, '#FFFFFF');
      visorEdge.addColorStop(0.5, '#CBD5E1');
      visorEdge.addColorStop(1, '#475569');
    } else {
      visorEdge.addColorStop(0, '#FEF08A');
      visorEdge.addColorStop(0.5, '#D97706');
      visorEdge.addColorStop(1, '#78350F');
    }
    ctx.fillStyle = visorEdge;
    ctx.beginPath();
    ctx.ellipse(-13.2, headY - 1, 2.2, 5.2, -0.15, 0, Math.PI * 2);
    ctx.ellipse(13.2, headY - 1, 2.2, 5.2, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted rear aerodynamic helmet spoiler & racing crest stripe
    ctx.fillStyle = isNeonH
      ? '#22D3EE'
      : isEmeraldH
        ? '#FFFFFF'
        : isFireH
          ? '#FEF08A'
          : isGoldH
            ? '#0F172A'
            : '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-10, headY + 2);
    ctx.quadraticCurveTo(0, headY + 5.5, 10, headY + 2);
    ctx.lineTo(8, headY + 5.5);
    ctx.quadraticCurveTo(0, headY + 8, -8, headY + 5.5);
    ctx.closePath();
    ctx.fill();

    // Center racing stripe on Neon / Fire / Emerald helmets
    if (isNeonH || isEmeraldH || isFireH) {
      ctx.fillStyle = isNeonH ? '#22D3EE' : isEmeraldH ? '#FFFFFF' : '#FDE047';
      drawRoundedRect(ctx, -2.2, headY - 16.2, 4.4, 15, 2);
      ctx.fill();
    }

    // Sharp glossy clearcoat reflection across crown of helmet
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-3.5, headY - 10.5, 6.5, 2.8, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Royal Crown atop King Crown Helmet or Mythic Emperor Character Skin
    if (bpHelmet === 'king-crown-helmet' || isKingMythicChar) {
      const crGrad = ctx.createLinearGradient(0, headY - 28, 0, headY - 14);
      crGrad.addColorStop(0, '#FEF9C3');
      crGrad.addColorStop(0.5, '#FACC15');
      crGrad.addColorStop(1, '#A16207');
      ctx.fillStyle = crGrad;
      ctx.beginPath();
      ctx.moveTo(-10, headY - 14);
      ctx.lineTo(-12, headY - 25);
      ctx.lineTo(-5, headY - 19);
      ctx.lineTo(0, headY - 28);
      ctx.lineTo(5, headY - 19);
      ctx.lineTo(12, headY - 25);
      ctx.lineTo(10, headY - 14);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // NO HELMET: Real Pakistani Boy from behind (anatomical cranium, tapered fade, stylish layered black hair)
    const skinGrad = ctx.createRadialGradient(-2, headY, 2, 0, headY + 2, 14);
    skinGrad.addColorStop(0, '#D49870');
    skinGrad.addColorStop(0.7, '#B5764E');
    skinGrad.addColorStop(1, '#854E30');
    ctx.fillStyle = skinGrad;
    ctx.beginPath();
    ctx.ellipse(0, headY + 1, 11.8, 13.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Realistic shaded ears
    ctx.beginPath();
    ctx.ellipse(-11.8, headY + 1.5, 2.3, 4.1, -0.1, 0, Math.PI * 2);
    ctx.ellipse(11.8, headY + 1.5, 2.3, 4.1, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Stylish layered jet-black Pakistani hair with clean tapered fade
    const hairGrad = ctx.createLinearGradient(0, headY - 16, 0, headY + 9);
    hairGrad.addColorStop(0, '#1E293B');
    hairGrad.addColorStop(0.35, '#090D14');
    hairGrad.addColorStop(1, '#020408');
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    ctx.moveTo(-11.5, headY + 4);
    ctx.quadraticCurveTo(-13.5, headY - 10, -4, headY - 14.5);
    ctx.quadraticCurveTo(3 + windWave * 0.4, headY - 17.5, 10, headY - 12);
    ctx.quadraticCurveTo(13.5, headY - 6, 11.5, headY + 4);
    ctx.quadraticCurveTo(0, headY + 8.5, -11.5, headY + 4);
    ctx.closePath();
    ctx.fill();

    // Natural glossy hair specular highlight
    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-2.5, headY - 8.5, 6.2, 2.2, -0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Main Menu 3D-Game-Grade Karachi Scene:
 * Photorealistic Karachi boulevard backdrop (Night with Mazar-e-Quaid, Do Talwar, Sea View lights & real Moon;
 * Sunny coastal Karachi; Rainy wet reflections) + Live 60FPS Real Honda 125 & Real Karachi Boy Rider!
 */
export function drawHomeScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  bikeCenterY: number,
  bikeScale: number,
  weather: WeatherType = 'night',
  options?: HomeSceneOptions
) {
  const horizonY = Math.max(h * 0.38, bikeCenterY - 70 * bikeScale);
  const bgImg = getHomeBackdropImage(weather);

  if (bgImg) {
    // Draw photorealistic 3D Karachi backdrop with smooth cover-fit & subtle live camera breathing
    const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
    const viewRatio = w / h;
    let drawW = w;
    let drawH = h;
    let drawX = 0;
    let drawY = 0;

    if (viewRatio > imgRatio) {
      drawW = w * 1.03;
      drawH = drawW / imgRatio;
      drawX = (w - drawW) * 0.5;
      drawY = (h - drawH) * 0.46;
    } else {
      drawH = h * 1.03;
      drawW = drawH * imgRatio;
      drawX = (w - drawW) * 0.5;
      drawY = (h - drawH) * 0.5;
    }

    const swayX = Math.sin(time * 0.42) * 3.5;
    const swayY = Math.cos(time * 0.34) * 2.0;

    ctx.drawImage(bgImg, drawX + swayX, drawY + swayY, drawW, drawH);

    // Live atmospheric polish over the photorealistic backdrop
    if (weather === 'night') {
      // Subtle live twinkling stars in upper sky + shimmering Sea View / Do Talwar light glints
      for (let i = 0; i < 22; i++) {
        const sx = ((i * 173.7 + 0.09) % 1) * w;
        const sy = ((i * 61.3 + 0.04) % 0.34) * h;
        const alpha = 0.15 + 0.65 * (0.5 + 0.5 * Math.sin(time * (2.1 + (i % 3) * 0.8) + i * 1.7));
        ctx.fillStyle = `rgba(241, 245, 249, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, i % 5 === 0 ? 1.5 : 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      // Soft atmospheric depth vignette for crisp UI & hero spotlight contrast
      const vig = ctx.createRadialGradient(
        w * 0.5,
        bikeCenterY - 40 * bikeScale,
        w * 0.18,
        w * 0.5,
        h * 0.52,
        Math.max(w, h) * 0.82
      );
      vig.addColorStop(0, 'rgba(15, 23, 42, 0)');
      vig.addColorStop(1, 'rgba(2, 6, 23, 0.38)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    } else if (weather === 'rainy') {
      // Subtle cool monsoon atmosphere tint
      const mistGrad = ctx.createLinearGradient(0, 0, 0, h);
      mistGrad.addColorStop(0, 'rgba(15, 23, 42, 0.16)');
      mistGrad.addColorStop(0.55, 'rgba(15, 23, 42, 0)');
      mistGrad.addColorStop(1, 'rgba(2, 6, 23, 0.32)');
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, 0, w, h);
    } else {
      // Subtle warm golden-hour rim vignette for Sunny Karachi
      const sunVig = ctx.createLinearGradient(0, 0, 0, h);
      sunVig.addColorStop(0, 'rgba(15, 23, 42, 0.18)');
      sunVig.addColorStop(0.28, 'rgba(255, 255, 255, 0)');
      sunVig.addColorStop(0.85, 'rgba(15, 23, 42, 0.18)');
      sunVig.addColorStop(1, 'rgba(15, 23, 42, 0.38)');
      ctx.fillStyle = sunVig;
      ctx.fillRect(0, 0, w, h);
    }
  } else {
    // Instant seamless procedural fallback while HD image decodes
    const homeTheme: LevelTheme = weather === 'night' ? 'night' : 'saddar';
    drawKarachiSky(ctx, w, h, horizonY, time, homeTheme, weather);
    const roadBottomHalfW = Math.min(w * 0.56, h * 0.48);
    drawThreeLaneRoad(ctx, w, h, horizonY, roadBottomHalfW, 0.25, homeTheme, weather, time);
  }

  const bikeX = options?.bikeCenterX ?? w * 0.5;

  // Subtle dark luxury PUBG-style vignette so Karachi Saddar/Masjid/Buildings sit gracefully behind the hero bike and golden UI pops
  const darkOverlay = ctx.createRadialGradient(
    bikeX,
    bikeCenterY - 42 * bikeScale,
    24 * bikeScale,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.85
  );
  darkOverlay.addColorStop(0, 'rgba(2, 6, 23, 0.08)');
  darkOverlay.addColorStop(0.45, 'rgba(2, 6, 23, 0.34)');
  darkOverlay.addColorStop(1, 'rgba(2, 6, 23, 0.68)');
  ctx.fillStyle = darkOverlay;
  ctx.fillRect(0, 0, w, h);

  // Glowing golden showroom turntable ring & shimmer sweep directly beneath the bike
  ctx.save();
  ctx.translate(bikeX, bikeCenterY + 6 * bikeScale);
  const pulse = 0.72 + 0.28 * Math.sin(time * 2.1);
  const padGrad = ctx.createRadialGradient(0, 0, 6 * bikeScale, 0, 0, 108 * bikeScale);
  padGrad.addColorStop(0, `rgba(250, 204, 21, ${(0.24 * pulse).toFixed(3)})`);
  padGrad.addColorStop(0.55, `rgba(245, 158, 11, ${(0.1 * pulse).toFixed(3)})`);
  padGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = padGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 108 * bikeScale, 22 * bikeScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `rgba(253, 224, 71, ${(0.42 * pulse).toFixed(3)})`;
  ctx.lineWidth = Math.max(1.2, 1.8 * bikeScale);
  ctx.beginPath();
  ctx.ellipse(0, 0, 88 * bikeScale, 15.5 * bikeScale, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Animated metallic shimmer orb circling the turntable rim
  const rimAngle = time * 1.15;
  const orbX = Math.cos(rimAngle) * 88 * bikeScale;
  const orbY = Math.sin(rimAngle) * 15.5 * bikeScale;
  const orbGrad = ctx.createRadialGradient(orbX, orbY, 0, orbX, orbY, 14 * bikeScale);
  orbGrad.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
  orbGrad.addColorStop(0.45, 'rgba(250, 204, 21, 0.4)');
  orbGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 14 * bikeScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Draw Realistic 3D-Shaded Bike + Real Karachi Boy Rider straight & centered on the Karachi Road
  ctx.save();
  drawRealisticHeroHondaAndRider(
    ctx,
    bikeX,
    bikeCenterY,
    bikeScale,
    time,
    weather,
    options
  );
  ctx.restore();

  // Falling rain streaks & wet road splash rings in Rainy mode
  if (weather === 'rainy') {
    drawWeatherOverlay(ctx, w, h, horizonY, time, weather, 0);
  }
}

/**
 * Draws the Real Honda 125 + Real Karachi Boy Rider on the Main Menu:
 * - Zero cartoon outlines, smooth 3D lighting, metallic clearcoat, 7-stop Chrome silencer
 * - Real Red + Black tank, LEA-123 number plate, Side Mirror, Real Seat, Glowing Twin Speedometer
 * - Real Headlight casting volumetric beam & warm light pool on the dark Karachi asphalt
 * - Real Karachi Boy: leaning forward gripping handlebars, Black Leather Jacket + Emerald Green lining
 *   + rider's real name on back, Black Gloves, Dark Denim Jeans, Black Riding Shoes
 * - Black + Golden Visor Full-Face Helmet (completely covers face when worn) OR Realistic Pakistani boy with black hair
 */
function drawRealisticHeroHondaAndRider(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  scale: number,
  time: number,
  weather: WeatherType,
  options?: HomeSceneOptions
) {
  const isNight = weather === 'night';
  const isRainy = weather === 'rainy';
  const headlightOn = isNight || isRainy;

  const bikeCfg = getBikeConfig(options?.bikeId ?? 'fzn-turbo');
  const skin = getSkinSpec(options?.skinId ?? 'default');
  const bikeCustom = options?.bikeCustom;
  const customColor = getBikeCustomColorSpec(bikeCustom?.colorId);
  const isMatteFinish = bikeCustom?.finish === 'matte';
  const customSticker = bikeCustom?.stickerId ?? 'none';
  const customTyreThick = bikeCustom?.tyreType === 'thick';
  const customRimColor = bikeCustom?.rimColor ?? 'silver';
  const customLightColor: BikeCustomLightColor = bikeCustom?.lightColor ?? 'white';

  const helmetId = options?.bpCosmetics?.helmet ?? 'black-gold-helmet';
  const jacketId = options?.bpCosmetics?.jacket ?? 'none';
  const charSkin =
    options?.bpCosmetics?.characterSkin ??
    (options?.bpCosmetics?.dragonSkin ? 'dragon-rider' : 'default');
  const hasEmeraldJacket = jacketId === 'street-emerald-jacket';
  const hasNeonJacket = jacketId === 'neon-rider-jacket';
  const hasThunderJacket = jacketId === 'thunder-jacket';
  const hasFireJacket = jacketId === 'fire-jacket';
  const hasKingJacket = jacketId === 'king-jacket';
  const isKingMythicChar = charSkin === 'karachi-king-mythic';
  const isDragonChar = charSkin === 'dragon-rider' || Boolean(options?.bpCosmetics?.dragonSkin);
  const isCyberChar = charSkin === 'neon-cyber';
  const isStreetChar = charSkin === 'karachi-street';
  const customJacketName = bikeCustom?.jacketName?.trim();
  const riderName = customJacketName
    ? customJacketName.toUpperCase().slice(0, 8)
    : (options?.riderName || 'KARACHI')
        .trim()
        .split(/\s+/)[0]
        .toUpperCase()
        .slice(0, 10);

  // Dynamically reflects Custom Bike Color > Shop Skin > Bike default colors & plate
  const tankTopColor = customColor
    ? customColor.primary
    : skin
      ? skin.primaryColor
      : bikeCfg.primaryColor;
  const tankMidColor = customColor
    ? customColor.primary
    : skin
      ? skin.primaryColor
      : bikeCfg.primaryColor;
  const tankDeepColor = customColor
    ? customColor.secondary
    : skin
      ? skin.secondaryColor
      : bikeCfg.secondaryColor;
  const tankStripeColor = customColor
    ? customColor.stripe
    : skin
      ? skin.stripeColor
      : bikeCfg.stripeColor;
  const jacketLining = hasKingJacket
    ? '#FEF08A'
    : hasFireJacket
      ? '#FB923C'
      : hasThunderJacket
        ? '#38BDF8'
        : hasNeonJacket
          ? '#22D3EE'
          : hasEmeraldJacket
            ? '#FFFFFF'
            : isKingMythicChar
              ? '#FEF08A'
              : isDragonChar
                ? '#FACC15'
                : isCyberChar
                  ? '#22D3EE'
                  : isStreetChar
                    ? '#FDE047'
                    : '#22C55E';
  const plateText =
    bikeCustom?.numberPlate?.trim() || options?.bpCosmetics?.plateCode || bikeCfg.plateCode;

  ctx.save();
  ctx.translate(cx, groundY);
  ctx.scale(scale, scale);

  // Realistic Honda 125 idle thump vibration (tires stay planted, chassis/rider breathe!)
  const engineVibY = Math.sin(time * 40) * 0.52 + Math.sin(time * 19) * 0.34;
  const engineVibX = Math.sin(time * 32) * 0.22;
  const riderBreath = Math.sin(time * 2.6) * 0.85;

  // 1. REALISTIC MULTI-LAYERED GROUND SHADOW ON KARACHI ASPHALT
  const outerShadow = ctx.createRadialGradient(2, 4, 8, 2, 4, 92);
  outerShadow.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  outerShadow.addColorStop(0.52, 'rgba(2, 6, 23, 0.48)');
  outerShadow.addColorStop(0.82, 'rgba(2, 6, 23, 0.16)');
  outerShadow.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = outerShadow;
  ctx.beginPath();
  ctx.ellipse(2, 4, 92, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tight dark tire contact ambient occlusion under rear & front wheels
  ctx.fillStyle = 'rgba(0, 0, 0, 0.86)';
  ctx.beginPath();
  ctx.ellipse(-48, 3, 22, 4.5, 0, 0, Math.PI * 2);
  ctx.ellipse(52, 3, 22, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm / Custom Colored road light pool cast ahead by headlight + neon underglow at Night / Rainy dusk!
  if (headlightOn) {
    const shimmer = 0.94 + Math.sin(time * 18) * 0.06;
    const roadLight = ctx.createRadialGradient(118, 2, 8, 126, 4, 96);
    if (customLightColor === 'blue') {
      roadLight.addColorStop(0, `rgba(125, 211, 252, ${(isNight ? 0.65 : 0.38) * shimmer})`);
      roadLight.addColorStop(0.45, `rgba(37, 99, 235, ${(isNight ? 0.34 : 0.16) * shimmer})`);
      roadLight.addColorStop(1, 'rgba(37, 99, 235, 0)');
    } else if (customLightColor === 'red') {
      roadLight.addColorStop(0, `rgba(252, 165, 165, ${(isNight ? 0.65 : 0.38) * shimmer})`);
      roadLight.addColorStop(0.45, `rgba(220, 38, 38, ${(isNight ? 0.34 : 0.16) * shimmer})`);
      roadLight.addColorStop(1, 'rgba(220, 38, 38, 0)');
    } else {
      roadLight.addColorStop(0, `rgba(255, 250, 220, ${(isNight ? 0.56 : 0.34) * shimmer})`);
      roadLight.addColorStop(0.45, `rgba(254, 240, 138, ${(isNight ? 0.26 : 0.14) * shimmer})`);
      roadLight.addColorStop(1, 'rgba(254, 240, 138, 0)');
    }
    ctx.fillStyle = roadLight;
    ctx.beginPath();
    ctx.ellipse(124, 4, 96, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Custom Underbody Neon Pool under Bike at Night
    if (bikeCustom) {
      const underGlow = ctx.createRadialGradient(2, 2, 6, 2, 2, 76);
      if (customLightColor === 'blue') {
        underGlow.addColorStop(0, isNight ? 'rgba(56, 189, 248, 0.72)' : 'rgba(56, 189, 248, 0.35)');
        underGlow.addColorStop(1, 'rgba(37, 99, 235, 0)');
      } else if (customLightColor === 'red') {
        underGlow.addColorStop(0, isNight ? 'rgba(239, 68, 68, 0.72)' : 'rgba(239, 68, 68, 0.35)');
        underGlow.addColorStop(1, 'rgba(185, 28, 28, 0)');
      } else {
        underGlow.addColorStop(0, isNight ? 'rgba(248, 250, 252, 0.45)' : 'rgba(248, 250, 252, 0.16)');
        underGlow.addColorStop(1, 'rgba(248, 250, 252, 0)');
      }
      ctx.fillStyle = underGlow;
      ctx.beginPath();
      ctx.ellipse(2, 2, 76, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft red tail-light reflection on dark wet asphalt behind rear wheel
    const rearGlow = ctx.createRadialGradient(-72, 2, 2, -72, 2, 34);
    rearGlow.addColorStop(0, isNight ? 'rgba(239, 68, 68, 0.34)' : 'rgba(239, 68, 68, 0.2)');
    rearGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = rearGlow;
    ctx.beginPath();
    ctx.ellipse(-72, 2, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. REALISTIC WISPY EXHAUST HEAT/SMOKE PUFFS DRIFTING FROM CHROME SILENCER
  for (let i = 0; i < 4; i++) {
    const phase = (time * 0.95 + i * 0.25) % 1;
    const px = -78 - phase * 42;
    const py = -22 - phase * 18 + Math.sin(phase * 7 + i) * 2.5;
    const pr = 3.5 + phase * 11;
    const smokeGrad = ctx.createRadialGradient(px, py, 0.5, px, py, pr);
    smokeGrad.addColorStop(0, `rgba(226, 232, 240, ${((1 - phase) * (isNight ? 0.22 : 0.3)).toFixed(3)})`);
    smokeGrad.addColorStop(1, 'rgba(226, 232, 240, 0)');
    ctx.fillStyle = smokeGrad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. REAL HONDA 125 SPOKED/ALLOY WHEELS + RUBBER TIRES + FRONT DISC BRAKE
  const drawRealWheel = (wx: number, wy: number, isFront: boolean) => {
    ctx.save();
    ctx.translate(wx, wy);

    // Outer rubber tire with 3D sidewall lighting (Thick Tyre = beefier profile!)
    const outerR = customTyreThick ? 27.2 : 25.5;
    const rimR = customTyreThick ? 16.5 : 17.5;
    const tireGrad = ctx.createRadialGradient(-4, -5, 16, 0, 0, outerR + 0.5);
    tireGrad.addColorStop(0, '#2B3340');
    tireGrad.addColorStop(0.68, '#141923');
    tireGrad.addColorStop(0.92, '#080B10');
    tireGrad.addColorStop(1, '#1E2530');
    ctx.fillStyle = tireGrad;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle molded tire tread notches around circumference
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = customTyreThick ? 1.9 : 1.4;
    for (let t = 0; t < 24; t++) {
      const a = (t * Math.PI * 2) / 24;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (outerR - 2.7), Math.sin(a) * (outerR - 2.7));
      ctx.lineTo(Math.cos(a) * (outerR - 0.3), Math.sin(a) * (outerR - 0.3));
      ctx.stroke();
    }

    // Tire sidewall bevel highlight
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, outerR - 4.7, 0, Math.PI * 2);
    ctx.stroke();

    // Machined Wheel Rim Hoop (Golden / Black / Silver Rim!)
    const rimGrad = ctx.createLinearGradient(-rimR, -rimR, rimR, rimR);
    if (customRimColor === 'golden') {
      rimGrad.addColorStop(0, '#FEF08A');
      rimGrad.addColorStop(0.3, '#FACC15');
      rimGrad.addColorStop(0.55, '#FEF9C3');
      rimGrad.addColorStop(0.82, '#A16207');
      rimGrad.addColorStop(1, '#EAB308');
    } else if (customRimColor === 'black') {
      rimGrad.addColorStop(0, '#475569');
      rimGrad.addColorStop(0.3, '#1E293B');
      rimGrad.addColorStop(0.55, '#334155');
      rimGrad.addColorStop(0.82, '#090D14');
      rimGrad.addColorStop(1, '#1E293B');
    } else {
      rimGrad.addColorStop(0, '#FFFFFF');
      rimGrad.addColorStop(0.28, '#94A3B8');
      rimGrad.addColorStop(0.55, '#F8FAFC');
      rimGrad.addColorStop(0.82, '#334155');
      rimGrad.addColorStop(1, '#CBD5E1');
    }
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rimR, 0, Math.PI * 2);
    ctx.fill();

    // Inner open wheel void (shows subtle dark asphalt/background depth)
    ctx.fillStyle = 'rgba(7, 11, 20, 0.88)';
    ctx.beginPath();
    ctx.arc(0, 0, rimR - 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Ventilated stainless steel disc brake rotor (front) or sprocket (rear)
    const rotorGrad = ctx.createRadialGradient(-2, -2, 2, 0, 0, 10.5);
    rotorGrad.addColorStop(0, '#94A3B8');
    rotorGrad.addColorStop(0.5, '#E2E8F0');
    rotorGrad.addColorStop(1, '#475569');
    ctx.fillStyle = rotorGrad;
    ctx.beginPath();
    ctx.arc(0, 0, isFront ? 9.8 : 8.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(0, 0, isFront ? 6.2 : 5.4, 0, Math.PI * 2);
    ctx.fill();

    // 16 Fine Crossed Chrome Spokes
    for (let s = 0; s < 16; s++) {
      const a = (s * Math.PI * 2) / 16;
      const tangentOffset = s % 2 === 0 ? 0.28 : -0.28;
      ctx.strokeStyle = s % 3 === 0 ? 'rgba(248, 250, 252, 0.72)' : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a + tangentOffset) * 5.2, Math.sin(a + tangentOffset) * 5.2);
      ctx.lineTo(Math.cos(a) * 15.2, Math.sin(a) * 15.2);
      ctx.stroke();
    }

    // Front hydraulic brake caliper
    if (isFront) {
      ctx.fillStyle = '#B45309';
      drawRoundedRect(ctx, -11.5, -5.5, 5.2, 9.5, 2);
      ctx.fill();
    }

    // Polished Aluminum Center Hub + Axle Nut
    const hubGrad = ctx.createRadialGradient(-1.5, -1.5, 0.5, 0, 0, 5.4);
    hubGrad.addColorStop(0, '#FFFFFF');
    hubGrad.addColorStop(0.55, '#94A3B8');
    hubGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = hubGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, 0, 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  drawRealWheel(-48, -24, false);
  drawRealWheel(52, -24, true);

  // Side Kickstand resting solidly on asphalt
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -18);
  ctx.lineTo(-17, 2);
  ctx.stroke();

  // === CHASSIS & ENGINE VIBRATION LAYER ===
  ctx.save();
  ctx.translate(engineVibX, engineVibY);

  // 4. REAL CHROME FRONT & REAR MUDGUARDS (FENDERS)
  const drawChromeFender = (fx: number, fy: number, r: number, aStart: number, aEnd: number) => {
    const fGrad = ctx.createLinearGradient(fx - r, fy - r, fx + r, fy);
    fGrad.addColorStop(0, '#334155');
    fGrad.addColorStop(0.35, '#F8FAFC');
    fGrad.addColorStop(0.65, '#CBD5E1');
    fGrad.addColorStop(1, '#1E293B');
    ctx.strokeStyle = fGrad;
    ctx.lineWidth = 4.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(fx, fy, r, aStart, aEnd);
    ctx.stroke();
  };
  drawChromeFender(-48, -24, 28.5, Math.PI * 1.02, Math.PI * 1.72);
  drawChromeFender(52, -24, 28.5, Math.PI * 1.18, Math.PI * 1.86);

  // Rear Swingarm & Chain Guard
  ctx.fillStyle = '#141923';
  ctx.beginPath();
  ctx.moveTo(-48, -26);
  ctx.lineTo(-6, -24);
  ctx.lineTo(-6, -18);
  ctx.lineTo(-48, -20);
  ctx.closePath();
  ctx.fill();

  // Rear Twin Chrome Coilover Shock Absorber
  const shockGrad = ctx.createLinearGradient(-44, -24, -30, -54);
  shockGrad.addColorStop(0, '#475569');
  shockGrad.addColorStop(0.5, '#F8FAFC');
  shockGrad.addColorStop(1, '#334155');
  ctx.strokeStyle = shockGrad;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(-45, -25);
  ctx.lineTo(-32, -52);
  ctx.stroke();
  // Shock coil rings
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.4;
  for (let c = 0; c < 6; c++) {
    const t = 0.2 + c * 0.11;
    const sx = -45 + 13 * t;
    const sy = -25 - 27 * t;
    ctx.beginPath();
    ctx.moveTo(sx - 2.6, sy - 1.2);
    ctx.lineTo(sx + 2.6, sy + 1.2);
    ctx.stroke();
  }

  // 5. REAL HONDA CG-125 AIR-COOLED FINNED ENGINE BLOCK & CRANKCASE
  // Frame cradle downtube
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(26, -68);
  ctx.lineTo(15, -20);
  ctx.lineTo(-14, -20);
  ctx.stroke();

  // Cylinder barrel (upright Honda CG-125 angle)
  const cylGrad = ctx.createLinearGradient(0, -48, 22, -26);
  cylGrad.addColorStop(0, '#94A3B8');
  cylGrad.addColorStop(0.45, '#E2E8F0');
  cylGrad.addColorStop(0.85, '#475569');
  cylGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = cylGrad;
  ctx.save();
  ctx.translate(10, -37);
  ctx.rotate(0.22);
  drawRoundedRect(ctx, -9.5, -13, 19, 21, 3);
  ctx.fill();
  // Precision cooling fins
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  for (let f = 0; f < 6; f++) {
    ctx.fillRect(-10.5, -11 + f * 3.1, 21, 1.3);
  }
  // Cylinder head cap
  ctx.fillStyle = '#CBD5E1';
  drawRoundedRect(ctx, -10, -16, 20, 4.5, 2);
  ctx.fill();
  ctx.restore();

  // Cast aluminum engine crankcase + polished clutch cover
  const caseGrad = ctx.createRadialGradient(-2, -25, 2, -1, -23, 16);
  caseGrad.addColorStop(0, '#F1F5F9');
  caseGrad.addColorStop(0.5, '#94A3B8');
  caseGrad.addColorStop(0.88, '#334155');
  caseGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = caseGrad;
  drawRoundedRect(ctx, -17, -34, 33, 18, 8);
  ctx.fill();

  const clutchGrad = ctx.createRadialGradient(-3, -26, 1, -2, -24, 9);
  clutchGrad.addColorStop(0, '#FFFFFF');
  clutchGrad.addColorStop(0.55, '#CBD5E1');
  clutchGrad.addColorStop(1, '#475569');
  ctx.fillStyle = clutchGrad;
  ctx.beginPath();
  ctx.ellipse(-2, -24, 9.2, 6.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // 6. CHAMAKTA HUA 7-STOP CHROME SILENCER (HONDA 125 EXHAUST PIPE)
  // Header pipe sweeping down from cylinder head
  const headerGrad = ctx.createLinearGradient(14, -42, 22, -16);
  headerGrad.addColorStop(0, '#CBD5E1');
  headerGrad.addColorStop(0.4, '#FEF3C7'); // Subtle real chrome heat-tint near cylinder port!
  headerGrad.addColorStop(0.75, '#F8FAFC');
  headerGrad.addColorStop(1, '#475569');
  ctx.strokeStyle = headerGrad;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(15, -40);
  ctx.quadraticCurveTo(25, -24, 10, -17);
  ctx.lineTo(-10, -18);
  ctx.stroke();

  // Main long tapered Chrome Silencer barrel
  const silGrad = ctx.createLinearGradient(0, -28, 0, -14);
  silGrad.addColorStop(0, '#334155');
  silGrad.addColorStop(0.18, '#CBD5E1');
  silGrad.addColorStop(0.36, '#FFFFFF'); // Razor-sharp sky chrome specular highlight
  silGrad.addColorStop(0.52, '#E2E8F0');
  silGrad.addColorStop(0.72, '#475569');
  silGrad.addColorStop(0.9, '#0F172A');
  silGrad.addColorStop(1, '#64748B');
  ctx.fillStyle = silGrad;
  ctx.beginPath();
  ctx.moveTo(8, -19.5);
  ctx.lineTo(-76, -26.5);
  ctx.lineTo(-78, -16.5);
  ctx.lineTo(6, -14.5);
  ctx.closePath();
  ctx.fill();

  // Chrome silencer heat shield + dark exhaust bore tip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(-52, -23.5, 34, 2.2);
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.ellipse(-77, -21.5, 2.2, 4.6, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // 7. REAL FRONT TELESCOPIC HYDRAULIC FORKS + CHROME STANCHIONS
  const forkGrad = ctx.createLinearGradient(32, -74, 54, -22);
  forkGrad.addColorStop(0, '#E2E8F0');
  forkGrad.addColorStop(0.45, '#FFFFFF');
  forkGrad.addColorStop(0.85, '#64748B');
  forkGrad.addColorStop(1, '#1E293B');
  ctx.strokeStyle = forkGrad;
  ctx.lineWidth = 5.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(52, -24);
  ctx.lineTo(29, -78);
  ctx.stroke();

  // Lower cast-alloy fork slider leg
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 7.2;
  ctx.beginPath();
  ctx.moveTo(52, -24);
  ctx.lineTo(42, -48);
  ctx.stroke();
  // Black ribbed rubber fork dust boot
  ctx.strokeStyle = '#0B0F17';
  ctx.lineWidth = 6.8;
  ctx.beginPath();
  ctx.moveTo(41, -50);
  ctx.lineTo(35, -64);
  ctx.stroke();

  // 8. GLOSSY BLACK + RED SIDE BATTERY COVER ("125" EMBLEM)
  const sideCovGrad = ctx.createLinearGradient(-26, -54, -4, -36);
  sideCovGrad.addColorStop(0, '#1E2532');
  sideCovGrad.addColorStop(0.5, '#0B0F17');
  sideCovGrad.addColorStop(1, '#020408');
  ctx.fillStyle = sideCovGrad;
  ctx.beginPath();
  ctx.moveTo(-29, -51);
  ctx.lineTo(-4, -50);
  ctx.lineTo(-7, -36);
  ctx.lineTo(-26, -37);
  ctx.closePath();
  ctx.fill();
  // Red accent slash + chrome 125 badge
  ctx.fillStyle = tankMidColor;
  ctx.fillRect(-25, -49, 19, 2.4);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '900 7.5px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(bikeCfg.backNumber, -16, -40.5);

  // 9. REAL HONDA 125 RED + BLACK METALLIC FUEL TANK (ANGULAR, REALISTIC CLEARCOAT!)
  const fTankGrad = ctx.createLinearGradient(12, -73, 12, -46);
  fTankGrad.addColorStop(0, tankTopColor);
  fTankGrad.addColorStop(0.32, tankMidColor);
  fTankGrad.addColorStop(0.72, tankDeepColor);
  fTankGrad.addColorStop(1, '#0B0F17');
  ctx.fillStyle = fTankGrad;
  ctx.beginPath();
  ctx.moveTo(-8, -51);
  ctx.lineTo(-4, -67);
  ctx.quadraticCurveTo(10, -74, 29, -71);
  ctx.quadraticCurveTo(37, -69, 36, -57);
  ctx.quadraticCurveTo(34, -48, 12, -48);
  ctx.closePath();
  ctx.fill();

  // Matte Obsidian-Black Lower Tank Knee Panel (Red + Black Honda 125 signature!)
  ctx.fillStyle = '#090D14';
  ctx.beginPath();
  ctx.moveTo(-6, -53);
  ctx.lineTo(14, -56);
  ctx.lineTo(34, -54);
  ctx.quadraticCurveTo(32, -48, 12, -48);
  ctx.lineTo(-8, -51);
  ctx.closePath();
  ctx.fill();

  // Crisp Silver-White & Gold Honda-style Wing Decal Stripe
  ctx.fillStyle = tankStripeColor;
  ctx.beginPath();
  ctx.moveTo(-3, -59);
  ctx.lineTo(31, -63);
  ctx.lineTo(30, -59.5);
  ctx.lineTo(-2, -56.2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(4, -56.5);
  ctx.lineTo(29, -59.2);
  ctx.lineTo(28.5, -57.4);
  ctx.lineTo(4, -55);
  ctx.closePath();
  ctx.fill();

  // Glossy Automotive Clearcoat Horizon Reflection on Tank Shoulder (suppressed on Matte finish!)
  if (isMatteFinish) {
    ctx.fillStyle = 'rgba(9, 13, 20, 0.22)';
    ctx.beginPath();
    ctx.moveTo(-8, -51);
    ctx.lineTo(-4, -67);
    ctx.quadraticCurveTo(10, -74, 29, -71);
    ctx.quadraticCurveTo(37, -69, 36, -57);
    ctx.quadraticCurveTo(34, -48, 12, -48);
    ctx.closePath();
    ctx.fill();
  } else {
    const tankSheen = ctx.createLinearGradient(0, -72, 28, -64);
    tankSheen.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    tankSheen.addColorStop(0.55, 'rgba(255, 255, 255, 0.16)');
    tankSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = tankSheen;
    ctx.beginPath();
    ctx.ellipse(15, -67.5, 14, 2.8, -0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  // Custom Sticker on Side Fuel Tank (Pakistan Flag / 786 / Fire / Lightning)
  if (customSticker !== 'none') {
    ctx.save();
    ctx.translate(14, -61.5);
    if (customSticker === 'pakistan-flag') {
      drawRoundedRect(ctx, -9, -4.5, 18, 8.5, 1.6);
      ctx.fillStyle = '#15803D';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-9, -4.5, 4.5, 8.5);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(2, -0.2, 2.4, 0.55, Math.PI * 1.65);
      ctx.stroke();
    } else if (customSticker === '786') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      drawRoundedRect(ctx, -9, -4.5, 18, 8.5, 2);
      ctx.fill();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 6.5px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('786', 0, 2);
    } else if (customSticker === 'fire') {
      const fGrad = ctx.createLinearGradient(-8, 0, 10, 0);
      fGrad.addColorStop(0, '#FEF08A');
      fGrad.addColorStop(0.5, '#F97316');
      fGrad.addColorStop(1, '#DC2626');
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.moveTo(-9, 3);
      ctx.lineTo(-2, -4.5);
      ctx.lineTo(1, 0);
      ctx.lineTo(8, -4.5);
      ctx.lineTo(10, 3);
      ctx.closePath();
      ctx.fill();
    } else if (customSticker === 'lightning') {
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-8, 2);
      ctx.lineTo(0, -4);
      ctx.lineTo(0, -0.5);
      ctx.lineTo(9, -3.5);
      ctx.lineTo(1, 3.5);
      ctx.lineTo(1, 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Chrome Lockable Fuel Cap
  ctx.fillStyle = '#E2E8F0';
  drawRoundedRect(ctx, 13, -73.5, 8.5, 2.8, 1.4);
  ctx.fill();

  // 10. REAL CONTOURED STEPPED LEATHER SEAT + CHROME REAR GRAB RAIL
  const seatGrad = ctx.createLinearGradient(-32, -65, -32, -49);
  seatGrad.addColorStop(0, '#273040');
  seatGrad.addColorStop(0.4, '#111622');
  seatGrad.addColorStop(1, '#05070B');
  ctx.fillStyle = seatGrad;
  ctx.beginPath();
  ctx.moveTo(-60, -61);
  ctx.quadraticCurveTo(-36, -65, -24, -62);
  ctx.quadraticCurveTo(-12, -59, -5, -55);
  ctx.lineTo(-7, -49);
  ctx.lineTo(-58, -51);
  ctx.closePath();
  ctx.fill();
  // Subtle leather seat stitching highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-56, -58.5);
  ctx.quadraticCurveTo(-30, -61, -8, -54.5);
  ctx.stroke();

  // Chrome Rear Grab Rail
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-54, -55);
  ctx.lineTo(-65, -59);
  ctx.lineTo(-62, -52);
  ctx.stroke();

  // Tail Light + Angled REAL NUMBER PLATE "LEA-123"
  ctx.fillStyle = '#EF4444';
  drawRoundedRect(ctx, -68, -56, 7.5, 7.5, 2);
  ctx.fill();
  if (headlightOn) {
    const tGlow = ctx.createRadialGradient(-67, -52, 1, -67, -52, 18);
    tGlow.addColorStop(0, 'rgba(239, 68, 68, 0.85)');
    tGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = tGlow;
    ctx.beginPath();
    ctx.arc(-67, -52, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Authentic Pakistani Number Plate "LEA-123" on rear mudguard bracket
  ctx.save();
  ctx.translate(-71, -43);
  ctx.rotate(-0.18);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  drawRoundedRect(ctx, -14, -5.5, 28, 12, 2);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  drawRoundedRect(ctx, -14, -6, 28, 11.5, 1.8);
  ctx.fill();
  ctx.fillStyle = '#15803D';
  ctx.fillRect(-14, -6, 28, 3);
  ctx.fillStyle = '#090D14';
  ctx.font = '900 6px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(plateText, 0, 3.2);
  ctx.restore();

  // 11. REAL TWIN-DIAL SPEEDOMETER CLUSTER + HANDLEBARS + SIDE MIRRORS
  // Speedometer housing mounted above triple-tree
  ctx.fillStyle = '#0B0F17';
  drawRoundedRect(ctx, 29, -86, 13, 8.5, 3);
  ctx.fill();
  // Glowing speedometer dial face (illuminated cyan/amber at night!)
  ctx.fillStyle = headlightOn ? '#38BDF8' : '#94A3B8';
  ctx.beginPath();
  ctx.ellipse(34, -83.5, 3.2, 2.2, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = headlightOn ? '#FDE047' : '#CBD5E1';
  ctx.beginPath();
  ctx.ellipse(39, -82.5, 2.5, 1.8, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Chrome Handlebar + Risers
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(29, -77);
  ctx.lineTo(20, -90);
  ctx.stroke();

  // Real Side Mirror on chrome stalk with sky/city reflection
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(24, -85);
  ctx.lineTo(28, -101);
  ctx.stroke();
  ctx.fillStyle = '#0B0F17';
  drawRoundedRect(ctx, 22, -106, 13.5, 7.2, 3);
  ctx.fill();
  const mirGrad = ctx.createLinearGradient(23, -105, 34, -100);
  mirGrad.addColorStop(0, isNight ? '#1E3A8A' : '#BAE6FD');
  mirGrad.addColorStop(0.55, isNight ? '#38BDF8' : '#F8FAFC');
  mirGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = mirGrad;
  drawRoundedRect(ctx, 23.2, -104.8, 11.1, 4.8, 2);
  ctx.fill();

  // 12. REAL MULTI-REFLECTOR HEADLIGHT + VOLUMETRIC NIGHT BEAM (Respects Custom Light Color!)
  if (headlightOn) {
    const beamFlicker = 0.95 + Math.sin(time * 22) * 0.05;
    // Wide volumetric headlight scatter cone
    const outerBeam = ctx.createLinearGradient(45, -72, 188, -22);
    if (customLightColor === 'blue') {
      outerBeam.addColorStop(0, `rgba(186, 230, 253, ${(isNight ? 0.85 : 0.48) * beamFlicker})`);
      outerBeam.addColorStop(0.38, `rgba(56, 189, 248, ${(isNight ? 0.44 : 0.22) * beamFlicker})`);
      outerBeam.addColorStop(1, 'rgba(37, 99, 235, 0)');
    } else if (customLightColor === 'red') {
      outerBeam.addColorStop(0, `rgba(254, 202, 202, ${(isNight ? 0.85 : 0.48) * beamFlicker})`);
      outerBeam.addColorStop(0.38, `rgba(239, 68, 68, ${(isNight ? 0.44 : 0.22) * beamFlicker})`);
      outerBeam.addColorStop(1, 'rgba(185, 28, 28, 0)');
    } else {
      outerBeam.addColorStop(0, `rgba(255, 252, 230, ${(isNight ? 0.78 : 0.45) * beamFlicker})`);
      outerBeam.addColorStop(0.38, `rgba(254, 240, 138, ${(isNight ? 0.34 : 0.18) * beamFlicker})`);
      outerBeam.addColorStop(1, 'rgba(254, 240, 138, 0)');
    }
    ctx.fillStyle = outerBeam;
    ctx.beginPath();
    ctx.moveTo(45, -77);
    ctx.lineTo(45, -67);
    ctx.lineTo(192, 4);
    ctx.lineTo(192, -102);
    ctx.closePath();
    ctx.fill();

    // Hot white central projector beam core
    const coreBeam = ctx.createLinearGradient(45, -72, 152, -46);
    coreBeam.addColorStop(0, `rgba(255, 255, 255, ${(isNight ? 0.85 : 0.5) * beamFlicker})`);
    coreBeam.addColorStop(
      0.6,
      customLightColor === 'blue'
        ? `rgba(125, 211, 252, ${(isNight ? 0.3 : 0.14) * beamFlicker})`
        : customLightColor === 'red'
          ? `rgba(252, 165, 165, ${(isNight ? 0.3 : 0.14) * beamFlicker})`
          : `rgba(254, 249, 195, ${(isNight ? 0.24 : 0.1) * beamFlicker})`
    );
    coreBeam.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = coreBeam;
    ctx.beginPath();
    ctx.moveTo(45, -74.5);
    ctx.lineTo(45, -69.5);
    ctx.lineTo(156, -26);
    ctx.lineTo(156, -78);
    ctx.closePath();
    ctx.fill();
  }

  // Headlight chrome housing + crystal glass lens
  const hlBodyGrad = ctx.createLinearGradient(32, -80, 44, -64);
  hlBodyGrad.addColorStop(0, '#1E2532');
  hlBodyGrad.addColorStop(0.5, '#0B0F17');
  hlBodyGrad.addColorStop(1, '#334155');
  ctx.fillStyle = hlBodyGrad;
  ctx.beginPath();
  ctx.ellipse(39, -72, 9.2, 8.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Chrome bezel ring
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(43.5, -72, 4.2, 7.6, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Glowing crystal lens
  ctx.fillStyle = headlightOn ? '#FFFFFF' : '#E2E8F0';
  ctx.beginPath();
  ctx.ellipse(44, -72, 3.6, 6.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft optical headlight star flare at night
  if (headlightOn) {
    const flare = ctx.createRadialGradient(45, -72, 1, 45, -72, 22);
    flare.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    flare.addColorStop(0.35, 'rgba(254, 240, 138, 0.45)');
    flare.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = flare;
    ctx.beginPath();
    ctx.arc(45, -72, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Front Amber Turn Signal
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.ellipse(36, -63, 3.2, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // ===========================================================================
  // 13. REAL KARACHI BOY RIDER (TALLER, STYLISH, LEANING FORWARD, ZERO OUTLINES!)
  // ===========================================================================
  ctx.save();
  ctx.translate(0, riderBreath * 0.45);

  // --- REAL DARK DENIM JEANS + BLACK RIDING BOOTS (PLANTED ON FOOTPEG) ---
  // Far leg subtle shadow
  ctx.fillStyle = '#070B14';
  ctx.beginPath();
  ctx.moveTo(-24, -60);
  ctx.lineTo(4, -46);
  ctx.lineTo(3, -18);
  ctx.lineTo(-6, -18);
  ctx.closePath();
  ctx.fill();

  // Near leg: Character Skin pants styling
  const legGrad = ctx.createLinearGradient(-34, -62, 6, -16);
  if (isKingMythicChar) {
    legGrad.addColorStop(0, '#422006');
    legGrad.addColorStop(0.4, '#CA8A04');
    legGrad.addColorStop(0.72, '#854D0E');
    legGrad.addColorStop(1, '#271203');
  } else if (isDragonChar) {
    legGrad.addColorStop(0, '#2B0707');
    legGrad.addColorStop(0.4, '#991B1B');
    legGrad.addColorStop(0.72, '#5C0B0B');
    legGrad.addColorStop(1, '#1A0404');
  } else if (isCyberChar) {
    legGrad.addColorStop(0, '#1E1B4B');
    legGrad.addColorStop(0.4, '#4C1D95');
    legGrad.addColorStop(0.72, '#2E1065');
    legGrad.addColorStop(1, '#090F1A');
  } else if (isStreetChar) {
    legGrad.addColorStop(0, '#CBD5E1');
    legGrad.addColorStop(0.4, '#F8FAFC');
    legGrad.addColorStop(0.72, '#94A3B8');
    legGrad.addColorStop(1, '#475569');
  } else {
    legGrad.addColorStop(0, '#0B1220');
    legGrad.addColorStop(0.38, '#233552');
    legGrad.addColorStop(0.68, '#162338');
    legGrad.addColorStop(1, '#090F1A');
  }
  ctx.fillStyle = legGrad;
  ctx.beginPath();
  ctx.moveTo(-34, -59);
  ctx.quadraticCurveTo(-18, -64, -2, -50);
  ctx.quadraticCurveTo(8, -44, 5, -32);
  ctx.lineTo(1, -14);
  ctx.lineTo(-10, -14);
  ctx.lineTo(-7, -38);
  ctx.quadraticCurveTo(-22, -45, -36, -50);
  ctx.closePath();
  ctx.fill();

  // Natural denim thigh/knee light reflection
  ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.beginPath();
  ctx.ellipse(-6, -47, 11, 3.6, 0.48, 0, Math.PI * 2);
  ctx.fill();

  // Real Leather Riding Shoe / Boot resting on chrome footpeg
  const shoeGrad = ctx.createLinearGradient(-12, -18, 14, -7);
  if (isKingMythicChar) {
    shoeGrad.addColorStop(0, '#FEF08A');
    shoeGrad.addColorStop(0.45, '#CA8A04');
    shoeGrad.addColorStop(1, '#422006');
  } else if (isCyberChar) {
    shoeGrad.addColorStop(0, '#22D3EE');
    shoeGrad.addColorStop(0.45, '#312E81');
    shoeGrad.addColorStop(1, '#0F172A');
  } else if (isStreetChar) {
    shoeGrad.addColorStop(0, '#FEF08A');
    shoeGrad.addColorStop(0.45, '#0F766E');
    shoeGrad.addColorStop(1, '#115E59');
  } else {
    shoeGrad.addColorStop(0, '#273040');
    shoeGrad.addColorStop(0.45, '#0B0F17');
    shoeGrad.addColorStop(1, '#020408');
  }
  ctx.fillStyle = shoeGrad;
  ctx.beginPath();
  ctx.moveTo(-11, -17);
  ctx.lineTo(1, -17);
  ctx.quadraticCurveTo(8, -14, 15, -10);
  ctx.quadraticCurveTo(16, -6.5, 11, -6.5);
  ctx.lineTo(-11, -6.5);
  ctx.closePath();
  ctx.fill();
  // Boot rubber lug sole + subtle sneaker trim
  ctx.fillStyle = '#334155';
  ctx.fillRect(-11, -8, 25, 1.8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.ellipse(2, -13, 6, 1.5, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Flowing Royal Cape on side profile for Mythic King Character Skin
  if (isKingMythicChar) {
    const capeWave = Math.sin(time * 8) * 3;
    const hCapeGrad = ctx.createLinearGradient(-22, -106, -66, -62);
    hCapeGrad.addColorStop(0, '#991B1B');
    hCapeGrad.addColorStop(0.7, '#DC2626');
    hCapeGrad.addColorStop(1, '#FACC15');
    ctx.fillStyle = hCapeGrad;
    ctx.beginPath();
    ctx.moveTo(-18, -106);
    ctx.quadraticCurveTo(-48, -96 + capeWave, -66, -72 + capeWave);
    ctx.lineTo(-44, -64 + capeWave * 0.5);
    ctx.quadraticCurveTo(-36, -80, -28, -94);
    ctx.closePath();
    ctx.fill();
  }

  // --- EQUIPPED JACKET / CHARACTER SUIT TORSO ---
  const heroJacketStops: [string, string, string] = hasKingJacket
    ? ['#FACC15', '#CA8A04', '#713F12']
    : hasFireJacket
      ? ['#EF4444', '#B91C1C', '#450A0A']
      : hasThunderJacket
        ? ['#0EA5E9', '#0369A1', '#082F49']
        : hasNeonJacket
          ? ['#6366F1', '#3730A3', '#1E1B4B']
          : hasEmeraldJacket
            ? ['#22C55E', '#15803D', '#052E16']
            : isKingMythicChar
              ? ['#F59E0B', '#B45309', '#451A03']
              : isDragonChar
                ? ['#B91C1C', '#7F1D1D', '#2B0707']
                : isCyberChar
                  ? ['#6D28D9', '#4C1D95', '#1E1B4B']
                  : isStreetChar
                    ? ['#14B8A6', '#0F766E', '#134E4A']
                    : ['#1F2735', '#131823', '#0B0E15'];

  const torsoGrad = ctx.createLinearGradient(-40, -108, 2, -56);
  torsoGrad.addColorStop(0, heroJacketStops[0]);
  torsoGrad.addColorStop(0.35, heroJacketStops[1]);
  torsoGrad.addColorStop(0.7, heroJacketStops[2]);
  torsoGrad.addColorStop(1, '#04060A');
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(-38, -58);
  ctx.quadraticCurveTo(-36, -86, -22, -106);
  ctx.quadraticCurveTo(-10, -115, 2, -106);
  ctx.quadraticCurveTo(8, -94, 0, -76);
  ctx.quadraticCurveTo(-6, -64, -14, -56);
  ctx.closePath();
  ctx.fill();

  // Realistic leather shoulder armor sheen & back-arch light rim
  const leatherRim = ctx.createLinearGradient(-34, -106, -12, -88);
  leatherRim.addColorStop(0, isNight ? 'rgba(186, 230, 253, 0.34)' : 'rgba(255, 255, 255, 0.36)');
  leatherRim.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = leatherRim;
  ctx.beginPath();
  ctx.moveTo(-36, -66);
  ctx.quadraticCurveTo(-35, -88, -21, -106);
  ctx.lineTo(-14, -102);
  ctx.quadraticCurveTo(-26, -86, -28, -64);
  ctx.closePath();
  ctx.fill();

  // Emerald Green Lining along back seam, collar, and lower jacket hem!
  ctx.strokeStyle = jacketLining;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-36, -61);
  ctx.quadraticCurveTo(-33, -84, -19, -104);
  ctx.lineTo(-4, -108);
  ctx.stroke();

  // Green jacket waist piping
  ctx.strokeStyle = jacketLining;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-37, -58);
  ctx.lineTo(-14, -56.5);
  ctx.stroke();

  // RIDER'S REAL NAME printed cleanly on the back of his Black Leather Jacket!
  ctx.save();
  ctx.translate(-24.5, -83);
  ctx.rotate(-0.92);
  ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  ctx.font = '900 6.8px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(riderName, 0, 0, 28);
  ctx.restore();

  // High-Collar Jacket Neck Guard
  ctx.fillStyle = '#0B0F17';
  ctx.beginPath();
  ctx.ellipse(-6, -108, 9.5, 4.5, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // --- MUSCULAR FORWARD-REACHING ARM IN BLACK LEATHER + GREEN LINING + BLACK GLOVE ---
  const armGrad = ctx.createLinearGradient(-12, -103, 21, -87);
  armGrad.addColorStop(0, '#273142');
  armGrad.addColorStop(0.5, '#111622');
  armGrad.addColorStop(1, '#06080E');
  ctx.strokeStyle = armGrad;
  ctx.lineWidth = 9.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, -101);
  ctx.quadraticCurveTo(3, -89, 19, -89);
  ctx.stroke();

  // Emerald Green racing stripe down outer arm sleeve
  ctx.strokeStyle = jacketLining;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-11, -104);
  ctx.quadraticCurveTo(3, -92.5, 16, -91.8);
  ctx.stroke();

  // Black Carbon-Knuckle Riding Glove firmly gripping handlebar
  const glvGrad = ctx.createRadialGradient(20, -90, 1, 20, -89, 5.5);
  glvGrad.addColorStop(0, '#475569');
  glvGrad.addColorStop(0.55, '#0F172A');
  glvGrad.addColorStop(1, '#020408');
  ctx.fillStyle = glvGrad;
  ctx.beginPath();
  ctx.ellipse(20.5, -89.5, 5.6, 4.5, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // --- REAL HEAD: BLACK + GOLDEN VISOR FULL-FACE HELMET OR REALISTIC PAKISTANI BOY ---
  const headX = -3;
  const headY = -124;

  // Realistic Pakistani skin neck base
  const rNeckGrad = ctx.createLinearGradient(headX - 5, headY + 10, headX + 6, headY + 18);
  rNeckGrad.addColorStop(0, '#9A603E');
  rNeckGrad.addColorStop(0.55, '#C98A61');
  rNeckGrad.addColorStop(1, '#7A482B');
  ctx.fillStyle = rNeckGrad;
  ctx.beginPath();
  ctx.moveTo(headX - 6, headY + 8);
  ctx.lineTo(headX + 5, headY + 8);
  ctx.lineTo(headX + 4, headY + 18);
  ctx.lineTo(headX - 8, headY + 16);
  ctx.closePath();
  ctx.fill();

  if (helmetId !== 'none') {
    const isFireH = helmetId === 'fire-helmet';
    const isGoldH = helmetId === 'golden-helmet' || helmetId === 'king-crown-helmet';
    const isEmeraldH = helmetId === 'emerald-karachi-helmet';
    const isNeonH = helmetId === 'neon-cyber-helmet';

    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(0.14); // Natural forward-looking riding head tilt

    const shellGrad = ctx.createRadialGradient(-4, -8, 2, 0, 0, 21);
    if (isFireH) {
      shellGrad.addColorStop(0, '#FED7AA');
      shellGrad.addColorStop(0.35, '#EA580C');
      shellGrad.addColorStop(0.8, '#991B1B');
      shellGrad.addColorStop(1, '#1A0505');
    } else if (isGoldH) {
      shellGrad.addColorStop(0, '#FEF9C3');
      shellGrad.addColorStop(0.38, '#FACC15');
      shellGrad.addColorStop(0.8, '#A16207');
      shellGrad.addColorStop(1, '#422006');
    } else if (isEmeraldH) {
      shellGrad.addColorStop(0, '#86EFAC');
      shellGrad.addColorStop(0.35, '#16A34A');
      shellGrad.addColorStop(0.8, '#14532D');
      shellGrad.addColorStop(1, '#052E16');
    } else if (isNeonH) {
      shellGrad.addColorStop(0, '#A5F3FC');
      shellGrad.addColorStop(0.32, '#4F46E5');
      shellGrad.addColorStop(0.8, '#1E1B4B');
      shellGrad.addColorStop(1, '#09071A');
    } else {
      shellGrad.addColorStop(0, '#4B5563');
      shellGrad.addColorStop(0.28, '#1E2532');
      shellGrad.addColorStop(0.68, '#0B0F17');
      shellGrad.addColorStop(1, '#020408');
    }

    ctx.fillStyle = shellGrad;
    ctx.beginPath();
    ctx.moveTo(-14, 7);
    ctx.lineTo(-19, 0);
    ctx.quadraticCurveTo(-18, -14, -4, -17.5);
    ctx.quadraticCurveTo(10, -18.5, 16.5, -7);
    ctx.lineTo(18.5, 2.5);
    ctx.quadraticCurveTo(16.5, 10.5, 6, 12.5);
    ctx.quadraticCurveTo(-6, 13.5, -14, 7);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isNeonH ? '#22D3EE' : isEmeraldH ? '#FFFFFF' : isGoldH ? '#0F172A' : '#22C55E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-15, 3);
    ctx.quadraticCurveTo(-4, 7.5, 11, 8.5);
    ctx.stroke();

    const visorGrad = ctx.createLinearGradient(0, -10, 18, 4);
    if (isNeonH) {
      visorGrad.addColorStop(0, '#083344');
      visorGrad.addColorStop(0.3, '#06B6D4');
      visorGrad.addColorStop(0.6, '#A5F3FC');
      visorGrad.addColorStop(1, '#0E7490');
    } else if (isEmeraldH) {
      visorGrad.addColorStop(0, '#1E293B');
      visorGrad.addColorStop(0.45, '#F8FAFC');
      visorGrad.addColorStop(1, '#64748B');
    } else {
      visorGrad.addColorStop(0, '#451A03');
      visorGrad.addColorStop(0.22, '#B45309');
      visorGrad.addColorStop(0.48, '#FDE047');
      visorGrad.addColorStop(0.65, '#FEF9C3');
      visorGrad.addColorStop(0.85, '#D97706');
      visorGrad.addColorStop(1, '#713F12');
    }
    ctx.fillStyle = visorGrad;
    ctx.beginPath();
    ctx.moveTo(0.5, -6.5);
    ctx.quadraticCurveTo(10, -9.5, 16.2, -5.5);
    ctx.lineTo(17.5, 1.5);
    ctx.quadraticCurveTo(10, 4.2, 1.5, 2.2);
    ctx.quadraticCurveTo(-1.5, -1.8, 0.5, -6.5);
    ctx.closePath();
    ctx.fill();

    // Royal Crown atop King Crown Helmet or Mythic King Character Skin
    if (helmetId === 'king-crown-helmet' || isKingMythicChar) {
      const hCrGrad = ctx.createLinearGradient(0, -28, 0, -15);
      hCrGrad.addColorStop(0, '#FEF9C3');
      hCrGrad.addColorStop(0.5, '#FACC15');
      hCrGrad.addColorStop(1, '#A16207');
      ctx.fillStyle = hCrGrad;
      ctx.beginPath();
      ctx.moveTo(-9, -15);
      ctx.lineTo(-11, -25);
      ctx.lineTo(-4, -20);
      ctx.lineTo(1, -28);
      ctx.lineTo(5, -20);
      ctx.lineTo(11, -24);
      ctx.lineTo(8, -14);
      ctx.closePath();
      ctx.fill();
    }

    // Razor-sharp diagonal specular light glint on Golden Visor
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.moveTo(6.5, -7.2);
    ctx.lineTo(10.5, -7.4);
    ctx.lineTo(7.5, 2.2);
    ctx.lineTo(4.2, 1.8);
    ctx.closePath();
    ctx.fill();

    // Chin air vent + Top crown glossy clearcoat reflection
    ctx.fillStyle = '#020408';
    drawRoundedRect(ctx, 13.5, 5.2, 3.6, 2.4, 0.8);
    ctx.fill();

    const crownHighlight = ctx.createLinearGradient(-10, -15, 8, -10);
    crownHighlight.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    crownHighlight.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = crownHighlight;
    ctx.beginPath();
    ctx.ellipse(-2, -12.5, 9, 2.8, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Royal Crown for King Crown Helmet
    if (helmetId === 'king-crown-helmet') {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-8, -16);
      ctx.lineTo(-10, -26);
      ctx.lineTo(-3, -21);
      ctx.lineTo(1, -29);
      ctx.lineTo(5, -21);
      ctx.lineTo(11, -25);
      ctx.lineTo(9, -15);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  } else {
    // =========================================================================
    // NO HELMET: REALISTIC PAKISTANI BOY (SCULPTED PROFILE, STYLISH BLACK HAIR)
    // =========================================================================
    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(0.1);

    // Sculpted anatomical head & jawline (NOT a cartoon circle!)
    const faceGrad = ctx.createRadialGradient(5, -2, 2, 1, 1, 16);
    faceGrad.addColorStop(0, '#E0A880'); // Warm Pakistani wheatish-olive highlight
    faceGrad.addColorStop(0.58, '#C4845C');
    faceGrad.addColorStop(1, '#854E2F');
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.moveTo(-11, 2);
    ctx.quadraticCurveTo(-12, -13, 1, -14.5);
    ctx.quadraticCurveTo(11, -14, 12.5, -5);
    ctx.lineTo(14.5, 0.5); // Realistic nose bridge & tip
    ctx.lineTo(12.2, 2.2);
    ctx.lineTo(12.6, 5.2); // Lips contour
    ctx.lineTo(11.4, 9.5); // Defined chin & jawline
    ctx.quadraticCurveTo(5, 13.5, -3, 11.5);
    ctx.quadraticCurveTo(-10, 9, -11, 2);
    ctx.closePath();
    ctx.fill();

    // Subtle stylish jawline beard/stubble shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.beginPath();
    ctx.moveTo(-2, 4);
    ctx.quadraticCurveTo(5, 8.5, 11.8, 8.8);
    ctx.quadraticCurveTo(5, 13.5, -4, 11);
    ctx.closePath();
    ctx.fill();

    // Realistic shaded eye socket, brow & subtle dark eye (no cartoon black dot!)
    ctx.fillStyle = '#1E1B18';
    ctx.beginPath();
    ctx.ellipse(8.2, -2.5, 2.6, 0.9, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(8.8, -0.6, 1.5, 1.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Realistic sculpted ear
    ctx.fillStyle = '#B87750';
    ctx.beginPath();
    ctx.ellipse(-4.5, 1, 2.6, 4.2, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Stylish thick layered Jet-Black Pakistani Hair with swept quiff & tapered temple fade
    const hairGrad = ctx.createLinearGradient(-12, -17, 14, -4);
    hairGrad.addColorStop(0, '#0B0F17');
    hairGrad.addColorStop(0.45, '#1E2532');
    hairGrad.addColorStop(1, '#05070B');
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    ctx.moveTo(-12.5, 4);
    ctx.quadraticCurveTo(-15, -9, -5, -16);
    ctx.quadraticCurveTo(6, -19.5, 15.5, -11.5); // Stylish swept front volume
    ctx.quadraticCurveTo(9, -8.5, 3, -9.5);
    ctx.quadraticCurveTo(-3, -8, -4.5, -2);
    ctx.lineTo(-7.5, 4.5);
    ctx.closePath();
    ctx.fill();

    // Natural hair light reflection
    ctx.fillStyle = 'rgba(203, 213, 225, 0.22)';
    ctx.beginPath();
    ctx.ellipse(1, -13.2, 6.8, 1.8, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  ctx.restore(); // riderBreath
  ctx.restore(); // engineVib
  ctx.restore(); // cx, groundY, scale
}
