import * as THREE from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createRoom, startClock } from "./daylight";
import { createOrb } from "./orb";
import { setupService } from "./service";
import { watchWeather, type Weather } from "./weather";
import { setupSound } from "./workstation-sound";

const READER_ZOOM_MS = 540;
const FOLDER_ZOOM_MS = 300;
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

function prepareComputer(model: THREE.Object3D) {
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
    part.castShadow = true;
    part.receiveShadow = true;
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
  serviceButton: HTMLButtonElement;
  sound: HTMLButtonElement;
  machine: HTMLElement;
};

export async function showWorkstation({
  canvas,
  button,
  serviceButton,
  sound,
  machine,
}: WorkstationParams) {
  const renderer = new THREE.WebGPURenderer({
    canvas,
    antialias: true,
    alpha: false,
  });
  const portrait = new Image();
  portrait.src = "/computer/portrait.png";
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  const compact = window.matchMedia("(max-aspect-ratio: 4/5)");
  const roomReady = createRoom(scene);
  let orb: ReturnType<typeof createOrb> | undefined;
  let dirty = true;
  async function addOrb() {
    try {
      const [model, room] = await Promise.all([
        new GLTFLoader().loadAsync("/computer/orb.glb"),
        roomReady,
      ]);
      orb = createOrb(model, room.skyReflection);
      scene.add(orb.scene);
      dirty = true;
    } catch (error) {
      console.error("Cannot load the desk sphere", error);
    }
  }
  if (compact.matches) {
    compact.addEventListener("change", addOrb, { once: true });
  }
  const [model, room] = await Promise.all([
    new GLTFLoader().loadAsync("/computer/computer.glb"),
    roomReady,
    compact.matches ? undefined : addOrb(),
    renderer.init(),
    portrait.decode(),
  ]);
  prepareComputer(model.scene);
  scene.add(model.scene);
  const key = getPart(model.scene, "Start");
  const rest = key.position.clone();
  key.material.roughness = 0.44;
  const { reflection } = room;
  getPart(model.scene, "Glass").material = reflection;
  const display = createDisplay(portrait);
  const screen = getPart(model.scene, "Display");
  screen.material = display.material;
  const bounds = new THREE.Box3().setFromObject(screen);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const backlight = new THREE.PointLight(0xff860e, 0, 4.5);
  backlight.position.set(0, 1.8, 0.51);
  const lamp = new THREE.PointLight(0xff8500, 0, 1.1);
  scene.add(lamp, backlight);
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
  const thermometer = machine.querySelector<HTMLButtonElement>("#thermometer")!;
  const credit = machine.querySelector<HTMLElement>("#weather-credit")!;
  let creditTimer: number | undefined;
  credit.addEventListener("toggle", () => {
    clearTimeout(creditTimer);
    if (credit.matches(":popover-open")) {
      creditTimer = window.setTimeout(() => credit.hidePopover(), 3000);
    }
  });
  const projectedBounds = new THREE.Box3();
  const projection = new THREE.Matrix4();
  let desktop: HTMLElement | null;
  let reader: HTMLElement | null;
  let folderTarget = location.pathname === "/" ? 0 : 1;
  let folderZoom = folderTarget;
  let readerZoom = machine.hasAttribute("data-from-article") ? 1 : 0;
  let on = false;
  let switching = false;
  let started = 0;
  let power = 0;
  let previous = 0;

  const orbButton = machine.querySelector<HTMLButtonElement>("#orb")!;
  const ink = machine.querySelector<HTMLVideoElement>("#ink")!;
  let stirring = false;
  function settleInk() {
    ink.pause();
    orb?.draw(ink);
    stirring = false;
    dirty = true;
  }
  ink.addEventListener("ended", settleInk);
  orbButton.addEventListener("click", () => {
    if (!orb || motion.matches) return;
    ink.currentTime = 0;
    stirring = true;
    ink.play().catch(settleInk);
  });

  const serviceKey = getPart(model.scene, "Function_4");
  const service = setupService({
    scene,
    renderer,
    camera,
    model: model.scene,
    machine,
    key: serviceKey,
    button: serviceButton,
    motion,
    refresh: () => {
      dirty = true;
    },
  });

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    dirty = true;
  }

  function setFraming(inspection: number, powerZoom: number) {
    const full = Math.max(0.231, 0.274 / camera.aspect);
    const desk = compact.matches
      ? 0.215 / camera.aspect
      : Math.max(0.231, 0.322 / camera.aspect);
    const close = Math.min(0.231, full * 0.94);
    const focus = THREE.MathUtils.smoothstep(folderZoom, 0, 1);
    const fit = THREE.MathUtils.lerp(
      desk,
      full,
      Math.max(powerZoom, inspection),
    );
    const zoom = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(1, full / close, focus),
      service.zoom,
      inspection,
    );
    const fov = THREE.MathUtils.radToDeg(2 * Math.atan(fit / zoom));
    if (camera.fov !== fov || dirty) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    return folderTarget ? close : full;
  }

  function placeObject(button: HTMLButtonElement, bounds: THREE.Box3) {
    const { min, max } = projectedBounds.copy(bounds).applyMatrix4(projection);
    const left = ((1 + min.x) * canvas.clientWidth) / 2;
    const bottom = ((1 - min.y) * canvas.clientHeight) / 2;
    const width = ((max.x - min.x) * canvas.clientWidth) / 2;
    const height = ((max.y - min.y) * canvas.clientHeight) / 2;
    button.style.left = `${left + width / 2}px`;
    button.style.top = `${bottom - height / 2}px`;
    button.style.width = `${width}px`;
    button.style.height = `${height}px`;
    if (button === thermometer) {
      credit.style.setProperty("--dial-x", `${left}px`);
      credit.style.setProperty("--dial-bottom", `${bottom + 8}px`);
    }
  }

  function positionRoomControls() {
    const hidden =
      on || switching || service.visible || Boolean(reader) || readerZoom > 0;
    if (thermometer.hidden !== hidden) {
      thermometer.hidden = hidden;
      if (hidden && credit.matches(":popover-open")) credit.hidePopover();
    }
    const hideOrb = hidden || !orb || compact.matches || motion.matches;
    if (orbButton.hidden !== hideOrb) {
      orbButton.hidden = hideOrb;
    }
    if (hidden) return;
    projection.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    placeObject(thermometer, room.thermometer);
    if (!hideOrb && orb) {
      placeObject(orbButton, orb.bounds);
    }
  }

  function positionKey(key: THREE.Mesh, button: HTMLButtonElement) {
    key.localToWorld(projected.set(0, 0.23, 0)).project(camera);
    const scale =
      (canvas.clientHeight * camera.projectionMatrix.elements[5]) /
      (2 * camera.position.length());
    button.hidden =
      (!service.visible && location.pathname !== "/") ||
      Math.abs(projected.y) > 1 ||
      Math.abs(projected.x) > 1;
    button.style.left = `${(1 + projected.x) * 50}%`;
    button.style.top = `${(1 - projected.y) * 50}%`;
    button.style.width = `${scale * (key === serviceKey ? 0.53 : 1.03)}px`;
    button.style.height = `${scale * 0.37}px`;
  }

  let weather: Weather | undefined;
  let nextStrike = 0;
  let lastStrike = -Infinity;
  const audio = setupSound({
    control: sound,
    isPowered: () => (switching ? !on : on),
  });

  function toggle() {
    if (switching) {
      return;
    }
    switching = true;
    started = performance.now();
    audio.playPower();
  }

  function lightDisplay() {
    display.draw(power);
    backlight.intensity = 7 * power;
    reflection.opacity = 1 - power * 0.96;
  }

  function updatePowerLabel() {
    button.ariaLabel = on ? "Power key" : "Start computer";
  }

  function syncPage() {
    service.reset();
    folderTarget = location.pathname === "/" ? 0 : 1;
    desktop = document.getElementById("desktop");
    reader = document.getElementById("reader");
    document.getElementById("shutdown")?.addEventListener("click", toggle);
    if (!on && !switching && location.pathname !== "/") {
      on = true;
      power = 1;
      lightDisplay();
      updatePowerLabel();
    }
    resize();
    previous = performance.now();
    frame(previous);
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
    lightDisplay();
    if (progress === 1) {
      on = !on;
      switching = false;
      updatePowerLabel();
    }
  }

  function moveThroughGlass(step: number) {
    const target = reader ? 1 : 0;
    readerZoom = THREE.MathUtils.clamp(
      readerZoom + (reader ? step : -step),
      0,
      1,
    );
    const travel = THREE.MathUtils.smoothstep(readerZoom, 0, 1);
    const halfHeight = Math.min(size.y, size.x / camera.aspect) / 2;
    const closeUp =
      center.z + halfHeight * camera.projectionMatrix.elements[5] * 0.82;
    camera.position.z = THREE.MathUtils.lerp(
      camera.position.z,
      closeUp,
      travel,
    );
    display.material.color.setScalar(
      reader ? 0 : 1 - THREE.MathUtils.smoothstep(readerZoom, 0, 0.2),
    );
    const overlay = reader ?? desktop;
    if (overlay) {
      const remaining = Math.abs(target - readerZoom);
      overlay.style.opacity = String(
        1 - THREE.MathUtils.smoothstep(remaining, 0, 0.65),
      );
    }
  }

  function frame(now: number) {
    // Drawing the new materials now would force synchronous shader compilation.
    if (service.compiling) {
      previous = now;
      return;
    }
    const elapsed = THREE.MathUtils.clamp(now - previous, 0, 100);
    const raining = !reader && Boolean(weather?.rain);
    if (weather?.storm && !reader && !document.hidden && now >= nextStrike) {
      lastStrike = now;
      nextStrike = now + 14000 + Math.random() * 26000;
      audio.thunder();
    }
    const moving =
      stirring || service.moving || view.distanceToSquared(pointer) > 0.00001;
    const focusing = folderZoom !== folderTarget;
    const zooming = reader ? readerZoom < 1 : readerZoom > 0;
    if (
      !focusing &&
      !zooming &&
      !dirty &&
      !switching &&
      !moving &&
      (motion.matches || (on && !raining) || elapsed < 33)
    ) {
      return;
    }
    previous = now;
    if (switching) {
      animatePower(now);
    }
    view.lerp(pointer, 1 - Math.exp(-elapsed / 180));
    const inspecting = service.update({
      now,
      dt: elapsed / 1000,
      powered: switching ? !on : on,
    });
    machine.toggleAttribute("data-on", on && !switching && !service.visible);
    const zoom = THREE.MathUtils.smoothstep(power, 0.13, 1);
    if (focusing) {
      const step = motion.matches
        ? 1
        : Math.min(elapsed, 1000 / 30) / FOLDER_ZOOM_MS;
      folderZoom = THREE.MathUtils.clamp(
        folderZoom + (folderTarget ? step : -step),
        0,
        1,
      );
    }
    const desktopFit = setFraming(inspecting, zoom);
    if (compact.matches) {
      camera.position.set(5.2, 6.8, 10.5);
      aim.set(0.14, 1.85, 0.35);
    } else {
      camera.position.set(2.95 + view.x * 0.85, 5.65 + view.y * 0.45, 13.75);
      aim.set(0.1, 1.96, 0);
    }
    camera.position.lerp(desktopView, zoom);
    if (zooming || dirty) {
      moveThroughGlass(
        motion.matches ? 1 : Math.max(elapsed, 0) / READER_ZOOM_MS,
      );
    }
    aim.lerp(center, zoom);
    if (inspecting > 0) {
      service.inspect(camera, aim);
    }
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    if (on && !switching && !service.visible && desktop) {
      const distance = desktopView.z - center.z;
      // Lay out the destination once and scale it with the lens to avoid reflow during the move.
      const pixelsPerUnit = canvas.clientHeight / (2 * distance * desktopFit);
      const scale = desktopFit * camera.projectionMatrix.elements[5];
      desktop.style.transform =
        folderZoom !== folderTarget ? `scale(${scale})` : "";
      if (!zooming) {
        const remaining = Math.abs(folderTarget - folderZoom);
        const fade = THREE.MathUtils.smoothstep(remaining, 0.35, 1);
        // Keep the menu out of view until its edges fit back inside the screen.
        const crop = THREE.MathUtils.smoothstep(scale, 1, 1.22);
        desktop.style.opacity = String(1 - Math.max(fade, crop));
      }
      desktop.style.width = `${Math.min(canvas.clientWidth, size.x * pixelsPerUnit)}px`;
      desktop.style.height = `${size.y * pixelsPerUnit}px`;
    }
    positionRoomControls();
    positionKey(key, button);
    positionKey(serviceKey, serviceButton);
    if (room.dust.visible && !motion.matches && !on) {
      room.dust.rotation.z += elapsed * 0.000025;
    }
    if (!reader && (dirty || (raining && !motion.matches))) {
      const age = now - lastStrike;
      const { smoothstep } = THREE.MathUtils;
      const flash = motion.matches
        ? 0
        : smoothstep(age, 0, 120) * (1 - smoothstep(age, 120, 870));
      room.animateWeather(weather, motion.matches ? 0 : now / 1000, flash);
    }
    const pulse = motion.matches ? 0 : Math.sin(now * 0.0025);
    const glow = THREE.MathUtils.lerp(
      1 + 0.28 * pulse,
      0.21,
      power * (1 - inspecting),
    );
    key.material.emissiveIntensity = glow;
    lamp.intensity = 0.92 * glow;
    if (orb) {
      orb.scene.visible = !compact.matches;
      if (stirring) orb.draw(ink);
    }
    renderer.render(scene, camera);
    dirty = false;
  }

  let localHour = 0;
  watchWeather((current) => {
    weather = current;
    lastStrike = -Infinity;
    nextStrike = performance.now() + 4000 + Math.random() * 4000;
    audio.setWeather(current);
    room.update(localHour, weather);
    dirty = true;
  });
  startClock((hour) => {
    if (reader) {
      return;
    }
    localHour = hour;
    room.update(hour, weather);
    dirty = true;
  });
  lightDisplay();
  syncPage();
  document.addEventListener("astro:after-swap", syncPage);
  button.addEventListener("click", toggle);
  window.addEventListener("keydown", (event) => {
    if (
      event.key === "Enter" &&
      (event.target === button ||
        (event.target === document.body && location.pathname === "/"))
    ) {
      event.preventDefault();
      if (!event.repeat) {
        toggle();
      }
    }
  });
  window.addEventListener("pointermove", (event) => {
    if (
      !on &&
      !service.visible &&
      !motion.matches &&
      event.pointerType === "mouse" &&
      event.target !== thermometer &&
      event.target !== orbButton &&
      !credit.matches(":popover-open")
    ) {
      pointer.set(
        (event.clientX / innerWidth) * 2 - 1,
        1 - (event.clientY / innerHeight) * 2,
      );
    }
  });
  window.addEventListener("resize", resize);
  await renderer.setAnimationLoop(frame);
}
