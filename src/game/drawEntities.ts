// Karachi traffic vehicles (Rickshaw, Car, Bus, Truck, Chingchi), Golden Coins, Petrol Bottles, Police Car & Shortcut Gate

export type VehicleType = 'rickshaw' | 'car' | 'bus' | 'truck' | 'chingchi';

export type LaneIndex = 0 | 1 | 2 | 3;

export interface TrafficVehicle {
  id: number;
  type: VehicleType;
  lane: LaneIndex;
  z: number;
  speedFactor: number;
  accentColor: string;
  knockedDir?: -1 | 1;
  knockedOffset?: number;
  knockedSpin?: number;
  nearMissed?: boolean;
  // Step 10 Horn sideways dodge (moves aside for 1 second when player honks!)
  hornDodgeTimer?: number;
  hornDodgeDir?: -1 | 1;
  hornDodgeOffset?: number;
  honked?: boolean;
}

export interface BiryaniBagEntity {
  id: number;
  lane: LaneIndex;
  z: number;
  dodged?: boolean;
  hit?: boolean;
}

export interface ChaiWalaEntity {
  id: number;
  lane: LaneIndex;
  z: number;
  collected: boolean;
}

export interface CoinEntity {
  id: number;
  lane: number;
  z: number;
  collected: boolean;
  magnetized?: boolean;
}

export type PowerUpType = 'shield' | 'magnet' | 'doubleCoin' | 'nitro';

export interface PowerUpEntity {
  id: number;
  type: PowerUpType;
  lane: LaneIndex;
  z: number;
  collected: boolean;
}

export interface PetrolEntity {
  id: number;
  lane: LaneIndex;
  z: number;
  collected: boolean;
}

