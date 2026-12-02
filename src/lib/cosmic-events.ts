// Soft light profiles are rasterized once, then composited at the scale of the sky.
type Painter = (ctx: CanvasRenderingContext2D, phase: number) => void;
const profiles = new Map<string, HTMLCanvasElement>();

function light(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rgb: string,
  opacity: number,
) {
  let image = profiles.get(rgb);
  if (!image) {
    image = document.createElement("canvas");
    image.width = image.height = 64;
    const brush = image.getContext("2d")!;
    const gradient = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [radius, alpha] of [
      [0, 1],
      [0.18, 0.78],
      [0.42, 0.32],
      [0.7, 0.055],
      [1, 0],
    ]) {
      gradient.addColorStop(radius, `rgba(${rgb},${alpha})`);
    }
    brush.fillStyle = gradient;
    brush.fillRect(0, 0, 64, 64);
    profiles.set(rgb, image);
  }
  const exposure = ctx.globalAlpha;
  ctx.globalAlpha *= opacity;
  ctx.drawImage(image, x - rx, y - ry, rx * 2, ry * 2);
  ctx.globalAlpha = exposure;
}

const ivory = "251,238,211";
const dust = "207,178,146";
const blue = "151,187,209";

const comet: Painter = (ctx, t) => {
  ctx.translate(18 - 48 * t, 7 - 15 * t);
  ctx.rotate(0.13);
  // The broad dust fan curves away from the narrower ion tail.
  for (let i = 65; i >= 1; i--) {
    const s = i / 65;
    const fade = Math.pow(1 - s, 1.6);
    light(ctx, 66 * s, 16 * s * s, 2 + 10 * s, 1 + 7 * s, dust, 0.22 * fade);
    light(
      ctx,
      80 * s,
      -3 * s + Math.sin(s * 8 + t * 3) * s,
      2 + 6 * s,
      0.65 + 1.7 * s,
      blue,
      0.15 * fade,
    );
  }
  light(ctx, 0, 0, 8, 6, "171,204,189", 0.53);
  light(ctx, 0, 0, 2.4, 1.9, ivory, 1);
};

const supernova: Painter = (ctx, t) => {
  // Seen at stellar distance: a fast rise and a long, cooling afterglow.
  const intensity = (1 - Math.exp(-20 * t)) * Math.exp(-3.1 * t);
  light(
    ctx,
    0,
    0,
    13 + 13 * intensity,
    13 + 13 * intensity,
    blue,
    intensity * 0.51,
  );
  light(
    ctx,
    0,
    0,
    5 + 6 * intensity,
    5 + 6 * intensity,
    dust,
    0.26 + intensity * 0.56,
  );
  light(ctx, 0, 0, 1.2 + 2.9 * intensity, 1.2 + 2.9 * intensity, ivory, 0.9);
  const echo = 5 + 22 * t;
  for (let i = 0; i < 57; i++) {
    const angle = i * 2.39996;
    const radius =
      echo * (0.87 + 0.11 * Math.sin(angle * 3) + 0.06 * Math.cos(i * 5));
    light(
      ctx,
      Math.cos(angle) * radius,
      Math.sin(angle) * radius * 0.76,
      2 + t * 2,
      1.8 + t,
      dust,
      0.11 * Math.sin(Math.PI * t),
    );
  }
};

const meteorShower: Painter = (ctx, t) => {
  for (let i = 0; i < 12; i++) {
    const age =
      (t - (i + 0.3 * Math.sin(i * 9)) * 0.072) / (0.09 + 0.035 * (i % 3));
    if (age <= 0 || age >= 1) continue;
    const angle = 0.22 + ((i * 2.39996) % 1) * 0.65;
    const distance = 17 + ((i * 37) % 83) + age * (45 + ((i * 7) % 27));
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    const x = dx * distance - 67,
      y = dy * distance - 38;
    const strength = Math.sin(Math.PI * age);
    const length = (12 + 24 * strength) * (1 - 0.14 * (i % 3));
    const trail = ctx.createLinearGradient(
      x - dx * length,
      y - dy * length,
      x,
      y,
    );
    trail.addColorStop(0, "#bdd2dc00");
    trail.addColorStop(0.65, `rgba(192,204,204,${strength * 0.4})`);
    trail.addColorStop(1, `rgba(252,240,210,${strength * 0.95})`);
    ctx.strokeStyle = trail;
    ctx.lineWidth = 0.65 + 0.35 * (i % 2);
    ctx.beginPath();
    ctx.moveTo(x - dx * length, y - dy * length);
    ctx.lineTo(x, y);
    ctx.stroke();
    light(ctx, x, y, 1.9, 1.5, ivory, strength * 0.85);
  }
};

