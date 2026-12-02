// Interpretive vignettes at independent spatial and time scales.
type Painter = (ctx: CanvasRenderingContext2D, progress: number) => void;

function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rgb: string,
  alpha: number,
) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, `rgba(${rgb},${alpha})`);
  light.addColorStop(0.32, `rgba(${rgb},${alpha * 0.38})`);
  light.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}

const supernova: Painter = (ctx, t) => {
  const radius = 7 + 40 * t;
  glow(ctx, 0, 0, 32 * (1 - t) + 7, "255,227,181", 0.9);
  for (let i = 0; i < 82; i++) {
    const a = i * 2.39996;
    const spread =
      radius * (0.82 + 0.14 * Math.sin(a * 5) + 0.08 * Math.cos(i * 7));
    const x = spread * Math.cos(a),
      y = spread * Math.sin(a) * 0.71;
    glow(ctx, x, y, 4 + t * 4, i % 4 ? "214,137,100" : "134,191,203", 0.35);
  }
};

const meteorShower: Painter = (ctx, t) => {
  for (let i = 0; i < 13; i++) {
    const phase = t * 3.8 - i * 0.23;
    if (phase < 0 || phase > 1) continue;
    const angle = 0.27 + (i % 5) * 0.093;
    const radius = 18 + (i % 4) * 11 + phase * (52 + (i % 3) * 17);
    const x = Math.cos(angle) * radius - 60,
      y = Math.sin(angle) * radius - 25;
    const tail = 19 + Math.sin(phase * Math.PI) * 17;
    const tx = x - tail * Math.cos(angle),
      ty = y - tail * Math.sin(angle);
    const streak = ctx.createLinearGradient(tx, ty, x, y);
    streak.addColorStop(0, "#d9e9ef00");
    streak.addColorStop(1, `rgba(248,239,211,${Math.sin(phase * Math.PI)})`);
    ctx.strokeStyle = streak;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
};

const gammaBurst: Painter = (ctx, t) => {
  ctx.rotate(-0.34);
  for (const direction of [-1, 1]) {
    ctx.save();
    ctx.scale(direction, 1);
    const length = 12 + 64 * Math.sin(t * Math.PI * 0.63);
    const jet = ctx.createLinearGradient(0, 0, length, 0);
    jet.addColorStop(0, "#fcf2d7e6");
    jet.addColorStop(0.32, "#90c4ecc4");
    jet.addColorStop(1, "#86a7ff00");
    ctx.fillStyle = jet;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(length * 0.48, -1, length, -8);
    ctx.lineTo(length, 8);
    ctx.quadraticCurveTo(length * 0.48, 1, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  glow(ctx, 0, 0, 12, "255,238,210", 0.9);
};

const plasma: Painter = (ctx, t) => {
  // Microscopic illustration of an expanding quark-gluon plasma, in false color.
  const spread = 13 + t * 15;
  glow(ctx, 0, 0, spread * 1.55, "156,103,152", 0.27);
  for (let i = 0; i < 55; i++) {
    const theta = i * 2.39996 + t * (i % 2 ? 1 : -1);
    const radius = spread * Math.sqrt((i + 0.5) / 55);
    const x = Math.cos(theta) * radius,
      y = Math.sin(theta) * radius * 0.69;
    glow(
      ctx,
      x,
      y,
      2.6 + 1.1 * Math.sin(i + t * 4),
      ["129,205,215", "231,169,115", "187,147,196"][i % 3],
      0.84,
    );
  }
};

const comet: Painter = (ctx, t) => {
  ctx.translate(19 - t * 29, 8 - t * 10);
  for (let i = 0; i < 17; i++) {
    const length = 45 + i * 1.5;
    const tail = ctx.createLinearGradient(0, 0, length, 0);
    tail.addColorStop(0, "#e6efdbc9");
    tail.addColorStop(1, i % 3 ? "#e0c7a000" : "#86cfe700");
    ctx.strokeStyle = tail;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(length * 0.5, i * 0.43, length, i % 3 ? i * 1.55 : -9);
    ctx.stroke();
  }
  glow(ctx, 0, 0, 7, "193,236,222", 1);
};

const events: [string, Painter][] = [
  ["Supernova", supernova],
  ["Meteor shower", meteorShower],
  ["Gamma-ray burst", gammaBurst],
  ["Quark–gluon plasma · microscopic view", plasma],
  ["Comet passage", comet],
];

export function drawCosmicEvent(
  ctx: CanvasRenderingContext2D,
  seconds: number,
  width: number,
  height: number,
) {
  const index = Math.floor(seconds / 8);
  const [label, paint] = events[index % events.length];
  const phase = (seconds % 8) / 8;
  const small = width <= 700;
  const anchors = small
    ? [
        [0.34, 0.135],
        [0.65, 0.7],
      ]
    : [
        [0.4, 0.15],
        [0.31, 0.8],
        [0.88, 0.32],
      ];
  const [x, y] = anchors[index % anchors.length];
  ctx.save();
  ctx.translate(width * x, height * y);
  ctx.globalAlpha = Math.min(1, phase * 7, (1 - phase) * 7) * 0.9;
  ctx.save();
  const scale = small ? 0.75 : Math.min(1.45, width / 1100);
  ctx.scale(scale, scale);
  paint(ctx, phase);
  ctx.restore();
  ctx.fillStyle = "#e1d8c8";
  ctx.font = '500 11px "Atlas Manrope",system-ui,sans-serif';
  ctx.textAlign = "center";
  ctx.shadowColor = "#070707";
  ctx.shadowBlur = 4;
  ctx.fillText(label, 0, small ? 33 : 56);
  ctx.restore();
}
