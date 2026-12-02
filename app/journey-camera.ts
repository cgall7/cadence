import { trailLegs, trailStart } from '../lib/journey.ts';

type Point = { x: number; y: number };
type Pose = Point & { zoom: number };

const route = [{ x: Number(trailStart[0]), y: Number(trailStart[1]), distance: 0 }];
const stops = [0];
for (const leg of trailLegs) {
  for (const [x, y] of leg) {
    const last = route[route.length - 1];
    route.push({ x, y, distance: last.distance + Math.hypot(x - last.x, y - last.y) });
  }
  stops.push(route[route.length - 1].distance);
}
const routeLength = stops[stops.length - 1];
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function ease(value: number) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

// Interpolate by the distance walked, including through the switchbacks.
function pointAt(distance: number): Point {
  const index = route.findIndex(p => p.distance >= distance);
  if (index < 0) return route[route.length - 1];
  if (index === 0) return route[0];
  const a = route[index - 1], b = route[index];
  const t = (distance - a.distance) / (b.distance - a.distance);
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) };
}

function frameAxis(view: number, size: number, coordinate: number, zoom: number) {
  const scaled = size * zoom;
  if (scaled <= view) return (view - scaled) / 2;
  return clamp(view / 2 - coordinate * scaled, view - scaled, 0);
}

