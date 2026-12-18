import * as THREE from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export async function createOrb() {
  const { scene, animations } = await new GLTFLoader().loadAsync(
    "/computer/orb.glb",
  );
  const core = scene.getObjectByName("Ink");
  if (!(core instanceof THREE.Mesh) || !core.material.map) {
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
  core.material = new THREE.MeshBasicMaterial({ map, color: 0xcecece });
  scene.traverse((part) => {
    if (part instanceof THREE.Mesh) {
      part.castShadow = part.name !== "Crystal";
      part.receiveShadow = true;
    }
  });

  const mixer = new THREE.AnimationMixer(scene);
  mixer.clipAction(animations[0]).play();
  // Use the central cross-section of the sphere for the pointer target.
  const bounds = new THREE.Box3().setFromObject(core).expandByScalar(-0.12);
  function draw(video: HTMLVideoElement) {
    const playing =
      !video.paused && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
    mixer.setTime(playing ? video.currentTime : 0);
    ctx.drawImage(playing ? video : still, 0, 0);
    map.needsUpdate = true;
  }
  return { scene, bounds, draw };
}
