import * as THREE from "three/webgpu";
import {
  color,
  normalView,
  positionViewDirection,
  positionWorld,
  uniform,
  vec3,
} from "three/tsl";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { play } from "@anaarsonist/ruido";

const SCAN_SECONDS = 1.35;
const BUS_ACTIVITY_MS = 9000;
// Sweep across the side panels gradually as the camera turns.
const SCAN_AXIS = new THREE.Vector3(1, 0, -0.55).normalize();
const SCAN_LIMIT = 4;
const INSPECTION_HEIGHT = 1.82;
const MAX_ZOOM = 2.6;

function engrave(key: THREE.Mesh) {
  const paint = new THREE.MeshBasicMaterial({ color: 0x725536 });
  for (const radius of [0.11, 0.055]) {
    const ring = new THREE.RingGeometry(
      radius - 0.018,
      radius,
      4,
      1,
      Math.PI / 4,
    );
    const mark = new THREE.Mesh(ring, paint);
    mark.rotation.x = -Math.PI / 2;
    mark.position.y = 0.24;
    key.add(mark);
  }
  return paint;
}

function xrayMaterial() {
  const scan = uniform(-SCAN_LIMIT);
  const glass = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const grazing = normalView
    .dot(positionViewDirection)
    .abs()
    .oneMinus()
    .pow(4.8);
  const distance = positionWorld.dot(vec3(SCAN_AXIS)).sub(scan).abs();
  const stripe = distance.smoothstep(0, 0.035).oneMinus();
  const glow = distance.smoothstep(0, 0.15).oneMinus();
  glass.colorNode = color(0x98cdff)
    .mul(grazing.mul(0.57).add(0.00075))
    .add(color(0xff890e).mul(stripe.mul(3).add(glow.mul(0.25))));
  return { glass, scan };
}

