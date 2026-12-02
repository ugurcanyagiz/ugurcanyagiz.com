// Longitudes and latitudes refer to the artwork's texture coordinates.
// Each milestone has a persistent anchor; the signed longitude also sets its route.
const sites = [
  [-32, -19, 24, 24],
  [127, -16, 22, 26],
  [41, -27, -14, 19],
  [-135, 4, -26, 27],
  [-44, 6, 17, 33],
  [139, -12, 24, 20],
  [30, -22, -18, 25],
  [-128, -8, -20, 24],
];
const radians = Math.PI / 180;
type Point = { x: number; y: number; z: number };

function arc(site: number[]) {
  const [lon, lat, endLon, endLat] = site;
  const lift = Math.abs(lon) > 90 ? 0.34 : 0.14;
  return Array.from({ length: 81 }, (_, i) => {
    const t = i / 80,
      arch = Math.sin(Math.PI * t);
    const longitude = (lon + (endLon - lon) * t) * radians;
    const latitude = (lat + (endLat - lat) * t + 7 * arch) * radians;
    const radius = 1 + lift * arch;
    return {
      x: radius * Math.cos(latitude) * Math.sin(longitude),
      y: radius * Math.sin(latitude),
      z: radius * Math.cos(latitude) * Math.cos(longitude),
    };
  });
}

const routes = sites.map(arc);
const visible = (p: Point) => p.z >= 0 || p.x * p.x + p.y * p.y >= 1;
const sx = (p: Point) => 50 + 50 * p.x;
const sy = (p: Point) => 50 - 50 * p.y;
const mix = (a: Point, b: Point, t: number) => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  z: a.z + (b.z - a.z) * t,
});

function crossing(a: Point, b: Point) {
  let lo = a,
    hi = b;
  const startVisible = visible(a);
  for (let i = 0; i < 9; i++) {
    const mid = mix(lo, hi, 0.5);
    if (visible(mid) === startVisible) lo = mid;
    else hi = mid;
  }
  return mix(lo, hi, 0.5);
}

export function createSurfaceAnnotation(layer: HTMLElement) {
  const events: string[][] = JSON.parse(layer.dataset.events!);
  const path = layer.querySelector<SVGPathElement>(".track")!;
  const pin = layer.querySelector<SVGGElement>(".pin")!;
  const label = layer.querySelector<HTMLElement>(".event-label")!;
  const topic = label.querySelector("span")!,
    year = label.querySelector("b")!,
    title = label.querySelector("strong")!;
  let bag: number[] = [];
  let current = -1,
    started = 0;

  function next(now: number) {
    if (!bag.length) {
      bag = events.map((_, i) => i);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag.at(-1) === current)
        [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
    }
    current = bag.pop()!;
    [topic.textContent, year.textContent, title.textContent] = events[current];
    started = now;
  }

  return (yaw: number, pitch: number, now: number, still: boolean) => {
    if (current < 0 || (!still && now - started >= 7100)) next(now);
    const age = still ? 3 : (now - started) / 1000;
    const cy = Math.cos(yaw),
      sYaw = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    // The fragment shader samples yaw(pitch(view)); invert those rotations in reverse order.
    const points = routes[current].map((p) => {
      const z = sYaw * p.x + cy * p.z;
      return {
        x: cy * p.x - sYaw * p.z,
        y: cp * p.y + sp * z,
        z: -sp * p.y + cp * z,
      };
    });
    const origin = points[0],
      end = points[points.length - 1];
    const progress = Math.min(1, age / 1.45);
    const head = (points.length - 1) * progress * (2 - progress);
    const commands: string[] = [];
    const vertex = (command: string, p: Point) =>
      commands.push(command + sx(p).toFixed(2) + " " + sy(p).toFixed(2));
    if (visible(origin)) vertex("M", origin);
    for (let i = 1; i <= Math.ceil(head); i++) {
      const a = points[i - 1],
        b = i > head ? mix(a, points[i], head - i + 1) : points[i];
      if (visible(a) !== visible(b))
        vertex(visible(a) ? "L" : "M", crossing(a, b));
      if (visible(b)) vertex("L", b);
    }
    const opacity = Math.max(0, Math.min(1, age / 0.22, (7.1 - age) / 0.48));
    path.setAttribute("d", commands.join(" "));
    path.style.opacity = String(opacity);
    pin.setAttribute("transform", `translate(${sx(origin)} ${sy(origin)})`);
    pin.style.opacity = String(
      opacity * Math.max(0, Math.min(1, origin.z * 12)),
    );
    // Keep the card upright. Shift its box near the limb while retaining the attachment on its bottom edge.
    const halfWidth = (label.offsetWidth * 50) / Math.max(1, layer.clientWidth);
    label.style.left =
      Math.max(halfWidth, Math.min(100 - halfWidth, sx(end))) + "%";
    label.style.top = sy(end) + "%";
    label.style.opacity = String(
      opacity * Math.max(0, Math.min(1, (age - 1.05) / 0.4, end.z * 12)),
    );
  };
}
