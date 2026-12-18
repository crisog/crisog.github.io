import * as THREE from "three/webgpu";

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

export async function createRoom(scene: THREE.Scene) {
  const loader = new THREE.TextureLoader();
  const [wood, plaster] = await Promise.all([
    loader.loadAsync("/computer/walnut.webp"),
    loader.loadAsync("/computer/plaster.webp"),
  ]);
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

  function update(hour: number) {
    const { smoothstep, lerp } = THREE.MathUtils;
    const day = smoothstep(hour, 5.5, 7.5) * (1 - smoothstep(hour, 17.5, 19.5));
    const noon = smoothstep(hour, 8, 11.5) * (1 - smoothstep(hour, 15, 17.5));
    const evening = smoothstep(hour, 15, 18);
    const lowSun = day - noon;
    const arc = smoothstep(hour, 6, 19);

    dust.material.opacity = 0.38 * lowSun;
    dust.visible = lowSun > 0;

    sun.position.set(
      -17 + noon * 8,
      9 + 13 * noon - 1.7 * evening,
      8 + 2 * arc,
    );
    sun.intensity = day * lerp(3580, 1270, noon);
    sun.color
      .set(0xffb765)
      .lerp(new THREE.Color(0xff853e), evening)
      .lerp(new THREE.Color(0xf5f8ff), noon);
    sun.shadow.needsUpdate = true;
    sky.intensity = 0.105 + 0.12 * day + 0.54 * noon;
    sky.color
      .set(0xabc4e9)
      .lerp(new THREE.Color(0xffba87), day)
      .lerp(new THREE.Color(0xe0edff), noon);
    rim.color.set(0x90bcf8).lerp(sun.color, day);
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

    const ctx = glass.ctx;
    ctx.fillStyle = "#030303";
    ctx.fillRect(0, 0, 256, 256);
    ctx.save();
    ctx.translate(190 - 12 * arc * day, 32 - 12 * noon);
    ctx.transform(1, 0.18, 0.11, 1, 0, 0);
    ctx.filter = "blur(3px)";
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
    glass.map.needsUpdate = true;
    reflection.color.copy(rim.color).multiplyScalar(0.027 + 0.19 * day);
  }

  return { reflection, update, dust };
}