export function createJourneyCamera(viewport: HTMLElement, plane: HTMLElement, canvas: HTMLCanvasElement, initialPosition: number) {
  const context = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let distance = stops[initialPosition];
  let destination = distance;
  let pose: Pose = { x: 0, y: 0, zoom: 1 };
  let frame = 0;
  let arrived: (() => void) | undefined;

  function cameraPose(point: Point, zoom: number): Pose {
    const w = plane.clientWidth, h = plane.clientHeight;
    const vw = viewport.clientWidth, vh = viewport.clientHeight;
    // Flex auto margins center a smaller sheet; a wider sheet starts at scrollLeft.
    const left = Math.max(0, (vw - w) / 2) - viewport.scrollLeft;
    const top = (vh - h) / 2 - viewport.scrollTop;
    return {
      x: frameAxis(vw, w, point.x / 768, zoom) - left,
      y: frameAxis(vh, h, point.y / 512, zoom) - top,
      zoom,
    };
  }
  function move(next: Pose) {
    pose = next;
    plane.style.transform = `translate3d(${pose.x}px,${pose.y}px,0) scale(${pose.zoom})`;
  }
  function sizes() {
    const w = plane.clientWidth, h = plane.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(w * dpr)), height = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
  }
  const resize = new ResizeObserver(sizes);
  resize.observe(plane);
  sizes();

  function comet(point: Point, start: number, direction: number, arrival: number) {
    if (!context) return;
    // The drawing and the artwork share the 768 × 512 traced coordinate system.
    context.setTransform(canvas.width / 768, 0, 0, canvas.height / 512, 0, 0);
    context.clearRect(0, 0, 768, 512);
    const pixel = 768 / Math.max(1, plane.clientWidth * pose.zoom);
    const length = Math.min(Math.abs(distance - start), 54 * pixel) * (1 - arrival);
    let previous = pointAt(distance - direction * length);
    context.lineCap = 'round';
    for (let i = 1; i <= 18; i++) {
      const amount = i / 18;
      const sample = pointAt(distance - direction * length * (1 - amount));
      context.beginPath();
      context.moveTo(previous.x, previous.y);
      context.lineTo(sample.x, sample.y);
      context.strokeStyle = `rgba(255,164,56,${amount * .47})`;
      context.lineWidth = (2 + amount * 8) * pixel;
      context.stroke();
      context.strokeStyle = `rgba(255,238,178,${amount * .97})`;
      context.lineWidth = (1 + amount * 2.8) * pixel;
      context.stroke();
      previous = sample;
    }
    context.save();
    context.translate(point.x, point.y);
    context.scale(pixel, pixel);
    const radius = 19 + 14 * Math.sin(Math.PI * arrival);
    const light = context.createRadialGradient(0, 0, 0, 0, 0, radius);
    light.addColorStop(0, '#fff9db');
    light.addColorStop(.16, '#ffe8a8');
    light.addColorStop(.39, '#ffc277a8');
    light.addColorStop(1, '#ff953600');
    context.fillStyle = light;
    context.fillRect(-radius, -radius, radius * 2, radius * 2);
    const ray = 8 + 10 * Math.sin(Math.PI * arrival);
    context.fillStyle = '#fffce4';
    context.beginPath();
    context.moveTo(0, -ray); context.lineTo(2, -2); context.lineTo(ray, 0); context.lineTo(2, 2);
    context.lineTo(0, ray); context.lineTo(-2, 2); context.lineTo(-ray, 0); context.lineTo(-2, -2);
    context.closePath(); context.fill();
    if (arrival > 0 && arrival < 1) {
      context.beginPath();
      context.arc(0, 0, 8 + 30 * ease(arrival), 0, 2 * Math.PI);
      context.lineWidth = 1.4;
      context.strokeStyle = `rgba(255,228,158,${.8 * (1 - arrival)})`;
      context.stroke();
    }
    context.restore();
  }

  function clear() {
    cancelAnimationFrame(frame);
    arrived = undefined;
    delete canvas.dataset.traveling;
    plane.style.removeProperty('transform');
    plane.style.removeProperty('transform-origin');
    plane.style.removeProperty('transition');
    pose = { x: 0, y: 0, zoom: 1 };
  }
  function finishImmediately() {
    const callback = arrived;
    if (!callback) return;
    distance = destination;
    clear();
    callback();
  }
  function visibilityChanged() { if (document.hidden) finishImmediately(); }
  document.addEventListener('visibilitychange', visibilityChanged);
  reduce.addEventListener('change', finishImmediately);
  return {
    travel(to: number, onArrival: () => void) {
      cancelAnimationFrame(frame);
      const wasTraveling = arrived !== undefined;
      destination = stops[to];
      arrived = onArrival;
      if (reduce.matches || document.hidden || !plane.clientWidth || !plane.clientHeight) {
        finishImmediately();
        return;
      }
      const end = destination;
      let start = distance;
      if (start === end && !wasTraveling) {
        // When the selected pin is tapped, enter along its own approach. The
        // hilltop at the start of the year is reached uphill from the first leg.
        const adjacent = stops[to === 0 ? 1 : to - 1];
        start += Math.sign(adjacent - end) * Math.min(112, Math.abs(adjacent - end) * .7);
      }
      const startingPose = pose;
      const direction = Math.sign(end - start);
      const duration = direction ? 970 + 680 * Math.sqrt(Math.abs(end - start) / routeLength) : 710;
      plane.style.transformOrigin = '0 0';
      plane.style.transition = 'none';
      canvas.dataset.traveling = 'true';
      const began = performance.now();
      function draw(now: number) {
        const t = clamp((now - began) / duration, 0, 1);
        const passage = ease(t / .78);
        const arrival = ease((t - .62) / .38);
        distance = mix(start, end, passage);
        const point = pointAt(distance);
        const cover = Math.max(1, viewport.clientWidth / plane.clientWidth, viewport.clientHeight / plane.clientHeight);
        const cruise = mix(startingPose.zoom, 1.12 * cover, ease(t / .3));
        // Hand off to the destination painting before the map loses definition.
        const zoom = mix(cruise, 1.55 * cover, arrival);
        const target = cameraPose(point, zoom);
        const catchUp = ease(t / .27);
        move({ x: mix(startingPose.x, target.x, catchUp), y: mix(startingPose.y, target.y, catchUp), zoom });
        comet(point, start, direction, arrival);
        if (t < 1) {
          frame = requestAnimationFrame(draw);
        } else {
          arrived = undefined;
          onArrival();
        }
      }
      draw(began);
    },
    reset(position: number) {
      clear();
      distance = destination = stops[position];
    },
    dispose() {
      clear();
      resize.disconnect();
      document.removeEventListener('visibilitychange', visibilityChanged);
      reduce.removeEventListener('change', finishImmediately);
    },
  };
}
