import * as THREE from "three/webgpu";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { normalView, positionViewDirection } from "three/tsl";

export function createOrb(
  { scene, animations }: GLTF,
  skyReflection: THREE.Node<"vec3">,
) {
  const shell = scene.getObjectByName("Crystal");
  const core = scene.getObjectByName("Ink");
  if (
    !(core instanceof THREE.Mesh) ||
    !core.material.map ||
    !(shell instanceof THREE.Mesh)
  ) {
    throw new Error("Missing ink sphere");
  }

  const still = core.material.map.image;
  const canvas = document.createElement("canvas");
  canvas.width = still.width;
  canvas.height = still.height;
  const ctx = canvas.getContext("2d")!;
  const map = new THREE.CanvasTexture(canvas);
  map.flipY = false;
  map.colorSpace = THREE.SRGBColorSpace;
  ctx.drawImage(still, 0, 0);
  core.material = new THREE.MeshBasicMaterial({ map, color: 0xe4e4e4 });
  // Reflect the same window as the CRT, with stronger reflections at grazing angles.
  const glass = new THREE.MeshStandardNodeMaterial({
    transparent: true,
    depthWrite: false,
    roughness: 0.17,
    opacity: 0.18,
    color: 0x121316,
  });
  const grazing = normalView
    .dot(positionViewDirection)
    .saturate()
    .oneMinus()
    .pow(5);
  glass.emissiveNode = skyReflection
    .mul(grazing.mul(3).add(2.3))
    .add(grazing.mul(0.4));
  shell.material = glass;
  scene.traverse((part) => {
    if (part instanceof THREE.Mesh) {
      part.castShadow = part !== shell;
      part.receiveShadow = true;
    }
  });

  const spill = new THREE.PointLight(0xd6e2f5, 0.15, 1.27);
  spill.position.copy(core.position);
  scene.add(spill);

  const mixer = new THREE.AnimationMixer(scene);
  mixer.clipAction(animations[0]).play();
  // Use the central cross-section of the sphere for the pointer target.
  const bounds = new THREE.Box3().setFromObject(core).expandByScalar(-0.12);
  function draw(video: HTMLVideoElement) {
    const playing =
      !video.paused && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
    mixer.setTime(playing ? video.currentTime : 0);
    ctx.drawImage(playing ? video : still, 0, 0, canvas.width, canvas.height);
    map.needsUpdate = true;
  }
  return { scene, bounds, draw };
}
