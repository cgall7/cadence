import * as THREE from 'three';

export function mountWreath(canvas: HTMLCanvasElement, onReady: (ready: boolean) => void) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) throw new Error('WebGL 2 unavailable');
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(33, 1, .1, 30);
  const wreath = new THREE.Group();
  scene.add(wreath, new THREE.HemisphereLight(0xc5b8ff, 0x423223, 2));
  const rim = new THREE.DirectionalLight(0xaf91ff, 2.8);
  rim.position.set(3, 4, -4);
  scene.add(rim);
  const key = new THREE.DirectionalLight(0xffd8ad, 2.1);
  key.position.set(-4, 4, 5);
  scene.add(key);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, parent = wreath) {
    geometries.push(geometry);
    materials.push(material);
    const object = new THREE.Mesh(geometry, material);
    parent.add(object);
    return object;
  }

  const brass = new THREE.MeshStandardMaterial({ color: 0xaf7846, roughness: .34, metalness: .55 });
  const ring = mesh(new THREE.TorusGeometry(1.13, .10, 12, 64), brass);
  ring.rotation.x = -Math.PI / 2;
  const leafGeometry = new THREE.SphereGeometry(1, 6, 4);
  const leafMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .63 });
  const leaves = new THREE.InstancedMesh(leafGeometry, leafMaterial, 180);
  geometries.push(leafGeometry);
  materials.push(leafMaterial);
  wreath.add(leaves);
  const leaf = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < leaves.count; i++) {
    const angle = i * 2.39996;
    const radius = 1.10 + .19 * Math.sin(i * 19.3);
    leaf.position.set(Math.cos(angle) * radius, .07 + .085 * Math.cos(i * 13.2), Math.sin(angle) * radius);
    leaf.rotation.set(.35 * Math.sin(i), -angle + .5 * Math.cos(i * 2), -.35 * Math.cos(i));
    leaf.scale.set(.23 + .085 * Math.sin(i * 3), .035, .065);
    leaf.updateMatrix();
    leaves.setMatrixAt(i, leaf.matrix);
    leaves.setColorAt(i, color.setHSL(.31 + .08 * Math.sin(i * 7), .40, .21 + .085 * Math.cos(i * 11)));
  }
  const wick = new THREE.MeshStandardMaterial({ color: 0x21111e });
  const paleFlame = new THREE.MeshBasicMaterial({ color: 0xfff4bf, toneMapped: false });
  const outerFlame = new THREE.MeshBasicMaterial({ color: 0xffa84e, toneMapped: false });
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = haloCanvas.height = 64;
  const haloContext = haloCanvas.getContext('2d')!;
  const gradient = haloContext.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,203,130,.88)');
  gradient.addColorStop(.32, 'rgba(255,162,67,.36)');
  gradient.addColorStop(1, 'rgba(255,131,70,0)');
  haloContext.fillStyle = gradient;
  haloContext.fillRect(0, 0, 64, 64);
  const haloTexture = new THREE.CanvasTexture(haloCanvas);
  haloTexture.colorSpace = THREE.SRGBColorSpace;
  const waxes = [0x8351bf, 0x624294, 0xd978a2, 0xa285d4].map(color =>
    new THREE.MeshStandardMaterial({ color, roughness: .46, metalness: .03 }));
  const positions = [[-.84,.46], [.61,-.81], [.87,.58], [-.64,-.83]];
  const candles = positions.map(([x,z], index) => {
    const candle = new THREE.Group();
    const height = [1.15, .95, .79, 1.23][index];
    candle.position.set(x, .06, z);
    wreath.add(candle);
    const profile = [[0,0],[.22,0],[.245,.04],[.237,height-.05],[.216,height],[.15,height-.01],[0,height-.04]];
    mesh(new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r,y)), 32), waxes[index], candle);
    const holder = mesh(new THREE.CylinderGeometry(.29,.27,.10,32), brass, candle);
    holder.position.y = .055;
    const darkWick = mesh(new THREE.CylinderGeometry(.017,.02,.11,8), wick, candle);
    darkWick.position.y = height + .025;
    const fire = new THREE.Group();
    fire.position.y = height + .07;
    candle.add(fire);
    const shell = [[0,0],[.069,.045],[.091,.13],[.062,.23],[.025,.31],[0,.39]];
    mesh(new THREE.LatheGeometry(shell.map(([r,y]) => new THREE.Vector2(r,y)), 20), outerFlame, fire);
    const core = mesh(new THREE.SphereGeometry(1,16,12), paleFlame, fire);
    core.scale.set(.067,.116,.067);
    core.position.set(0,.105,.022);
    const haloMaterial = new THREE.SpriteMaterial({
      map: haloTexture, opacity: .52, depthWrite: false, toneMapped: false,
    });
    materials.push(haloMaterial);
    const halo = new THREE.Sprite(haloMaterial);
    halo.position.y = .16;
    halo.scale.setScalar(.83);
    fire.add(halo);
    const light = new THREE.PointLight(0xffa057, 2.0, 4, 2);
    light.position.y = height + .23;
    candle.add(light);
    return { fire, light, halo };
  });

  let week = 1;
  let pulse = 0;
  let pulseStart = 0;
  let angle = -.15;
  let targetAngle = angle;
  let drag: { id: number; x: number; angle: number } | undefined;
  let frame = 0;
  let animateUntil = performance.now() + 3600;
  let inView = true;
  let lost = false;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function draw(now: number) {
    if (lost) return;
    const time = motion.matches ? 0 : now / 1000;
    const fade = motion.matches ? 0 : pulse * Math.max(0, 1 - (now - pulseStart) / 850) ** 2;
    angle = motion.matches ? -.15 : THREE.MathUtils.lerp(angle, targetAngle, .15);
    wreath.rotation.y = angle;
    candles.forEach(({ fire, light, halo }, index) => {
      const active = index < week;
      fire.visible = active;
      const flicker = Math.sin(time * 8.3 + index * 2.4);
      fire.scale.y = 1 + flicker * .055 + fade * .17;
      halo.material.opacity = .52 + fade * .47;
      fire.rotation.z = flicker * .085;
      light.intensity = active ? 2.4 + flicker * .2 + fade * 3.1 : 0;
    });
    renderer.render(scene, camera);
  }

  function tick(now: number) {
    frame = 0;
    if (!inView || document.hidden || lost) return;
    draw(now);
    if (!motion.matches && now < animateUntil) frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (inView && !document.hidden && !lost) frame = requestAnimationFrame(tick);
  }

  function resize() {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const aspect = width / height;
    const distance = Math.max(1, .78 / aspect);
    camera.aspect = aspect;
    camera.position.set(0, 2.85 * distance, 4.8 * distance);
    camera.lookAt(0, .65, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    sync();
  }

  function start(event: PointerEvent) {
    if (motion.matches || event.button !== 0 || drag) return;
    drag = { id: event.pointerId, x: event.clientX, angle: targetAngle };
    canvas.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent) {
    if (drag?.id !== event.pointerId || motion.matches) return;
    targetAngle = drag.angle + (event.clientX - drag.x) * .015;
    animateUntil = performance.now() + 450;
    sync();
  }
  function end(event: PointerEvent) {
    if (drag?.id === event.pointerId) drag = undefined;
  }
  function contextLost(event: Event) {
    event.preventDefault();
    lost = true;
    sync();
    onReady(false);
  }
  function contextRestored() {
    lost = false;
    resize();
    draw(performance.now());
    onReady(true);
  }

  const size = new ResizeObserver(resize);
  size.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  });
  visibility.observe(canvas);
  canvas.addEventListener('pointerdown', start);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('lostpointercapture', end);
  canvas.addEventListener('webglcontextlost', contextLost);
  canvas.addEventListener('webglcontextrestored', contextRestored);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  resize();

  return {
    update(nextWeek: number) {
      week = nextWeek;
      draw(performance.now());
    },
    respond(amount: number) {
      pulse = amount;
      pulseStart = performance.now();
      animateUntil = pulseStart + 950;
      sync();
    },
    dispose() {
      cancelAnimationFrame(frame);
      size.disconnect();
      visibility.disconnect();
      canvas.removeEventListener('pointerdown', start);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('lostpointercapture', end);
      canvas.removeEventListener('webglcontextlost', contextLost);
      canvas.removeEventListener('webglcontextrestored', contextRestored);
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
      new Set(geometries).forEach(geometry => geometry.dispose());
      new Set(materials).forEach(material => material.dispose());
      haloTexture.dispose();
      leaves.dispose();
      renderer.dispose();
    },
  };
}
