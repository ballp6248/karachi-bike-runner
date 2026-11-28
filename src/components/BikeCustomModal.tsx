import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Coins,
  Gem,
  Lightbulb,
  Lock,
  Moon,
  Palette,
  Save,
  Shirt,
  Sparkles,
  Sun,
  Tag,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import { BikeId, getBikeConfig, normalizeBikeId } from '../game/config';
import { BikeSkinId } from '../game/shop';
import { BpCosmeticsLoadout } from '../game/battlePass';
import {
  BIKE_CUSTOM_COLORS,
  BIKE_CUSTOM_FINISHES,
  BIKE_CUSTOM_HORNS,
  BIKE_CUSTOM_LIGHTS,
  BIKE_CUSTOM_RIMS,
  BIKE_CUSTOM_STICKERS,
  BIKE_CUSTOM_TYRES,
  BikeCustomConfig,
  BikeCustomCurrency,
  BikeCustomState,
  getBikeCustomForBike,
  getCustomOptionKey,
  isCustomOptionUnlocked,
  sanitizeJacketName,
  sanitizeNumberPlate,
} from '../game/bikeCustom';
import { drawRearBikeAndRider } from '../game/drawKarachi';
import { sound } from '../game/sound';

type CustomCategoryTab =
  | 'color'
  | 'sticker'
  | 'jacket'
  | 'plate'
  | 'wheels'
  | 'horn'
  | 'lights';

interface BikeCustomModalProps {
  bikeId: BikeId;
  bikeCustomState: BikeCustomState;
  equippedSkin: BikeSkinId;
  bpCosmetics: BpCosmeticsLoadout;
  riderName: string;
  walletCoins: number;
  diamonds: number;
  onBuyOption: (optionKey: string, price: number, currency: BikeCustomCurrency) => boolean;
  onSave: (bikeId: BikeId, config: BikeCustomConfig) => void;
  onClose: () => void;
}

const LiveCustomPreviewCanvas: React.FC<{
  bikeId: BikeId;
  skinId: BikeSkinId;
  cosmetics: BpCosmeticsLoadout;
  riderName: string;
  bikeCustom: BikeCustomConfig;
  isNight: boolean;
}> = ({ bikeId, skinId, cosmetics, riderName, bikeCustom, isNight }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ bikeId, skinId, cosmetics, riderName, bikeCustom, isNight });
  stateRef.current = { bikeId, skinId, cosmetics, riderName, bikeCustom, isNight };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth || 380;
      const cssH = canvas.clientHeight || 195;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }

      const cur = stateRef.current;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssW, cssH);

      // Day or Night Karachi Studio Backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, cssH);
      if (cur.isNight) {
        bg.addColorStop(0, '#040714');
        bg.addColorStop(0.58, '#0F172A');
        bg.addColorStop(1, '#070A12');
      } else {
        bg.addColorStop(0, '#0EA5E9');
        bg.addColorStop(0.45, '#38BDF8');
        bg.addColorStop(0.62, '#1E293B');
        bg.addColorStop(1, '#0F172A');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cssW, cssH);

      // Road Stage
      const roadTop = cssH * 0.58;
      ctx.fillStyle = cur.isNight ? '#0B1120' : '#1E293B';
      ctx.beginPath();
      ctx.moveTo(cssW * 0.22, roadTop);
      ctx.lineTo(cssW * 0.78, roadTop);
      ctx.lineTo(cssW, cssH);
      ctx.lineTo(0, cssH);
      ctx.closePath();
      ctx.fill();

      // Turntable Glow Ring
      const ringColor =
        cur.bikeCustom.lightColor === 'blue'
          ? 'rgba(56, 189, 248, 0.55)'
          : cur.bikeCustom.lightColor === 'red'
            ? 'rgba(239, 68, 68, 0.55)'
            : 'rgba(250, 204, 21, 0.45)';
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cssW * 0.5, cssH * 0.87, 82, 14, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Moving road speed dashes
      ctx.strokeStyle = cur.isNight ? 'rgba(250, 204, 21, 0.24)' : 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 2;
      const dashOffset = (t * 58) % 24;
      for (let y = roadTop + dashOffset * 0.4; y < cssH; y += 22) {
        const ratio = (y - roadTop) / (cssH - roadTop);
        const spread = 26 + ratio * 78;
        ctx.beginPath();
        ctx.moveTo(cssW * 0.5 - spread, y);
        ctx.lineTo(cssW * 0.5 - spread - 3, y + 7);
        ctx.moveTo(cssW * 0.5 + spread, y);
        ctx.lineTo(cssW * 0.5 + spread + 3, y + 7);
        ctx.stroke();
      }

      const lean = Math.sin(t * 1.25) * 0.045;
      drawRearBikeAndRider(
        ctx,
        cssW * 0.5,
        cssH * 0.86,
        Math.min(1.06, cssH / 172),
        {
          jumpHeight: 0,
          leanAngle: lean,
          duckAmount: 0,
          wheelSpin: t * 3.4,
          engineTime: t,
          pitchLift: 0,
        },
        cur.bikeId,
        cur.isNight,
        cur.skinId,
        cur.cosmetics,
        cur.riderName,
        undefined,
        undefined,
        cur.bikeCustom
      );

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-[175px] sm:h-[205px] block rounded-2xl border border-amber-400/40"
    />
  );
};

