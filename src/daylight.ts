import * as THREE from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {
  positionWorld,
  reflectVector,
  texture,
  uniform,
  vec2,
} from "three/tsl";
import type { Weather } from "./weather";

export function startClock(onTime?: (hour: number) => void) {
  const timeZone = "America/Santo_Domingo";
  const date = new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const hourOfDay = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    hourCycle: "h23",
  });

  function setLabel(id: string, text: string) {
    const element = document.getElementById(id);
    if (element && element.textContent !== text) {
      element.textContent = text;
    }
  }

  function tick() {
    if (document.hidden) {
      return;
    }
    const now = new Date();
    setLabel("date", date.format(now));
    setLabel("clock", time.format(now));
    const hour = Number(hourOfDay.format(now));
    onTime?.(hour + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600);
  }

  tick();
  setInterval(tick, 1000);
  document.addEventListener("astro:page-load", tick);
  document.addEventListener("visibilitychange", tick);
}

function roomPlane(map: THREE.Texture, color: number) {
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(48, 24),
    new THREE.MeshStandardMaterial({
      color,
      map,
      bumpMap: map,
      bumpScale: 0.6,
      roughness: 0.65,
    }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

function canvasMap(width: number, height = width) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Cannot create the window texture");
  }
  return { canvas, ctx, map: new THREE.CanvasTexture(canvas) };
}

const WINDOW_CENTER = new THREE.Vector3(-12, 5.1, 12);
const WINDOW_WIDTH = 18;
const WINDOW_HEIGHT = 7.2;

function createWindow(
  sideWall: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>,
) {
  const { width, height } = sideWall.geometry.parameters;
  const frame = canvasMap(1024, 512);
  const mask = frame.ctx;
  mask.scale(mask.canvas.width / width, mask.canvas.height / height);
  mask.translate(width / 2, height - WINDOW_CENTER.y);
  // Keep the opening outside the camera-facing wall, including in wide inspection views.
  const shutters = new THREE.Mesh(
    sideWall.geometry,
    new THREE.MeshBasicMaterial({
      alphaMap: frame.map,
      alphaTest: 0.5,
      side: THREE.BackSide,
      shadowSide: THREE.BackSide,
    }),
  );
  shutters.position.z = -0.015;
  shutters.castShadow = true;
  sideWall.add(shutters);

  // White blocks the sunlight. The CRT sees sky through the same openings.
  let lastTilt = -1;
  function setBlinds(tilt: number) {
    if (lastTilt === tilt) {
      return;
    }
    lastTilt = tilt;
    mask.fillStyle = "white";
    mask.fillRect(-width, -height, width * 2, height * 2);
    mask.fillStyle = "black";
    mask.fillRect(
      -WINDOW_WIDTH / 2,
      -WINDOW_HEIGHT / 2,
      WINDOW_WIDTH,
      WINDOW_HEIGHT,
    );
    mask.fillStyle = "white";
    mask.fillRect(-0.1, -WINDOW_HEIGHT / 2, 0.2, WINDOW_HEIGHT);
    mask.fillRect(-WINDOW_WIDTH / 2, -0.09, WINDOW_WIDTH, 0.18);
    const pitch = WINDOW_HEIGHT / 14;
    for (let i = 0; i < 14; i++) {
      mask.fillRect(
        -WINDOW_WIDTH / 2,
        (i - 7) * pitch,
        WINDOW_WIDTH,
        pitch * 0.52 * tilt,
      );
    }
    frame.map.needsUpdate = true;
  }

  const pane = canvasMap(384, 168);
  const tint = uniform(new THREE.Color());
  const sky = pane.ctx.createLinearGradient(0, 0, 0, pane.canvas.height);
  sky.addColorStop(0, "#ffffff");
  sky.addColorStop(1, "#626d7a");
  const blur = uniform(2);
  const drops = Array.from({ length: 360 }, () => ({
    x: Math.random() * pane.canvas.width,
    y: Math.random() * pane.canvas.height,
    size: 0.7 + Math.random() * 1.6,
    speed: 2 + Math.random() ** 3 * 78,
  }));
  const reflection = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Intersect the reflected camera ray at each point on the curved tube with the side wall.
  const distance = positionWorld.x
    .sub(WINDOW_CENTER.x)
    .div(reflectVector.x.negate().max(0.001));
  const hit = positionWorld.add(reflectVector.mul(distance));
  const horizontal = hit.z.sub(WINDOW_CENTER.z).negate();
  const wallUV = vec2(horizontal.div(width).add(0.5), hit.y.div(height));
  const paneUV = vec2(
    horizontal.div(WINDOW_WIDTH),
    hit.y.sub(WINDOW_CENTER.y).div(WINDOW_HEIGHT),
  ).add(0.5);
  // A fixed blur level prevents grazing rays from averaging in the whole wall.
  const opening = texture(frame.map, wallUV).level(blur).g.oneMinus();
  const skyReflection = texture(pane.map, paneUV)
    .rgb.mul(opening)
    .mul(tint)
    .mul(0.25);

  function drawPane(weather: Weather | undefined, seconds: number) {
    const { ctx, canvas, map } = pane;
    const rain = weather?.rain ?? 0;
    const wind = weather?.wind ?? 0;
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(10,25,44,0.6)";
    ctx.fillStyle = "white";
    for (let i = 0; i < drops.length * rain; i++) {
      const drop = drops[i];
      const y = (drop.y + seconds * drop.speed) % canvas.height;
      const x = (drop.x + wind * y * 0.22) % canvas.width;
      const length = drop.speed * 0.16;
      ctx.lineWidth = drop.size * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - wind * length * 0.22, y - length);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y + drop.size, drop.size * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
    map.needsUpdate = true;
  }
  reflection.colorNode = skyReflection;
  return {
    reflection,
    skyReflection,
    tint: tint.value,
    blur,
    setBlinds,
    drawPane,
  };
}