export interface ShortcutEntity {
  id: number;
  lane: LaneIndex;
  z: number;
  triggered: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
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

function drawGlowLight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  coreR: number,
  haloR: number,
  coreColor: string,
  midColor: string,
  outerColor: string
) {
  const g = ctx.createRadialGradient(x, y, coreR * 0.2, x, y, haloR);
  g.addColorStop(0, coreColor);
  g.addColorStop(0.45, midColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, haloR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = coreColor;
  ctx.beginPath();
  ctx.arc(x, y, coreR, 0, Math.PI * 2);
  ctx.fill();
}

export function drawTrafficVehicle(
  ctx: CanvasRenderingContext2D,
  v: TrafficVehicle,
  x: number,
  groundY: number,
  scale: number,
  time: number,
  isNight = false
) {
  if (scale < 0.045) return;

  // Smooth horizon emergence so distant traffic approaches realistically without popping in
  const distAlpha = v.z > 30 ? Math.max(0.08, (36 - v.z) / 6) : 1;

  ctx.save();
  ctx.globalAlpha = distAlpha;
  ctx.translate(x, groundY);
  if (v.knockedSpin) {
    ctx.rotate(v.knockedSpin);
  }
  const wobble = Math.sin(time * 24 + v.id) * 0.65 * scale;
  ctx.scale(scale, scale);

  // Realistic headlight light pool cast onto dark asphalt ahead
  const beamAlpha = isNight ? 0.52 : 0.16;
  const beamGrad = ctx.createRadialGradient(0, -6, 6, 0, 26, 86);
  beamGrad.addColorStop(0, `rgba(254, 249, 195, ${beamAlpha})`);
  beamGrad.addColorStop(0.55, `rgba(254, 240, 138, ${beamAlpha * 0.42})`);
  beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.ellipse(0, 20, 62, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle red rear/side brake-light ambient spill on road
  const redSpill = ctx.createRadialGradient(0, -2, 8, 0, 4, 62);
  redSpill.addColorStop(0, isNight ? 'rgba(239, 68, 68, 0.34)' : 'rgba(239, 68, 68, 0.12)');
  redSpill.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = redSpill;
  ctx.beginPath();
  ctx.ellipse(0, 3, 60, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft multi-layer realistic ground contact shadow
  const shadowW =
    v.type === 'bus' || v.type === 'truck' ? 62 : v.type === 'car' ? 52 : 42;
  const shGrad = ctx.createRadialGradient(0, 3, 6, 0, 3, shadowW);
  shGrad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
  shGrad.addColorStop(0.65, 'rgba(2, 6, 23, 0.34)');
  shGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(0, 3, shadowW, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, wobble);

  switch (v.type) {
    case 'rickshaw':
      drawRickshaw(ctx, isNight);
      break;
    case 'chingchi':
      drawChingchi(ctx, v.accentColor, isNight);
      break;
    case 'car':
      drawCar(ctx, v.accentColor, isNight);
      break;
    case 'bus':
      drawKarachiBus(ctx, v.accentColor, isNight);
      break;
    case 'truck':
      drawPakistaniTruck(ctx, v.accentColor, isNight);
      break;
  }

  ctx.restore();
}

function drawRickshaw(ctx: CanvasRenderingContext2D, isNight: boolean) {
  // Real rubber rear tires
  ctx.fillStyle = '#090D14';
  drawRoundedRect(ctx, -35, -23, 11, 23, 4);
  ctx.fill();
  drawRoundedRect(ctx, 24, -23, 11, 23, 4);
  ctx.fill();

  // Soft vinyl canopy roof (3D shaded)
  const roofGrad = ctx.createLinearGradient(-30, -98, 30, -56);
  roofGrad.addColorStop(0, '#0F172A');
  roofGrad.addColorStop(0.45, '#334155');
  roofGrad.addColorStop(1, '#090D14');
  ctx.fillStyle = roofGrad;
  ctx.beginPath();
  ctx.moveTo(-30, -56);
  ctx.quadraticCurveTo(-29, -96, 0, -98);
  ctx.quadraticCurveTo(29, -96, 30, -56);
  ctx.closePath();
  ctx.fill();

  // Glossy Karachi Yellow upper frame
  const yGrad = ctx.createLinearGradient(-31, -82, 31, -48);
  yGrad.addColorStop(0, '#CA8A04');
  yGrad.addColorStop(0.35, '#FDE047');
  yGrad.addColorStop(0.7, '#EAB308');
  yGrad.addColorStop(1, '#854D0E');
  ctx.fillStyle = yGrad;
  drawRoundedRect(ctx, -31, -83, 62, 35, 10);
  ctx.fill();

  // Realistic dark tinted windshield glass with diagonal reflection
  const glassGrad = ctx.createLinearGradient(-24, -78, 24, -53);
  glassGrad.addColorStop(0, isNight ? '#0F172A' : '#1E3A5F');
  glassGrad.addColorStop(0.55, isNight ? '#1E293B' : '#38BDF8');
  glassGrad.addColorStop(1, '#0B1324');
  ctx.fillStyle = glassGrad;
  drawRoundedRect(ctx, -24, -78, 48, 25, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.beginPath();
  ctx.moveTo(-18, -76);
  ctx.lineTo(-4, -76);
  ctx.lineTo(-14, -55);
  ctx.lineTo(-22, -55);
  ctx.closePath();
  ctx.fill();

  // Metallic Karachi Green lower body
  const gGrad = ctx.createLinearGradient(-33, -50, 33, -16);
  gGrad.addColorStop(0, '#0B3D24');
  gGrad.addColorStop(0.4, '#16A34A');
  gGrad.addColorStop(0.75, '#15803D');
  gGrad.addColorStop(1, '#052E16');
  ctx.fillStyle = gGrad;
  drawRoundedRect(ctx, -33, -50, 66, 34, 9);
  ctx.fill();

  // Classic yellow & red Karachi trim stripes
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-31, -45, 62, 4.5);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(-27, -39.5, 54, 2.5);

  // Side mirrors
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 31, -56);
    ctx.lineTo(s * 39, -63);
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(s * 40, -64, 4.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Front mudguard & tire
  ctx.fillStyle = '#090D14';
  drawRoundedRect(ctx, -7, -23, 14, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#EAB308';
  drawRoundedRect(ctx, -9.5, -29, 19, 12, 5);
  ctx.fill();

  // Bright Center Headlight (glowing)
  drawGlowLight(
    ctx,
    0,
    -34,
    7.2,
    isNight ? 24 : 13,
    '#FFFFFF',
    'rgba(254, 249, 195, 0.85)',
    'rgba(254, 240, 138, 0)'
  );

  // Glowing Red Tail / Brake Corner Lamps
  for (const sx of [-24, 24]) {
    drawGlowLight(
      ctx,
      sx,
      -26,
      4.5,
      isNight ? 18 : 10,
      '#FCA5A5',
      'rgba(239, 68, 68, 0.88)',
      'rgba(239, 68, 68, 0)'
    );
  }
}

function drawChingchi(ctx: CanvasRenderingContext2D, canopyColor: string, isNight: boolean) {
  ctx.fillStyle = '#090D14';
  drawRoundedRect(ctx, -39, -22, 11, 22, 4);
  ctx.fill();
  drawRoundedRect(ctx, 28, -22, 11, 22, 4);
  ctx.fill();

  const cabGrad = ctx.createLinearGradient(-37, -64, 37, -18);
  cabGrad.addColorStop(0, '#0F172A');
  cabGrad.addColorStop(0.5, '#334155');
  cabGrad.addColorStop(1, '#090D14');
  ctx.fillStyle = cabGrad;
  drawRoundedRect(ctx, -37, -64, 74, 46, 6);
  ctx.fill();
  ctx.fillStyle = '#1E293B';
  drawRoundedRect(ctx, -31, -59, 62, 34, 4);
  ctx.fill();

  // Chrome canopy struts
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-34, -56);
  ctx.lineTo(-32, -92);
  ctx.moveTo(34, -56);
  ctx.lineTo(32, -92);
  ctx.stroke();

  // Colored fabric canopy roof
  ctx.fillStyle = canopyColor;
  ctx.beginPath();
  ctx.moveTo(-40, -86);
  ctx.quadraticCurveTo(0, -104, 40, -86);
  ctx.lineTo(37, -77);
  ctx.quadraticCurveTo(0, -86, -37, -77);
  ctx.closePath();
  ctx.fill();

  // Driver silhouette + front bike fork
  ctx.fillStyle = '#0F766E';
  drawRoundedRect(ctx, -11, -67, 22, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#B87A54';
  ctx.beginPath();
  ctx.arc(0, -75, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#090D14';
  ctx.beginPath();
  ctx.arc(0, -77, 8.6, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-22, -55);
  ctx.lineTo(22, -55);
  ctx.stroke();

  ctx.fillStyle = '#090D14';
  drawRoundedRect(ctx, -7, -26, 14, 27, 6);
  ctx.fill();
  ctx.fillStyle = '#B91C1C';
  drawRoundedRect(ctx, -9, -46, 18, 22, 5);
  ctx.fill();

  // Glowing Front Headlight
  drawGlowLight(
    ctx,
    0,
    -45,
    6.8,
    isNight ? 24 : 12,
    '#FFFFFF',
    'rgba(254, 249, 195, 0.85)',
    'rgba(254, 240, 138, 0)'
  );

  // Glowing Red Rear/Side Marker Lamps
  for (const sx of [-28, 28]) {
    drawGlowLight(
      ctx,
      sx,
      -28,
      4.6,
      isNight ? 18 : 10,
      '#FCA5A5',
      'rgba(239, 68, 68, 0.9)',
      'rgba(239, 68, 68, 0)'
    );
  }
}

function drawCar(ctx: CanvasRenderingContext2D, bodyColor: string, isNight: boolean) {
  // Wide dark rubber tires
  ctx.fillStyle = '#090D14';
  drawRoundedRect(ctx, -46, -24, 15, 25, 5);
  ctx.fill();
  drawRoundedRect(ctx, 31, -24, 15, 25, 5);
  ctx.fill();

  // Realistic 3D metallic roof & cabin
  const roofGrad = ctx.createLinearGradient(-38, -80, 38, -45);
  roofGrad.addColorStop(0, '#1E293B');
  roofGrad.addColorStop(0.28, bodyColor);
  roofGrad.addColorStop(0.65, bodyColor);
  roofGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = roofGrad;
  ctx.beginPath();
  ctx.moveTo(-39, -45);
  ctx.lineTo(-29, -77);
  ctx.quadraticCurveTo(0, -83, 29, -77);
  ctx.lineTo(39, -45);
  ctx.closePath();
  ctx.fill();

  // Shaded tinted windshield with diagonal glossy reflection
  const glassGrad = ctx.createLinearGradient(-30, -72, 30, -47);
  glassGrad.addColorStop(0, isNight ? '#0B1324' : '#1E293B');
  glassGrad.addColorStop(0.5, isNight ? '#1E3A5F' : '#64748B');
  glassGrad.addColorStop(1, '#090D14');
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.moveTo(-32, -47);
  ctx.lineTo(-24, -72);
  ctx.lineTo(24, -72);
  ctx.lineTo(32, -47);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(-20, -70);
  ctx.lineTo(-5, -70);
  ctx.lineTo(-15, -49);
  ctx.lineTo(-26, -49);
  ctx.closePath();
  ctx.fill();

  // Side mirrors
  ctx.fillStyle = bodyColor;
  drawRoundedRect(ctx, -47, -55, 11, 7, 3);
  ctx.fill();
  drawRoundedRect(ctx, 36, -55, 11, 7, 3);
  ctx.fill();

  // Sculpted metallic sedan body
  const bodyGrad = ctx.createLinearGradient(-49, -48, 49, -12);
  bodyGrad.addColorStop(0, '#1E293B');
  bodyGrad.addColorStop(0.2, bodyColor);
  bodyGrad.addColorStop(0.5, '#FFFFFF');
  bodyGrad.addColorStop(0.75, bodyColor);
  bodyGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = bodyGrad;
  drawRoundedRect(ctx, -49, -48, 98, 36, 10);
  ctx.fill();

  // Hood specular highlight line
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  drawRoundedRect(ctx, -38, -46, 76, 5, 2.5);
  ctx.fill();

  // Sporty dark radiator grille with chrome louvers
  ctx.fillStyle = '#090D14';
  drawRoundedRect(ctx, -20, -38, 40, 13, 4);
  ctx.fill();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-17, -34);
  ctx.lineTo(17, -34);
  ctx.moveTo(-17, -30);
  ctx.lineTo(17, -30);
  ctx.stroke();

  // Bright LED Headlights (left & right)
  for (const hx of [-34, 34]) {
    drawGlowLight(
      ctx,
      hx,
      -34,
      6.5,
      isNight ? 24 : 12,
      '#FFFFFF',
      'rgba(254, 249, 195, 0.85)',
      'rgba(254, 240, 138, 0)'
    );
  }

  // Glowing Red Brake / Tail Lights wrapping outer rear-quarter corners
  for (const rx of [-43, 43]) {
    drawGlowLight(
      ctx,
      rx,
      -42,
      4.5,
      isNight ? 18 : 10,
      '#FECACA',
      'rgba(239, 68, 68, 0.92)',
      'rgba(239, 68, 68, 0)'
    );
  }

  // Crisp License Plate
  ctx.fillStyle = '#F8FAFC';
  drawRoundedRect(ctx, -13, -22, 26, 8, 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-9, -19, 18, 2.5);
}

function drawKarachiBus(ctx: CanvasRenderingContext2D, mainColor: string, isNight: boolean) {
  // Heavy dual tires
  ctx.fillStyle = '#090D14';
  drawRoundedRect(ctx, -52, -28, 17, 28, 4);
  ctx.fill();
  drawRoundedRect(ctx, 35, -28, 17, 28, 4);
  ctx.fill();

  // Roof luggage rack
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2.6;
  ctx.strokeRect(-45, -144, 90, 10);

  // Tall 3D-shaded Karachi Bus coach body (large realistic presence!)
  const busGrad = ctx.createLinearGradient(-54, -136, 54, -16);
  busGrad.addColorStop(0, '#0F172A');
  busGrad.addColorStop(0.22, mainColor);
  busGrad.addColorStop(0.65, mainColor);
  busGrad.addColorStop(1, '#090D14');
  ctx.fillStyle = busGrad;
  drawRoundedRect(ctx, -54, -136, 108, 120, 12);
  ctx.fill();

  // Iconic Karachi coach livery stripes
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(-52, -118, 104, 15);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(-52, -62, 104, 8);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-52, -54, 104, 6);

  // Illuminated LED Route Destination Board
  ctx.fillStyle = '#090D14';
  drawRoundedRect(ctx, -32, -131, 64, 13, 3);
  ctx.fill();
  ctx.fillStyle = '#FDE047';
  ctx.font = '900 8.5px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KARACHI EXPRESS', 0, -121.5);

  // Roofline Glowing Red Clearance Lights
  for (const rx of [-42, 0, 42]) {
    drawGlowLight(
      ctx,
      rx,
      -133,
      3.5,
      isNight ? 15 : 8,
      '#FECACA',
      'rgba(239, 68, 68, 0.92)',
      'rgba(239, 68, 68, 0)'
    );
  }

  // Twin tinted glass windshields with warm cabin glow at night
  const winGrad = ctx.createLinearGradient(-46, -110, 46, -68);
  winGrad.addColorStop(0, isNight ? '#1E293B' : '#334155');
  winGrad.addColorStop(0.5, isNight ? '#334155' : '#64748B');
  winGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = winGrad;
  drawRoundedRect(ctx, -46, -110, 44, 42, 5);
  ctx.fill();
  drawRoundedRect(ctx, 2, -110, 44, 42, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(-41, -106, 11, 34);
  ctx.fillRect(7, -106, 11, 34);

  // Front grille & Heavy chrome bumper
  ctx.fillStyle = '#0F172A';
  drawRoundedRect(ctx, -26, -44, 52, 17, 4);
  ctx.fill();

  // Glowing Bright Headlights
  for (const hx of [-39, 39]) {
    drawGlowLight(
      ctx,
      hx,
      -35,
      7.5,
      isNight ? 28 : 14,
      '#FFFFFF',
      'rgba(254, 249, 195, 0.88)',
      'rgba(254, 240, 138, 0)'
    );
  }

  // Glowing Red Brake / Tail Corner Lamps
  for (const rx of [-49, 49]) {
    drawGlowLight(
      ctx,
      rx,
      -46,
      4.5,
      isNight ? 19 : 10,
      '#FCA5A5',
      'rgba(239, 68, 68, 0.94)',
      'rgba(239, 68, 68, 0)'
    );
  }

  // Chrome bumper
  const bumpGrad = ctx.createLinearGradient(-56, -24, 56, -15);
  bumpGrad.addColorStop(0, '#475569');
  bumpGrad.addColorStop(0.5, '#F8FAFC');
  bumpGrad.addColorStop(1, '#334155');
  ctx.fillStyle = bumpGrad;
  drawRoundedRect(ctx, -56, -24, 112, 9.5, 4);
  ctx.fill();
}

function drawPakistaniTruck(ctx: CanvasRenderingContext2D, cabColor: string, isNight: boolean) {
  // Heavy truck tires
  ctx.fillStyle = '#090D14';
  drawRoundedRect(ctx, -53, -30, 18, 30, 5);
  ctx.fill();
  drawRoundedRect(ctx, 35, -30, 18, 30, 5);
  ctx.fill();

  // Tall Pakistani truck cargo box with 3D lighting
  const cargoGrad = ctx.createLinearGradient(-56, -150, 56, -48);
  cargoGrad.addColorStop(0, '#9A3412');
  cargoGrad.addColorStop(0.45, '#EA580C');
  cargoGrad.addColorStop(1, '#7C2D12');
  ctx.fillStyle = cargoGrad;
  drawRoundedRect(ctx, -56, -150, 112, 102, 8);
  ctx.fill();

  // Iconic decorated Pakistani truck crown (Taj)
  const tajGrad = ctx.createLinearGradient(0, -174, 0, -150);
  tajGrad.addColorStop(0, '#FEF08A');
  tajGrad.addColorStop(1, '#CA8A04');
  ctx.fillStyle = tajGrad;
  ctx.beginPath();
  ctx.moveTo(-48, -150);
  ctx.lineTo(-36, -166);
  ctx.lineTo(0, -174);
  ctx.lineTo(36, -166);
  ctx.lineTo(48, -150);
  ctx.closePath();
  ctx.fill();

  // Glowing Red Roof Clearance Lights along Truck Crown
  for (const rx of [-36, 0, 36]) {
    drawGlowLight(
      ctx,
      rx,
      -156,
      4.2,
      isNight ? 18 : 9,
      '#FECACA',
      'rgba(239, 68, 68, 0.94)',
      'rgba(239, 68, 68, 0)'
    );
  }

  // Cab body with metallic shading
  const cabGrad = ctx.createLinearGradient(-51, -118, 51, -20);
  cabGrad.addColorStop(0, '#0F172A');
  cabGrad.addColorStop(0.22, cabColor);
  cabGrad.addColorStop(0.7, cabColor);
  cabGrad.addColorStop(1, '#090D14');
  ctx.fillStyle = cabGrad;
  drawRoundedRect(ctx, -51, -118, 102, 98, 10);
  ctx.fill();

  // Green & Gold Pakistani truck art fascia
  ctx.fillStyle = '#15803D';
  ctx.fillRect(-49, -114, 98, 12);
  ctx.fillStyle = '#FEF08A';
  for (let gx = -40; gx <= 40; gx += 16) {
    ctx.beginPath();
    ctx.arc(gx, -108, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tinted twin windshields
  ctx.fillStyle = isNight ? '#1E293B' : '#334155';
  drawRoundedRect(ctx, -43, -96, 40, 30, 4);
  ctx.fill();
  drawRoundedRect(ctx, 3, -96, 40, 30, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(-38, -93, 9, 24);
  ctx.fillRect(8, -93, 9, 24);

  // Heavy Chrome Radiator Grille
  const grilleGrad = ctx.createLinearGradient(-28, -56, 28, -32);
  grilleGrad.addColorStop(0, '#64748B');
  grilleGrad.addColorStop(0.5, '#F8FAFC');
  grilleGrad.addColorStop(1, '#475569');
  ctx.fillStyle = grilleGrad;
  drawRoundedRect(ctx, -28, -56, 56, 25, 5);
  ctx.fill();
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.8;
  for (let ly = -51; ly <= -36; ly += 4.8) {
    ctx.beginPath();
    ctx.moveTo(-24, ly);
    ctx.lineTo(24, ly);
    ctx.stroke();
  }

  // Blazing Truck Headlights
  for (const hx of [-39, 39]) {
    drawGlowLight(
      ctx,
      hx,
      -44,
      8,
      isNight ? 30 : 15,
      '#FFFFFF',
      'rgba(254, 249, 195, 0.9)',
      'rgba(254, 240, 138, 0)'
    );
  }

  // Glowing Red Side/Rear Brake Lamps
  for (const rx of [-50, 50]) {
    drawGlowLight(
      ctx,
      rx,
      -58,
      4.6,
      isNight ? 20 : 10,
      '#FECACA',
      'rgba(239, 68, 68, 0.94)',
      'rgba(239, 68, 68, 0)'
    );
  }

  // Reflective Yellow & Red Pakistani Highway Bumper
  ctx.fillStyle = '#EAB308';
  drawRoundedRect(ctx, -55, -24, 110, 11.5, 4);
  ctx.fill();
  ctx.fillStyle = '#DC2626';
  for (let bx = -44; bx <= 38; bx += 18) {
    ctx.fillRect(bx, -22, 8.5, 7.5);
  }
}

/**
 * Draws the Karachi Sindh Police Car chasing from BEHIND the player with flashing red/blue sirens!
 */
export function drawPoliceCarBehind(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  time: number
) {
  ctx.save();
  ctx.translate(x, groundY);
  const rumble = Math.sin(time * 34) * 1.4 * scale;
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 58, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, rumble);

  // Tires
  ctx.fillStyle = '#0F172A';
  drawRoundedRect(ctx, -50, -24, 16, 25, 5);
  ctx.fill();
  drawRoundedRect(ctx, 34, -24, 16, 25, 5);
  ctx.fill();

  // Flashing Red & Blue Siren Glow Halos
  const flashRed = Math.floor(time * 10) % 2 === 0;
  const redGlow = ctx.createRadialGradient(-16, -86, 3, -16, -86, flashRed ? 48 : 22);
  redGlow.addColorStop(0, flashRed ? 'rgba(239, 68, 68, 0.92)' : 'rgba(239, 68, 68, 0.25)');
  redGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = redGlow;
  ctx.beginPath();
  ctx.arc(-16, -86, flashRed ? 48 : 22, 0, Math.PI * 2);
  ctx.fill();

  const blueGlow = ctx.createRadialGradient(16, -86, 3, 16, -86, !flashRed ? 48 : 22);
  blueGlow.addColorStop(0, !flashRed ? 'rgba(59, 130, 246, 0.92)' : 'rgba(59, 130, 246, 0.25)');
  blueGlow.addColorStop(1, 'rgba(59, 130, 246, 0)');
  ctx.fillStyle = blueGlow;
  ctx.beginPath();
  ctx.arc(16, -86, !flashRed ? 48 : 22, 0, Math.PI * 2);
  ctx.fill();

  // Roof lightbar
  ctx.fillStyle = '#1E293B';
  drawRoundedRect(ctx, -28, -90, 56, 10, 4);
  ctx.fill();
  ctx.fillStyle = flashRed ? '#EF4444' : '#991B1B';
  drawRoundedRect(ctx, -26, -89, 23, 8, 3);
  ctx.fill();
  ctx.fillStyle = !flashRed ? '#3B82F6' : '#1E3A8A';
  drawRoundedRect(ctx, 3, -89, 23, 8, 3);
  ctx.fill();

  // White Police cabin roof
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#1E3A8A';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-42, -48);
  ctx.lineTo(-32, -80);
  ctx.quadraticCurveTo(0, -85, 32, -80);
  ctx.lineTo(42, -48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rear/Front tinted windshield
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-34, -50);
  ctx.lineTo(-27, -74);
  ctx.lineTo(27, -74);
  ctx.lineTo(34, -50);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Police hood & Sindh Police white-and-navy body
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#1E3A8A';
  ctx.lineWidth = 2.2;
  drawRoundedRect(ctx, -52, -50, 104, 36, 10);
  ctx.fill();
  ctx.stroke();

  // Navy blue Sindh Police stripe + bold POLICE badge
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(-50, -45, 100, 13);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POLICE', 0, -35);

  // Blazing headlights
  ctx.fillStyle = '#FEF9C3';
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.6;
  drawRoundedRect(ctx, -47, -30, 18, 10, 4);
  ctx.fill();
  ctx.stroke();
  drawRoundedRect(ctx, 29, -30, 18, 10, 4);
  ctx.fill();
  ctx.stroke();

  // Heavy front bullbar bumper
  ctx.fillStyle = '#1E293B';
  drawRoundedRect(ctx, -24, -31, 48, 13, 3);
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.strokeRect(-20, -29, 40, 9);

  ctx.restore();
}

/**
 * Draws a compact, crisp emerald-and-gold SHORTCUT boost gate on the road with zero text overlap.
 */
export function drawShortcutGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  time: number
) {
  if (scale < 0.06) return;

  const pulse = 1 + Math.sin(time * 8) * 0.05;

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);

  // Clean glowing emerald boost pad painted on asphalt
  const padGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 36);
  padGrad.addColorStop(0, 'rgba(34, 197, 94, 0.72)');
  padGrad.addColorStop(1, 'rgba(34, 197, 94, 0)');
  ctx.fillStyle = padGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  // Compact sleek emerald side posts
  ctx.fillStyle = '#16A34A';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, -31, -56, 7, 56, 3.5);
  ctx.fill();
  ctx.stroke();
  drawRoundedRect(ctx, 24, -56, 7, 56, 3.5);
  ctx.fill();
  ctx.stroke();

  // Clean compact SHORTCUT top plaque positioned well above chevrons
  ctx.fillStyle = '#065F46';
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2.2;
  drawRoundedRect(ctx, -35, -72, 70, 20, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  ctx.font = '900 10.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SHORTCUT', 0, -62);

  // Subtle forward boost chevrons cleanly inside lower opening
  for (let i = 0; i < 2; i++) {
    const cy = -16 - i * 13 - ((time * 26) % 10);
    ctx.strokeStyle = i === 0 ? '#FEF08A' : '#4ADE80';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, cy + 5);
    ctx.lineTo(0, cy - 3.5);
    ctx.lineTo(11, cy + 5);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawGoldenCoin(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  time: number,
  seed: number
) {
  if (scale < 0.05) return;

  const bob = Math.sin(time * 6.5 + seed) * 5 * scale;
  const spinCos = Math.cos(time * 5.2 + seed * 0.7);
  const spinWidth = Math.max(0.22, Math.abs(spinCos));
  const r = 21 * scale;

  ctx.save();
  // Warm golden reflection pool on dark Karachi asphalt
  const floorGlow = ctx.createRadialGradient(x, groundY + 2 * scale, 1, x, groundY + 2 * scale, r * 1.15);
  floorGlow.addColorStop(0, 'rgba(250, 204, 21, 0.34)');
  floorGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = floorGlow;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 2 * scale, r * 1.15, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  const cy = groundY - 28 * scale + bob;
  ctx.translate(x, cy);

  // Radiant metallic gold aura
  const halo = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r * 1.65);
  halo.addColorStop(0, 'rgba(254, 240, 138, 0.56)');
  halo.addColorStop(0.55, 'rgba(245, 158, 11, 0.22)');
  halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2);
  ctx.fill();

  // 3D gold rim depth edge visible as coin spins
  const edgeShift = (spinCos >= 0 ? 1 : -1) * Math.max(1.2, 3.2 * scale * (1 - spinWidth * 0.5));
  ctx.save();
  ctx.scale(spinWidth, 1);
  ctx.fillStyle = '#92400E';
  ctx.beginPath();
  ctx.arc(edgeShift / spinWidth, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Outer polished 24K gold bezel
  const rimGrad = ctx.createLinearGradient(-r, -r, r, r);
  rimGrad.addColorStop(0, '#FEF08A');
  rimGrad.addColorStop(0.45, '#EAB308');
  rimGrad.addColorStop(1, '#A16207');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Recessed mirror-gold face
  const faceGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.08, 0, 0, r * 0.85);
  faceGrad.addColorStop(0, '#FFFFFF');
  faceGrad.addColorStop(0.28, '#FEF08A');
  faceGrad.addColorStop(0.68, '#FACC15');
  faceGrad.addColorStop(1, '#CA8A04');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
  ctx.fill();

  // Inner embossed gold ring
  ctx.strokeStyle = 'rgba(161, 98, 7, 0.72)';
  ctx.lineWidth = Math.max(1, 1.8 * scale);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp glossy specular sweep
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.28, -r * 0.28, r * 0.26, r * 0.11, -0.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Sparkling star glint flashing periodically on top-right rim
  const glint = Math.max(0, Math.sin(time * 7 + seed * 1.9));
  if (glint > 0.65) {
    const gs = ((glint - 0.65) / 0.35) * r * 0.55;
    const gx = r * 0.55 * spinWidth;
    const gy = -r * 0.52;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1, 1.5 * scale);
    ctx.beginPath();
    ctx.moveTo(gx - gs, gy);
    ctx.lineTo(gx + gs, gy);
    ctx.moveTo(gx, gy - gs);
    ctx.lineTo(gx, gy + gs);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawPetrolBottle(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  time: number
) {
  if (scale < 0.06) return;

  const bob = Math.sin(time * 5.2) * 5.5 * scale;
  const pulse = 1 + Math.sin(time * 7) * 0.07;

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x, groundY + 2 * scale, 22 * scale, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, groundY - 34 * scale + bob);
  ctx.scale(scale * pulse, scale * pulse);

  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 36);
  glow.addColorStop(0, 'rgba(34, 197, 94, 0.55)');
  glow.addColorStop(0.55, 'rgba(250, 204, 21, 0.25)');
  glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#EF4444';
  ctx.strokeStyle = '#7F1D1D';
  ctx.lineWidth = 2.2;
  drawRoundedRect(ctx, -18, -22, 36, 44, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#DC2626';
  ctx.strokeStyle = '#7F1D1D';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, -14, -30, 18, 10, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#854D0E';
  ctx.lineWidth = 1.8;
  drawRoundedRect(ctx, 5, -31, 10, 10, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, -13, -12, 26, 25, 4);
  ctx.fill();

  ctx.fillStyle = '#16A34A';
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.quadraticCurveTo(9, 2, 0, 9);
  ctx.quadraticCurveTo(-9, 2, 0, -8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  drawRoundedRect(ctx, -15, -18, 4, 34, 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draws a bright, glowing, rotating-glint Power-Up pickup on the road so it is easy to spot from far away.
 * Types: 'shield' (Golden Shield), 'magnet' (Blue Magnet), 'doubleCoin' (Golden Coin x2), 'nitro' (Red Fire Bottle).
 */
export function drawPowerUp(
  ctx: CanvasRenderingContext2D,
  p: PowerUpEntity,
  x: number,
  groundY: number,
  scale: number,
  time: number
) {
  if (scale < 0.05) return;

  const bob = Math.sin(time * 6.0 + p.id) * 6.5 * scale;
  const pulse = 1 + Math.sin(time * 8.5 + p.id) * 0.09;

  const themeMap: Record<
    PowerUpType,
    { glowInner: string; glowOuter: string; ring: string; shadow: string }
  > = {
    shield: {
      glowInner: 'rgba(250, 204, 21, 0.85)',
      glowOuter: 'rgba(250, 204, 21, 0)',
      ring: '#FEF08A',
      shadow: 'rgba(234, 179, 8, 0.4)',
    },
    magnet: {
      glowInner: 'rgba(56, 189, 248, 0.85)',
      glowOuter: 'rgba(37, 99, 235, 0)',
      ring: '#BAE6FD',
      shadow: 'rgba(37, 99, 235, 0.42)',
    },
    doubleCoin: {
      glowInner: 'rgba(253, 224, 71, 0.88)',
      glowOuter: 'rgba(245, 158, 11, 0)',
      ring: '#FEF9C3',
      shadow: 'rgba(245, 158, 11, 0.42)',
    },
    nitro: {
      glowInner: 'rgba(249, 115, 22, 0.88)',
      glowOuter: 'rgba(220, 38, 38, 0)',
      ring: '#FED7AA',
      shadow: 'rgba(220, 38, 38, 0.45)',
    },
  };

  const t = themeMap[p.type];

  ctx.save();
  // Bright ground glow pad so players spot power-ups from the horizon
  ctx.fillStyle = t.shadow;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 2 * scale, 30 * scale * pulse, 10 * scale * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, groundY - 38 * scale + bob);
  ctx.scale(scale * pulse, scale * pulse);

  // Outer radiant shining halo
  const halo = ctx.createRadialGradient(0, 0, 5, 0, 0, 44);
  halo.addColorStop(0, t.glowInner);
  halo.addColorStop(0.55, t.shadow);
  halo.addColorStop(1, t.glowOuter);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fill();

  // Rotating sparkle rays ("chamakta hua")
  ctx.save();
  ctx.rotate(time * 2.2 + p.id);
  ctx.strokeStyle = t.ring;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.78;
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI * 2) / 6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 24, Math.sin(ang) * 24);
    ctx.lineTo(Math.cos(ang) * 35, Math.sin(ang) * 35);
    ctx.stroke();
  }
  ctx.restore();

  if (p.type === 'shield') {
    // Golden Shield Icon
    const grad = ctx.createLinearGradient(0, -24, 0, 26);
    grad.addColorStop(0, '#FEF9C3');
    grad.addColorStop(0.45, '#FACC15');
    grad.addColorStop(1, '#CA8A04');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#713F12';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(22, -16);
    ctx.lineTo(20, 4);
    ctx.quadraticCurveTo(16, 19, 0, 27);
    ctx.quadraticCurveTo(-16, 19, -20, 4);
    ctx.lineTo(-22, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright shield emblem
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(14, -11);
    ctx.lineTo(12.5, 3);
    ctx.quadraticCurveTo(10, 13, 0, 19);
    ctx.quadraticCurveTo(-10, 13, -12.5, 3);
    ctx.lineTo(-14, -11);
    ctx.closePath();
    ctx.stroke();

    // Specular star shine
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-6, -8, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.type === 'magnet') {
    // Blue U-Shaped Horseshoe Magnet Icon
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(0, 2, 16, 0, Math.PI, false);
    ctx.moveTo(-16, 2);
    ctx.lineTo(-16, -15);
    ctx.moveTo(16, 2);
    ctx.lineTo(16, -15);
    ctx.stroke();

    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 10.5;
    ctx.beginPath();
    ctx.arc(0, 2, 16, 0, Math.PI, false);
    ctx.moveTo(-16, 2);
    ctx.lineTo(-16, -15);
    ctx.moveTo(16, 2);
    ctx.lineTo(16, -15);
    ctx.stroke();

    // Bright cyan inner highlight
    ctx.strokeStyle = '#60A5FA';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 2, 14, 0.15, Math.PI - 0.15, false);
    ctx.stroke();

    // Metallic silver magnetic tips
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    drawRoundedRect(ctx, -22, -23, 12, 10, 2);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 10, -23, 12, 10, 2);
    ctx.fill();
    ctx.stroke();

    // Electric arcs between tips
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-8, -19);
    ctx.lineTo(-2, -25);
    ctx.lineTo(3, -17);
    ctx.lineTo(8, -22);
    ctx.stroke();
  } else if (p.type === 'doubleCoin') {
    // Golden Coin x2 Icon
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.arc(0, 0, 25, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createRadialGradient(-6, -6, 3, 0, 0, 23);
    grad.addColorStop(0, '#FEF9C3');
    grad.addColorStop(0.55, '#FACC15');
    grad.addColorStop(1, '#D97706');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#78350F';
    ctx.font = '900 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('x2', 0, 1);
  } else {
    // Red Fire / Nitro Rocket Bottle Icon
    // Animated flame crown on top
    const flicker = Math.sin(time * 28) * 3;
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(-10, -18);
    ctx.quadraticCurveTo(0, -37 - flicker, 10, -18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(-5, -18);
    ctx.quadraticCurveTo(0, -29 - flicker * 0.7, 5, -18);
    ctx.closePath();
    ctx.fill();

    // Nozzle cap
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, -7, -23, 14, 7, 3);
    ctx.fill();

    // Red Nitro cylinder bottle
    const bodyGrad = ctx.createLinearGradient(-15, 0, 15, 0);
    bodyGrad.addColorStop(0, '#B91C1C');
    bodyGrad.addColorStop(0.45, '#EF4444');
    bodyGrad.addColorStop(1, '#991B1B');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#7F1D1D';
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, -15, -17, 30, 40, 10);
    ctx.fill();
    ctx.stroke();

    // Racing yellow stripe + bold N2O / flame bolt
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-14, -4, 28, 12);
    ctx.fillStyle = '#991B1B';
    ctx.font = '900 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NITRO', 0, 2);

    // Gloss shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    drawRoundedRect(ctx, -11, -13, 4, 29, 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws active power-up visual auras directly around/behind the player's bike:
 * - Shield: Glowing Golden Circle around the bike
 * - Magnet: Pulsing Blue Magnetic Field rings
 * - Nitro: Blazing Rocket Fire Jet shooting out from behind the bike
 */