const gammaBurst: Painter = (ctx, t) => {
  ctx.rotate(-0.41);
  const flare = Math.exp(-Math.pow((t - 0.25) / 0.15, 2));
  for (const direction of [-1, 1]) {
    for (let i = 1; i < 36; i++) {
      const s = i / 36;
      const beam = Math.pow(1 - s, 2) * (0.15 + 0.6 * flare);
      const length = direction > 0 ? 42 : 24;
      light(
        ctx,
        direction * length * s,
        0.35 * Math.sin(s * 7),
        2.4,
        0.55 + 1.7 * s,
        blue,
        beam * 0.26,
      );
    }
  }
  light(ctx, 0, 0, 9 + 8 * flare, 8 + 6 * flare, blue, 0.22 + 0.42 * flare);
  light(ctx, 0, 0, 1.5 + 1.7 * flare, 1.5 + 1.7 * flare, ivory, 0.8);
};

const plasma: Painter = (ctx, t) => {
  // Abstract microscopic vignette, rendered as a low-contrast turbulent glow.
  const spread = 6 + t * 11;
  for (let i = 0; i < 48; i++) {
    const angle = i * 2.39996 + t * (i % 2 ? 1 : -1) * 0.85;
    const r = spread * Math.sqrt((i + 0.5) / 48);
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r * 0.63 + Math.sin(x * 0.22 + t * 3) * 2.5;
    light(ctx, x, y, 3.5, 2.3, i % 3 === 0 ? blue : dust, 0.17 * (1 - 0.6 * t));
  }
};

const sequence = [
  { paint: supernova, duration: 8.5, depth: 0.8 },
  { paint: meteorShower, duration: 7, depth: 1.28 },
  { paint: gammaBurst, duration: 6.5, depth: 0.77 },
  { paint: plasma, duration: 8, depth: 0.88 },
  { paint: comet, duration: 13, depth: 1.15 },
];
const cycle = sequence.reduce((sum, event) => sum + event.duration, 0);
const desktop = [
  [0.36, 0.19],
  [0.45, 0.83],
  [0.89, 0.37],
  [0.28, 0.12],
  [0.33, 0.69],
  [0.77, 0.11],
  [0.89, 0.6],
];
const mobile = [
  [0.27, 0.18],
  [0.65, 0.71],
  [0.82, 0.24],
  [0.22, 0.66],
  [0.38, 0.12],
  [0.43, 0.74],
  [0.16, 0.26],
];

export function drawCosmicEvent(
  ctx: CanvasRenderingContext2D,
  seconds: number,
  width: number,
  height: number,
) {
  let within = seconds % cycle;
  let index = 0;
  while (index < sequence.length - 1 && within >= sequence[index].duration) {
    within -= sequence[index++].duration;
  }
  const event = sequence[index];
  const phase = within / event.duration;
  const anchors = width <= 700 ? mobile : desktop;
  const [x, y] =
    anchors[
      (Math.floor(seconds / cycle) * sequence.length + index) % anchors.length
    ];
  const scale =
    Math.max(0.58, Math.min(1.58, Math.min(width / 820, height / 660))) *
    event.depth;
  ctx.save();
  ctx.translate(x * width, y * height);
  ctx.scale(scale, scale);
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = Math.min(1, phase * 7, (1 - phase) * 6) * 0.9;
  event.paint(ctx, phase);
  ctx.restore();
}
