import React, { useEffect, useRef, useState } from 'react';
import karachiNightBg from '../assets/images/karachi_night_bg_1795498294343.jpg';
import { drawRearBikeAndRider } from '../game/drawKarachi';

interface LoadingScreenProps {
  onComplete: () => void;
}

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
}

interface GoldenEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

interface SpeedStreak {
  angle: number;
  dist: number;
  speed: number;
  len: number;
  width: number;
  gold: boolean;
}

function getStageText(progress: number): string {
  if (progress >= 100) return "LET'S RIDE KARACHI! 🏍️";
  if (progress >= 75) return 'Your Bike Is Ready...';
  if (progress >= 50) return 'Sea View Breeze Is Rolling In...';
  if (progress >= 25) return 'Setting Up Saddar Traffic...';
  return 'Starting Engine...';
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const loadDuration = 3350; // Fast, crisp 3.35s load + brief 100% hold (~3.7s total)
    const holdAt100Ms = 320;
    const fadeOutMs = 220;

    let rafId = 0;
    let finished = false;
    let exitStarted = false;
    let lastTime = start;

    const smokePuffs: SmokePuff[] = [];
    const embers: GoldenEmber[] = [];
    const streaks: SpeedStreak[] = Array.from({ length: 34 }, (_, idx) => {
      const side = idx % 2 === 0 ? -1 : 1;
      const spread = 0.14 + ((idx * 37) % 100) / 100 * 1.05;
      return {
        angle: Math.PI * 0.5 + side * spread,
        dist: 30 + ((idx * 73) % 240),
        speed: 260 + ((idx * 53) % 340),
        len: 26 + ((idx * 29) % 58),
        width: 1.1 + ((idx * 17) % 18) * 0.1,
        gold: idx % 3 !== 0,
      };
    });

    const twinkleStars = Array.from({ length: 42 }, (_, i) => ({
      rx: ((i * 79 + 13) % 100) / 100,
      ry: ((i * 47 + 7) % 44) / 100,
      size: 0.9 + (i % 3) * 0.7,
      phase: i * 1.17,
      gold: i % 2 === 0,
    }));

    const tick = (now: number) => {
      const elapsed = now - start;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Smooth eased progress (quick engine kick -> steady cruise -> crisp finish at 100%)
      const rawT = Math.min(1, elapsed / loadDuration);
      const easedT = rawT < 0.85 ? rawT * 1.04 : 0.884 + ((rawT - 0.85) / 0.15) * 0.116;
      const pct = Math.min(100, Math.round(easedT * 100));
      setProgress(pct);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const rect = canvas.getBoundingClientRect();
          const w = Math.max(320, Math.round(rect.width));
          const h = Math.max(480, Math.round(rect.height));
          const dpr = Math.min(window.devicePixelRatio || 1, 2);

          if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
          }

          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);

          const t = elapsed / 1000;
          const cx = w * 0.5;
          const isCompactH = h < 660;
          const bikeGroundY = h * (isCompactH ? 0.695 : 0.68);
          const bikeScale = Math.min(
            isCompactH ? 1.52 : 1.88,
            Math.max(1.24, Math.min(w / 225, h / 415))
          );

          // 1. Subtle golden stars & distant golden atmospheric dust in upper sky
          for (const st of twinkleStars) {
            const pulse = 0.28 + 0.72 * Math.abs(Math.sin(t * 2.1 + st.phase));
            ctx.fillStyle = st.gold
              ? `rgba(254, 240, 138, ${0.58 * pulse})`
              : `rgba(255, 255, 255, ${0.42 * pulse})`;
            ctx.beginPath();
            ctx.arc(st.rx * w, st.ry * h, st.size, 0, Math.PI * 2);
            ctx.fill();
          }

          // 2. Soft golden horizon mist / glow behind distant Mazar-e-Quaid & skyline
          const horizonY = h * 0.39;
          const mistGrad = ctx.createRadialGradient(
            cx,
            horizonY,
            10,
            cx,
            horizonY,
            Math.max(w * 0.62, 260)
          );
          mistGrad.addColorStop(0, 'rgba(250, 204, 21, 0.24)');
          mistGrad.addColorStop(0.42, 'rgba(217, 119, 6, 0.11)');
          mistGrad.addColorStop(1, 'rgba(5, 7, 13, 0)');
          ctx.fillStyle = mistGrad;
          ctx.fillRect(0, horizonY - 220, w, 420);

          // 3. Gleaming dark night road sheen & moving golden reflection dashes
          const roadSheen = ctx.createLinearGradient(0, h * 0.44, 0, h);
          roadSheen.addColorStop(0, 'rgba(250, 204, 21, 0)');
          roadSheen.addColorStop(0.45, 'rgba(250, 204, 21, 0.08)');
          roadSheen.addColorStop(0.75, 'rgba(245, 158, 11, 0.14)');
          roadSheen.addColorStop(1, 'rgba(5, 7, 13, 0.55)');
          ctx.fillStyle = roadSheen;
          ctx.beginPath();
          ctx.moveTo(cx - w * 0.07, h * 0.43);
          ctx.lineTo(cx + w * 0.07, h * 0.43);
          ctx.lineTo(cx + w * 0.52, h);
          ctx.lineTo(cx - w * 0.52, h);
          ctx.closePath();
          ctx.fill();

          // Dynamic perspective speed lines radiating behind the ready-to-launch bike
          const originX = cx;
          const originY = bikeGroundY - 58 * bikeScale;
          ctx.save();
          ctx.lineCap = 'round';
          for (const s of streaks) {
            s.dist += s.speed * dt;
            const maxR = Math.hypot(w * 0.72, h * 0.58);
            if (s.dist > maxR) {
              s.dist = 24 + Math.random() * 42;
            }
            const x1 = originX + Math.cos(s.angle) * s.dist;
            const y1 = originY + Math.sin(s.angle) * s.dist * 0.82;
            const x2 = originX + Math.cos(s.angle) * (s.dist + s.len);
            const y2 = originY + Math.sin(s.angle) * (s.dist + s.len) * 0.82;

            const fade = Math.min(1, s.dist / 120) * (1 - s.dist / maxR);
            if (fade > 0.02) {
              const grad = ctx.createLinearGradient(x1, y1, x2, y2);
              if (s.gold) {
                grad.addColorStop(0, 'rgba(254, 240, 138, 0)');
                grad.addColorStop(0.55, `rgba(250, 204, 21, ${0.52 * fade})`);
                grad.addColorStop(1, `rgba(245, 158, 11, ${0.08 * fade})`);
              } else {
                grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
                grad.addColorStop(0.55, `rgba(255, 255, 255, ${0.38 * fade})`);
                grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
              }
              ctx.strokeStyle = grad;
              ctx.lineWidth = s.width;
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.stroke();
            }
          }
          ctx.restore();

          // 4. Exhaust smoke puffs billowing backward from twin golden exhausts
          if (Math.random() < 0.78) {
            for (const side of [-1, 1]) {
              smokePuffs.push({
                x: cx + side * 22 * bikeScale + (Math.random() - 0.5) * 6,
                y: bikeGroundY - 12 * bikeScale + (Math.random() - 0.5) * 4,
                vx: side * (22 + Math.random() * 26) + (Math.random() - 0.5) * 14,
                vy: 18 + Math.random() * 28,
                radius: (5 + Math.random() * 5) * bikeScale,
                alpha: 0.3 + Math.random() * 0.16,
                life: 0,
                maxLife: 0.65 + Math.random() * 0.45,
              });
            }
          }

          for (let i = smokePuffs.length - 1; i >= 0; i--) {
            const p = smokePuffs[i];
            p.life += dt;
            if (p.life >= p.maxLife) {
              smokePuffs.splice(i, 1);
              continue;
            }
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.radius += 22 * dt;
            const k = 1 - p.life / p.maxLife;
            const sg = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.radius);
            sg.addColorStop(0, `rgba(254, 243, 199, ${p.alpha * k * 0.55})`);
            sg.addColorStop(0.5, `rgba(148, 163, 184, ${p.alpha * k * 0.42})`);
            sg.addColorStop(1, 'rgba(15, 23, 42, 0)');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
          }

          // 5. Golden ground shadow + Golden fire aura beneath the Hero Bike
          const firePulse = 0.88 + Math.sin(t * 14) * 0.12;
          const underGlow = ctx.createRadialGradient(
            cx,
            bikeGroundY + 4 * bikeScale,
            6,
            cx,
            bikeGroundY + 4 * bikeScale,
            78 * bikeScale * firePulse
          );
          underGlow.addColorStop(0, 'rgba(254, 240, 138, 0.82)');
          underGlow.addColorStop(0.32, 'rgba(250, 204, 21, 0.48)');
          underGlow.addColorStop(0.65, 'rgba(234, 88, 12, 0.22)');
          underGlow.addColorStop(1, 'rgba(234, 88, 12, 0)');
          ctx.fillStyle = underGlow;
          ctx.beginPath();
          ctx.ellipse(
            cx,
            bikeGroundY + 4 * bikeScale,
            78 * bikeScale * firePulse,
            21 * bikeScale * firePulse,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();

          // Subtle flickering golden flame tongues licking out from under the tire/silencers
          ctx.save();
          for (let f = -4; f <= 4; f++) {
            const fx = cx + f * 11 * bikeScale;
            const flameH =
              (16 + Math.abs(Math.sin(t * 19 + f * 1.3)) * 18) *
              bikeScale *
              (1 - Math.abs(f) * 0.14);
            const sway = Math.sin(t * 24 + f * 2.1) * 4 * bikeScale;
            const fg = ctx.createLinearGradient(fx, bikeGroundY + 5 * bikeScale, fx + sway, bikeGroundY - flameH);
            fg.addColorStop(0, 'rgba(254, 249, 195, 0.85)');
            fg.addColorStop(0.45, 'rgba(250, 204, 21, 0.56)');
            fg.addColorStop(0.8, 'rgba(249, 115, 22, 0.28)');
            fg.addColorStop(1, 'rgba(220, 38, 38, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.moveTo(fx - 7 * bikeScale, bikeGroundY + 4 * bikeScale);
            ctx.quadraticCurveTo(fx + sway * 0.5, bikeGroundY - flameH * 0.55, fx + sway, bikeGroundY - flameH);
            ctx.quadraticCurveTo(fx + 5 * bikeScale, bikeGroundY - flameH * 0.4, fx + 7 * bikeScale, bikeGroundY + 4 * bikeScale);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          // 6. HERO BIKE: GOLDEN AURA + Golden Helmet + "HARIS 70CC" + Golden Plate "LEA-123"
          const revVibration = Math.sin(t * 36) * 0.9;
          const subtleLean = Math.sin(t * 2.2) * 0.032;
          drawRearBikeAndRider(
            ctx,
            cx,
            bikeGroundY + revVibration,
            bikeScale,
            {
              jumpHeight: 0,
              leanAngle: subtleLean,
              duckAmount: 0.12,
              wheelSpin: t * 24,
              engineTime: t,
              pitchLift: 0.05,
            },
            'golden-aura',
            true,
            'golden-king',
            {
              helmet: 'golden-helmet',
              jacket: 'king-jacket',
              characterSkin: 'default',
              trail: 'fire-trail',
              dragonSkin: true,
            },
            'HARIS',
            'LEA-123',
            {
              goldenPlate: true,
              jacketSubLabel: '70CC',
            }
          );

          // 7. Rising golden fire embers floating up in front of the golden aura
          if (Math.random() < 0.72) {
            embers.push({
              x: cx + (Math.random() - 0.5) * 96 * bikeScale,
              y: bikeGroundY + (Math.random() - 0.5) * 14 * bikeScale,
              vx: (Math.random() - 0.5) * 32,
              vy: -(44 + Math.random() * 68),
              size: 1.4 + Math.random() * 2.4,
              life: 0,
              maxLife: 0.75 + Math.random() * 0.85,
            });
          }

          for (let i = embers.length - 1; i >= 0; i--) {
            const em = embers[i];
            em.life += dt;
            if (em.life >= em.maxLife) {
              embers.splice(i, 1);
              continue;
            }
            em.x += em.vx * dt + Math.sin(t * 9 + i) * 12 * dt;
            em.y += em.vy * dt;
            const k = 1 - em.life / em.maxLife;
            ctx.fillStyle = `rgba(254, 240, 138, ${0.9 * k})`;
            ctx.shadowColor = 'rgba(250, 204, 21, 0.9)';
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(em.x, em.y, em.size * k, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
          }
        }
      }

      if (elapsed >= loadDuration + holdAt100Ms && !exitStarted) {
        exitStarted = true;
        setIsExiting(true);
      }

      if (elapsed >= loadDuration + holdAt100Ms + fadeOutMs) {
        if (!finished) {
          finished = true;
          onComplete();
        }
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete]);

  const stageText = getStageText(progress);

  return (
    <div
      className={`fixed inset-0 z-50 h-[100dvh] w-full overflow-hidden bg-[#05070D] select-none transition-opacity duration-200 ${
        isExiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Full-Screen Night Karachi Background (Mazar-e-Quaid + Sea View + Lit Buildings + Road) */}
      <img
        src={karachiNightBg}
        alt="Night Karachi Skyline and Sea View Road"
        className="absolute inset-0 h-full w-full object-cover object-center scale-[1.03] brightness-[0.82] contrast-[1.12] saturate-[1.18]"
      />

      {/* Premium Dark Black + Golden Atmospheric Fog & Vignette Layers */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 42% at 50% 10%, rgba(250, 204, 21, 0.22) 0%, rgba(180, 83, 9, 0.12) 38%, rgba(5, 7, 13, 0.72) 82%), linear-gradient(180deg, rgba(4, 6, 12, 0.72) 0%, rgba(6, 9, 18, 0.24) 36%, rgba(6, 9, 18, 0.28) 64%, rgba(3, 5, 10, 0.92) 100%)',
        }}
      />

      {/* Subtle Golden Horizon Mist Band */}
      <div
        className="pointer-events-none absolute inset-x-0 top-[26%] h-[24%] opacity-75"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% 50%, rgba(251, 191, 36, 0.24) 0%, rgba(217, 119, 6, 0.08) 52%, transparent 100%)',
        }}
      />

      {/* Full-Viewport 60fps Live Canvas: Speed Lines, Golden Aura Fire, Exhaust Smoke & Hero Bike */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full block"
        aria-label="Golden Aura Hero Bike Loading"
      />

      {/* Foreground HUD Layer: Top Logo, Bottom Loading Bar, Bottom Credits & Tip */}
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-between px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(0.85rem,env(safe-area-inset-bottom))]">
        {/* TOP CENTER: Glowing Floating 3D Logo */}
        <header className="mt-1 sm:mt-3 flex flex-col items-center text-center animate-splash-float">
          <h1 className="font-display font-black uppercase tracking-tight leading-[0.84]">
            <span className="block text-[clamp(3rem,12.5vw,5.4rem)] splash-logo-karachi tracking-[0.04em]">
              KARACHI
            </span>
            <span className="block text-[clamp(2.15rem,8.6vw,3.9rem)] splash-logo-runner tracking-[0.08em] -mt-0.5">
              BIKE RUNNER
            </span>
          </h1>

          {/* Gleaming Golden Line Directly Under BIKE RUNNER */}
          <div className="mt-1.5 h-[3px] w-[min(74vw,300px)] rounded-full bg-gradient-to-r from-transparent via-[#FACC15] to-transparent shadow-[0_0_16px_rgba(250,204,21,0.95)]" />

          {/* Season 1 Crown Tagline */}
          <p className="mt-2 text-[clamp(0.72rem,2.9vw,0.95rem)] font-black uppercase tracking-[0.16em] text-[#FEF08A] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
            👑 SEASON 1 - KING OF KARACHI 👑
          </p>
        </header>

        {/* CENTER SPACER (Leaves unobstructed showcase for GOLDEN AURA Bike + Rider) */}
        <div className="flex-1" />

        {/* BOTTOM SECTION: 70% Width Golden Progress Bar + Dynamic Stage Text + Footer */}
        <div className="w-full flex flex-col items-center gap-3">
          {/* Loading Bar Block */}
          <div className="w-full flex flex-col items-center">
            <p className="mb-1.5 text-xs sm:text-sm font-extrabold uppercase tracking-[0.14em] text-[#FEF3C7]/95 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              Karachi Bike Runner Loading...
            </p>

            {/* 70% Screen Width Bar + Large Golden Percentage Right Beside It */}
            <div className="w-[70%] min-w-[240px] max-w-[680px] flex items-center gap-3">
              <div className="relative flex-1 h-3.5 sm:h-4 rounded-full bg-black/75 border border-amber-400/55 p-[2px] shadow-[0_0_20px_rgba(245,158,11,0.28),inset_0_2px_6px_rgba(0,0,0,0.9)] overflow-hidden">
                {/* Golden Metallic Fill */}
                <div
                  className="relative h-full rounded-full bg-gradient-to-r from-[#B45309] via-[#FACC15] to-[#FEF08A] shadow-[0_0_14px_rgba(250,204,21,0.9)] transition-[width] duration-75 overflow-hidden"
                  style={{ width: `${progress}%` }}
                >
                  {/* Animated Golden Light Shimmer Inside Bar */}
                  <div className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/85 to-transparent animate-splash-shimmer" />
                </div>

                {/* Leading Edge Bright Spark */}
                {progress > 2 && progress < 100 && (
                  <div
                    className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-4 w-4 rounded-full bg-[#FEF9C3] blur-[3px] opacity-90"
                    style={{ left: `${progress}%` }}
                  />
                )}
              </div>

              {/* Large Golden Percentage */}
              <span className="font-display text-2xl sm:text-3xl font-black tabular-nums leading-none bg-gradient-to-b from-[#FEF9C3] via-[#FACC15] to-[#D97706] bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(250,204,21,0.55)] min-w-[3.4ch] text-right">
                {progress}%
              </span>
            </div>

            {/* Dynamic Loading Stage Copy */}
            <p
              className={`mt-2 text-xs sm:text-sm font-black tracking-wide text-center drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] transition-colors duration-200 ${
                progress >= 100 ? 'text-[#FEF08A] scale-[1.04]' : 'text-amber-200/90'
              }`}
            >
              {stageText}
            </p>
          </div>

          {/* Bottom Corner Footer: Version / Credit Left + Gameplay Tip Right */}
          <footer className="w-full max-w-5xl flex flex-col sm:flex-row items-center justify-between gap-1 pt-1.5 border-t border-amber-400/15 text-[10px] sm:text-xs font-bold tracking-wide text-amber-100/75">
            <span className="drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] text-center sm:text-left">
              v1.0 - Made in Karachi 🇵🇰 - HARIS GAMING
            </span>
            <span className="text-amber-300/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] text-center sm:text-right">
              Tip: Near Misses give you Double Coins!
            </span>
          </footer>
        </div>
      </div>
    </div>
  );
};
