import React, { useState } from 'react';
import { Crown, Gem, Gift, Play, Sparkles, X, Zap } from 'lucide-react';
import { DIAMOND_SHOP_PACKS, DiamondShopPack } from '../game/diamondShop';
import {
  PREMIUM_PASS_DIAMOND_COST,
  PREMIUM_PLUS_25_DIAMOND_COST,
} from '../game/battlePass';
import {
  GooglePlayProductId,
  ROYAL_PASS_GOOGLE_PLAY_PRODUCT_IDS,
  purchaseGooglePlayProduct,
} from '../game/googlePlayBilling';
import { sound } from '../game/sound';

interface DiamondShopModalProps {
  rareDiamonds: number;
  playerUidCode: string;
  playerAuthUid?: string;
  isPremiumPassActive: boolean;
  diamondToast: string | null;
  onWatchVideoForDiamond: () => void;
  onGooglePlayDiamondsPurchased: (pack: DiamondShopPack) => Promise<void>;
  onGooglePlayRoyalPassPurchased: (with25Levels: boolean) => Promise<void>;
  onOpenBattlePass: () => void;
  onTriggerConfetti: () => void;
  onClose: () => void;
}

export const DiamondShopModal: React.FC<DiamondShopModalProps> = ({
  rareDiamonds,
  playerUidCode,
  playerAuthUid,
  isPremiumPassActive,
  diamondToast,
  onWatchVideoForDiamond,
  onGooglePlayDiamondsPurchased,
  onGooglePlayRoyalPassPurchased,
  onOpenBattlePass,
  onTriggerConfetti,
  onClose,
}) => {
  const [selectedPackId, setSelectedPackId] = useState<DiamondShopPack['id'] | null>(null);
  const [purchasingProductId, setPurchasingProductId] = useState<GooglePlayProductId | null>(null);
  const [shopNotice, setShopNotice] = useState<{ text: string; isError?: boolean } | null>(null);

  const handleSelectPack = async (pack: DiamondShopPack) => {
    if (purchasingProductId !== null) return;
    sound.playTap();
    setSelectedPackId(pack.id);
    setShopNotice(null);
    setPurchasingProductId(pack.googlePlayProductId);

    try {
      const result = await purchaseGooglePlayProduct(pack.googlePlayProductId, playerAuthUid);
      if (!result.ok) {
        sound.playDuck();
        setShopNotice({ text: 'Payment Failed', isError: true });
        return;
      }

      await onGooglePlayDiamondsPurchased(pack);
      sound.playRewardCelebration();
      onTriggerConfetti();
      setShopNotice({
        text: `+${pack.totalDiamonds.toLocaleString()} 💎 Added to Your Account!`,
      });
    } catch {
      sound.playDuck();
      setShopNotice({ text: 'Payment Failed', isError: true });
    } finally {
      setPurchasingProductId(null);
    }
  };

  const handleBuyRoyalPass = async (with25Levels: boolean) => {
    if (purchasingProductId !== null) return;
    if (isPremiumPassActive) {
      sound.playTap();
      setShopNotice({ text: 'Royal Pass Premium is already active!' });
      return;
    }

    const productId = with25Levels
      ? ROYAL_PASS_GOOGLE_PLAY_PRODUCT_IDS.royalPassPlus
      : ROYAL_PASS_GOOGLE_PLAY_PRODUCT_IDS.royalPass;

    sound.playTap();
    setShopNotice(null);
    setPurchasingProductId(productId);

    try {
      const result = await purchaseGooglePlayProduct(productId, playerAuthUid);
      if (!result.ok) {
        sound.playDuck();
        setShopNotice({ text: 'Payment Failed', isError: true });
        return;
      }

      await onGooglePlayRoyalPassPurchased(with25Levels);
      sound.playRewardCelebration();
      onTriggerConfetti();
      setShopNotice({
        text: with25Levels
          ? '👑 ROYAL PASS + 25 LEVELS UNLOCKED!'
          : '👑 ROYAL PASS PREMIUM UNLOCKED!',
      });
    } catch {
      sound.playDuck();
      setShopNotice({ text: 'Payment Failed', isError: true });
    } finally {
      setPurchasingProductId(null);
    }
  };

  const activeToast = shopNotice?.text || diamondToast;
  const activeToastIsError = Boolean(shopNotice?.isError);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/86 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="diamond-shop-title"
    >
      <div
        className="w-full max-w-lg max-h-[92dvh] rounded-3xl bg-gradient-to-b from-[#0B1730] via-[#0F152B] to-[#070B16] border-2 border-cyan-400/75 shadow-[0_0_50px_rgba(34,211,238,0.38)] overflow-hidden text-white flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-5 py-3.5 bg-gradient-to-r from-sky-500/25 via-indigo-500/25 to-amber-500/20 border-b border-cyan-400/35 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-black text-[10px] uppercase tracking-wider mb-1">
              <Gift className="w-3 h-3" />
              GIFT BONUS PACKS
            </div>
            <h2
              id="diamond-shop-title"
              className="font-display font-black text-2xl sm:text-3xl uppercase text-cyan-200 leading-none tracking-wide flex items-center gap-2"
            >
              <Gem className="w-6 h-6 text-cyan-300 shrink-0" />
              <span>DIAMOND SHOP</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onClose();
            }}
            aria-label="Close Diamond Shop"
            className="w-9 h-9 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-cyan-400/40 flex items-center justify-center text-cyan-200 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 space-y-3">
          {/* Current Diamond Balance Banner */}
          <div className="p-3 rounded-2xl bg-slate-950/85 border border-cyan-400/45 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-black uppercase tracking-wider text-cyan-300">
                Your Diamond Balance
              </div>
              <div className="text-[11px] font-mono font-bold text-slate-300 truncate mt-0.5">
                UID: {playerUidCode}
              </div>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 border border-cyan-200 font-black text-lg tabular-nums shrink-0">
              <Gem className="w-5 h-5 text-cyan-200" />
              <span>{rareDiamonds.toLocaleString()}</span>
            </div>
          </div>

          {/* AD #2: Rewarded Video Ad Button directly below Diamond Balance */}
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onWatchVideoForDiamond();
            }}
            className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-500 to-indigo-500 hover:brightness-110 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider border-2 border-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.4)] active:scale-[0.98] transition cursor-pointer flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-slate-950 stroke-slate-950 shrink-0" />
            <span>WATCH VIDEO - GET 1 DIAMOND</span>
          </button>

          {activeToast && (
            <div
              className={`p-2.5 rounded-xl text-xs font-black text-center leading-snug ${
                activeToastIsError
                  ? 'bg-red-500/20 border border-red-400/70 text-red-200'
                  : 'bg-amber-500/20 border border-amber-400/60 text-amber-200'
              }`}
            >
              {activeToast}
            </div>
          )}

          {/* 6 GIFT-STYLE DIAMOND PACKS WITH PRICE IN RUPEES */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Diamond Packs
              </span>
              <span className="text-[10px] font-bold text-slate-400">Price in Rupees</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {DIAMOND_SHOP_PACKS.map((pack) => {
                const isSelected = selectedPackId === pack.id;
                const hasGift = pack.giftDiamonds > 0;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    disabled={purchasingProductId !== null}
                    onClick={() => void handleSelectPack(pack)}
                    className={`relative text-left rounded-2xl p-3 pt-4 transition-all cursor-pointer active:scale-[0.97] overflow-hidden flex flex-col justify-between ${
                      isSelected
                        ? 'bg-gradient-to-b from-cyan-900/90 via-indigo-950/95 to-slate-950 border-2 border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.48)]'
                        : pack.featured
                          ? 'bg-gradient-to-b from-amber-900/55 via-indigo-950/90 to-slate-950 border-2 border-amber-400/80 hover:border-amber-300 shadow-[0_0_18px_rgba(245,158,11,0.28)]'
                          : 'bg-gradient-to-b from-sky-950/85 via-slate-900/95 to-slate-950 border border-cyan-400/45 hover:border-cyan-300'
                    }`}
                  >
                    {/* Top Gift Ribbon */}
                    <div
                      className={`absolute top-0 left-0 right-0 px-2 py-0.5 text-center text-[9.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1 ${
                        pack.featured
                          ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950'
                          : hasGift
                            ? 'bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 text-white'
                            : 'bg-sky-500/35 text-cyan-200 border-b border-cyan-400/30'
                      }`}
                    >
                      <Gift className="w-3 h-3 shrink-0" />
                      <span className="truncate">{pack.ribbonLabel}</span>
                    </div>

                    {/* Pack Center Gift Box + Diamond Count */}
                    <div className="mt-3 flex flex-col items-center text-center">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-1.5 border shadow-inner ${
                          pack.featured
                            ? 'bg-gradient-to-br from-amber-400/30 to-cyan-500/30 border-amber-300/80'
                            : hasGift
                              ? 'bg-gradient-to-br from-pink-500/25 to-cyan-500/25 border-cyan-300/60'
                              : 'bg-sky-500/20 border-cyan-400/50'
                        }`}
                      >
                        <div className="relative flex items-center justify-center">
                          <Gem className="w-7 h-7 text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
                          {hasGift && (
                            <Gift className="w-4 h-4 text-amber-300 absolute -bottom-1 -right-2 drop-shadow" />
                          )}
                        </div>
                      </div>

                      <div className="font-display font-black text-xl sm:text-2xl text-white leading-none tabular-nums">
                        {pack.totalDiamonds.toLocaleString()} 💎
                      </div>

                      {hasGift ? (
                        <div className="mt-1 space-y-0.5">
                          <div className="text-[10.5px] font-extrabold text-amber-300 leading-tight">
                            {pack.baseDiamonds.toLocaleString()} + {pack.giftDiamonds.toLocaleString()}{' '}
                            Gift Diamond
                          </div>
                          <div className="text-[9.5px] font-bold text-cyan-200/85">
                            = {pack.totalDiamonds.toLocaleString()} Total Diamond
                          </div>
                        </div>
                      ) : (
                        <div className="mt-1 text-[10.5px] font-extrabold text-cyan-200">
                          {pack.baseDiamonds.toLocaleString()} Diamond
                        </div>
                      )}
                    </div>

                    {/* Price Bar in Rupees */}
                    <div
                      className={`mt-2.5 w-full py-1.5 px-2 rounded-xl text-center font-black text-xs sm:text-sm tracking-wide ${
                        isSelected
                          ? 'bg-gradient-to-r from-emerald-400 to-green-500 text-slate-950'
                          : pack.featured
                            ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950'
                            : 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white border border-cyan-300/60'
                      }`}
                    >
                      {pack.priceRs.toLocaleString()} Rs
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ROYAL PASS SECTION */}
          <div className="pt-1 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-yellow-300 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                Royal Pass
              </span>
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  onOpenBattlePass();
                }}
                className="text-[10.5px] font-black text-cyan-300 hover:text-amber-300 cursor-pointer transition-colors"
              >
                View All Rewards →
              </button>
            </div>

            {/* Royal Pass Premium */}
            <div className="p-3 rounded-2xl bg-slate-900/90 border border-amber-400/50 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-yellow-400 fill-yellow-400 shrink-0" />
                  <span className="font-black text-xs sm:text-sm text-yellow-300 uppercase">
                    Royal Pass Premium
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Unlock Season Royal Pass for{' '}
                  <strong className="text-cyan-300">{PREMIUM_PASS_DIAMOND_COST} 💎</strong>
                </p>
              </div>
              <button
                type="button"
                disabled={isPremiumPassActive || purchasingProductId !== null}
                onClick={() => void handleBuyRoyalPass(false)}
                className={`shrink-0 px-3 py-2 rounded-xl font-black text-xs cursor-pointer transition ${
                  isPremiumPassActive
                    ? 'bg-emerald-600/40 text-emerald-200 border border-emerald-400/40 cursor-default'
                    : 'bg-gradient-to-r from-sky-500 to-indigo-600 hover:brightness-110 text-white border border-cyan-300'
                }`}
              >
                {isPremiumPassActive ? 'ACTIVE' : `${PREMIUM_PASS_DIAMOND_COST} 💎`}
              </button>
            </div>

            {/* Royal Pass + 25 Levels */}
            <div className="p-3 rounded-2xl bg-slate-900/90 border border-yellow-400/60 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
                  <span className="font-black text-xs sm:text-sm text-amber-300 uppercase">
                    Royal Pass + 25 Levels
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  <strong className="text-cyan-300">{PREMIUM_PLUS_25_DIAMOND_COST} 💎</strong> — Instant
                  boost to RP 25!
                </p>
              </div>
              <button
                type="button"
                disabled={isPremiumPassActive || purchasingProductId !== null}
                onClick={() => void handleBuyRoyalPass(true)}
                className={`shrink-0 px-3 py-2 rounded-xl font-black text-xs cursor-pointer transition ${
                  isPremiumPassActive
                    ? 'bg-emerald-600/40 text-emerald-200 border border-emerald-400/40 cursor-default'
                    : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white border border-cyan-200'
                }`}
              >
                {isPremiumPassActive ? 'ACTIVE' : `${PREMIUM_PLUS_25_DIAMOND_COST} 💎`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
