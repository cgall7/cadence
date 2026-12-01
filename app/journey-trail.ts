import * as THREE from 'three';
import { trailLegs, trailStart, trailStops } from '../lib/journey';

// Distance along the traced polyline keeps the light on the stonework at hairpins.
const path = new THREE.CurvePath<THREE.Vector2>();
const stopDistances = [0];
let lastPoint = new THREE.Vector2(...trailStart);
for (const leg of trailLegs) {
  for (const [x, y] of leg) {
    const nextPoint = new THREE.Vector2(x, y);
    path.add(new THREE.LineCurve(lastPoint, nextPoint));
    lastPoint = nextPoint;
  }
  stopDistances.push(path.getLength());
}
const stopOffsets = stopDistances.map(distance => distance / path.getLength());
const tailCount = 20;
const sparkCount = 18;

export function mountJourneyTrail(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const pixelRatio = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(pixelRatio);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 20);
  camera.position.z = 5;
  const halfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

  const count = tailCount + sparkCount;
  const positions = new THREE.Float32BufferAttribute(count * 3, 3);
  const diameters = new THREE.Float32BufferAttribute(count, 1);
  const strengths = new THREE.Float32BufferAttribute(count, 1);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', positions);
  geometry.setAttribute('diameter', diameters);
  geometry.setAttribute('strength', strengths);
  const light = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { pixelRatio: { value: pixelRatio } },
    vertexShader: `
      attribute float diameter;
      attribute float strength;
      uniform float pixelRatio;
      varying float intensity;
      void main() {
        vec4 viewPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewPos;
        gl_PointSize = diameter * pixelRatio * (5.0 / -viewPos.z);
        intensity = strength;
      }`,
    fragmentShader: `
      varying float intensity;
      void main() {
        float radius = length(gl_PointCoord - 0.5) * 2.0;
        float core = 1.0 - smoothstep(0.18, 0.39, radius);
        float glow = 1.0 - smoothstep(0.0, 1.0, radius);
        vec3 gold = mix(vec3(1.0, 0.62, 0.24), vec3(1.0, 0.97, 0.8), core);
        gl_FragColor = vec4(gold, intensity * max(core, glow * glow * 0.80));
      }`,
  });
  const points = new THREE.Points(geometry, light);
  points.frustumCulled = false;
  scene.add(points);

  const position = new THREE.Vector2();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = -1;
  let from = 0;
  let to = 0;
  let current = 0;
  let elapsed = 0;
  let previousFrame = 0;
  let duration = 0;
  let frame = 0;
  let lost = false;

  function settle() {
    cancelAnimationFrame(frame);
    current = to;
    delete canvas.dataset.traveling;
    if (!lost) renderer.clear();
  }

  function routeOffset(elapsed: number) {
    const progress = THREE.MathUtils.smoothstep(elapsed, 0, duration);
    return THREE.MathUtils.lerp(from, to, progress);
  }

  function draw(now: number) {
    // The first GPU upload can cost a frame on a phone. Keep the light on the
    // trail through a long frame even when the selected destination is ready.
    elapsed += Math.min(64, Math.max(0, now - previousFrame));
    previousFrame = now;
    const arrival = THREE.MathUtils.clamp((elapsed - duration) / 360, 0, 1);
    if (arrival >= 1 || reduce.matches || document.hidden || lost) {
      settle();
      return;
    }
    current = routeOffset(elapsed);
    for (let i = 0; i < tailCount; i++) {
      path.getPoint(routeOffset(elapsed - i * 6), position);
      const amount = 1 - i / tailCount;
      positions.setXYZ(i, (position.x / 384 - 1) * 5 * halfFov * camera.aspect, (1 - position.y / 256) * 5 * halfFov, 0);
      diameters.setX(i, 4 + amount * 17);
      strengths.setX(i, amount * (1 - arrival));
    }

    const [x, y] = trailStops[selected];
    const pixelInWorld = 10 * halfFov / Math.max(1, canvas.clientHeight);
    for (let i = 0; i < sparkCount; i++) {
      const angle = i * 2.39996;
      const depth = Math.sin(i * 1.73) * 0.75;
      const spread = (11 + arrival * (9 + i % 12)) * pixelInWorld;
      const halfHeight = (5 - depth) * halfFov;
      const index = tailCount + i;
      positions.setXYZ(index,
        (x / 50 - 1) * halfHeight * camera.aspect + Math.cos(angle) * spread,
        (1 - y / 50) * halfHeight + Math.sin(angle) * spread,
        depth);
      diameters.setX(index, 3 + i % 6);
      strengths.setX(index, elapsed >= duration ? 1 - arrival : 0);
    }
    positions.needsUpdate = true;
    diameters.needsUpdate = true;
    strengths.needsUpdate = true;
    renderer.render(scene, camera);
    frame = requestAnimationFrame(draw);
  }

  function resize() {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function select(index: number) {
    if (stopOffsets[index] == null || index === selected) return;
    const firstSelection = selected === -1;
    selected = index;
    from = current;
    to = stopOffsets[index];
    cancelAnimationFrame(frame);
    if (firstSelection || reduce.matches || document.hidden || lost) {
      settle();
      return;
    }
    duration = 320 + 440 * Math.sqrt(Math.abs(to - from));
    elapsed = 0;
    previousFrame = performance.now();
    canvas.dataset.traveling = 'true';
    draw(previousFrame);
  }

  function lose(event: Event) {
    event.preventDefault();
    lost = true;
    delete canvas.dataset.depth;
    settle();
  }
  function restore() {
    lost = false;
    renderer.setClearColor(0x000000, 0);
    resize();
    settle();
    canvas.dataset.depth = 'ready';
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  if (!reduce.matches) renderer.compile(scene, camera);
  canvas.dataset.depth = 'ready';
  reduce.addEventListener('change', settle);
  document.addEventListener('visibilitychange', settle);
  canvas.addEventListener('webglcontextlost', lose);
  canvas.addEventListener('webglcontextrestored', restore);
  return { select, dispose() {
    settle();
    observer.disconnect();
    reduce.removeEventListener('change', settle);
    document.removeEventListener('visibilitychange', settle);
    canvas.removeEventListener('webglcontextlost', lose);
    canvas.removeEventListener('webglcontextrestored', restore);
    delete canvas.dataset.depth;
    geometry.dispose();
    light.dispose();
    renderer.dispose();
  } };
}