export async function createRoom(scene: THREE.Scene) {
  const loader = new THREE.TextureLoader();
  const [wood, plaster, thermometer] = await Promise.all([
    loader.loadAsync("/computer/walnut.webp"),
    loader.loadAsync("/computer/plaster.webp"),
    new GLTFLoader().loadAsync("/computer/thermometer.glb"),
  ]);
  const column = thermometer.scene.getObjectByName("Column");
  if (!column) {
    throw new Error("Missing thermometer column");
  }
  thermometer.scene.traverse((part) => {
    if (part instanceof THREE.Mesh) {
      part.castShadow = true;
      part.receiveShadow = true;
    }
  });
  scene.add(thermometer.scene);
  const desk = roomPlane(wood, 0xb2cbd4);
  desk.rotation.x = -Math.PI / 2;
  const contact = canvasMap(256);
  contact.ctx.filter = "blur(9px)";
  contact.ctx.fillRect(34, 34, 188, 188);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(8.3, 6.6),
    new THREE.MeshBasicMaterial({
      map: contact.map,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  scene.add(shadow);

  const wall = roomPlane(plaster, 0x696765);
  wall.position.set(0, 12, -3.45);
  const sideWall = wall.clone();
  sideWall.rotation.y = Math.PI / 2;
  sideWall.position.set(WINDOW_CENTER.x, 12, WINDOW_CENTER.z);
  const windowLight = createWindow(sideWall);
  scene.add(sideWall);

  const sun = new THREE.DirectionalLight();
  Object.assign(sun.shadow.camera, {
    left: -15,
    right: 15,
    top: 20,
    bottom: -12,
    far: 75,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.012;
  sun.shadow.bias = -0.000035;
  sun.shadow.radius = 2;
  // The light moves with the clock. Camera motion does not change its shadows.
  sun.shadow.autoUpdate = false;

  const sky = new THREE.HemisphereLight(0xffeedb, 0x543726);
  const rim = new THREE.SpotLight(0xffd3ad, 22, 9, 0.65, 0.94);
  rim.target.position.set(0, 4, 0);
  rim.position.set(-2, 7, -3);
  const fill = new THREE.PointLight(0xffe8cf, 17, 11);
  fill.position.set(3, 6, 3);
  const daylight = new THREE.PointLight(0xffd5af, 0, 36);
  daylight.position.copy(WINDOW_CENTER);
  const rake = new THREE.PointLight(0xffcf91, 1.35, 3.7);
  rake.position.set(-1.65, 1.43, -0.45);
  scene.add(
    desk,
    wall,
    sun,
    sun.target,
    sky,
    rim,
    rim.target,
    daylight,
    rake,
    fill,
  );

  const dust = new THREE.Points(
    new THREE.BufferGeometry().setFromPoints(
      Array.from(
        { length: 90 },
        () =>
          new THREE.Vector3(
            THREE.MathUtils.randFloatSpread(3),
            THREE.MathUtils.randFloatSpread(4),
            THREE.MathUtils.randFloatSpread(3),
          ),
      ),
    ),
    new THREE.PointsMaterial({
      color: 0xffce82,
      transparent: true,
      depthWrite: false,
      sizeAttenuation: false,
    }),
  );
  dust.position.set(-3.85, 2.6, -0.6);
  scene.add(dust);

  let skyLevel = 0;
  let daylightLevel = 0;
  const overcast = new THREE.Color(0x9cb9df);
  const warmth = new THREE.Color(0xffc47c);
  const update = (hour: number, weather?: Weather) => {
    const { smoothstep, lerp } = THREE.MathUtils;
    const day = smoothstep(hour, 5.5, 7.5) * (1 - smoothstep(hour, 17.5, 19.5));
    const noon = smoothstep(hour, 8, 11.5) * (1 - smoothstep(hour, 15, 17.5));
    const evening = smoothstep(hour, 15, 18);
    const lowSun = day - noon;
    const arc = smoothstep(hour, 6, 19);

    // The tube starts 0.122 scene units below the −10°C tick. Each degree spans 0.031 units.
    column.visible = Boolean(weather);
    if (weather) {
      column.scale.y =
        0.122 +
        (THREE.MathUtils.clamp(weather.temperature, -10, 50) + 10) * 0.031;
    }
    const clouds = weather?.cloud ?? 0;
    const damp = smoothstep(weather?.humidity ?? 0, 65, 100);
    const heat = smoothstep(weather?.temperature ?? 0, 26, 36);
    const direct = (1 - clouds) ** 2;
    dust.material.opacity = 0.38 * lowSun * direct;
    dust.visible = lowSun > 0 && clouds < 0.9;

    sun.position.set(-24, 12 + 12 * noon - 2 * evening, 34 + 4 * arc);
    sun.intensity = day * lerp(7.5, 1.8, noon) * direct;
    sun.color
      .set(0xffb765)
      .lerp(new THREE.Color(0xff853e), evening)
      .lerp(new THREE.Color(0xf5f8ff), noon)
      .lerp(warmth, heat * 0.18)
      .lerp(overcast, clouds * 0.93);
    sun.shadow.needsUpdate = true;
    sky.intensity = (0.105 + 0.12 * day + 0.54 * noon) * (1 - clouds * 0.26);
    sky.color
      .set(0xabc4e9)
      .lerp(new THREE.Color(0xffba87), day)
      .lerp(new THREE.Color(0xe0edff), noon)
      .lerp(overcast, clouds * 0.82);
    rim.color
      .set(0x90bcf8)
      .lerp(sun.color, day)
      .lerp(overcast, clouds * 0.6);
    rim.intensity = 25 + 15 * day;
    daylight.color.copy(rim.color);
    daylightLevel = 48 + day * (105 + 55 * damp);
    daylight.intensity = daylightLevel;
    fill.color.copy(sky.color);
    fill.intensity = 7 + 4 * day;
    rake.intensity = 0.24 + 0.48 * day;

    windowLight.blur.value = 2.1 + damp * 0.6;
    windowLight.setBlinds(lowSun);
    if (!weather?.rain) {
      windowLight.drawPane(weather, 0);
    }
    skyLevel = 0.056 + 0.5 * day + clouds * 0.26 + 0.29 * (weather?.rain ?? 0);
  };

  function animateWeather(
    weather: Weather | undefined,
    seconds: number,
    flash: number,
  ) {
    daylight.intensity = daylightLevel + flash * 650;
    windowLight.tint.copy(rim.color).multiplyScalar(skyLevel + flash * 1.12);
    if (weather?.rain) {
      windowLight.drawPane(weather, seconds);
    }
  }

  return {
    reflection: windowLight.reflection,
    skyReflection: windowLight.skyReflection,
    thermometer: new THREE.Box3().setFromObject(thermometer.scene),
    update,
    dust,
    animateWeather,
  };
}
