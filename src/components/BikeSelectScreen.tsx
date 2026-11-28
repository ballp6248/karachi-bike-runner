import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Flame,
  Gauge,
  Heart,
  Lock,
  Palette,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BIKE_CLASS_META,
  BIKES,
  BikeClass,
  BikeConfig,
  BikeId,
  GameMode,
  LEVELS,
  MAX_STAT_BRAKING,
  MAX_STAT_HANDLING,
  MAX_STAT_POWER,
  isBikeUnlocked,
  normalizeBikeId,
} from '../game/config';
import { BattlePassState, BpCosmeticsLoadout } from '../game/battlePass';
import { BonusInventory } from '../game/rewards';
import { RANK_TIERS } from '../game/rank';
import { BikeSkinId } from '../game/shop';
import {
  BikeCustomConfig,
  BikeCustomCurrency,
  BikeCustomState,
  getBikeCustomColorSpec,
  getBikeCustomForBike,
} from '../game/bikeCustom';
import { sound } from '../game/sound';
import { ConfettiBurst } from './ConfettiBurst';
import { BikeCustomModal } from './BikeCustomModal';

interface BikeSelectScreenProps {
  mode: GameMode;
  selectedBike: BikeId;
  selectedLevelId: number;
  maxCompletedLevel: number;
  playerLevel: number;
  walletCoins: number;
  diamonds: number;
  ownedBikes: BikeId[];
  superBikeTrialRuns: number;
  superBikeSkinUnlocked: boolean;
  superBikeSkinEquipped: boolean;
  onToggleSuperBikeSkin: () => void;
  bonusInventory: BonusInventory;
  battlePass: BattlePassState;
  equippedSkin: BikeSkinId;
  bpCosmetics: BpCosmeticsLoadout;
  riderName: string;
  bikeCustomState: BikeCustomState;
  onBuyBikeCustomOption: (optionKey: string, price: number, currency: BikeCustomCurrency) => boolean;
  onSaveBikeCustom: (bikeId: BikeId, config: BikeCustomConfig) => void;
  onBuyPremiumPass: () => boolean;
  onClaimBpReward: (
    level: number,
    track: 'free' | 'premium'
  ) => { ok: boolean; rewardTitle: string; isCoins: boolean };
  onSelectBike: (bikeId: BikeId) => void;
  onBuyBike: (bike: BikeConfig) => void;
  onSelectLevel: (levelId: number) => void;
  onStartRace: () => void;
  onBack: () => void;
}

type GarageFilter = 'all' | 'owned' | BikeClass;

const CLASS_ORDER: BikeClass[] = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];

/**
 * 3D-Projected Rotating Showroom Motorcycle on Circular Turntable Platform (60fps Canvas)
 * Supports smooth continuous turntable rotation + pointer drag-to-spin.
 */
