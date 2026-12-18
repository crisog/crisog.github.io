import * as THREE from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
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

function canvasMap(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Cannot create the window texture");
  }
  return { ctx, map: new THREE.CanvasTexture(canvas) };
}

function rainyWindow(scene: THREE.Scene) {
  const { ctx, map } = canvasMap(384);
  const wash = new THREE.MeshBasicMaterial({
    map,
    color: 0x96cfff,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const projection = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), wash);
  projection.position.set(-4.1, 3.5, -3.43);
  projection.rotation.z = -0.22;
  projection.visible = false;
  scene.add(projection);

  const drops = Array.from({ length: 315 }, () => ({
    x: Math.random() * 384,
    y: Math.random() * 384,
    size: 0.45 + Math.random() ** 2 * 1.8,
    speed: 12 + Math.random() ** 3 * 130,
  }));
  const fade = ctx.createRadialGradient(192, 184, 20, 192, 184, 189);
  fade.addColorStop(0, "white");
  fade.addColorStop(0.7, "rgba(255,255,255,0.36)");
  fade.addColorStop(1, "rgba(255,255,255,0)");
  function draw(rain: number, wind: number, seconds: number) {
    projection.visible = rain > 0;
    if (!rain) return;
    wash.opacity = 0.09 + 0.19 * rain;

    ctx.fillStyle = "#121212";
    ctx.fillRect(0, 0, 384, 384);
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.fillStyle = "rgba(255,255,255,0.29)";
    for (let i = 0; i < drops.length * rain; i++) {
      const drop = drops[i];
      const y = (drop.y + seconds * drop.speed) % 384;
      const x = (drop.x + wind * y * 0.34) % 384;
      const length = drop.speed * 0.1;

      ctx.lineWidth = drop.size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - wind * length * 0.34, y - length);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, drop.size * 0.73, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 384, 384);
    ctx.globalCompositeOperation = "source-over";
    map.needsUpdate = true;
  }
  return { draw, canvas: ctx.canvas };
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
  sideWall.position.set(-12, 12, 0);
  scene.add(sideWall);

  const sun = new THREE.SpotLight(0xffffff, 0, 52, 0.37, 0.94);
  sun.target.position.set(-2.8, 1.7, -1.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.012;
  sun.shadow.bias = -0.000035;
  sun.shadow.radius = 3;
  // The light moves with the clock. Camera motion does not change its shadows.
  sun.shadow.autoUpdate = false;
  const blinds = canvasMap(512);
  sun.map = blinds.map;

  const sky = new THREE.HemisphereLight(0xffeedb, 0x543726);
  const rim = new THREE.SpotLight(0xffd3ad, 22, 9, 0.65, 0.94);
  rim.target.position.set(0, 4, 0);
  rim.position.set(-2, 7, -3);
  const fill = new THREE.PointLight(0xffe8cf, 17, 11);
  fill.position.set(3, 6, 3);
  const edge = new THREE.PointLight(0xffd5af, 6, 7);
  edge.position.set(-4.7, 4.25, 0.15);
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
    edge,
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

  const glass = canvasMap(256);
  glass.map.flipY = false;
  const reflection = new THREE.MeshBasicMaterial({
    map: glass.map,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const windowLight = rainyWindow(scene);
  const overcast = new THREE.Color(0x9cb9df);
  const warmth = new THREE.Color(0xffc47c);
  const reflectionBase = canvasMap(256).ctx;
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
    const direct = 1 - 0.88 * clouds;
    dust.material.opacity = 0.38 * lowSun * direct;
    dust.visible = lowSun > 0 && clouds < 0.9;

    sun.position.set(
      -17 + noon * 8,
      9 + 13 * noon - 1.7 * evening,
      8 + 2 * arc,
    );
    sun.intensity = day * lerp(3580, 1270, noon) * direct;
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
    edge.color.copy(rim.color);
    edge.intensity = 12 + 21 * day;
    fill.color.copy(sky.color);
    fill.intensity = 7 + 4 * day;
    rake.intensity = 0.24 + 0.48 * day;

    const mask = blinds.ctx;
    mask.fillStyle = "white";
    mask.fillRect(0, 0, 512, 512);
    mask.save();
    mask.globalAlpha = 0.96 * (1 - noon);
    mask.filter = "blur(1.6px)";
    mask.translate(256, 256);
    mask.rotate(0.16 + 0.19 * evening);
    mask.fillStyle = "black";
    for (let y = -400; y < 400; y += 29) {
      mask.fillRect(-400, y + 16 * evening, 800, 17);
    }
    mask.restore();
    blinds.map.needsUpdate = true;

    const ctx = reflectionBase;
    ctx.fillStyle = "#030303";
    ctx.fillRect(0, 0, 256, 256);
    ctx.save();
    ctx.translate(190 - 12 * arc * day, 32 - 12 * noon);
    ctx.transform(1, 0.18, 0.11, 1, 0, 0);
    ctx.filter = `blur(${3 + damp * 3}px)`;
    ctx.fillStyle = "white";
    ctx.globalAlpha = 1 - lowSun;
    for (const x of [0, 23]) {
      for (const y of [0, 29]) {
        ctx.fillRect(x, y, 17, 21);
      }
    }
    ctx.globalAlpha = lowSun;
    for (let y = 0; y < 48; y += 12) {
      ctx.fillRect(0, y, 43, 6);
    }
    ctx.restore();
    reflection.color
      .copy(rim.color)
      .multiplyScalar(0.027 + 0.19 * day + clouds * 0.09);
    glass.ctx.drawImage(ctx.canvas, 0, 0);
    glass.map.needsUpdate = true;
  };

  function rain(weather: Weather | undefined, seconds: number) {
    windowLight.draw(weather?.rain ?? 0, weather?.wind ?? 0, seconds);
    if (weather?.rain) {
      glass.ctx.drawImage(reflectionBase.canvas, 0, 0);
      glass.ctx.drawImage(windowLight.canvas, 77, -46, 204, 204);
      glass.map.needsUpdate = true;
    }
  }

  return { reflection, update, dust, rain };
}
