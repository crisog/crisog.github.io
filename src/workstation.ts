import * as THREE from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { setupSound } from "./workstation-sound";

const BOOT_MS = 1100;
const SHUTDOWN_MS = 480;
const KEY_TRAVEL = 0.068;

function surface() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 824;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Cannot create the CRT texture");
  }
  return ctx;
}

function screenTexture(ctx: CanvasRenderingContext2D) {
  const map = new THREE.CanvasTexture(ctx.canvas);
  map.flipY = false;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function makeReflections() {
  const ctx = surface();
  ctx.fillStyle = "#070504";
  ctx.fillRect(0, 0, 1024, 824);
  ctx.filter = "blur(10px)";
  ctx.fillStyle = "#483b2d";
  ctx.translate(772, 96);
  ctx.transform(1, 0.2, 0.1, 1, 0, 0);
  for (const x of [0, 92]) {
    for (const y of [0, 98]) {
      ctx.fillRect(x, y, 68, 72);
    }
  }
  const map = screenTexture(ctx);
  return new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

function createDisplay(portrait: HTMLImageElement) {
  const ctx = surface();
  const map = screenTexture(ctx);
  const material = new THREE.MeshBasicMaterial({ map });
  const phosphor = surface();
  phosphor.fillStyle = "black";
  phosphor.fillRect(0, 0, 1024, 824);
  phosphor.drawImage(portrait, 148, 96, 728, 728);
  const fade = phosphor.createLinearGradient(148, 0, 876, 0);
  fade.addColorStop(0, "black");
  fade.addColorStop(0.1, "transparent");
  fade.addColorStop(0.9, "transparent");
  fade.addColorStop(1, "black");
  phosphor.fillStyle = fade;
  phosphor.fillRect(0, 0, 1024, 824);
  phosphor.globalCompositeOperation = "multiply";
  phosphor.fillStyle = "#ffb739";
  phosphor.fillRect(0, 0, 1024, 824);
  phosphor.globalCompositeOperation = "lighter";
  const edge = phosphor.createRadialGradient(512, 412, 135, 512, 412, 582);
  edge.addColorStop(0, "#170600");
  edge.addColorStop(0.78, "#531600");
  edge.addColorStop(1, "#ff7900");
  phosphor.fillStyle = edge;
  phosphor.fillRect(0, 0, 1024, 824);
  phosphor.globalCompositeOperation = "source-over";
  phosphor.fillStyle = "rgba(40, 8, 0, .46)";
  for (let y = 0; y < 824; y += 5) {
    phosphor.fillRect(0, y, 1024, 1.6);
  }

  function draw(power: number) {
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, 1024, 824);
    if (power > 0) {
      const width = 1024 * THREE.MathUtils.smoothstep(power, 0, 0.28);
      const height = 4 + 820 * THREE.MathUtils.smoothstep(power, 0.28, 0.92);
      const left = 512 - width / 2;
      const top = 412 - height / 2;
      ctx.save();
      ctx.shadowColor = "#ff7800";
      ctx.shadowBlur = 30;
      ctx.fillStyle = "#ffdc72";
      ctx.fillRect(left, top, width, height);
      ctx.globalAlpha = THREE.MathUtils.smoothstep(power, 0.32, 0.98);
      ctx.drawImage(phosphor.canvas, left, top, width, height);
      ctx.restore();
    }
    map.needsUpdate = true;
  }

  return { material, draw };
}

function getPart(model: THREE.Object3D, name: string) {
  const part = model.getObjectByName(name);
  if (
    !(part instanceof THREE.Mesh) ||
    !(part.material instanceof THREE.MeshStandardMaterial)
  ) {
    throw new Error(`Missing workstation mesh: ${name}`);
  }
  return part;
}

function lightScene(scene: THREE.Scene) {
  const rim = new THREE.SpotLight(0xffd3ad, 22, 9, 0.65, 0.94);
  rim.target.position.set(0, 4, 0);

  rim.position.set(-2, 7, -3);
  const fill = new THREE.PointLight(0xffe8cf, 17, 11);
  fill.position.set(3, 6, 3);
  const edge = new THREE.PointLight(0xffd5af, 6, 6);
  edge.position.set(-4, 4, -0.2);
  const rake = new THREE.PointLight(0xffcf91, 1.35, 3.7);
  rake.position.set(-1.65, 1.43, -0.45);

  const backlight = new THREE.PointLight(0xff860e, 0, 4.5);
  backlight.position.set(0, 1.8, 0.51);
  const lamp = new THREE.PointLight(0xff8500, 0, 1.1);

  scene.add(
    rim,
    rim.target,
    edge,
    rake,
    fill,
    backlight,
    lamp,
    new THREE.AmbientLight(0xffe0c3, 0.065),
  );
  return { lamp, backlight };
}

function texturePlastic(model: THREE.Object3D) {
  const grain = new THREE.DataTexture(
    crypto.getRandomValues(new Uint8Array(128 * 128)),
    128,
    128,
    THREE.RedFormat,
  );
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.magFilter = THREE.LinearFilter;
  grain.minFilter = THREE.LinearMipmapLinearFilter;
  grain.generateMipmaps = true;
  grain.needsUpdate = true;
  model.traverse((part) => {
    if (
      !(part instanceof THREE.Mesh) ||
      !(part.material instanceof THREE.MeshStandardMaterial)
    ) {
      return;
    }
    const material = part.material;
    if (
      material.name === "Graphite ABS" ||
      material.name === "Double shot PBT"
    ) {
      material.bumpMap = grain;
      material.bumpScale = 0.128;
      material.roughness = 0.43;
    }
  });
}

type WorkstationParams = {
  canvas: HTMLCanvasElement;
  button: HTMLButtonElement;
  sound: HTMLButtonElement;
  desktop: HTMLElement;
  shutdown: HTMLButtonElement;
};

export async function showWorkstation({
  canvas,
  button,
  sound,
  desktop,
  shutdown,
}: WorkstationParams) {
  const renderer = new THREE.WebGPURenderer({
    canvas,
    antialias: true,
    alpha: false,
  });
  const portrait = new Image();
  portrait.src = "/workstation/portrait.png";
  const [model] = await Promise.all([
    new GLTFLoader().loadAsync("/workstation/computer.glb"),
    renderer.init(),
    portrait.decode(),
  ]);
  const scene = new THREE.Scene();
  texturePlastic(model.scene);
  scene.add(model.scene);
  const key = getPart(model.scene, "Start");
  const rest = key.position.clone();
  key.material.roughness = 0.44;
  const reflection = makeReflections();
  getPart(model.scene, "Glass").material = reflection;
  const display = createDisplay(portrait);
  const screen = getPart(model.scene, "Display");
  screen.material = display.material;
  const bounds = new THREE.Box3().setFromObject(screen);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const { lamp, backlight } = lightScene(scene);
  lamp.position.copy(rest);
  lamp.position.y += 0.25;
  lamp.position.z += 0.09;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  const desktopView = new THREE.Vector3(0, center.y, 8.7);
  const aim = new THREE.Vector3();
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = new THREE.Vector2();
  const view = new THREE.Vector2();
  const projected = new THREE.Vector3();
  let on = false;
  let switching = false;
  let started = 0;
  let power = 0;
  let dirty = true;
  let previous = 0;
  display.draw(0);

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = THREE.MathUtils.radToDeg(
      2 * Math.atan(Math.max(0.231, 0.274 / camera.aspect)),
    );
    camera.updateProjectionMatrix();
    dirty = true;
  }

  function positionKey() {
    key.localToWorld(projected.set(0, 0.23, 0)).project(camera);
    const scale =
      (canvas.clientHeight * camera.projectionMatrix.elements[5]) /
      (2 * camera.position.length());
    button.hidden = projected.y < -1 || projected.x > 1;
    button.style.left = `${(1 + projected.x) * 50}%`;
    button.style.top = `${(1 - projected.y) * 50}%`;
    button.style.width = `${scale * 1.03}px`;
    button.style.height = `${scale * 0.37}px`;
  }

  const playPower = setupSound(sound);

  function toggle() {
    if (switching) {
      return;
    }
    switching = true;
    desktop.hidden = true;
    started = performance.now();
    playPower(!on);
  }

  function animatePower(now: number) {
    const duration = on ? SHUTDOWN_MS : BOOT_MS;
    const progress = motion.matches
      ? 1
      : THREE.MathUtils.clamp((now - started) / duration, 0, 1);
    const press = Math.min(progress * 4, 1);
    key.position.copy(rest);
    key.translateY(-KEY_TRAVEL * Math.sin(press * Math.PI));
    power = on ? 1 - progress : progress;
    display.draw(power);
    backlight.intensity = 7 * power;
    reflection.opacity = 1 - power * 0.84;
    if (progress === 1) {
      on = !on;
      switching = false;
      button.ariaLabel = on ? "Power key" : "Start computer";
      desktop.hidden = !on;
    }
  }

  function frame(now: number) {
    const elapsed = Math.min(now - previous, 100);
    const moving = view.distanceToSquared(pointer) > 0.00001;
    if (
      !dirty &&
      !switching &&
      !moving &&
      (motion.matches || on || elapsed < 33)
    ) {
      return;
    }
    previous = now;
    if (switching) {
      animatePower(now);
    }
    view.lerp(pointer, 1 - Math.exp(-elapsed / 180));
    const zoom = THREE.MathUtils.smoothstep(power, 0.13, 1);
    camera.position.set(2.95 + view.x * 0.85, 5.65 + view.y * 0.45, 13.75);
    camera.position.lerp(desktopView, zoom);
    camera.lookAt(aim.set(-0.19, 1.96, 0).lerp(center, zoom));
    camera.updateMatrixWorld();
    if (on && !switching) {
      const distance = desktopView.z - center.z;
      const pixelsPerUnit =
        (canvas.clientHeight * camera.projectionMatrix.elements[5]) /
        (2 * distance);
      desktop.style.width = `${size.x * pixelsPerUnit}px`;
      desktop.style.height = `${size.y * pixelsPerUnit}px`;
    }
    positionKey();
    reflection.map?.offset.set(view.x * 0.052, -view.y * 0.034);
    const pulse = motion.matches ? 0 : Math.sin(now * 0.0025);
    const glow = THREE.MathUtils.lerp(1 + 0.28 * pulse, 0.21, power);
    key.material.emissiveIntensity = glow;
    lamp.intensity = 0.92 * glow;
    renderer.render(scene, camera);
    dirty = false;
  }

  resize();
  frame(performance.now());
  button.addEventListener("click", toggle);
  shutdown.addEventListener("click", toggle);
  window.addEventListener("keydown", (event) => {
    if (
      event.key === "Enter" &&
      (event.target === document.body || event.target === button)
    ) {
      event.preventDefault();
      if (!event.repeat) {
        toggle();
      }
    }
  });
  window.addEventListener("pointermove", (event) => {
    if (!on && !motion.matches && event.pointerType === "mouse") {
      pointer.set(
        (event.clientX / innerWidth) * 2 - 1,
        1 - (event.clientY / innerHeight) * 2,
      );
    }
  });
  window.addEventListener("resize", resize);
  await renderer.setAnimationLoop(frame);
}