export function drawBikePowerUpEffects(
  ctx: CanvasRenderingContext2D,
  bikeX: number,
  bikeGroundY: number,
  jumpHeight: number,
  scale: number,
  time: number,
  active: {
    shieldTimer: number;
    magnetTimer: number;
    nitroTimer: number;
  }
) {
  const centerY = bikeGroundY - jumpHeight - 58 * scale;

  // 1. NITRO ROCKET FIRE JET (shooting fiercely behind the bike)
  if (active.nitroTimer > 0) {
    ctx.save();
    ctx.translate(bikeX, bikeGroundY - jumpHeight - 16 * scale);
    ctx.scale(scale, scale);

    const flick1 = Math.sin(time * 48) * 10;
    const flick2 = Math.cos(time * 55) * 8;

    // Outer blazing red-orange rocket plume
    const outerGrad = ctx.createLinearGradient(0, -6, 0, 86 + flick1);
    outerGrad.addColorStop(0, 'rgba(254, 240, 138, 0.96)');
    outerGrad.addColorStop(0.35, 'rgba(249, 115, 22, 0.92)');
    outerGrad.addColorStop(0.75, 'rgba(220, 38, 38, 0.78)');
    outerGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.quadraticCurveTo(-28, 38, 0, 88 + flick1);
    ctx.quadraticCurveTo(28, 38, 22, -4);
    ctx.closePath();
    ctx.fill();

    // Inner white-hot yellow flame core
    const innerGrad = ctx.createLinearGradient(0, -4, 0, 54 + flick2);
    innerGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
    innerGrad.addColorStop(0.55, 'rgba(254, 240, 138, 0.95)');
    innerGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.moveTo(-11, -4);
    ctx.quadraticCurveTo(-13, 24, 0, 56 + flick2);
    ctx.quadraticCurveTo(13, 24, 11, -4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // 2. MAGNET BLUE PULSING RINGS
  if (active.magnetTimer > 0) {
    ctx.save();
    ctx.translate(bikeX, centerY);
    for (let i = 0; i < 2; i++) {
      const phase = (time * 1.9 + i * 0.5) % 1;
      const r = (46 + (1 - phase) * 44) * scale;
      ctx.strokeStyle = `rgba(56, 189, 248, ${phase * 0.65})`;
      ctx.lineWidth = 3 * scale;
      ctx.setLineDash([10 * scale, 8 * scale]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. GOLDEN SHIELD CIRCLE AROUND BIKE
  if (active.shieldTimer > 0) {
    // Gentle blink warning during final 1 second
    const blink =
      active.shieldTimer < 1.0 && Math.floor(time * 14) % 2 === 0 ? 0.42 : 1.0;
    const pulse = 1 + Math.sin(time * 8) * 0.035;
    const r = 74 * scale * pulse;

    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(bikeX, centerY);

    // Translucent golden energy dome fill
    const domeGrad = ctx.createRadialGradient(0, 0, r * 0.45, 0, 0, r);
    domeGrad.addColorStop(0, 'rgba(254, 249, 195, 0.04)');
    domeGrad.addColorStop(0.76, 'rgba(250, 204, 21, 0.2)');
    domeGrad.addColorStop(1, 'rgba(234, 179, 8, 0.56)');
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Bright Golden Circle outer stroke
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 4.2 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Inner gleaming white-gold ring arc
    ctx.strokeStyle = 'rgba(254, 252, 232, 0.85)';
    ctx.lineWidth = 2.2 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, r - 4 * scale, -Math.PI * 0.8, -Math.PI * 0.25);
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Step 10 Karachi Funny Obstacle: "Biryani Ka Thaila" dropped on the road — dodge it cleanly!
 */
export function drawBiryaniBag(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  time: number
) {
  if (scale < 0.06) return;
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 28, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const bounce = Math.abs(Math.sin(time * 5.2)) * 3;
  ctx.translate(0, -bounce);

  // Classic red-and-white Karachi shopper bag body
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-22, -4);
  ctx.quadraticCurveTo(-26, -28, -17, -44);
  ctx.lineTo(17, -44);
  ctx.quadraticCurveTo(26, -28, 22, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Red vertical shopper stripes
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-13, -42, 6, 36);
  ctx.fillRect(7, -42, 6, 36);

  // Knotted plastic handles on top
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-12, -43);
  ctx.quadraticCurveTo(-15, -58, -4, -55);
  ctx.moveTo(12, -43);
  ctx.quadraticCurveTo(15, -58, 4, -55);
  ctx.stroke();

  // Warm saffron Biryani foil box peeking out on top
  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.6;
  drawRoundedRect(ctx, -14, -48, 28, 10, 4);
  ctx.fill();
  ctx.stroke();

  // Rising spicy aroma steam curls
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const sx of [-7, 0, 7]) {
    const wave = Math.sin(time * 7 + sx) * 3;
    ctx.beginPath();
    ctx.moveTo(sx, -52);
    ctx.quadraticCurveTo(sx + wave, -62, sx - wave * 0.5, -70);
    ctx.stroke();
  }

  // Bold "BIRYANI" badge on front
  ctx.fillStyle = '#FEF08A';
  ctx.strokeStyle = '#B91C1C';
  ctx.lineWidth = 1.6;
  drawRoundedRect(ctx, -20, -28, 40, 14, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#991B1B';
  ctx.font = '900 8.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BIRYANI', 0, -20.5);

  ctx.restore();
}

/**
 * Step 10 Karachi Funny Bonus: "Chai Wala" steaming Quetta doodh-patti tray (gives bonus coins + "Chai Pilo Bhai!")
 */
export function drawChaiWalaTray(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  time: number
) {
  if (scale < 0.06) return;
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);

  const bob = Math.sin(time * 6.5) * 4;

  // Golden warm pickup aura
  const aura = ctx.createRadialGradient(0, -24 + bob, 4, 0, -24 + bob, 38);
  aura.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
  aura.addColorStop(0.65, 'rgba(245, 158, 11, 0.25)');
  aura.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -24 + bob, 38, 0, Math.PI * 2);
  ctx.fill();

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);

  // Silver steel dhaba tray
  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -14, 25, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Steaming Quetta Doodh Patti Cup
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, -11, -38, 22, 24, 5);
  ctx.fill();
  ctx.stroke();

  // Rich caramel chai top
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.ellipse(0, -37, 10, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cup handle
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(11, -27, 5.5, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();

  // Steam wisps
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const sx of [-4, 4]) {
    const wave = Math.sin(time * 8 + sx) * 2.5;
    ctx.beginPath();
    ctx.moveTo(sx, -43);
    ctx.quadraticCurveTo(sx + wave, -52, sx - wave, -60);
    ctx.stroke();
  }

  // "CHAI" green dhaba label
  ctx.fillStyle = '#15803D';
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, -17, -28, 34, 12, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 8px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TEA +3', 0, -21.5);

  ctx.restore();
}
