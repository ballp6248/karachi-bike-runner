import React, { useEffect, useRef, useState } from 'react';
import {
  Bike,
  Check,
  Coins,
  Crown,
  Flame,
  Fuel,
  Gift,
  Heart,
  Magnet,
  Minus,
  Palette,
  Plus,
  Shield,
  ShoppingCart,
  Sparkles,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import { BikeId, isBikeUnlocked } from '../game/config';
import { BonusInventory } from '../game/rewards';
import {
  BIKE_SKINS,
  BikeSkinId,
  BikeSkinSpec,
  POWERUP_SHOP_ITEMS,
  PowerUpShopItem,
  SHOP_BIKES,
  ShopBikeItem,
  ShopState,
} from '../game/shop';
import { drawRearBikeAndRider } from '../game/drawKarachi';
import { sound } from '../game/sound';
import { AnimatedCoinsValue, CoinRainOverlay, SpinningCoin3D } from './CoinEffects';

type ShopTab = 'bikes' | 'skins' | 'powerups' | 'offers';

interface PendingPurchase {
  itemName: string;
  price: number;
  onConfirm: () => { title: string; subtitle: string; showCoinRain?: boolean };
}

interface ShopModalProps {
  walletCoins: number;
  ownedBikes: BikeId[];
  selectedBike: BikeId;
  maxCompletedLevel: number;
  bonusInventory: BonusInventory;
  shop: ShopState;
  onSelectBike: (bikeId: BikeId) => void;
  onBuyBike: (bikeId: BikeId, price: number) => boolean;
  onBuySkin: (skinId: BikeSkinId, price: number) => boolean;
  onEquipSkin: (skinId: BikeSkinId) => void;
  onBuyPowerUp: (item: PowerUpShopItem, qty: number) => boolean;
  onBuyStarterPack: () => boolean;
  onBuyLuckyBox: () => { ok: boolean; prizeTitle: string; prizeSubtitle: string; wonCoins?: boolean };
  onOpenFreeCoins: () => void;
  onTriggerConfetti: () => void;
  onClose: () => void;
}

/**
 * Live showroom bike canvas preview (smoothly rotates/turns on a glowing pedestal for Skins!)
 */
const ShowroomBikeCanvas: React.FC<{
  bikeId: BikeId;
  skinId?: BikeSkinId;
  rotateShowroom?: boolean;
  nightStage?: boolean;
  width?: number;
  height?: number;
}> = ({
  bikeId,
  skinId = 'default',
  rotateShowroom = false,
  nightStage = false,
  width = 112,
  height = 96,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    let rafId = 0;
    const start = performance.now();

    const drawFrame = (now: number) => {
      const t = (now - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Spotlight backdrop
      const glow = ctx.createRadialGradient(
        width / 2,
        height * 0.68,
        4,
        width / 2,
        height * 0.68,
        width * 0.52
      );
      if (nightStage) {
        glow.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
        glow.addColorStop(0.6, 'rgba(30, 58, 138, 0.35)');
        glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
      } else {
        glow.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
        glow.addColorStop(0.65, 'rgba(250, 204, 21, 0.16)');
        glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Rotating turntable disc
      ctx.save();
      ctx.translate(width / 2, height - 12);
      const discGrad = ctx.createLinearGradient(-40, 0, 40, 0);
      discGrad.addColorStop(0, nightStage ? '#0EA5E9' : '#F59E0B');
      discGrad.addColorStop(0.5, nightStage ? '#BAE6FD' : '#FEF08A');
      discGrad.addColorStop(1, nightStage ? '#0284C7' : '#D97706');
      ctx.fillStyle = discGrad;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(0, 0, width * 0.38, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Turntable spin markers
      if (rotateShowroom) {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 4; i++) {
          const ang = t * 1.9 + (i * Math.PI) / 2;
          const px = Math.cos(ang) * (width * 0.31);
          const py = Math.sin(ang) * 5.2;
          ctx.beginPath();
          ctx.arc(px, py, 2.2, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Smooth 3D turntable swing & yaw perspective when rotateShowroom is enabled
      ctx.save();
      const lean = rotateShowroom ? Math.sin(t * 2.1) * 0.14 : Math.sin(t * 1.4) * 0.04;
      const yawScaleX = rotateShowroom ? 0.84 + Math.cos(t * 2.1) * 0.16 : 1;
      ctx.translate(width / 2, height - 13);
      ctx.scale(yawScaleX, 1);

      drawRearBikeAndRider(
        ctx,
        0,
        0,
        0.58,
        {
          jumpHeight: rotateShowroom ? Math.abs(Math.sin(t * 2.1)) * 2.5 : 0,
          leanAngle: lean,
          duckAmount: 0,
          wheelSpin: t * 2.2,
          engineTime: t,
          pitchLift: 0,
        },
        bikeId,
        nightStage,
        skinId
      );
      ctx.restore();

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [bikeId, skinId, rotateShowroom, nightStage, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={`block shrink-0 rounded-2xl border ${
        nightStage
          ? 'bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900 border-sky-400/50'
          : 'bg-gradient-to-b from-slate-900/90 via-slate-800/80 to-slate-900/95 border-white/15'
      }`}
      style={{ width, height }}
    />
  );
};

const PowerUpIconBadge: React.FC<{ item: PowerUpShopItem }> = ({ item }) => {
  const iconCls = 'w-6 h-6 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]';
  let IconEl: React.ReactNode;
  switch (item.inventoryKey) {
    case 'shield':
      IconEl = <Shield className={iconCls} />;
      break;
    case 'nitro':
      IconEl = <Flame className={iconCls} />;
      break;
    case 'magnet':
      IconEl = <Magnet className={iconCls} />;
      break;
    case 'petrolFull':
      IconEl = <Fuel className={iconCls} />;
      break;
    case 'extraHeart':
      IconEl = <Heart className={`${iconCls} fill-white`} />;
      break;
  }

  return (
    <div
      className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.accentClass} border-2 border-white/60 shadow-md flex items-center justify-center shrink-0`}
    >
      {IconEl}
    </div>
  );
};

export const ShopModal: React.FC<ShopModalProps> = ({
  walletCoins,
  ownedBikes,
  selectedBike,
  maxCompletedLevel,
  bonusInventory,
  shop,
  onSelectBike,
  onBuyBike,
  onBuySkin,
  onEquipSkin,
  onBuyPowerUp,
  onBuyStarterPack,
  onBuyLuckyBox,
  onOpenFreeCoins,
  onTriggerConfetti,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<ShopTab>('bikes');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [pendingPurchase, setPendingPurchase] = useState<PendingPurchase | null>(null);
  const [lowCoinsPrice, setLowCoinsPrice] = useState<number | null>(null);
  const [celebration, setCelebration] = useState<{ title: string; subtitle: string } | null>(null);
  const [coinRainKey, setCoinRainKey] = useState(0);

  const getQty = (id: string) => quantities[id] ?? 1;
  const changeQty = (id: string, delta: number) => {
    sound.playTap();
    setQuantities((prev) => {
      const cur = prev[id] ?? 1;
      const next = Math.max(1, Math.min(10, cur + delta));
      return { ...prev, [id]: next };
    });
  };

  const isBikeOwned = (bikeId: BikeId) =>
    bikeId === '70cc-red' ||
    ownedBikes.includes(bikeId) ||
    isBikeUnlocked(bikeId, maxCompletedLevel);

  const requestBuy = (
    itemName: string,
    price: number,
    onConfirm: () => { title: string; subtitle: string; showCoinRain?: boolean }
  ) => {
    sound.playTap();
    if (walletCoins < price) {
      setLowCoinsPrice(price);
      return;
    }
    setPendingPurchase({ itemName, price, onConfirm });
  };

  const handleConfirmPurchase = () => {
    if (!pendingPurchase) return;
    if (walletCoins < pendingPurchase.price) {
      const needed = pendingPurchase.price;
      setPendingPurchase(null);
      setLowCoinsPrice(needed);
      return;
    }
    const result = pendingPurchase.onConfirm();
    setPendingPurchase(null);
    sound.playRewardCelebration();
    onTriggerConfetti();
    if (result.showCoinRain) {
      setCoinRainKey((k) => k + 1);
    }
    setCelebration({ title: result.title, subtitle: result.subtitle });
  };

  const handleBuyShopBike = (bike: ShopBikeItem) => {
    requestBuy(bike.title, bike.price, () => {
      onBuyBike(bike.bikeId, bike.price);
      return {
        title: 'CONGRATULATIONS! New Bike Unlocked!',
        subtitle: `${bike.title} is now ready and selected in your Garage!`,
        showCoinRain: false,
      };
    });
  };

  const handleBuyShopSkin = (skin: BikeSkinSpec) => {
    requestBuy(skin.name, skin.price, () => {
      onBuySkin(skin.id, skin.price);
      return {
        title: 'CONGRATULATIONS! New Skin Unlocked!',
        subtitle: `${skin.name} is now equipped on your bike! Show it off in the race!`,
      };
    });
  };

  const handleBuyShopPowerUp = (item: PowerUpShopItem) => {
    const qty = getQty(item.id);
    const total = item.price * qty;
    const label = qty > 1 ? `${item.name} (x${qty})` : item.name;
    requestBuy(label, total, () => {
      onBuyPowerUp(item, qty);
      return {
        title: 'CONGRATULATIONS! Power-Up Purchased!',
        subtitle: `${label} has been added to your Race Inventory!`,
      };
    });
  };

  const superBikeOwned = isBikeOwned('super-1000');

  return (
    <>
      <CoinRainOverlay triggerKey={coinRainKey} />

      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-sm"
        onClick={() => {
          sound.playTap();
          onClose();
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shop-modal-title"
      >
        <div
          className="relative w-full max-w-lg max-h-[92dvh] flex flex-col rounded-3xl bg-gradient-to-b from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white border-2 border-amber-400/80 shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* PREMIUM HEADER: SHOP Title + Live Golden Coins Pill + Close */}
          <div className="shrink-0 bg-gradient-to-r from-rose-600 via-red-600 to-amber-500 px-3.5 sm:px-5 py-3 border-b-2 border-yellow-200/70">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-amber-300 text-rose-950 border-2 border-white shadow-md flex items-center justify-center shrink-0">
                  <ShoppingCart className="w-5 h-5 stroke-[2.6]" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="shop-modal-title"
                    className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight leading-none drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]"
                  >
                    KARACHI SHOP
                  </h2>
                  <p className="text-[10px] sm:text-[11px] font-bold text-yellow-100/95 leading-tight">
                    Bikes · Skins · Power-Ups · VIP Offers
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* Live Golden Coins Pill */}
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-300 via-yellow-100 to-amber-300 border-2 border-white shadow-[0_2px_0_#B45309] text-amber-950">
                  <SpinningCoin3D size="sm" />
                  <span className="text-[11px] font-black hidden sm:inline">Coins:</span>
                  <AnimatedCoinsValue
                    value={walletCoins}
                    className="text-xs sm:text-sm font-black tabular-nums"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    onClose();
                  }}
                  aria-label="Close Shop"
                  className="w-9 h-9 rounded-full bg-slate-950/35 hover:bg-slate-950/55 border border-white/30 flex items-center justify-center text-white cursor-pointer active:scale-95 transition-transform"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* 4 SUBWAY SURFERS TABS */}
            <div className="grid grid-cols-4 gap-1.5 mt-3" role="tablist" aria-label="Shop Categories">
              {(
                [
                  { id: 'bikes' as ShopTab, label: 'BIKES', Icon: Bike },
                  { id: 'skins' as ShopTab, label: 'SKINS', Icon: Palette },
                  { id: 'powerups' as ShopTab, label: 'POWER-UPS', Icon: Zap },
                  { id: 'offers' as ShopTab, label: 'OFFERS', Icon: Tag },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                const IconComp = tab.Icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      sound.playTap();
                      setActiveTab(tab.id);
                    }}
                    className={`py-2 px-1 rounded-xl font-black text-[10px] sm:text-xs tracking-wide flex items-center justify-center gap-1 cursor-pointer transition-all whitespace-nowrap ${
                      active
                        ? 'bg-gradient-to-b from-yellow-200 via-amber-300 to-amber-400 text-amber-950 border-2 border-white shadow-[0_3px_0_#92400E] -translate-y-0.5'
                        : 'bg-slate-950/35 hover:bg-slate-950/50 text-white/90 border border-white/20'
                    }`}
                  >
                    <IconComp className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SCROLLABLE TAB BODY */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
            {/* TAB 1: BIKES */}
            {activeTab === 'bikes' && (
              <div className="space-y-2.5">
                {SHOP_BIKES.map((bike) => {
                  const owned = isBikeOwned(bike.bikeId);
                  const using = selectedBike === bike.bikeId;
                  return (
                    <div
                      key={bike.bikeId}
                      className={`relative rounded-2xl p-3 border-2 transition-all ${
                        using
                          ? 'bg-gradient-to-r from-emerald-950/90 via-slate-900 to-slate-900 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.28)]'
                          : bike.bikeId === 'golden-bike'
                            ? 'bg-gradient-to-r from-amber-950/65 via-slate-900 to-slate-900 border-amber-400/75'
                            : 'bg-slate-800/80 border-white/12'
                      }`}
                    >
                      {bike.badge && (
                        <span
                          className={`absolute -top-2 right-3 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border border-white/50 shadow-sm bg-gradient-to-r ${bike.accentGradient} text-white`}
                        >
                          {bike.badge}
                        </span>
                      )}

                      <div className="flex items-center gap-3">
                        <ShowroomBikeCanvas
                          bikeId={bike.bikeId}
                          skinId={using ? shop.equippedSkin : 'default'}
                          width={96}
                          height={84}
                        />

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-display font-black text-xl sm:text-2xl uppercase tracking-tight leading-none truncate">
                              {bike.title}
                            </h3>
                            {bike.bikeId === 'golden-bike' && (
                              <Crown className="w-4 h-4 text-amber-300 fill-amber-400 shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] font-bold text-slate-300 mt-0.5">
                            {bike.tagline}
                          </p>

                          {/* Speed Bar */}
                          <div className="mt-2">
                            <div className="flex items-center justify-between text-[10px] font-extrabold text-amber-300 mb-0.5">
                              <span>SPEED</span>
                              <span>{bike.speedPct}%</span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-slate-950/80 border border-white/10 overflow-hidden">
                              <div
                                className={`h-full rounded-full bg-gradient-to-r ${bike.accentGradient}`}
                                style={{ width: `${bike.speedPct}%` }}
                              />
                            </div>
                          </div>

                          {/* Price + Action Row */}
                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <div className="inline-flex items-center gap-1 text-xs font-black text-amber-300">
                              {bike.price === 0 ? (
                                <span className="text-emerald-400">FREE · Owned</span>
                              ) : owned ? (
                                <span className="text-emerald-400">OWNED</span>
                              ) : (
                                <>
                                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                                  <span>{bike.price.toLocaleString()} Coins</span>
                                </>
                              )}
                            </div>

                            {owned ? (
                              <button
                                type="button"
                                onClick={() => {
                                  sound.playTap();
                                  onSelectBike(bike.bikeId);
                                }}
                                className={`px-3.5 py-1.5 rounded-xl font-black text-xs uppercase tracking-wide flex items-center gap-1 cursor-pointer active:scale-95 transition-transform ${
                                  using
                                    ? 'bg-emerald-500 text-slate-950 border-2 border-emerald-200 shadow-xs'
                                    : 'bg-sky-500 hover:bg-sky-400 text-white border-2 border-sky-200 shadow-[0_3px_0_#0369A1]'
                                }`}
                              >
                                {using ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                    <span>USING ✓</span>
                                  </>
                                ) : (
                                  <span>USE</span>
                                )}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleBuyShopBike(bike)}
                                className="px-4 py-1.5 rounded-xl bg-gradient-to-b from-amber-300 via-yellow-400 to-amber-500 hover:brightness-110 text-amber-950 border-2 border-yellow-100 shadow-[0_3px_0_#B45309] font-black text-xs uppercase tracking-wide cursor-pointer active:scale-95 transition-transform"
                              >
                                BUY
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 2: SKINS (Bike Ke Rang + Live Rotating Turntable Preview!) */}
            {activeTab === 'skins' && (
              <div className="space-y-3">
                {/* Active Skin Status Banner */}
                <div className="rounded-2xl bg-slate-800/90 border border-white/15 p-2.5 flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-200">
                    Active Skin:{' '}
                    <span className="font-black text-amber-300">
                      {shop.equippedSkin === 'default'
                        ? 'Original Bike Look'
                        : BIKE_SKINS.find((s) => s.id === shop.equippedSkin)?.name ?? 'Original'}
                    </span>
                  </div>
                  {shop.equippedSkin !== 'default' && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        onEquipSkin('default');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-[10px] font-black uppercase text-white cursor-pointer"
                    >
                      Use Default
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {BIKE_SKINS.map((skin) => {
                    const owned = shop.ownedSkins.includes(skin.id);
                    const equipped = shop.equippedSkin === skin.id;
                    return (
                      <div
                        key={skin.id}
                        className={`relative rounded-2xl p-3 border-2 flex flex-col items-center text-center transition-all ${
                          equipped
                            ? 'bg-gradient-to-b from-emerald-950/90 to-slate-900 border-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.3)]'
                            : 'bg-slate-800/85 border-white/12'
                        }`}
                      >
                        {skin.badge && (
                          <span
                            className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-gradient-to-r ${skin.cardGradient} text-white border border-white/40`}
                          >
                            {skin.badge}
                          </span>
                        )}

                        {/* Live Rotating Turntable Preview */}
                        <ShowroomBikeCanvas
                          bikeId={selectedBike}
                          skinId={skin.id}
                          rotateShowroom
                          nightStage={skin.id === 'blue-neon'}
                          width={126}
                          height={96}
                        />

                        <h3 className="mt-2 font-display font-black text-lg uppercase tracking-tight leading-tight">
                          {skin.name}
                        </h3>
                        <p className="text-[11px] font-semibold text-slate-300 leading-tight mt-0.5">
                          {skin.subtitle}
                        </p>

                        <div className="mt-2.5 w-full flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                          <div className="inline-flex items-center gap-1 text-xs font-black text-amber-300">
                            {owned ? (
                              <span className="text-emerald-400">OWNED</span>
                            ) : (
                              <>
                                <Coins className="w-3.5 h-3.5 text-amber-400" />
                                <span>{skin.price.toLocaleString()}</span>
                              </>
                            )}
                          </div>

                          {owned ? (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playTap();
                                onEquipSkin(skin.id);
                              }}
                              className={`px-3 py-1.5 rounded-xl font-black text-[11px] uppercase cursor-pointer active:scale-95 transition-transform ${
                                equipped
                                  ? 'bg-emerald-500 text-slate-950 border-2 border-emerald-200'
                                  : 'bg-sky-500 hover:bg-sky-400 text-white border-2 border-sky-200 shadow-[0_2px_0_#0369A1]'
                              }`}
                            >
                              {equipped ? 'USING ✓' : 'USE'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleBuyShopSkin(skin)}
                              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-amber-300 via-yellow-400 to-amber-500 hover:brightness-110 text-amber-950 border-2 border-yellow-100 shadow-[0_2px_0_#B45309] font-black text-[11px] uppercase cursor-pointer active:scale-95 transition-transform"
                            >
                              BUY
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 3: POWER-UPS SHOP (With Quantity Selector - / + and Owned Counter) */}
            {activeTab === 'powerups' && (
              <div className="space-y-2.5">
                {POWERUP_SHOP_ITEMS.map((item) => {
                  const qty = getQty(item.id);
                  const totalCost = item.price * qty;
                  const ownedCount = bonusInventory[item.inventoryKey] ?? 0;

                  return (
                    <div
                      key={item.id}
                      className="relative rounded-2xl p-3 bg-slate-800/85 border-2 border-white/12 flex items-center gap-3"
                    >
                      {item.badge && (
                        <span className="absolute -top-2 right-3 px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-500 to-lime-400 text-slate-950 border border-white text-[9px] font-black uppercase shadow-xs">
                          {item.badge}
                        </span>
                      )}

                      <PowerUpIconBadge item={item} />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display font-black text-lg uppercase tracking-tight leading-none truncate">
                            {item.name}
                          </h3>
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-950/70 text-emerald-300 border border-emerald-400/35 shrink-0">
                            Owned: {ownedCount}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-slate-300 mt-0.5">
                          {item.subtitle}
                        </p>

                        <div className="mt-2 flex items-center justify-between gap-2 flex-wrap">
                          {/* Quantity Selector (- 1 +) */}
                          <div className="inline-flex items-center gap-1 bg-slate-950/75 rounded-xl p-1 border border-white/15">
                            <button
                              type="button"
                              onClick={() => changeQty(item.id, -1)}
                              aria-label={`Decrease quantity for ${item.name}`}
                              className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer active:scale-90"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center text-xs font-black tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => changeQty(item.id, 1)}
                              aria-label={`Increase quantity for ${item.name}`}
                              className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer active:scale-90"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleBuyShopPowerUp(item)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-amber-300 via-yellow-400 to-amber-500 hover:brightness-110 text-amber-950 border-2 border-yellow-100 shadow-[0_3px_0_#B45309] font-black text-xs uppercase cursor-pointer active:scale-95 transition-transform"
                          >
                            <Coins className="w-3.5 h-3.5" />
                            <span>BUY · {totalCost.toLocaleString()}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 4: SPECIAL OFFERS (Daily Offer, Starter Pack, Lucky Box) */}
            {activeTab === 'offers' && (
              <div className="space-y-3">
                {/* 1. DAILY OFFER: 50% OFF SUPER BIKE */}
                <div className="relative rounded-2xl p-3.5 bg-gradient-to-br from-rose-900/90 via-red-900/80 to-amber-900/80 border-2 border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.22)]">
                  <span className="absolute -top-2.5 left-3 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-300 to-yellow-400 text-amber-950 border border-white text-[10px] font-black uppercase shadow-xs">
                    DAILY OFFER · 50% OFF
                  </span>
                  <div className="flex items-center gap-3 mt-1">
                    <ShowroomBikeCanvas bikeId="super-1000" width={92} height={80} />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display font-black text-xl uppercase leading-tight text-yellow-200">
                        Today&apos;s Offer - 50% Off Super Bike!
                      </h3>
                      <p className="text-[11px] font-bold text-rose-100/90 mt-0.5">
                        Fastest Bike + Flame Effect · Limited Time Deal!
                      </p>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-rose-200/75 line-through">
                            5,000
                          </span>
                          <span className="text-sm font-black text-yellow-300 inline-flex items-center gap-1">
                            <Coins className="w-4 h-4" />
                            2,500 Coins
                          </span>
                        </div>

                        {superBikeOwned ? (
                          <span className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs uppercase">
                            OWNED ✓
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              requestBuy('Super Bike (50% Off Daily Offer)', 2500, () => {
                                onBuyBike('super-1000', 2500);
                                return {
                                  title: 'CONGRATULATIONS! New Bike Unlocked!',
                                  subtitle: '50% Off Super Bike is now unlocked in your Garage!',
                                };
                              })
                            }
                            className="px-4 py-1.5 rounded-xl bg-gradient-to-b from-amber-300 via-yellow-400 to-amber-500 hover:brightness-110 text-amber-950 border-2 border-yellow-100 shadow-[0_3px_0_#B45309] font-black text-xs uppercase cursor-pointer active:scale-95"
                          >
                            BUY 50% OFF
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. STARTER PACK */}
                <div className="relative rounded-2xl p-3.5 bg-gradient-to-br from-emerald-900/85 via-teal-900/80 to-slate-900 border-2 border-emerald-400/80">
                  <span className="absolute -top-2.5 left-3 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-emerald-400 to-lime-300 text-slate-950 border border-white text-[10px] font-black uppercase shadow-xs">
                    STARTER PACK · SUPER VALUE
                  </span>
                  <div className="flex items-center gap-3 mt-1">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 border-2 border-white/60 flex items-center justify-center shrink-0 shadow-lg">
                      <Gift className="w-8 h-8 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display font-black text-xl uppercase leading-tight text-emerald-200">
                        Karachi Starter Pack
                      </h3>
                      <p className="text-xs font-extrabold text-white mt-0.5">
                        1000 Coins + 3 Shields + 2 Nitros - Only 500 Coins
                      </p>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-amber-300 inline-flex items-center gap-1">
                          <Coins className="w-3.5 h-3.5" />
                          Only 500 Coins
                        </span>

                        {shop.starterPackClaimed ? (
                          <span className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs uppercase">
                            CLAIMED ✓
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              requestBuy('Karachi Starter Pack', 500, () => {
                                onBuyStarterPack();
                                return {
                                  title: 'CONGRATULATIONS! Starter Pack Claimed!',
                                  subtitle: '+1000 Coins, +3 Shields & +2 Nitros added to your wallet!',
                                  showCoinRain: true,
                                };
                              })
                            }
                            className="px-4 py-1.5 rounded-xl bg-gradient-to-b from-emerald-400 to-green-600 hover:brightness-110 text-white border-2 border-emerald-200 shadow-[0_3px_0_#166534] font-black text-xs uppercase cursor-pointer active:scale-95"
                          >
                            BUY 500
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. LUCKY BOX */}
                <div className="relative rounded-2xl p-3.5 bg-gradient-to-br from-indigo-900/90 via-purple-900/85 to-fuchsia-950/90 border-2 border-fuchsia-400/80">
                  <span className="absolute -top-2.5 left-3 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-fuchsia-400 to-pink-400 text-slate-950 border border-white text-[10px] font-black uppercase shadow-xs">
                    MYSTERY PRIZE
                  </span>
                  <div className="flex items-center gap-3 mt-1">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-fuchsia-500 via-purple-500 to-amber-400 border-2 border-white/70 flex items-center justify-center shrink-0 shadow-lg">
                      <Sparkles className="w-8 h-8 text-white animate-pulse" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display font-black text-xl uppercase leading-tight text-fuchsia-200">
                        Karachi Lucky Box
                      </h3>
                      <p className="text-xs font-bold text-purple-100/95 mt-0.5">
                        Random Prize for 500 Coins - Bike Skin / Power-Up / 1000 Coins!
                      </p>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-amber-300 inline-flex items-center gap-1">
                          <Coins className="w-3.5 h-3.5" />
                          500 Coins
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            requestBuy('Karachi Lucky Box', 500, () => {
                              const res = onBuyLuckyBox();
                              return {
                                title: res.prizeTitle,
                                subtitle: res.prizeSubtitle,
                                showCoinRain: Boolean(res.wonCoins),
                              };
                            })
                          }
                          className="px-4 py-1.5 rounded-xl bg-gradient-to-b from-fuchsia-400 to-purple-600 hover:brightness-110 text-white border-2 border-fuchsia-200 shadow-[0_3px_0_#6B21A8] font-black text-xs uppercase cursor-pointer active:scale-95"
                        >
                          OPEN BOX · 500
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 1. CONFIRM PURCHASE POPUP */}
          {pendingPurchase && (
            <div
              className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs"
              onClick={() => setPendingPurchase(null)}
            >
              <div
                className="w-full max-w-xs rounded-3xl bg-white text-slate-900 p-5 border-2 border-amber-400 shadow-2xl text-center"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mb-3">
                  <ShoppingCart className="w-6 h-6" />
                </div>
                <h3 className="font-display font-black text-2xl uppercase text-slate-900 leading-none">
                  Confirm Purchase
                </h3>
                <p className="text-sm font-bold text-slate-700 mt-2.5 leading-snug">
                  Do you want to buy{' '}
                  <span className="text-slate-950 font-black">{pendingPurchase.itemName}</span> for{' '}
                  <span className="text-amber-600 font-black">
                    {pendingPurchase.price.toLocaleString()} Coins
                  </span>
                  ?
                </p>

                <div className="grid grid-cols-2 gap-2.5 mt-5">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      setPendingPurchase(null);
                    }}
                    className="min-h-[44px] rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-black text-sm uppercase cursor-pointer active:scale-95"
                  >
                    NO
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmPurchase}
                    className="min-h-[44px] rounded-2xl bg-gradient-to-b from-emerald-500 to-green-600 hover:brightness-110 text-white shadow-[0_3px_0_#166534] font-black text-sm uppercase cursor-pointer active:scale-95"
                  >
                    YES
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2. INSUFFICIENT COINS POPUP */}
          {lowCoinsPrice !== null && (
            <div
              className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs"
              onClick={() => setLowCoinsPrice(null)}
            >
              <div
                className="w-full max-w-xs rounded-3xl bg-white text-slate-900 p-5 border-2 border-rose-400 shadow-2xl text-center"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
                  <Coins className="w-7 h-7" />
                </div>
                <h3 className="font-display font-black text-2xl uppercase text-rose-600 leading-none">
                  Not Enough Coins!
                </h3>
                <p className="text-sm font-bold text-slate-700 mt-2.5 leading-snug">
                  Not enough coins! Collect more from Daily Rewards, Spin Wheel, or Missions.
                </p>
                <p className="text-xs font-extrabold text-amber-700 mt-1.5">
                  Needed: {lowCoinsPrice.toLocaleString()} Coins · You have:{' '}
                  {walletCoins.toLocaleString()}
                </p>

                <div className="flex flex-col gap-2 mt-4">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      setLowCoinsPrice(null);
                      onOpenFreeCoins();
                    }}
                    className="min-h-[46px] rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 hover:brightness-105 text-amber-950 border-2 border-amber-200 shadow-[0_3px_0_#B45309] font-black text-sm uppercase cursor-pointer active:scale-95"
                  >
                    GET FREE COINS
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      setLowCoinsPrice(null);
                    }}
                    className="min-h-[40px] rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs uppercase cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 3. PURCHASE CELEBRATION POPUP */}
          {celebration && (
            <div
              className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs"
              onClick={() => setCelebration(null)}
            >
              <div
                className="w-full max-w-xs rounded-3xl bg-gradient-to-b from-amber-300 via-yellow-100 to-white text-slate-900 p-5 border-2 border-amber-400 shadow-2xl text-center"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-br from-emerald-400 to-green-600 text-white border-2 border-white shadow-lg flex items-center justify-center mb-3">
                  <Sparkles className="w-7 h-7" />
                </div>
                <h3 className="font-display font-black text-2xl uppercase text-emerald-700 leading-tight">
                  {celebration.title}
                </h3>
                <p className="text-sm font-bold text-slate-700 mt-2 leading-snug">
                  {celebration.subtitle}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setCelebration(null);
                  }}
                  className="mt-4 w-full min-h-[44px] rounded-2xl bg-gradient-to-b from-emerald-500 to-green-600 text-white shadow-[0_3px_0_#166534] font-black text-sm uppercase cursor-pointer active:scale-95"
                >
                  AWESOME!
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};