async function loadInterior(scene: THREE.Scene, shell: THREE.Group) {
  const { scene: interior } = await new GLTFLoader().loadAsync(
    "/computer/internals.glb",
  );
  const reveal = new THREE.ClippingGroup();
  const outer = new THREE.ClippingGroup();
  const left = new THREE.Plane(SCAN_AXIS.clone().negate());
  const right = new THREE.Plane(SCAN_AXIS);
  reveal.clippingPlanes = [left];
  outer.clippingPlanes = [right];
  const { glass, scan } = xrayMaterial();
  const heat = uniform(0);
  const charge = uniform(0);
  const elapsed = uniform(0);
  const etching = new THREE.LineBasicMaterial({
    transparent: true,
    opacity: 0.28,
    color: 0xa5dbff,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  interior.traverse((part) => {
    if (
      !(part instanceof THREE.Mesh) ||
      !(part.material instanceof THREE.MeshStandardMaterial)
    ) {
      return;
    }
    const material = part.material;
    if (
      [
        "Yoke",
        "Transformer",
        "Mainboard",
        "CPU_UB14",
        "Flyback",
        "Capacitors",
        "Regulator_rail",
        "Mounting_rails",
      ].includes(part.name)
    ) {
      part.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(part.geometry, 28),
          etching,
        ),
      );
    }
    if (part.name === "Funnel") {
      const tube = new THREE.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      tube.colorNode = color(0x6fb4ff);
      tube.opacityNode = normalView
        .dot(positionViewDirection)
        .abs()
        .oneMinus()
        .pow(2)
        .mul(0.34)
        .add(0.014);
      part.material = tube;
    } else if (part.name === "Data_paths") {
      const traces = new THREE.MeshBasicNodeMaterial();
      const pulse = positionWorld.x
        .sub(positionWorld.z)
        .mul(2.7)
        .sub(elapsed)
        .sin()
        .max(0)
        .pow(6);
      traces.colorNode = color(0xff8a1f).mul(
        pulse.mul(charge).mul(2.1).add(0.15),
      );
      part.material = traces;
    } else if (part.name === "Heater") {
      const heater = new THREE.MeshBasicNodeMaterial();
      heater.colorNode = color(0xff6414).mul(heat.mul(3).add(0.01));
      part.material = heater;
    } else {
      material.emissive.copy(material.color).multiplyScalar(0.067);
    }
  });

  const lineMaterial = new THREE.LineBasicMaterial({
    transparent: true,
    opacity: 0.072,
    depthWrite: false,
    color: 0x8dc8ff,
    blending: THREE.AdditiveBlending,
  });
  const skins: THREE.BufferGeometry[] = [];
  const outlines: THREE.BufferGeometry[] = [];
  for (const part of [...shell.children]) {
    if (!(part instanceof THREE.Mesh)) {
      continue;
    }
    if (part.name === "Start" || part.name === "Function_4") {
      scene.add(part);
      continue;
    }
    if (
      part.name === "Glass" ||
      part.name === "Keybed" ||
      part.name.startsWith("Louver") ||
      part.name.startsWith("Cabinet_vent")
    ) {
      continue;
    }
    if (
      part.name === "Display" &&
      part.material instanceof THREE.MeshBasicMaterial
    ) {
      // Reuse the boot and shutdown texture so the phosphor stays in sync with the CRT.
      const phosphor = new THREE.MeshBasicMaterial({
        map: part.material.map,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const screen = new THREE.Mesh(part.geometry, phosphor);
      screen.applyMatrix4(part.matrix);
      reveal.add(screen);
    }
    const skin = part.geometry
      .clone()
      .deleteAttribute("uv")
      .applyMatrix4(part.matrix);
    skins.push(skin);
    if (
      part.name.startsWith("Key_") ||
      ["Bezel_joint", "Monitor_shell", "Sloped_console", "Case_seam"].includes(
        part.name,
      )
    ) {
      outlines.push(new THREE.EdgesGeometry(skin, 35));
    }
  }

  reveal.add(new THREE.Mesh(mergeGeometries(skins), glass));
  reveal.add(new THREE.LineSegments(mergeGeometries(outlines), lineMaterial));

  const side = new THREE.PointLight(0xffad64, 0, 4.4);
  side.position.set(-1.9, 4.2, -0.55);
  const cool = new THREE.PointLight(0x9ed4ff, 0, 4);
  cool.position.set(2.87, 3.88, 0.22);
  const top = new THREE.PointLight(0xb7daff, 0, 4.7);
  top.position.set(-1.25, 3, 1.6);
  const heaterLight = new THREE.PointLight(0xff7028, 0, 1.25);
  heaterLight.position.set(0.1, 2.78, -2);
  // Compile with both clipping planes active, but the cut still outside the case.
  left.constant = -SCAN_LIMIT;
  right.constant = SCAN_LIMIT;
  scene.add(outer, reveal, cool, top, heaterLight, side);
  outer.add(shell);
  reveal.add(interior);

  type State = {
    progress: number;
    power: number;
    seconds: number;
    activity: boolean;
  };
  const render = ({ progress, power, seconds, activity }: State) => {
    reveal.visible = progress > 0;
    // Clip the case only in the camera pass so it keeps casting a full shadow.
    outer.enabled = progress > 0;
    const offset = THREE.MathUtils.lerp(-SCAN_LIMIT, SCAN_LIMIT, progress);
    left.constant = scan.value = offset;
    right.constant = -offset;
    top.intensity = 6 * progress;
    cool.intensity = 6 * progress;
    heaterLight.intensity = power * 0.65 * progress;
    side.intensity = progress * 4;
    heat.value = power;
    charge.value = power * (activity ? 2.3 : 1);
    elapsed.value = seconds * 6;
  };
  return render;
}

type ServiceParams = {
  scene: THREE.Scene;
  renderer: THREE.WebGPURenderer;
  camera: THREE.PerspectiveCamera;
  model: THREE.Group;
  machine: HTMLElement;
  key: THREE.Mesh;
  button: HTMLButtonElement;
  motion: MediaQueryList;
  refresh: () => void;
};

export function setupService({
  scene,
  renderer,
  camera,
  model,
  machine,
  key,
  button,
  motion,
  refresh,
}: ServiceParams) {
  const glyph = engrave(key);
  const rest = key.position.clone();
  let render: Awaited<ReturnType<typeof loadInterior>> | undefined;
  let active = false;
  let loading = false;
  let prepared = false;
  let phase = 0;
  let zoom = 1;
  let targetZoom = 1;
  let power = 0;
  let busyUntil = 0;
  const pointer = new THREE.Vector2();
  const look = new THREE.Vector2();
  const position = new THREE.Vector3();

  async function toggle() {
    if (loading || document.getElementById("reader")) {
      return;
    }
    button.ariaBusy = "true";
    play("toggle", { pitch: -6, volume: 0.7 });
    if (!prepared) {
      loading = true;
      button.toggleAttribute("data-preparing", true);
      try {
        render ??= await loadInterior(scene, model);
        await renderer.compileAsync(scene, camera);
        // Some drivers defer work until the first draw. Keep the case opaque for it.
        renderer.render(scene, camera);
        await new Promise(requestAnimationFrame);
        prepared = true;
      } catch (error) {
        console.error("Cannot open the computer", error);
        button.removeAttribute("aria-busy");
        return;
      } finally {
        loading = false;
        button.removeAttribute("data-preparing");
      }
    }
    if (!button.ariaBusy) {
      return;
    }
    active = !active;
    button.ariaPressed = String(active);
    glyph.color.set(active ? 0xc6edff : 0x725536);
    refresh();
  }
  button.addEventListener("click", toggle);
  button.addEventListener("pointerenter", () => {
    glyph.color.set(0xffc875);
    refresh();
  });
  button.addEventListener("pointerleave", () => {
    glyph.color.set(active ? 0xc6edff : 0x725536);
    refresh();
  });
  window.addEventListener(
    "keydown",
    (event) => {
      if (
        event.repeat ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        document.getElementById("reader")
      ) {
        return;
      }
      if (event.code === "KeyX" || (event.key === "Escape" && active)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        button.click();
      }
    },
    true,
  );
  document.addEventListener(
    "toggle",
    (event) => {
      if (
        event.target instanceof HTMLDetailsElement &&
        event.target.name === "project" &&
        event.target.open
      ) {
        busyUntil = performance.now() + BUS_ACTIVITY_MS;
      }
    },
    true,
  );
  machine.addEventListener(
    "wheel",
    (event) => {
      if (!active || event.ctrlKey || event.metaKey || !event.deltaY) {
        return;
      }
      event.preventDefault();
      const unit =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 16
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? innerHeight
            : 1;
      targetZoom = THREE.MathUtils.clamp(
        targetZoom * Math.exp(-event.deltaY * unit * 0.002),
        1,
        MAX_ZOOM,
      );
      refresh();
    },
    { passive: false },
  );
  window.addEventListener("pointermove", (event) => {
    if (!active || motion.matches) {
      return;
    }
    if (event.target instanceof HTMLCanvasElement) {
      pointer.set(
        (event.clientX / innerWidth) * 2 - 1,
        1 - (event.clientY / innerHeight) * 2,
      );
    } else {
      pointer.copy(look);
    }
    refresh();
  });
  function reset() {
    active = false;
    phase = 0;
    zoom = targetZoom = 1;
    button.ariaPressed = "false";
    button.removeAttribute("aria-busy");
    glyph.color.set(0x725536);
    key.position.copy(rest);
    pointer.set(0, 0);
    look.set(0, 0);
  }
  type Frame = { now: number; dt: number; powered: boolean };
  function update({ now, dt, powered }: Frame) {
    if (!render || !prepared) {
      return 0;
    }
    const activity = now < busyUntil;
    const seconds = motion.matches ? 0 : now / 1000;
    const target = active ? 1 : 0;
    const { damp, smoothstep } = THREE.MathUtils;
    power = motion.matches
      ? Number(powered)
      : damp(power, Number(powered), powered ? 3 : 1.8, dt);
    if (phase !== target) {
      // A slow draw should stretch the sweep, never skip the frames it missed.
      const step = motion.matches ? 1 : dt / SCAN_SECONDS;
      phase = active ? Math.min(1, phase + step) : Math.max(0, phase - step);
    }
    if (!active && phase === 0) {
      zoom = targetZoom = 1;
    }
    zoom = motion.matches ? targetZoom : damp(zoom, targetZoom, 12, dt);
    if (Math.abs(zoom - targetZoom) < 0.001) {
      zoom = targetZoom;
    }
    look.lerp(pointer, 1 - Math.exp(-dt * 6));
    const progress = smoothstep(phase, 0, 1);
    key.position.copy(rest);
    key.translateY(
      -0.07 * Math.sin(Math.min((active ? phase : 1 - phase) * 4, 1) * Math.PI),
    );
    if (phase === target && button.ariaBusy) {
      button.removeAttribute("aria-busy");
    }
    render({ progress, power, seconds, activity });
    return progress;
  }

  function inspect(camera: THREE.PerspectiveCamera, aim: THREE.Vector3) {
    const amount = THREE.MathUtils.smoothstep(phase, 0, 1);
    const angle = 0.62 + look.x * 0.34;
    const elevation = 0.54 + look.y * 0.2;
    const radius = 17.8 + Math.max(0, look.y) * 1.3;
    position.set(
      Math.sin(angle) * Math.cos(elevation) * radius,
      INSPECTION_HEIGHT + radius * Math.sin(elevation),
      Math.cos(angle) * Math.cos(elevation) * radius,
    );
    camera.position.lerp(position, amount);
    // Shift the close-up along the camera's right axis so the pointer can reach either side.
    const travel = 1 - 1 / zoom;
    const pan = look.x * 3.4 * travel;
    aim.lerp(
      position.set(
        Math.cos(angle) * pan,
        INSPECTION_HEIGHT + look.y * 3.5 * travel,
        -Math.sin(angle) * pan,
      ),
      amount,
    );
  }
  return {
    update,
    inspect,
    reset,
    get zoom() {
      return zoom;
    },
    get compiling() {
      return loading && render !== undefined;
    },
    get visible() {
      return active || phase > 0;
    },
    get moving() {
      return (
        phase !== Number(active) ||
        (active &&
          !motion.matches &&
          (zoom !== targetZoom ||
            power > 0.001 ||
            look.distanceToSquared(pointer) > 0.00001))
      );
    },
  };
}