export const BikeCustomModal: React.FC<BikeCustomModalProps> = ({
  bikeId,
  bikeCustomState,
  equippedSkin,
  bpCosmetics,
  riderName,
  walletCoins,
  diamonds,
  onBuyOption,
  onSave,
  onClose,
}) => {
  const normBikeId = normalizeBikeId(bikeId);
  const bikeCfg = getBikeConfig(normBikeId);

  const [activeTab, setActiveTab] = useState<CustomCategoryTab>('color');
  const [previewNight, setPreviewNight] = useState(true);
  const [draft, setDraft] = useState<BikeCustomConfig>(() =>
    getBikeCustomForBike(bikeCustomState, normBikeId)
  );
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setDraft(getBikeCustomForBike(bikeCustomState, normBikeId));
  }, [normBikeId, bikeCustomState]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const showToast = (text: string, ok = true) => {
    setFeedback({ text, ok });
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setFeedback(null), 2600);
  };

  const handleUnlockAndSelect = (
    category: 'color' | 'finish' | 'sticker' | 'tyre' | 'rim' | 'horn' | 'light',
    id: string,
    label: string,
    price: number,
    currency: BikeCustomCurrency,
    applyDraft: () => void
  ) => {
    const key = getCustomOptionKey(category, id);
    if (isCustomOptionUnlocked(bikeCustomState, key, price)) {
      sound.playTap();
      applyDraft();
      return;
    }

    const haveBalance = currency === 'diamonds' ? diamonds : walletCoins;
    if (haveBalance < price) {
      sound.playDuck();
      // Still let player preview the look live, while informing them of missing currency
      applyDraft();
      showToast(
        `Previewing ${label} — Need ${price.toLocaleString()} ${currency === 'diamonds' ? 'Diamonds' : 'Coins'} to unlock.`,
        false
      );
      return;
    }

    const ok = onBuyOption(key, price, currency);
    if (ok) {
      sound.playPurchaseSuccess();
      applyDraft();
      showToast(`${label} Unlocked for ALL Bikes!`, true);
    } else {
      sound.playDuck();
      showToast('Not enough balance to unlock this item.', false);
    }
  };

  // Check if any currently previewed draft item is still locked
  const getLockedDraftItems = (): string[] => {
    const locked: string[] = [];
    const colorSpec = BIKE_CUSTOM_COLORS.find((c) => c.id === draft.colorId);
    if (
      colorSpec &&
      !isCustomOptionUnlocked(
        bikeCustomState,
        getCustomOptionKey('color', colorSpec.id),
        colorSpec.price
      )
    ) {
      locked.push(colorSpec.name);
    }
    const finishSpec = BIKE_CUSTOM_FINISHES.find((f) => f.id === draft.finish);
    if (
      finishSpec &&
      !isCustomOptionUnlocked(
        bikeCustomState,
        getCustomOptionKey('finish', finishSpec.id),
        finishSpec.price
      )
    ) {
      locked.push(finishSpec.name);
    }
    const stickerSpec = BIKE_CUSTOM_STICKERS.find((s) => s.id === draft.stickerId);
    if (
      stickerSpec &&
      !isCustomOptionUnlocked(
        bikeCustomState,
        getCustomOptionKey('sticker', stickerSpec.id),
        stickerSpec.price
      )
    ) {
      locked.push(stickerSpec.name);
    }
    const tyreSpec = BIKE_CUSTOM_TYRES.find((t) => t.id === draft.tyreType);
    if (
      tyreSpec &&
      !isCustomOptionUnlocked(
        bikeCustomState,
        getCustomOptionKey('tyre', tyreSpec.id),
        tyreSpec.price
      )
    ) {
      locked.push(tyreSpec.name);
    }
    const rimSpec = BIKE_CUSTOM_RIMS.find((r) => r.id === draft.rimColor);
    if (
      rimSpec &&
      !isCustomOptionUnlocked(
        bikeCustomState,
        getCustomOptionKey('rim', rimSpec.id),
        rimSpec.price
      )
    ) {
      locked.push(rimSpec.name);
    }
    const hornSpec = BIKE_CUSTOM_HORNS.find((h) => h.id === draft.hornSound);
    if (
      hornSpec &&
      !isCustomOptionUnlocked(
        bikeCustomState,
        getCustomOptionKey('horn', hornSpec.id),
        hornSpec.price
      )
    ) {
      locked.push(hornSpec.name);
    }
    const lightSpec = BIKE_CUSTOM_LIGHTS.find((l) => l.id === draft.lightColor);
    if (
      lightSpec &&
      !isCustomOptionUnlocked(
        bikeCustomState,
        getCustomOptionKey('light', lightSpec.id),
        lightSpec.price
      )
    ) {
      locked.push(lightSpec.name);
    }
    return locked;
  };

  const lockedItems = getLockedDraftItems();

  const handleSave = () => {
    if (lockedItems.length > 0) {
      sound.playDuck();
      showToast(`Unlock ${lockedItems[0]} first or pick an owned option to Save.`, false);
      return;
    }

    const cleaned: BikeCustomConfig = {
      ...draft,
      jacketName: sanitizeJacketName(draft.jacketName),
      numberPlate: sanitizeNumberPlate(draft.numberPlate),
    };
    sound.playPurchaseSuccess();
    onSave(normBikeId, cleaned);
    onClose();
  };

  const tabs: { id: CustomCategoryTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'color', label: 'COLOR', icon: Palette },
    { id: 'sticker', label: 'STICKER', icon: Sparkles },
    { id: 'jacket', label: 'JACKET', icon: Shirt },
    { id: 'plate', label: 'PLATE', icon: Tag },
    { id: 'wheels', label: 'WHEELS', icon: Wrench },
    { id: 'horn', label: 'HORN', icon: Volume2 },
    { id: 'lights', label: 'LIGHTS', icon: Lightbulb },
  ];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 bg-slate-950/90 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Bike Custom Studio"
    >
      <div
        className="w-full max-w-xl max-h-[95dvh] rounded-3xl bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 border border-amber-400/45 shadow-[0_24px_70px_rgba(0,0,0,0.85)] text-white flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOP HEADER */}
        <div className="shrink-0 px-3.5 py-2.5 bg-slate-950/95 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                CUSTOM
              </span>
              <h2 className="text-sm sm:text-base font-black tracking-wide text-white truncate">
                {bikeCfg.name}
              </h2>
            </div>
            <p className="text-[10px] font-semibold text-slate-400 truncate mt-0.5">
              Per-Bike Custom Saved to Firebase · Applies in Menu &amp; Race
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[11px] font-black tabular-nums">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              {walletCoins.toLocaleString()}
            </div>
            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-sky-500/15 border border-sky-400/40 text-sky-200 text-[11px] font-black tabular-nums">
              <Gem className="w-3.5 h-3.5 text-sky-400" />
              {diamonds.toLocaleString()}
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                onClose();
              }}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              aria-label="Close Bike Custom"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* LIVE BIKE PREVIEW STAGE */}
        <div className="shrink-0 px-3.5 pt-3 pb-2">
          <div className="relative">
            <LiveCustomPreviewCanvas
              bikeId={normBikeId}
              skinId={equippedSkin}
              cosmetics={bpCosmetics}
              riderName={riderName}
              bikeCustom={draft}
              isNight={previewNight}
            />

            {/* Top-Left Finish & Plate Summary */}
            <div className="absolute top-2 left-2 flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-lg bg-slate-950/85 border border-white/15 text-[9.5px] font-black text-amber-300 uppercase">
                {draft.finish === 'matte' ? 'MATTE' : 'SHINY'}
              </span>
              {draft.numberPlate && (
                <span className="px-2 py-0.5 rounded-lg bg-emerald-950/90 border border-emerald-400/50 text-[9.5px] font-black text-emerald-200 uppercase">
                  {draft.numberPlate}
                </span>
              )}
            </div>

            {/* Top-Right Day / Night Preview Toggle */}
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setPreviewNight((n) => !n);
              }}
              className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/20 text-[10px] font-black text-white inline-flex items-center gap-1 cursor-pointer"
            >
              {previewNight ? (
                <>
                  <Moon className="w-3 h-3 text-sky-300" /> NIGHT
                </>
              ) : (
                <>
                  <Sun className="w-3 h-3 text-amber-300" /> DAY
                </>
              )}
            </button>
          </div>

          {feedback && (
            <div
              className={`mt-2 rounded-xl px-3 py-1.5 text-[11px] font-black text-center border ${
                feedback.ok
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                  : 'bg-rose-500/20 border-rose-400/60 text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </div>

        {/* 7 CUSTOM CATEGORY TABS */}
        <div className="shrink-0 px-3.5 pb-2">
          <div className="grid grid-cols-7 gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setActiveTab(tab.id);
                    if (tab.id === 'lights') setPreviewNight(true);
                  }}
                  className={`py-1.5 px-0.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                    active
                      ? 'bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 border-yellow-200 shadow-sm'
                      : 'bg-slate-900/90 text-slate-300 border-white/10 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-[8.5px] sm:text-[9.5px] font-black tracking-tight leading-none">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* SCROLLABLE OPTIONS PANEL */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3.5 pb-3 space-y-3">
          {/* A) COLOR (20 COLORS + SHINY/MATTE FINISH) */}
          {activeTab === 'color' && (
            <div className="space-y-3">
              {/* Finish Selector: Shiny vs Matte */}
              <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-2.5">
                <div className="text-[10.5px] font-black text-slate-300 uppercase tracking-wider mb-2">
                  Paint Finish (Shiny or Matte)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {BIKE_CUSTOM_FINISHES.map((fin) => {
                    const key = getCustomOptionKey('finish', fin.id);
                    const unlocked = isCustomOptionUnlocked(bikeCustomState, key, fin.price);
                    const selected = draft.finish === fin.id;
                    return (
                      <button
                        key={fin.id}
                        type="button"
                        onClick={() =>
                          handleUnlockAndSelect(
                            'finish',
                            fin.id,
                            fin.name,
                            fin.price,
                            fin.currency,
                            () => setDraft((d) => ({ ...d, finish: fin.id }))
                          )
                        }
                        className={`rounded-xl p-2.5 border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                          selected
                            ? 'bg-amber-500/20 border-amber-400'
                            : 'bg-slate-950/75 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-black text-white truncate">{fin.name}</div>
                          <div className="text-[10px] font-semibold text-slate-400 truncate">
                            {fin.subtitle}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-black ${
                            unlocked
                              ? selected
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-white/10 text-emerald-300'
                              : 'bg-amber-400 text-slate-950'
                          }`}
                        >
                          {unlocked ? (selected ? 'ACTIVE' : 'OWNED') : `${fin.price} 🪙`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 20 Colors Grid */}
              <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-2.5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10.5px] font-black text-slate-300 uppercase tracking-wider">
                    20 Custom Colors
                  </span>
                  <span className="text-[10px] font-bold text-amber-300">
                    Unlock once · Use on all bikes
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {BIKE_CUSTOM_COLORS.map((col) => {
                    const key = getCustomOptionKey('color', col.id);
                    const unlocked = isCustomOptionUnlocked(bikeCustomState, key, col.price);
                    const selected = draft.colorId === col.id;
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() =>
                          handleUnlockAndSelect(
                            'color',
                            col.id,
                            col.name,
                            col.price,
                            col.currency,
                            () => setDraft((d) => ({ ...d, colorId: col.id }))
                          )
                        }
                        className={`rounded-xl p-2 border text-left transition cursor-pointer flex flex-col gap-1.5 ${
                          selected
                            ? 'bg-amber-500/20 border-amber-400 ring-1 ring-amber-300/60'
                            : 'bg-slate-950/75 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className="w-6 h-6 rounded-lg border border-white/35 shadow-inner shrink-0"
                            style={{
                              background:
                                col.id === 'default'
                                  ? 'linear-gradient(135deg, #475569, #0F172A)'
                                  : `linear-gradient(135deg, ${col.primary}, ${col.secondary})`,
                            }}
                          />
                          {unlocked ? (
                            selected ? (
                              <Check className="w-4 h-4 text-emerald-400 stroke-[3]" />
                            ) : (
                              <span className="text-[9px] font-black text-emerald-300">OWNED</span>
                            )
                          ) : (
                            <span className="text-[9.5px] font-black text-amber-300 inline-flex items-center gap-0.5">
                              <Lock className="w-2.5 h-2.5" /> {col.price}🪙
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] font-black text-white truncate">
                          {col.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* B) STICKERS */}
          {activeTab === 'sticker' && (
            <div className="space-y-2">
              {BIKE_CUSTOM_STICKERS.map((st) => {
                const key = getCustomOptionKey('sticker', st.id);
                const unlocked = isCustomOptionUnlocked(bikeCustomState, key, st.price);
                const selected = draft.stickerId === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() =>
                      handleUnlockAndSelect(
                        'sticker',
                        st.id,
                        st.name,
                        st.price,
                        st.currency,
                        () => setDraft((d) => ({ ...d, stickerId: st.id }))
                      )
                    }
                    className={`w-full rounded-2xl p-3 border flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                      selected
                        ? 'bg-amber-500/20 border-amber-400'
                        : 'bg-slate-900/85 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-xl border border-white/25 flex items-center justify-center text-sm font-black shrink-0"
                        style={{
                          backgroundColor: st.swatchHex ? `${st.swatchHex}28` : 'rgba(255,255,255,0.06)',
                          borderColor: st.swatchHex ?? 'rgba(255,255,255,0.18)',
                        }}
                      >
                        {st.id === 'pakistan-flag'
                          ? '🇵🇰'
                          : st.id === '786'
                            ? '786'
                            : st.id === 'fire'
                              ? '🔥'
                              : st.id === 'lightning'
                                ? '⚡'
                                : '—'}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-black text-white truncate">{st.name}</div>
                        <div className="text-[11px] font-semibold text-slate-400 truncate">
                          {st.subtitle}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-black inline-flex items-center gap-1 ${
                        unlocked
                          ? selected
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-white/10 text-emerald-300'
                          : st.currency === 'diamonds'
                            ? 'bg-sky-400 text-slate-950'
                            : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {unlocked ? (
                        selected ? (
                          <>
                            <Check className="w-3.5 h-3.5 stroke-[3]" /> SELECTED
                          </>
                        ) : (
                          'USE'
                        )
                      ) : (
                        <>
                          <Lock className="w-3 h-3" /> {st.price.toLocaleString()}{' '}
                          {st.currency === 'diamonds' ? '💎' : '🪙'}
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* C) JACKET NAME (Max 8 Letters - Works on ALL Jackets) */}
          {activeTab === 'jacket' && (
            <div className="rounded-2xl bg-slate-900/85 border border-white/12 p-4 space-y-3">
              <div>
                <div className="text-sm font-black text-white">Custom Jacket Back Name</div>
                <p className="text-xs font-semibold text-slate-300 mt-0.5">
                  Printed boldly across the back of your rider&apos;s jacket in Race &amp; Main Menu.
                  Works on EVERY jacket (Default, Royal Pass, Event &amp; Gift Jackets).
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="bike-custom-jacket-name"
                  className="block text-[11px] font-black uppercase tracking-wider text-amber-300"
                >
                  Enter Your Name (Max 8 Letters)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="bike-custom-jacket-name"
                    type="text"
                    maxLength={8}
                    value={draft.jacketName}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        jacketName: e.target.value.replace(/[^A-Za-z0-9 ]/g, '').toUpperCase().slice(0, 8),
                      }))
                    }
                    placeholder="e.g. HARIS"
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-amber-400/50 text-white font-black text-base tracking-widest uppercase focus:outline-none focus:border-amber-300"
                  />
                  {draft.jacketName && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setDraft((d) => ({ ...d, jacketName: '' }));
                      }}
                      className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-black text-slate-200 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-400">
                  <span>Letters used: {draft.jacketName.length}/8</span>
                  <span className="text-emerald-300">FREE FOR ALL JACKETS</span>
                </div>
              </div>
            </div>
          )}

          {/* D) NUMBER PLATE (Per-Bike) */}
          {activeTab === 'plate' && (
            <div className="rounded-2xl bg-slate-900/85 border border-white/12 p-4 space-y-3">
              <div>
                <div className="text-sm font-black text-white">Custom Bike Number Plate</div>
                <p className="text-xs font-semibold text-slate-300 mt-0.5">
                  Displayed on the rear number plate of <span className="text-amber-300">{bikeCfg.name}</span>.
                  Each bike saves its own separate number plate.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="bike-custom-plate"
                  className="block text-[11px] font-black uppercase tracking-wider text-amber-300"
                >
                  Enter Number Plate (Example: KHI-786)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="bike-custom-plate"
                    type="text"
                    maxLength={10}
                    value={draft.numberPlate}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        numberPlate: e.target.value
                          .replace(/[^A-Za-z0-9\- ]/g, '')
                          .toUpperCase()
                          .slice(0, 10),
                      }))
                    }
                    placeholder="KHI-786"
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-emerald-400/50 text-white font-black text-base tracking-widest uppercase focus:outline-none focus:border-emerald-300"
                  />
                  {draft.numberPlate && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setDraft((d) => ({ ...d, numberPlate: '' }));
                      }}
                      className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-black text-slate-200 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Quick Plate Presets */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {['KHI-786', 'KHI-001', 'KAR-999', 'PAK-786'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setDraft((d) => ({ ...d, numberPlate: preset }));
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-[10.5px] font-black text-slate-200 cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* E) WHEELS (THIN / THICK TYRE + GOLDEN / BLACK / SILVER RIM) */}
          {activeTab === 'wheels' && (
            <div className="space-y-3">
              {/* Tyre Size */}
              <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-2.5">
                <div className="text-[10.5px] font-black text-slate-300 uppercase tracking-wider mb-2">
                  Tyre Style
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {BIKE_CUSTOM_TYRES.map((tyre) => {
                    const key = getCustomOptionKey('tyre', tyre.id);
                    const unlocked = isCustomOptionUnlocked(bikeCustomState, key, tyre.price);
                    const selected = draft.tyreType === tyre.id;
                    return (
                      <button
                        key={tyre.id}
                        type="button"
                        onClick={() =>
                          handleUnlockAndSelect(
                            'tyre',
                            tyre.id,
                            tyre.name,
                            tyre.price,
                            tyre.currency,
                            () => setDraft((d) => ({ ...d, tyreType: tyre.id }))
                          )
                        }
                        className={`rounded-xl p-2.5 border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                          selected
                            ? 'bg-amber-500/20 border-amber-400'
                            : 'bg-slate-950/75 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-black text-white truncate">{tyre.name}</div>
                          <div className="text-[10px] font-semibold text-slate-400 truncate">
                            {tyre.subtitle}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-black ${
                            unlocked
                              ? selected
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-white/10 text-emerald-300'
                              : 'bg-amber-400 text-slate-950'
                          }`}
                        >
                          {unlocked ? (selected ? 'ACTIVE' : 'OWNED') : `${tyre.price} 🪙`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rim Color */}
              <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-2.5">
                <div className="text-[10.5px] font-black text-slate-300 uppercase tracking-wider mb-2">
                  Rim Color
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {BIKE_CUSTOM_RIMS.map((rim) => {
                    const key = getCustomOptionKey('rim', rim.id);
                    const unlocked = isCustomOptionUnlocked(bikeCustomState, key, rim.price);
                    const selected = draft.rimColor === rim.id;
                    return (
                      <button
                        key={rim.id}
                        type="button"
                        onClick={() =>
                          handleUnlockAndSelect(
                            'rim',
                            rim.id,
                            rim.name,
                            rim.price,
                            rim.currency,
                            () => setDraft((d) => ({ ...d, rimColor: rim.id }))
                          )
                        }
                        className={`rounded-xl p-2.5 border text-left transition cursor-pointer flex flex-col gap-1.5 ${
                          selected
                            ? 'bg-amber-500/20 border-amber-400'
                            : 'bg-slate-950/75 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="w-6 h-6 rounded-full border-2 border-white/40"
                            style={{ backgroundColor: rim.swatchHex }}
                          />
                          {unlocked ? (
                            selected ? (
                              <Check className="w-4 h-4 text-emerald-400 stroke-[3]" />
                            ) : (
                              <span className="text-[9px] font-black text-emerald-300">OWNED</span>
                            )
                          ) : (
                            <span className="text-[9.5px] font-black text-amber-300">
                              {rim.price}🪙
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-black text-white">{rim.name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* F) HORN SOUND (Normal / Truck / Sport with Test Sound Button) */}
          {activeTab === 'horn' && (
            <div className="space-y-2">
              {BIKE_CUSTOM_HORNS.map((horn) => {
                const key = getCustomOptionKey('horn', horn.id);
                const unlocked = isCustomOptionUnlocked(bikeCustomState, key, horn.price);
                const selected = draft.hornSound === horn.id;
                return (
                  <div
                    key={horn.id}
                    onClick={() =>
                      handleUnlockAndSelect(
                        'horn',
                        horn.id,
                        horn.name,
                        horn.price,
                        horn.currency,
                        () => {
                          setDraft((d) => ({ ...d, hornSound: horn.id }));
                          sound.playCustomHorn(horn.id, bikeCfg.engineProfile);
                        }
                      )
                    }
                    className={`rounded-2xl p-3 border flex items-center justify-between gap-2 transition cursor-pointer ${
                      selected
                        ? 'bg-amber-500/20 border-amber-400'
                        : 'bg-slate-900/85 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-black text-white truncate">{horn.name}</div>
                      <div className="text-[11px] font-semibold text-slate-400 truncate">
                        {horn.subtitle}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          sound.playCustomHorn(horn.id, bikeCfg.engineProfile);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Test
                      </button>

                      <span
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-black inline-flex items-center gap-1 ${
                          unlocked
                            ? selected
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-white/10 text-emerald-300'
                            : horn.currency === 'diamonds'
                              ? 'bg-sky-400 text-slate-950'
                              : 'bg-amber-400 text-slate-950'
                        }`}
                      >
                        {unlocked ? (
                          selected ? (
                            <>
                              <Check className="w-3.5 h-3.5 stroke-[3]" /> ACTIVE
                            </>
                          ) : (
                            'USE'
                          )
                        ) : (
                          <>
                            <Lock className="w-3 h-3" /> {horn.price}{' '}
                            {horn.currency === 'diamonds' ? '💎' : '🪙'}
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* G) LIGHTS (White / Blue / Red - Glows Brightly at Night) */}
          {activeTab === 'lights' && (
            <div className="space-y-2">
              <div className="rounded-xl bg-sky-500/12 border border-sky-400/35 px-3 py-2 text-[11px] font-bold text-sky-200">
                Custom Headlight &amp; Underbody LED Neon Lights glow brightly during Night Rides!
              </div>
              {BIKE_CUSTOM_LIGHTS.map((light) => {
                const key = getCustomOptionKey('light', light.id);
                const unlocked = isCustomOptionUnlocked(bikeCustomState, key, light.price);
                const selected = draft.lightColor === light.id;
                return (
                  <button
                    key={light.id}
                    type="button"
                    onClick={() => {
                      setPreviewNight(true);
                      handleUnlockAndSelect(
                        'light',
                        light.id,
                        light.name,
                        light.price,
                        light.currency,
                        () => setDraft((d) => ({ ...d, lightColor: light.id }))
                      );
                    }}
                    className={`w-full rounded-2xl p-3 border flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                      selected
                        ? 'bg-amber-500/20 border-amber-400'
                        : 'bg-slate-900/85 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-9 h-9 rounded-full border-2 border-white/40 shrink-0"
                        style={{
                          backgroundColor: light.swatchHex,
                          boxShadow: `0 0 18px ${light.swatchHex}`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-black text-white truncate">{light.name}</div>
                        <div className="text-[11px] font-semibold text-slate-400 truncate">
                          {light.subtitle}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-black inline-flex items-center gap-1 ${
                        unlocked
                          ? selected
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-white/10 text-emerald-300'
                          : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {unlocked ? (
                        selected ? (
                          <>
                            <Check className="w-3.5 h-3.5 stroke-[3]" /> ACTIVE
                          </>
                        ) : (
                          'USE'
                        )
                      ) : (
                        <>
                          <Lock className="w-3 h-3" /> {light.price} 🪙
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* BOTTOM SAVE BAR */}
        <div className="shrink-0 px-3.5 py-3 bg-slate-950/95 border-t border-white/10 flex items-center justify-between gap-2.5">
          <div className="text-[11px] font-bold text-slate-300 truncate">
            {lockedItems.length > 0
              ? `Locked preview: ${lockedItems[0]}`
              : `Ready to save on ${bikeCfg.name}`}
          </div>

          <button
            type="button"
            onClick={handleSave}
            className={`px-6 py-2.5 rounded-xl font-black text-sm tracking-wider uppercase inline-flex items-center gap-2 transition active:scale-95 cursor-pointer shrink-0 ${
              lockedItems.length > 0
                ? 'bg-slate-700 text-slate-300 border border-white/15'
                : 'bg-gradient-to-r from-emerald-400 via-emerald-500 to-green-500 hover:from-emerald-300 hover:to-green-400 text-slate-950 border border-emerald-200 shadow-[0_6px_22px_rgba(16,185,129,0.45)]'
            }`}
          >
            <Save className="w-4 h-4 stroke-[2.6]" />
            <span>SAVE</span>
          </button>
        </div>
      </div>
    </div>
  );
};
