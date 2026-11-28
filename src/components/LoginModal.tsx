import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cloud,
  Loader2,
  ShieldCheck,
  Smartphone,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  firebaseConfigured,
  formatFirebaseAuthError,
  signInWithFacebookReal,
  signInWithGoogleReal,
} from '../firebase';
import { COUNTRY_FLAGS, PlayerProfileState } from '../game/cloudSave';
import { loadGuestSaveFromStorage } from '../game/guestStorage';
import { sound } from '../game/sound';

interface LoginModalProps {
  profile: PlayerProfileState;
  allowClose: boolean;
  onFirebaseAuthSuccess: (user: {
    uid: string;
    name: string;
    email: string;
    photoUrl: string;
    provider: 'google' | 'facebook';
  }) => Promise<void>;
  onContinueAsGuest: (name: string, flag: string) => void | Promise<void>;
  onClose: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  profile,
  allowClose,
  onFirebaseAuthSuccess,
  onContinueAsGuest,
  onClose,
}) => {
  const savedGuest = useMemo(() => loadGuestSaveFromStorage(), []);

  const [guestModeOpen, setGuestModeOpen] = useState(false);
  const [guestName, setGuestName] = useState(
    savedGuest?.name || (profile.mode === 'guest' && profile.name ? profile.name : 'Guest Rider')
  );
  const [guestFlag, setGuestFlag] = useState(savedGuest?.flag || profile.flag || '🇵🇰');
  const [loadingProvider, setLoadingProvider] = useState<'google' | 'facebook' | 'guest' | null>(null);
  const [loadingStage, setLoadingStage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    sound.playTap();
    setErrorMessage(null);
    if (!firebaseConfigured) {
      setErrorMessage('Please add your Firebase keys in src/firebase-config.js.');
      return;
    }
    setLoadingProvider('google');
    setLoadingStage('Connecting to Google...');
    try {
      const { user } = await signInWithGoogleReal();
      setLoadingStage('Loading Google Data...');
      const realGoogleName =
        (user.displayName || user.email?.split('@')[0] || 'Karachi Rider').trim().slice(0, 40) ||
        'Karachi Rider';
      await onFirebaseAuthSuccess({
        uid: user.uid,
        name: realGoogleName,
        email: user.email || '',
        photoUrl: user.photoURL || '',
        provider: 'google',
      });
    } catch (err) {
      // NEVER fall back to Guest on Google Login failure — show the real error clearly!
      setErrorMessage(formatFirebaseAuthError(err, 'Google'));
    } finally {
      setLoadingProvider(null);
      setLoadingStage('');
    }
  };

  const handleFacebookLogin = async () => {
    sound.playTap();
    setErrorMessage(null);
    if (!firebaseConfigured) {
      setErrorMessage('Please add your Firebase keys in src/firebase-config.js.');
      return;
    }
    setLoadingProvider('facebook');
    setLoadingStage('Connecting to Facebook...');
    try {
      const { user } = await signInWithFacebookReal();
      setLoadingStage('Loading Your Data...');
      const realName =
        (user.displayName || user.email?.split('@')[0] || 'Karachi Rider').trim().slice(0, 40) ||
        'Karachi Rider';
      await onFirebaseAuthSuccess({
        uid: user.uid,
        name: realName,
        email: user.email || '',
        photoUrl: user.photoURL || '',
        provider: 'facebook',
      });
    } catch (err) {
      setErrorMessage(formatFirebaseAuthError(err, 'Facebook'));
    } finally {
      setLoadingProvider(null);
      setLoadingStage('');
    }
  };

  const handleGuestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    sound.playTap();
    setErrorMessage(null);
    setLoadingProvider('guest');
    setLoadingStage('Loading Your Data...');
    try {
      const cleaned = guestName.trim().slice(0, 40) || 'Guest Rider';
      await onContinueAsGuest(cleaned, guestFlag);
    } finally {
      setLoadingProvider(null);
      setLoadingStage('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={() => {
        if (allowClose && !loadingProvider) {
          sound.playTap();
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#0F172A] via-[#1E293B] to-[#0F172A] border-2 border-amber-400/75 shadow-[0_0_38px_rgba(250,204,21,0.35)] p-5 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-300">
              <Cloud className="w-3.5 h-3.5" />
              <span>Cloud Save &amp; Local Guest Save</span>
            </div>
            <h2
              id="login-modal-title"
              className="font-display font-black text-3xl uppercase tracking-tight text-white leading-none mt-1"
            >
              ACCOUNT LOGIN
            </h2>
          </div>

          {allowClose && (
            <button
              type="button"
              disabled={Boolean(loadingProvider)}
              onClick={() => {
                sound.playTap();
                onClose();
              }}
              aria-label="Close Login"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <p className="text-xs text-slate-300 leading-relaxed mb-4">
          Use <span className="font-black text-amber-300">Google Login</span> for Firebase Cloud Save across devices, or play as <span className="font-black text-sky-300">Guest</span> with automatic Mobile Storage save on this device.
        </p>

        {/* Real Error Banner (never fake fallback!) */}
        {errorMessage && (
          <div className="mb-3 p-2.5 rounded-xl bg-rose-950/90 border border-rose-400/80 text-rose-100 text-xs font-bold flex items-start gap-2 leading-snug">
            <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Loading Your Data Banner while Firestore/Guest loads */}
        {loadingProvider && (
          <div className="mb-3 p-3 rounded-xl bg-emerald-950/85 border border-emerald-400/60 text-emerald-100 text-xs font-extrabold flex items-center justify-center gap-2.5">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-300 shrink-0" />
            <span>{loadingStage || 'Loading Your Data...'}</span>
          </div>
        )}

        {!guestModeOpen ? (
          <div className="space-y-2.5">
            {/* 1. REAL GOOGLE LOGIN BUTTON */}
            <button
              type="button"
              disabled={Boolean(loadingProvider)}
              onClick={handleGoogleLogin}
              className="w-full min-h-[48px] px-4 rounded-2xl bg-white hover:bg-slate-50 text-slate-900 border-2 border-slate-200 shadow-[0_3px_0_#CBD5E1] active:translate-y-[2px] font-black text-sm tracking-wide flex items-center justify-center gap-2.5 cursor-pointer transition-all disabled:opacity-60"
            >
              {loadingProvider === 'google' ? (
                <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
              ) : (
                <span className="w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center font-black text-base text-[#4285F4] shrink-0">
                  G
                </span>
              )}
              <span>
                {!firebaseConfigured
                  ? 'Add Firebase Keys'
                  : loadingProvider === 'google'
                    ? loadingStage || 'Loading Your Data...'
                    : 'LOGIN WITH GOOGLE'}
              </span>
            </button>

            {/* 2. REAL FACEBOOK LOGIN BUTTON */}
            <button
              type="button"
              disabled={Boolean(loadingProvider)}
              onClick={handleFacebookLogin}
              className="w-full min-h-[48px] px-4 rounded-2xl bg-[#1877F2] hover:bg-[#166FE5] text-white border-2 border-blue-300/60 shadow-[0_3px_0_#1D4ED8] active:translate-y-[2px] font-black text-sm tracking-wide flex items-center justify-center gap-2.5 cursor-pointer transition-all disabled:opacity-60"
            >
              {loadingProvider === 'facebook' ? (
                <Loader2 className="w-5 h-5 animate-spin text-white" />
              ) : (
                <span className="w-6 h-6 rounded-full bg-white text-[#1877F2] flex items-center justify-center font-black text-base leading-none shrink-0">
                  f
                </span>
              )}
              <span>
                {!firebaseConfigured
                  ? 'Add Firebase Keys'
                  : loadingProvider === 'facebook'
                    ? loadingStage || 'Loading Your Data...'
                    : 'LOGIN WITH FACEBOOK'}
              </span>
            </button>

            {/* Divider */}
            <div className="flex items-center gap-2 py-1">
              <span className="flex-1 h-px bg-white/15" />
              <span className="text-[10px] font-black uppercase text-slate-400">OR</span>
              <span className="flex-1 h-px bg-white/15" />
            </div>

            {/* 3. GUEST LOGIN SECTION WITH MOBILE STORAGE LOCAL SAVE */}
            <div className="rounded-2xl bg-slate-900/85 border border-sky-400/40 p-2.5 space-y-2">
              <div className="flex items-center justify-center gap-1.5 text-[10.5px] font-extrabold text-sky-300 leading-tight text-center">
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {savedGuest
                    ? `Saved Guest Ready: ${savedGuest.name} (Lv.${savedGuest.playerLevel} · ${savedGuest.rewards.walletCoins.toLocaleString()} Coins)`
                    : 'Guest Progress Saves Automatically on This Device'}
                </span>
              </div>
              <button
                type="button"
                disabled={Boolean(loadingProvider)}
                onClick={() => {
                  sound.playTap();
                  setErrorMessage(null);
                  setGuestModeOpen(true);
                }}
                className="w-full min-h-[42px] px-4 rounded-xl bg-white/12 hover:bg-white/20 text-white border border-white/25 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <UserIcon className="w-4 h-4 text-sky-300" />
                <span>{savedGuest ? 'CONTINUE AS GUEST' : 'PLAY AS GUEST'}</span>
              </button>
            </div>

            <div className="flex items-center justify-center gap-1.5 pt-1 text-[10px] font-semibold text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Google &amp; Guest Profiles Stay Separate &amp; Saved</span>
            </div>
          </div>
        ) : (
          /* Guest Name + Country Flag Picker */
          <form onSubmit={handleGuestSubmit} className="space-y-3">
            <div className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-400/50 text-sky-200 text-[11px] font-extrabold text-center">
              {savedGuest
                ? `📱 Resuming Saved Guest (Lv.${savedGuest.playerLevel} · ${savedGuest.rewards.walletCoins.toLocaleString()} Coins)`
                : '📱 Guest data saves locally on this device (separate from Google)'}
            </div>

            <div>
              <label htmlFor="guest-name-input" className="block text-xs font-extrabold text-slate-200 mb-1">
                Guest Player Name
              </label>
              <input
                id="guest-name-input"
                type="text"
                maxLength={40}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Guest Rider"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-600 focus:border-amber-400 focus:outline-none text-sm font-bold text-white"
              />
            </div>

            <div>
              <span className="block text-xs font-extrabold text-slate-200 mb-1.5">
                Choose Country Flag
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {COUNTRY_FLAGS.map((item) => {
                  const selected = guestFlag === item.flag;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setGuestFlag(item.flag);
                      }}
                      title={item.label}
                      className={`py-1.5 rounded-xl border text-lg flex items-center justify-center cursor-pointer transition-all ${
                        selected
                          ? 'bg-amber-400/25 border-amber-300 shadow-[0_0_10px_rgba(250,204,21,0.5)]'
                          : 'bg-slate-900/70 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {item.flag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={Boolean(loadingProvider)}
                onClick={() => {
                  sound.playTap();
                  setGuestModeOpen(false);
                }}
                className="py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 font-bold text-xs cursor-pointer"
              >
                Go Back
              </button>
              <button
                type="submit"
                disabled={Boolean(loadingProvider)}
                className="py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 hover:brightness-110 text-white font-black text-xs cursor-pointer shadow-sm"
              >
                {savedGuest ? 'Continue as Guest' : 'Start as Guest'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