const ShowroomTurntableCanvas: React.FC<{
  bike: BikeConfig;
  bikeCustom: BikeCustomConfig;
  isLocked: boolean;
  onSwipeNext: () => void;
  onSwipePrev: () => void;
}> = ({ bike, bikeCustom, isLocked, onSwipeNext, onSwipePrev }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bikeRef = useRef<BikeConfig>(bike);
  const bikeCustomRef = useRef<BikeCustomConfig>(bikeCustom);
  const lockedRef = useRef<boolean>(isLocked);
  const angleRef = useRef<number>(0.48); // Start at dramatic 3/4 front-side showroom angle
  const dragRef = useRef<{ active: boolean; lastX: number; totalDx: number }>({
    active: false,
    lastX: 0,
    totalDx: 0,
  });

  bikeRef.current = bike;
  bikeCustomRef.current = bikeCustom;
  lockedRef.current = isLocked;

  // Reset to hero 3/4 showcase angle smoothly when switching bikes
  useEffect(() => {
    angleRef.current = 0.42;
  }, [bike.id]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const drawWheel = (
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      tireThickness: number,
      accent: string,
      spin: number,
      cosAbs: number
    ) => {
      // Tire carcass
      ctx.save();
      ctx.fillStyle = '#0B0F19';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rubber shoulder sheen
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = Math.max(1.5, tireThickness * 0.25);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx - tireThickness * 0.15, ry - tireThickness * 0.15, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Alloy rim
      const rimRx = Math.max(2, rx - tireThickness);
      const rimRy = Math.max(2, ry - tireThickness);
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rimRx, rimRy, 0, 0, Math.PI * 2);
      ctx.fill();

      // Colored rim stripe
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(1.5, 2.2 * (0.45 + 0.55 * cosAbs));
      ctx.beginPath();
      ctx.ellipse(cx, cy, rimRx * 0.94, rimRy * 0.94, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Metallic brake disc
      ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rimRx * 0.55, rimRy * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();

      // Spokes
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 5; i++) {
        const a = spin + (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * rimRx * 0.9, cy + Math.sin(a) * rimRy * 0.9);
        ctx.stroke();
      }

      // Axle hub
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(2, rimRx * 0.16), Math.max(2, rimRy * 0.16), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawRotatingBike = (
      w: number,
      h: number,
      rawBike: BikeConfig,
      custom: BikeCustomConfig,
      theta: number,
      t: number,
      locked: boolean
    ) => {
      const customColor = getBikeCustomColorSpec(custom.colorId);
      const customRimHex =
        custom.rimColor === 'golden'
          ? '#FACC15'
          : custom.rimColor === 'black'
            ? '#334155'
            : rawBike.wheelAccent;
      const b: BikeConfig = customColor
        ? {
            ...rawBike,
            primaryColor: customColor.primary,
            secondaryColor: customColor.secondary,
            stripeColor: customColor.stripe,
            wheelAccent: customRimHex,
          }
        : { ...rawBike, wheelAccent: customRimHex };
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const platformY = h * 0.78;
      const s = Math.min(w / 460, h / 270) * 1.05;

      // 1. STUDIO CEILING SPOTLIGHT BEAM
      const beamGrad = ctx.createRadialGradient(cx, h * 0.06, 12 * s, cx, platformY * 0.72, 230 * s);
      const classColor = BIKE_CLASS_META[b.bikeClass].accentHex;
      beamGrad.addColorStop(0, b.isGoldKing ? 'rgba(250, 204, 21, 0.24)' : 'rgba(248, 250, 252, 0.16)');
      beamGrad.addColorStop(0.5, b.hasFireEffect ? 'rgba(239, 68, 68, 0.08)' : 'rgba(56, 189, 248, 0.05)');
      beamGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. CIRCULAR 3D TURNTABLE PLATFORM
      const platRx = 166 * s;
      const platRy = 42 * s;

      // Platform outer dark drop shadow
      const floorShadow = ctx.createRadialGradient(cx, platformY + 12 * s, 20 * s, cx, platformY + 14 * s, platRx * 1.25);
      floorShadow.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
      floorShadow.addColorStop(0.7, 'rgba(0, 0, 0, 0.4)');
      floorShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = floorShadow;
      ctx.beginPath();
      ctx.ellipse(cx, platformY + 12 * s, platRx * 1.22, platRy * 1.35, 0, 0, Math.PI * 2);
      ctx.fill();

      // Platform extruded metallic skirt (thickness)
      const skirtGrad = ctx.createLinearGradient(cx - platRx, platformY, cx + platRx, platformY);
      skirtGrad.addColorStop(0, '#0F172A');
      skirtGrad.addColorStop(0.28, '#334155');
      skirtGrad.addColorStop(0.5, '#64748B');
      skirtGrad.addColorStop(0.72, '#334155');
      skirtGrad.addColorStop(1, '#0F172A');
      ctx.fillStyle = skirtGrad;
      ctx.beginPath();
      ctx.ellipse(cx, platformY + 10 * s, platRx, platRy, 0, 0, Math.PI * 2);
      ctx.fill();

      // Glowing neon turntable rim ring
      ctx.save();
      ctx.strokeStyle = b.isGoldKing ? '#FACC15' : b.hasFireEffect ? '#F97316' : classColor;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 14 * s;
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      ctx.ellipse(cx, platformY + 4 * s, platRx * 0.99, platRy * 0.99, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Turntable top deck (brushed dark carbon steel)
      const deckGrad = ctx.createRadialGradient(cx, platformY - 6 * s, 10 * s, cx, platformY, platRx);
      deckGrad.addColorStop(0, '#334155');
      deckGrad.addColorStop(0.52, '#1E293B');
      deckGrad.addColorStop(1, '#090D16');
      ctx.fillStyle = deckGrad;
      ctx.beginPath();
      ctx.ellipse(cx, platformY, platRx, platRy, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rotating radial ticks on turntable surface so user FEELS the circular platform spinning!
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
      ctx.lineWidth = 1.4 * s;
      for (let i = 0; i < 12; i++) {
        const a = theta + (i * Math.PI * 2) / 12;
        const x1 = cx + Math.cos(a) * platRx * 0.68;
        const y1 = platformY + Math.sin(a) * platRy * 0.68;
        const x2 = cx + Math.cos(a) * platRx * 0.93;
        const y2 = platformY + Math.sin(a) * platRy * 0.93;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.beginPath();
      ctx.ellipse(cx, platformY, platRx * 0.68, platRy * 0.68, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 3. REALISTIC BIKE SHADOW ON TURNTABLE
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const facing = cosT >= 0 ? 1 : -1;
      const sideFactor = Math.max(0.24, Math.abs(cosT)); // 1.0 = full side profile, 0.24 = front/rear view

      const bikeShadowRx = (36 + 78 * sideFactor) * s;
      const bikeShadowRy = (11 + 8 * Math.abs(sinT)) * s;
      const bikeShadow = ctx.createRadialGradient(cx, platformY + 1 * s, 4 * s, cx, platformY + 1 * s, bikeShadowRx);
      bikeShadow.addColorStop(0, 'rgba(0, 0, 0, 0.88)');
      bikeShadow.addColorStop(0.6, 'rgba(0, 0, 0, 0.45)');
      bikeShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bikeShadow;
      ctx.beginPath();
      ctx.ellipse(cx, platformY + 1 * s, bikeShadowRx, bikeShadowRy, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle golden / fire showroom aura particles for Class S / Pro bikes
      if (b.hasFireEffect || b.isGoldKing) {
        ctx.save();
        for (let p = 0; p < 12; p++) {
          const pAngle = t * 1.4 + (p * Math.PI * 2) / 12;
          const pRad = (88 + Math.sin(t * 2.3 + p) * 26) * s;
          const px = cx + Math.cos(pAngle) * pRad;
          const py = platformY - ((t * 28 + p * 17) % 92) * s;
          const alpha = Math.max(0, 0.65 - ((platformY - py) / (95 * s)) * 0.65);
          ctx.fillStyle = b.isGoldKing
            ? `rgba(253, 224, 71, ${alpha})`
            : `rgba(249, 115, 22, ${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, (2 + (p % 3)) * s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 4. 3D-PROJECTED ROTATING MOTORCYCLE SILHOUETTE
      // Project local bike coords: lx (rear -75 .. front +75), ly (height up from ground), lz (width -16 .. +16)
      const proj = (lx: number, ly: number, lz = 0) => {
        const rx = lx * cosT - lz * sinT;
        const depth = lx * sinT + lz * cosT;
        const persp = 1 + depth / 520;
        return {
          x: cx + rx * s * persp,
          y: platformY - ly * s * persp + depth * 0.08 * s,
          p: persp,
          depth,
        };
      };

      const isScooty = b.bodyStyle === 'scooty';
      const isCruiser = b.bodyStyle === 'cruiser';
      const isSuperbike = b.bodyStyle === 'superbike' || b.bodyStyle === 'gold-king';
      const isSport = b.bodyStyle === 'sport' || isSuperbike;
      const isNaked = b.bodyStyle === 'naked';

      const wheelbaseHalf = isScooty ? 54 : isCruiser ? 76 : isSuperbike ? 72 : 68;
      const wheelRadius = isScooty ? 24 : isCruiser ? 31 : isSuperbike ? 34 : 31;
      const tyreMult = custom.tyreType === 'thick' ? 1.28 : 1;
      const rearTireW = (isScooty ? 7 : isSuperbike ? 12 : 9.5) * tyreMult;
      const frontTireW = (isScooty ? 6.5 : isSuperbike ? 9.5 : 8) * tyreMult;

      const rearHub = proj(-wheelbaseHalf, wheelRadius, 0);
      const frontHub = proj(wheelbaseHalf, wheelRadius, 0);
      const engineC = proj(isScooty ? -22 : -4, isScooty ? 28 : 34, 0);
      const swingPivot = proj(-18, 32, 0);
      const tankFront = proj(isScooty ? 34 : isCruiser ? 36 : 38, isScooty ? 62 : isCruiser ? 68 : 74, 0);
      const tankRear = proj(isScooty ? 8 : -8, isScooty ? 52 : isCruiser ? 54 : 66, 0);
      const seatRear = proj(isScooty ? -56 : isCruiser ? -52 : -66, isScooty ? 62 : isCruiser ? 54 : isSuperbike ? 78 : 66, 0);
      const headTop = proj(isScooty ? 44 : isCruiser ? 46 : 48, isScooty ? 88 : isCruiser ? 84 : isSuperbike ? 82 : 84, 0);
      const headlightP = proj(isScooty ? 56 : isCruiser ? 60 : 66, isScooty ? 72 : isCruiser ? 70 : 68, 0);
      const tailLightP = proj(isScooty ? -66 : -76, isScooty ? 58 : isSuperbike ? 76 : 64, 0);
      const barL = proj(isScooty ? 38 : 40, isScooty ? 92 : isCruiser ? 89 : isSuperbike ? 78 : 88, -22);
      const barR = proj(isScooty ? 38 : 40, isScooty ? 92 : isCruiser ? 89 : isSuperbike ? 78 : 88, 22);

      // Slight vertical showroom breathing polish
      const wheelSpin = t * 0.35;

      // Order wheels by depth so front/back occlusion looks genuinely 3D!
      const drawOneWheel = (isFront: boolean) => {
        const hub = isFront ? frontHub : rearHub;
        const r = wheelRadius * s * hub.p;
        const tireThick = (isFront ? frontTireW : rearTireW) * s * hub.p;
        const wheelRx = Math.max(tireThick * 1.15, r * sideFactor);
        const wheelRy = r;
        drawWheel(hub.x, hub.y, wheelRx, wheelRy, tireThick * 0.72, b.wheelAccent, wheelSpin, sideFactor);
      };

      const rearFirst = rearHub.depth <= frontHub.depth;
      if (rearFirst) drawOneWheel(false);
      else drawOneWheel(true);

      // Exhaust pipe (chrome for street/cruiser/scooty, carbon+titanium for sport/superbike)
      const exhaustStart = proj(isScooty ? -22 : 12, isScooty ? 24 : 26, 11 * facing);
      const exhaustMid = proj(-26, isScooty ? 23 : isCruiser ? 22 : 28, 12 * facing);
      const exhaustTip = proj(
        isScooty ? -62 : isCruiser ? -76 : isSuperbike ? -72 : -68,
        isScooty ? 32 : isCruiser ? 25 : isSuperbike ? 52 : 36,
        13 * facing
      );

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = isSuperbike ? '#334155' : '#CBD5E1';
      ctx.lineWidth = (isCruiser ? 9 : isSuperbike ? 8 : 6.5) * s;
      ctx.beginPath();
      ctx.moveTo(exhaustStart.x, exhaustStart.y);
      ctx.quadraticCurveTo(exhaustMid.x, exhaustMid.y, exhaustTip.x, exhaustTip.y);
      ctx.stroke();

      // Chrome highlight along pipe
      ctx.strokeStyle = b.isGoldKing ? '#FEF08A' : isSuperbike ? '#94A3B8' : '#F8FAFC';
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.moveTo(exhaustStart.x, exhaustStart.y - 1.5 * s);
      ctx.quadraticCurveTo(exhaustMid.x, exhaustMid.y - 1.5 * s, exhaustTip.x, exhaustTip.y - 1.5 * s);
      ctx.stroke();

      // Exhaust flame glow for AURA / TOMA / VALKYRIE
      if (b.hasFireEffect) {
        const fPulse = 0.7 + Math.sin(t * 16) * 0.3;
        const fGrad = ctx.createRadialGradient(exhaustTip.x, exhaustTip.y, 1, exhaustTip.x, exhaustTip.y, 14 * s);
        fGrad.addColorStop(0, `rgba(254, 240, 138, ${0.85 * fPulse})`);
        fGrad.addColorStop(0.5, `rgba(249, 115, 22, ${0.5 * fPulse})`);
        fGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.arc(exhaustTip.x, exhaustTip.y, 14 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Swingarm + Engine Block / Chassis
      ctx.save();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rearHub.x, rearHub.y);
      ctx.lineTo(swingPivot.x, swingPivot.y);
      ctx.stroke();

      if (!isScooty) {
        // Metallic V-twin / Inline-4 engine block
        const engGrad = ctx.createLinearGradient(engineC.x - 22 * s, engineC.y - 18 * s, engineC.x + 22 * s, engineC.y + 18 * s);
        engGrad.addColorStop(0, '#475569');
        engGrad.addColorStop(0.5, '#1E293B');
        engGrad.addColorStop(1, '#0F172A');
        ctx.fillStyle = engGrad;
        ctx.beginPath();
        ctx.ellipse(engineC.x, engineC.y, (16 + 14 * sideFactor) * s, 18 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.4 * s;
        ctx.stroke();

        // Exposed trellis frame accent on naked bikes
        if (isNaked) {
          ctx.strokeStyle = b.stripeColor;
          ctx.lineWidth = 2.8 * s;
          ctx.beginPath();
          ctx.moveTo(swingPivot.x, swingPivot.y);
          ctx.lineTo(tankFront.x, tankFront.y + 6 * s);
          ctx.lineTo(engineC.x, engineC.y);
          ctx.closePath();
          ctx.stroke();
        }
      }

      // Front inverted telescopic forks (gold anodized for Class A/S, chrome for lower classes)
      ctx.strokeStyle = b.bikeClass === 'S' || b.bikeClass === 'A' ? '#FBBF24' : '#CBD5E1';
      ctx.lineWidth = (isSuperbike ? 6.2 : 5.2) * s;
      ctx.beginPath();
      ctx.moveTo(frontHub.x, frontHub.y);
      ctx.lineTo(headTop.x, headTop.y);
      ctx.stroke();
      ctx.restore();

      // Main Bodywork (Distinct per BodyStyle!)
      const bodyGrad = ctx.createLinearGradient(
        cx - 75 * s,
        platformY - 96 * s,
        cx + 75 * s,
        platformY - 22 * s
      );
      bodyGrad.addColorStop(0, b.primaryColor);
      bodyGrad.addColorStop(0.52, b.primaryColor);
      bodyGrad.addColorStop(1, b.secondaryColor);

      ctx.save();
      if (isScooty) {
        // === BLUE SCOOTY (FZN TURBO) SILHOUETTE ===
        const floorFront = proj(28, 22, 0);
        const floorRear = proj(-18, 22, 0);
        const apronTop = proj(46, 76, 0);
        const apronNose = proj(58, 54, 0);
        const tailUnder = proj(-58, 42, 0);

        // Rear scooty body + step-through floorboard + front apron
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(seatRear.x, seatRear.y);
        ctx.quadraticCurveTo(tankRear.x, tankRear.y, floorRear.x, floorRear.y);
        ctx.lineTo(floorFront.x, floorFront.y);
        ctx.quadraticCurveTo(apronNose.x, apronNose.y, apronTop.x, apronTop.y);
        ctx.lineTo(tankFront.x, tankFront.y + 4 * s);
        ctx.lineTo(floorFront.x - 4 * s * cosT, floorFront.y - 6 * s);
        ctx.lineTo(floorRear.x, floorRear.y - 4 * s);
        ctx.quadraticCurveTo(tailUnder.x, tailUnder.y, seatRear.x, seatRear.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = b.stripeColor;
        ctx.lineWidth = 2 * s;
        ctx.stroke();

        // Scooty curved front windscreen visor
        ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
        ctx.beginPath();
        ctx.moveTo(apronTop.x, apronTop.y);
        ctx.quadraticCurveTo(headTop.x + 8 * s * cosT, headTop.y - 14 * s, headTop.x - 6 * s * cosT, headTop.y - 6 * s);
        ctx.closePath();
        ctx.fill();

        // Wide plush black scooty seat
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.moveTo(seatRear.x, seatRear.y - 4 * s);
        ctx.quadraticCurveTo(
          (seatRear.x + tankRear.x) * 0.5,
          seatRear.y - 10 * s,
          tankRear.x,
          tankRear.y - 2 * s
        );
        ctx.lineTo(tankRear.x, tankRear.y + 8 * s);
        ctx.lineTo(seatRear.x, seatRear.y + 5 * s);
        ctx.closePath();
        ctx.fill();
      } else {
        // === MOTORCYCLE / SPORT / SUPERBIKE / CRUISER BODYWORK ===
        const bellyFront = proj(36, 26, 0);
        const bellyRear = proj(-20, 24, 0);
        const noseTip = proj(isSuperbike ? 74 : 64, isSuperbike ? 66 : 68, 0);
        const windTop = proj(isSuperbike ? 44 : 42, isSuperbike ? 92 : 88, 0);

        // Full aerodynamic fairing for Sport & Superbikes
        if (isSport) {
          ctx.fillStyle = bodyGrad;
          ctx.beginPath();
          ctx.moveTo(noseTip.x, noseTip.y);
          ctx.quadraticCurveTo(tankFront.x, tankFront.y - 6 * s, tankRear.x, tankRear.y);
          ctx.lineTo(bellyRear.x, bellyRear.y);
          ctx.lineTo(bellyFront.x, bellyFront.y);
          ctx.quadraticCurveTo(noseTip.x, bellyFront.y - 12 * s, noseTip.x, noseTip.y);
          ctx.closePath();
          ctx.fill();

          // Racing stripe slash across side fairing
          ctx.strokeStyle = b.stripeColor;
          ctx.lineWidth = 3.2 * s;
          ctx.beginPath();
          ctx.moveTo(noseTip.x - 6 * s * cosT, noseTip.y + 8 * s);
          ctx.lineTo(bellyRear.x + 8 * s * cosT, bellyRear.y - 12 * s);
          ctx.stroke();

          // Aerodynamic bubble windscreen
          ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
          ctx.lineWidth = 1.3 * s;
          ctx.beginPath();
          ctx.moveTo(noseTip.x, noseTip.y);
          ctx.quadraticCurveTo(windTop.x + 12 * s * cosT, windTop.y - 4 * s, windTop.x, windTop.y);
          ctx.lineTo(tankFront.x, tankFront.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Sculpted Fuel Tank
        const tankMid = proj(14, isCruiser ? 72 : 78, 0);
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(tankFront.x, tankFront.y);
        ctx.quadraticCurveTo(tankMid.x, tankMid.y - 10 * s, tankRear.x, tankRear.y);
        ctx.lineTo(engineC.x, engineC.y - 14 * s);
        ctx.lineTo(tankFront.x, tankFront.y + 14 * s);
        ctx.closePath();
        ctx.fill();

        // Metallic specular tank highlight
        ctx.strokeStyle = b.isGoldKing ? 'rgba(254, 249, 195, 0.9)' : 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 2.4 * s;
        ctx.beginPath();
        ctx.moveTo(tankFront.x - 4 * s * cosT, tankFront.y + 2 * s);
        ctx.quadraticCurveTo(tankMid.x, tankMid.y - 6 * s, tankRear.x + 4 * s * cosT, tankRear.y + 2 * s);
        ctx.stroke();

        // Aggressive Tail Cowling
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(tankRear.x, tankRear.y + 4 * s);
        ctx.lineTo(seatRear.x, seatRear.y - 4 * s);
        ctx.lineTo(tailLightP.x, tailLightP.y + 4 * s);
        ctx.lineTo(swingPivot.x, swingPivot.y - 8 * s);
        ctx.closePath();
        ctx.fill();

        // Contoured Sport/Cruiser Seat
        ctx.fillStyle = '#090D16';
        ctx.beginPath();
        ctx.moveTo(tankRear.x, tankRear.y + 2 * s);
        ctx.quadraticCurveTo(
          (tankRear.x + seatRear.x) * 0.5,
          tankRear.y + (isCruiser ? 14 : 6) * s,
          seatRear.x,
          seatRear.y - 2 * s
        );
        ctx.lineTo(seatRear.x + 4 * s * cosT, seatRear.y + 6 * s);
        ctx.lineTo(tankRear.x, tankRear.y + 10 * s);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Handlebars (true 3D left-right bar width!)
      ctx.save();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 4.2 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(barL.x, barL.y);
      ctx.lineTo(headTop.x, headTop.y);
      ctx.lineTo(barR.x, barR.y);
      ctx.stroke();

      // Black rubber grips
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 5.4 * s;
      ctx.beginPath();
      ctx.moveTo(barL.x, barL.y);
      ctx.lineTo(barL.x + (headTop.x - barL.x) * 0.35, barL.y + (headTop.y - barL.y) * 0.35);
      ctx.moveTo(barR.x, barR.y);
      ctx.lineTo(barR.x + (headTop.x - barR.x) * 0.35, barR.y + (headTop.y - barR.y) * 0.35);
      ctx.stroke();
      ctx.restore();

      // Glowing Headlight & Red Taillight
      ctx.save();
      const headGlow = ctx.createRadialGradient(
        headlightP.x,
        headlightP.y,
        1,
        headlightP.x,
        headlightP.y,
        24 * s
      );
      headGlow.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      headGlow.addColorStop(0.35, b.isGoldKing ? 'rgba(253, 224, 71, 0.7)' : 'rgba(186, 230, 253, 0.65)');
      headGlow.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = headGlow;
      ctx.beginPath();
      ctx.arc(headlightP.x, headlightP.y, 24 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(headlightP.x, headlightP.y, 4.5 * s, 5.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rear red LED taillight
      const tailGlow = ctx.createRadialGradient(tailLightP.x, tailLightP.y, 1, tailLightP.x, tailLightP.y, 13 * s);
      tailGlow.addColorStop(0, 'rgba(239, 68, 68, 0.95)');
      tailGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = tailGlow;
      ctx.beginPath();
      ctx.arc(tailLightP.x, tailLightP.y, 13 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Draw nearer wheel on top for accurate 3D overlap
      if (rearFirst) drawOneWheel(true);
      else drawOneWheel(false);

      // Subtle dark glass vignette if locked so big padlock pops cleanly
      if (locked) {
        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.14)';
        ctx.beginPath();
        ctx.ellipse(cx, platformY - 46 * s, 128 * s, 72 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!dragRef.current.active) {
        angleRef.current += dt * 0.62; // Smooth Traffic Rider turntable spin
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(260, Math.floor(rect.width * dpr));
      const targetH = Math.max(180, Math.floor(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      drawRotatingBike(
        rect.width,
        rect.height,
        bikeRef.current,
        bikeCustomRef.current,
        angleRef.current,
        now / 1000,
        lockedRef.current
      );
      ctx.restore();

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, lastX: e.clientX, totalDx: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    dragRef.current.lastX = e.clientX;
    dragRef.current.totalDx += dx;
    angleRef.current += dx * 0.012;
  };

  const handlePointerUp = () => {
    const totalDx = dragRef.current.totalDx;
    dragRef.current.active = false;
    // Fast flick > 95px switches bike, gentle drag spins turntable
    if (Math.abs(totalDx) > 120) {
      if (totalDx < 0) onSwipeNext();
      else onSwipePrev();
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="w-full h-full block cursor-grab active:cursor-grabbing touch-pan-y select-none"
      aria-label={`${bike.name} 3D rotating showcase`}
    />
  );
};

/**
 * Crisp SVG Mini Bike Thumbnail for the Bottom Scroll Strip (zero-lag, matches each bike's exact color & style)
 */
const MiniBikeThumb: React.FC<{ bike: BikeConfig; custom?: BikeCustomConfig }> = ({
  bike: rawBike,
  custom,
}) => {
  const customColor = getBikeCustomColorSpec(custom?.colorId);
  const bike: BikeConfig = customColor
    ? {
        ...rawBike,
        primaryColor: customColor.primary,
        secondaryColor: customColor.secondary,
        stripeColor: customColor.stripe,
      }
    : rawBike;
  const isScooty = bike.bodyStyle === 'scooty';
  const isCruiser = bike.bodyStyle === 'cruiser';
  const isSuper = bike.bodyStyle === 'superbike' || bike.bodyStyle === 'gold-king';

  return (
    <svg viewBox="0 0 110 56" className="w-full h-11 drop-shadow-[0_4px_5px_rgba(0,0,0,0.65)]">
      {/* Ground shadow */}
      <ellipse cx="55" cy="50" rx="40" ry="4" fill="rgba(0,0,0,0.55)" />
      {/* Rear Wheel */}
      <circle cx="24" cy="40" r={isScooty ? 10 : 12} fill="#0F172A" stroke="#334155" strokeWidth="2.5" />
      <circle cx="24" cy="40" r={isScooty ? 6 : 7.5} fill="none" stroke={bike.wheelAccent} strokeWidth="1.6" />
      {/* Front Wheel */}
      <circle cx="86" cy="40" r={isScooty ? 10 : 12} fill="#0F172A" stroke="#334155" strokeWidth="2.5" />
      <circle cx="86" cy="40" r={isScooty ? 6 : 7.5} fill="none" stroke={bike.wheelAccent} strokeWidth="1.6" />
      {/* Exhaust */}
      <path
        d={isSuper ? 'M46 37 L22 30' : 'M48 40 L18 39'}
        stroke={isSuper ? '#94A3B8' : '#E2E8F0'}
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Front Fork */}
      <line
        x1="86"
        y1="40"
        x2={isCruiser ? '68' : '74'}
        y2="16"
        stroke={bike.bikeClass === 'S' || bike.bikeClass === 'A' ? '#FACC15' : '#CBD5E1'}
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Engine / Chassis */}
      {!isScooty && <rect x="42" y="29" width="20" height="12" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="1.2" />}

      {/* Bodywork Silhouette */}
      {isScooty ? (
        <>
          <path
            d="M18 28 Q34 26 42 36 L68 36 Q78 24 76 16 L84 22 L76 39 L40 40 L16 34 Z"
            fill={bike.primaryColor}
            stroke={bike.stripeColor}
            strokeWidth="1.2"
          />
          <path d="M20 26 Q34 22 44 27 L42 30 L20 29 Z" fill="#0F172A" />
        </>
      ) : isSuper || bike.bodyStyle === 'sport' ? (
        <>
          <path
            d="M18 23 L42 26 L56 17 L82 22 L74 37 L44 37 L26 28 Z"
            fill={bike.primaryColor}
            stroke={bike.secondaryColor}
            strokeWidth="1.2"
          />
          <path d="M56 17 L74 13 L82 22 Z" fill="#0F172A" opacity="0.82" />
          <line x1="78" y1="24" x2="46" y2="34" stroke={bike.stripeColor} strokeWidth="2.2" />
          <path d="M22 22 L44 25 L42 29 L24 26 Z" fill="#090D16" />
        </>
      ) : (
        <>
          <path
            d={
              isCruiser
                ? 'M22 28 L44 30 L56 20 L72 22 L64 32 L44 33 L24 31 Z'
                : 'M20 24 L42 26 L56 18 L74 22 L66 32 L44 31 L22 28 Z'
            }
            fill={bike.primaryColor}
            stroke={bike.stripeColor}
            strokeWidth="1.2"
          />
          <path d="M24 25 L45 27 L44 31 L25 29 Z" fill="#090D16" />
        </>
      )}
      {/* Headlight gleam */}
      <circle cx={isScooty ? 80 : 83} cy={isScooty ? 20 : 23} r="2.8" fill="#FEF08A" />
    </svg>
  );
};

export const BikeSelectScreen: React.FC<BikeSelectScreenProps> = ({
  mode,
  selectedBike,
  selectedLevelId,
  maxCompletedLevel,
  playerLevel,
  walletCoins,
  diamonds,
  ownedBikes,
  superBikeTrialRuns,
  bonusInventory,
  equippedSkin,
  bpCosmetics,
  riderName,
  bikeCustomState,
  onBuyBikeCustomOption,
  onSaveBikeCustom,
  onSelectBike,
  onBuyBike,
  onSelectLevel,
  onStartRace,
  onBack,
}) => {
  const normalizedSelected = normalizeBikeId(selectedBike);
  const ownedSet = useMemo(() => {
    const s = new Set<string>(['fzn-turbo']);
    ownedBikes.forEach((id) => s.add(normalizeBikeId(id)));
    return s;
  }, [ownedBikes]);

  const [filter, setFilter] = useState<GarageFilter>('all');
  const [viewedBikeId, setViewedBikeId] = useState<BikeId>(normalizedSelected);
  const [customModalBikeId, setCustomModalBikeId] = useState<BikeId | null>(null);
  const [muted, setMuted] = useState(() => sound.muted);
  const [confettiKey, setConfettiKey] = useState(0);
  const [toast, setToast] = useState<{ text: string; tone: 'error' | 'warn' | 'success' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const showToast = (text: string, tone: 'error' | 'warn' | 'success') => {
    setToast({ text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  };

  const handleOpenCustomForBike = (targetBike: BikeConfig) => {
    const isTargetOwned =
      ownedSet.has(targetBike.id) || isBikeUnlocked(targetBike.id, maxCompletedLevel);
    if (!isTargetOwned) {
      sound.playDuck();
      showToast(`Unlock ${targetBike.name} first to customize it!`, 'warn');
      return;
    }
    sound.playTap();
    setViewedBikeId(targetBike.id);
    setCustomModalBikeId(targetBike.id);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const filteredBikes = useMemo(() => {
    if (filter === 'all') return BIKES;
    if (filter === 'owned') {
      return BIKES.filter(
        (b) => ownedSet.has(b.id) || isBikeUnlocked(b.id, maxCompletedLevel)
      );
    }
    return BIKES.filter((b) => b.bikeClass === filter);
  }, [filter, ownedSet, maxCompletedLevel]);

  const currentIdx = useMemo(() => {
    const i = filteredBikes.findIndex((b) => b.id === viewedBikeId);
    return i >= 0 ? i : 0;
  }, [filteredBikes, viewedBikeId]);

  const activeBike = filteredBikes[currentIdx] ?? BIKES[0];
  const activeOwned =
    ownedSet.has(activeBike.id) || isBikeUnlocked(activeBike.id, maxCompletedLevel);
  const activeHasTrial = activeBike.id === 'valkyrie' && superBikeTrialRuns > 0 && !activeOwned;
  const activeCanRide = activeOwned || activeHasTrial;
  const isCurrentlyEquipped = normalizedSelected === activeBike.id;

  const levelMet = playerLevel >= activeBike.requiredPlayerLevel;
  const coinsMet = walletCoins >= activeBike.coinPrice;
  const activeRankGiftTier = RANK_TIERS.find((t) => t.rewardBikeId === activeBike.id) ?? null;
  const maxLives = bonusInventory.extraHeart > 0 ? 4 : 3;

  const classMeta = BIKE_CLASS_META[activeBike.bikeClass];

  // Auto-scroll active mini-card into center of bottom strip
  useEffect(() => {
    const el = cardRefs.current[activeBike.id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [activeBike.id]);

  const goPrev = () => {
    if (filteredBikes.length <= 1) return;
    sound.playTap();
    const prevIdx = (currentIdx - 1 + filteredBikes.length) % filteredBikes.length;
    const nextBike = filteredBikes[prevIdx];
    setViewedBikeId(nextBike.id);
    if (ownedSet.has(nextBike.id) || isBikeUnlocked(nextBike.id, maxCompletedLevel)) {
      onSelectBike(nextBike.id);
    }
  };

  const goNext = () => {
    if (filteredBikes.length <= 1) return;
    sound.playTap();
    const nextIdx = (currentIdx + 1) % filteredBikes.length;
    const nextBike = filteredBikes[nextIdx];
    setViewedBikeId(nextBike.id);
    if (ownedSet.has(nextBike.id) || isBikeUnlocked(nextBike.id, maxCompletedLevel)) {
      onSelectBike(nextBike.id);
    }
  };

  // Keyboard Left/Right arrows to browse garage bikes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleToggleSound = () => {
    const nextMuted = !sound.muted;
    sound.setMuted(nextMuted);
    setMuted(nextMuted);
    if (!nextMuted) sound.playTap();
  };

  const handleSelectFilter = (nextFilter: GarageFilter) => {
    sound.playTap();
    setFilter(nextFilter);
    const list =
      nextFilter === 'all'
        ? BIKES
        : nextFilter === 'owned'
          ? BIKES.filter((b) => ownedSet.has(b.id) || isBikeUnlocked(b.id, maxCompletedLevel))
          : BIKES.filter((b) => b.bikeClass === nextFilter);
    if (list.length > 0 && !list.some((b) => b.id === viewedBikeId)) {
      setViewedBikeId(list[0].id);
    }
  };

  const handlePickFromStrip = (bike: BikeConfig) => {
    sound.playTap();
    setViewedBikeId(bike.id);
    if (ownedSet.has(bike.id) || isBikeUnlocked(bike.id, maxCompletedLevel)) {
      onSelectBike(bike.id);
    }
  };

  const handleUnlockAttempt = () => {
    if (activeOwned) {
      sound.playTap();
      onSelectBike(activeBike.id);
      return;
    }

    if (!levelMet) {
      sound.playDuck();
      showToast(
        `LEVEL ${activeBike.requiredPlayerLevel} REQUIRED - Current Level: ${playerLevel}`,
        'error'
      );
      return;
    }

    if (!coinsMet) {
      sound.playDuck();
      const missing = activeBike.coinPrice - walletCoins;
      showToast(`Not Enough Coins - ${missing.toLocaleString()} More Coins Needed`, 'warn');
      return;
    }

    // Unlock & add to MY BIKES!
    sound.playPurchaseSuccess();
    sound.playBikeRevPreview(activeBike.engineProfile);
    onBuyBike(activeBike);
    setConfettiKey((k) => k + 1);
    showToast(`${activeBike.name} UNLOCKED! Added to MY BIKES!`, 'success');
  };

  const handleRaceClick = () => {
    if (!activeCanRide) {
      handleUnlockAttempt();
      return;
    }
    if (normalizedSelected !== activeBike.id) {
      onSelectBike(activeBike.id);
    }
    sound.playTap();
    onStartRace();
  };

  // Animated Orange Stat Bar percentages
  const powerPct = Math.max(6, Math.min(100, Math.round((activeBike.powerStat / MAX_STAT_POWER) * 100)));
  const handlingPct = Math.max(
    6,
    Math.min(100, Math.round((activeBike.handlingStat / MAX_STAT_HANDLING) * 100))
  );
  const brakingPct = Math.max(
    6,
    Math.min(100, Math.round((activeBike.brakingStat / MAX_STAT_BRAKING) * 100))
  );

  const fuelLabel =
    activeBike.powerStat <= 85
      ? 'LOW'
      : activeBike.powerStat <= 165
        ? 'MEDIUM'
        : activeBike.powerStat <= 260
          ? 'HIGH'
          : 'TURBO';

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden flex flex-col bg-[#080B12] text-white select-none">
      {/* Dark Showroom Radial Lighting Backdrop */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 55% at 50% 34%, rgba(30, 41, 59, 0.72) 0%, rgba(11, 15, 25, 0.96) 62%, #05070C 100%)',
        }}
      />

      {/* ==================== TOP SLIM BAR ==================== */}
      <header className="relative z-20 shrink-0 flex items-center justify-between px-3 sm:px-5 pt-2.5 pb-1.5 border-b border-white/10 bg-slate-950/75 backdrop-blur-md">
        {/* Left: Back + GARAGE + Player Level */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onBack();
            }}
            className="w-9 h-9 rounded-full bg-slate-800/90 hover:bg-slate-700 border border-white/15 flex items-center justify-center active:scale-95 transition"
            aria-label="Back to Main Menu"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-black tracking-wider uppercase text-white leading-none">
                GARAGE
              </h1>
              <span className="px-2 py-0.5 rounded bg-orange-500/20 border border-orange-400/40 text-orange-300 text-[10px] font-black tracking-wide">
                LVL {playerLevel}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-semibold tracking-wide mt-0.5">
              {ownedSet.size}/{BIKES.length} BIKES OWNED · {mode === 'endless' ? 'ENDLESS' : 'CAREER'}
            </p>
          </div>
        </div>

        {/* Right: Top CUSTOM Button + Coins Wallet + Sound */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => handleOpenCustomForBike(activeBike)}
            className="px-3 sm:px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs tracking-wider uppercase border border-yellow-200/80 shadow-[0_0_16px_rgba(251,191,36,0.45)] active:scale-95 transition flex items-center gap-1.5 cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5 stroke-[2.6]" />
            <span>CUSTOM</span>
          </button>
          <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-500/20 via-yellow-500/25 to-amber-500/20 border border-amber-400/50 shadow-[0_0_16px_rgba(245,158,11,0.2)]">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="text-xs sm:text-sm font-black tabular-nums text-amber-200">
              {walletCoins.toLocaleString()}
            </span>
          </div>
          <button
            type="button"
            onClick={handleToggleSound}
            className="w-9 h-9 rounded-full bg-slate-800/90 hover:bg-slate-700 border border-white/15 flex items-center justify-center active:scale-95 transition"
            aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>
        </div>
      </header>

      {/* ==================== SHOWROOM STAGE (CENTERPIECE) ==================== */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
        {/* Floating Toast Notification (Unlock errors / Success) */}
        {toast && (
          <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-md">
            <div
              className={`px-4 py-2.5 rounded-xl border text-center text-xs sm:text-sm font-black tracking-wide shadow-2xl backdrop-blur-md ${
                toast.tone === 'error'
                  ? 'bg-red-950/92 border-red-500/70 text-red-100'
                  : toast.tone === 'warn'
                    ? 'bg-amber-950/92 border-amber-400/70 text-amber-100'
                    : 'bg-emerald-950/92 border-emerald-400/70 text-emerald-100'
              }`}
            >
              {toast.text}
            </div>
          </div>
        )}

        {/* Top-Left Bike Title Banner inside Showroom */}
        <div className="pointer-events-none absolute top-2.5 left-3 sm:left-5 z-20 max-w-[54%]">
          <div className="flex items-center gap-1.5 flex-wrap">
            {activeBike.isGoldKing && <Crown className="w-4 h-4 text-yellow-400 shrink-0" />}
            {activeBike.hasFireEffect && !activeBike.isGoldKing && (
              <Flame className="w-4 h-4 text-orange-500 shrink-0" />
            )}
            <h2 className="text-xl sm:text-3xl font-black italic tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] truncate">
              {activeBike.name}
            </h2>
            {activeBike.id === 'valkyrie' && (
              <span className="px-2 py-0.5 rounded bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-[9px] font-black tracking-wider uppercase shadow">
                👑 RP 100 LIMITED EDITION
              </span>
            )}
          </div>
          <p className="text-[11px] sm:text-xs font-semibold text-slate-300/90 mt-0.5 truncate">
            {activeBike.tagline}
          </p>
          <div className="flex items-center gap-2 mt-1 text-[10px] font-bold text-slate-400">
            <span className="inline-flex items-center gap-1 text-orange-300">
              <Gauge className="w-3 h-3" /> {activeBike.maxKmh} KM/H
            </span>
            <span>·</span>
            <span>FUEL: {fuelLabel}</span>
          </div>
        </div>

        {/* TOP-RIGHT: BIKE CLASS (S/A/B/C/D/E/F) + ❤️ LIVES */}
        <div className="absolute top-2.5 right-3 sm:right-5 z-20 flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2">
            {/* Lives Hearts */}
            <div className="flex items-center gap-0.5 px-2.5 py-1 rounded-lg bg-slate-900/85 border border-white/15 backdrop-blur-sm">
              {Array.from({ length: maxLives }).map((_, i) => (
                <Heart
                  key={i}
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-500 fill-rose-500 drop-shadow-[0_0_6px_rgba(244,63,94,0.6)]"
                />
              ))}
            </div>
            {/* Big Metallic Bike Class Badge */}
            <div
              className={`px-3 py-1 rounded-lg bg-gradient-to-br ${classMeta.badgeBg} ${classMeta.badgeText} font-black shadow-lg border border-white/25 flex items-center gap-1.5`}
            >
              <span className="text-base sm:text-lg leading-none">{activeBike.bikeClass}</span>
              <span className="text-[9px] sm:text-[10px] tracking-widest opacity-90 hidden sm:inline">
                {classMeta.tierName}
              </span>
            </div>
          </div>

          {/* RIGHT SIDE: 3 ORANGE STAT BARS (POWER, HANDLING, BRAKING) */}
          <div className="w-40 sm:w-56 rounded-xl bg-slate-950/78 border border-white/12 p-2.5 sm:p-3 backdrop-blur-md shadow-2xl space-y-2">
            {/* POWER */}
            <div>
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-black tracking-wider mb-1">
                <span className="text-slate-300">POWER</span>
                <span className="text-orange-400 tabular-nums">{activeBike.powerStat}</span>
              </div>
              <div className="h-2 sm:h-2.5 w-full rounded-full bg-slate-800/95 overflow-hidden border border-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-600 via-orange-500 to-amber-400 shadow-[0_0_10px_rgba(249,115,22,0.75)] transition-all duration-500 ease-out"
                  style={{ width: `${powerPct}%` }}
                />
              </div>
            </div>

            {/* HANDLING */}
            <div>
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-black tracking-wider mb-1">
                <span className="text-slate-300">HANDLING</span>
                <span className="text-orange-400 tabular-nums">{activeBike.handlingStat}</span>
              </div>
              <div className="h-2 sm:h-2.5 w-full rounded-full bg-slate-800/95 overflow-hidden border border-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-600 via-orange-500 to-amber-400 shadow-[0_0_10px_rgba(249,115,22,0.75)] transition-all duration-500 ease-out"
                  style={{ width: `${handlingPct}%` }}
                />
              </div>
            </div>

            {/* BRAKING */}
            <div>
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-black tracking-wider mb-1">
                <span className="text-slate-300">BRAKING</span>
                <span className="text-orange-400 tabular-nums">{activeBike.brakingStat}</span>
              </div>
              <div className="h-2 sm:h-2.5 w-full rounded-full bg-slate-800/95 overflow-hidden border border-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-600 via-orange-500 to-amber-400 shadow-[0_0_10px_rgba(249,115,22,0.75)] transition-all duration-500 ease-out"
                  style={{ width: `${brakingPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ROTATING TURNTABLE CANVAS AREA + LEFT/RIGHT ARROWS */}
        <div className="relative flex-1 min-h-0 w-full flex items-center justify-center">
          <ShowroomTurntableCanvas
            bike={activeBike}
            bikeCustom={getBikeCustomForBike(bikeCustomState, activeBike.id)}
            isLocked={!activeCanRide}
            onSwipeNext={goNext}
            onSwipePrev={goPrev}
          />

          {/* Big Center Lock Overlay + LOCKED label when Bike is Locked */}
          {!activeCanRide && (
            <div className="pointer-events-none absolute inset-x-0 bottom-[20%] flex flex-col items-center gap-1.5 z-20">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-slate-950/90 border-2 border-amber-400/80 flex items-center justify-center shadow-[0_0_28px_rgba(0,0,0,0.9)]">
                <Lock className="w-7 h-7 sm:w-8 sm:h-8 text-amber-400" />
              </div>
              <span className="px-3 py-0.5 rounded-full bg-rose-600/95 border border-rose-300/75 text-white text-[10px] sm:text-xs font-black tracking-widest uppercase shadow-lg">
                LOCKED
              </span>
            </div>
          )}

          {/* Left Navigation Arrow */}
          <button
            type="button"
            onClick={goPrev}
            className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-white/20 flex items-center justify-center shadow-xl active:scale-90 transition"
            aria-label="Previous Bike"
          >
            <ChevronLeft className="w-6 h-6 text-white" />
          </button>

          {/* Right Navigation Arrow */}
          <button
            type="button"
            onClick={goNext}
            className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-white/20 flex items-center justify-center shadow-xl active:scale-90 transition"
            aria-label="Next Bike"
          >
            <ChevronRight className="w-6 h-6 text-white" />
          </button>
        </div>

        {/* ==================== CENTER-BOTTOM ACTION & UNLOCK BAR ==================== */}
        <div className="relative z-20 shrink-0 px-3 pb-2 flex flex-col items-center gap-1.5">
          {/* Compact Level Picker Strip when in Career Level Mode & Bike is Rideable */}
          {mode === 'level' && activeCanRide && (
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5">
              {LEVELS.map((lvl) => {
                const isLvlUnlocked = lvl.id <= maxCompletedLevel + 1;
                const isSelectedLvl = selectedLevelId === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    disabled={!isLvlUnlocked}
                    onClick={() => {
                      sound.playTap();
                      onSelectLevel(lvl.id);
                    }}
                    className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-black tracking-wide border transition ${
                      isSelectedLvl
                        ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.5)]'
                        : isLvlUnlocked
                          ? 'bg-slate-900/85 text-slate-200 border-white/15 hover:bg-slate-800'
                          : 'bg-slate-950/60 text-slate-600 border-white/5 cursor-not-allowed'
                    }`}
                  >
                    {isLvlUnlocked ? `L${lvl.id} ${lvl.shortName}` : `🔒 L${lvl.id}`}
                  </button>
                );
              })}
            </div>
          )}

          {/* Locked Bike: Rank Reward / Coins Unlock Instructions + GREEN UNLOCK Button */}
          {!activeCanRide ? (
            <div className="flex flex-col items-center gap-1">
              {activeRankGiftTier && (
                <div className="px-3 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/55 text-amber-200 text-[10px] sm:text-[11px] font-black tracking-wide text-center">
                  🏆 {activeRankGiftTier.name} ({activeRankGiftTier.minScore.toLocaleString()} Score) Rank Reward OR Unlock with Coins
                </div>
              )}
              <button
                type="button"
                onClick={handleUnlockAttempt}
                className="px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl bg-gradient-to-b from-emerald-400 via-emerald-500 to-green-600 hover:from-emerald-300 hover:to-green-500 text-slate-950 font-black text-sm sm:text-base tracking-wide border border-emerald-200/70 shadow-[0_6px_24px_rgba(16,185,129,0.45)] active:scale-95 transition flex items-center gap-2"
              >
                <Lock className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.7]" />
                <span>UNLOCK - {activeBike.coinPrice.toLocaleString()} 🪙</span>
              </button>
              <div
                className={`text-xs sm:text-sm font-black tracking-wider uppercase ${
                  levelMet ? 'text-emerald-400' : 'text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.55)]'
                }`}
              >
                {levelMet
                  ? `LEVEL ${activeBike.requiredPlayerLevel} REACHED ✓ · UNLOCK WITH COINS`
                  : `REQUIRES LEVEL ${activeBike.requiredPlayerLevel}`}
              </div>
            </div>
          ) : (
            /* Unlocked / Owned Bike: CUSTOM + SELECT / SELECTED + RACE NOW */
            <div className="flex items-center gap-2">
              {activeOwned && (
                <button
                  type="button"
                  onClick={() => handleOpenCustomForBike(activeBike)}
                  className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 border border-yellow-200/75 text-slate-950 font-black text-xs sm:text-sm tracking-wider uppercase active:scale-95 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Palette className="w-4 h-4 stroke-[2.5]" />
                  <span>CUSTOM</span>
                </button>
              )}

              {!isCurrentlyEquipped ? (
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    onSelectBike(activeBike.id);
                  }}
                  className="px-4 sm:px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/20 text-white font-black text-xs sm:text-sm tracking-wider active:scale-95 transition"
                >
                  SELECT BIKE
                </button>
              ) : (
                <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-black text-xs sm:text-sm tracking-wide flex items-center gap-1.5">
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>{activeHasTrial ? `TRIAL (${superBikeTrialRuns})` : 'SELECTED'}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleRaceClick}
                className="px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl bg-gradient-to-b from-amber-400 via-orange-500 to-red-600 hover:from-amber-300 hover:to-red-500 text-white font-black text-sm sm:text-base tracking-wider uppercase border border-amber-200/60 shadow-[0_6px_26px_rgba(249,115,22,0.55)] active:scale-95 transition flex items-center gap-2"
              >
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-white" />
                <span>RACE NOW</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ==================== BOTTOM HORIZONTAL GARAGE SCROLL STRIP ==================== */}
      <section className="relative z-20 shrink-0 bg-slate-950/92 border-t border-white/12 px-2.5 sm:px-4 pt-2 pb-2.5 backdrop-blur-md">
        {/* Compact Filter Bar: ALL / MY BIKES / Class F..S */}
        <div className="flex items-center justify-between gap-2 mb-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectFilter('all')}
              className={`px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-black tracking-wide transition ${
                filter === 'all'
                  ? 'bg-orange-500 text-slate-950 shadow-[0_0_12px_rgba(249,115,22,0.5)]'
                  : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
              }`}
            >
              ALL ({BIKES.length})
            </button>
            <button
              type="button"
              onClick={() => handleSelectFilter('owned')}
              className={`px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-black tracking-wide transition ${
                filter === 'owned'
                  ? 'bg-emerald-400 text-slate-950 shadow-[0_0_12px_rgba(52,211,153,0.5)]'
                  : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
              }`}
            >
              MY BIKES ({ownedSet.size})
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {CLASS_ORDER.map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => handleSelectFilter(cls)}
                className={`w-6 h-6 sm:w-7 sm:h-6 rounded text-[10px] font-black transition ${
                  filter === cls
                    ? `bg-gradient-to-br ${BIKE_CLASS_META[cls].badgeBg} ${BIKE_CLASS_META[cls].badgeText} ring-1 ring-white`
                    : 'bg-slate-800/85 text-slate-400 hover:text-white hover:bg-slate-700'
                }`}
              >
                {cls}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Bike Thumbnail Cards */}
        <div
          ref={stripRef}
          className="flex items-stretch gap-2 overflow-x-auto pb-1 scroll-smooth"
        >
          {filteredBikes.map((bike) => {
            const isViewing = bike.id === activeBike.id;
            const isOwned = ownedSet.has(bike.id) || isBikeUnlocked(bike.id, maxCompletedLevel);
            const isEquipped = normalizedSelected === bike.id;
            const cMeta = BIKE_CLASS_META[bike.bikeClass];
            const bikeCustom = getBikeCustomForBike(bikeCustomState, bike.id);

            return (
              <div
                key={bike.id}
                ref={(el) => {
                  cardRefs.current[bike.id] = el;
                }}
                onClick={() => handlePickFromStrip(bike)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handlePickFromStrip(bike);
                  }
                }}
                className={`relative shrink-0 w-28 sm:w-32 rounded-xl p-1.5 text-left transition-all border cursor-pointer ${
                  isViewing
                    ? 'bg-gradient-to-b from-slate-800 to-slate-900 border-orange-400 ring-2 ring-orange-400/50 scale-[1.02] shadow-[0_0_18px_rgba(249,115,22,0.3)]'
                    : 'bg-slate-900/80 border-white/10 hover:border-white/25 hover:bg-slate-800/80'
                }`}
              >
                {/* Top Row: Class Letter + Lock / Owned Check */}
                <div className="flex items-center justify-between mb-0.5">
                  <span
                    className={`px-1.5 py-0.2 rounded text-[9px] font-black bg-gradient-to-r ${cMeta.badgeBg} ${cMeta.badgeText}`}
                  >
                    {bike.bikeClass}
                  </span>
                  {isEquipped ? (
                    <span className="text-[9px] font-black text-emerald-400 flex items-center gap-0.5">
                      <Check className="w-3 h-3 stroke-[3]" /> ON
                    </span>
                  ) : isOwned ? (
                    <span className="text-[9px] font-bold text-slate-300">OWNED</span>
                  ) : (
                    <span className="text-[8.5px] font-black text-rose-400 flex items-center gap-0.5">
                      <Lock className="w-2.5 h-2.5" /> LOCKED
                    </span>
                  )}
                </div>

                {/* Mini Bike Graphic */}
                <div className={`relative ${!isOwned ? 'opacity-80' : ''}`}>
                  <MiniBikeThumb bike={bike} custom={bikeCustom} />
                </div>

                {/* Bike Name & Per-Bike CUSTOM Button */}
                <div className="mt-0.5 flex items-center justify-between gap-1">
                  <div className="min-w-0">
                    <div className="text-[11px] font-black text-white truncate leading-tight">
                      {bike.name}
                    </div>
                    <div className="text-[9px] font-bold text-slate-400 truncate">
                      {isOwned
                        ? `PWR ${bike.powerStat}`
                        : bike.coinPrice === 0
                          ? 'FREE'
                          : `${bike.coinPrice.toLocaleString()} 🪙`}
                    </div>
                  </div>
                  {isOwned && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenCustomForBike(bike);
                      }}
                      className="shrink-0 px-1.5 py-0.5 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 text-[8.5px] font-black uppercase tracking-tight cursor-pointer"
                    >
                      CUSTOM
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* BIKE CUSTOM STUDIO MODAL */}
      {customModalBikeId && (
        <BikeCustomModal
          bikeId={customModalBikeId}
          bikeCustomState={bikeCustomState}
          equippedSkin={equippedSkin}
          bpCosmetics={bpCosmetics}
          riderName={riderName}
          walletCoins={walletCoins}
          diamonds={diamonds}
          onBuyOption={onBuyBikeCustomOption}
          onSave={(bId, cfg) => {
            onSaveBikeCustom(bId, cfg);
            showToast('Custom Bike Saved to Firebase!', 'success');
          }}
          onClose={() => setCustomModalBikeId(null)}
        />
      )}

      <ConfettiBurst triggerKey={confettiKey} />
    </div>
  );
};
