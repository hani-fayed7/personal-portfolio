import * as THREE from "three";
import type { Journey } from "./content";
import { gridFloor, lights, makeRenderer } from "./engine";
import { makeKit, readPalette } from "./kit";
import { builders } from "./models";

/**
 * One still picture of every object, in the colours of the page it runs on. Not used by the site
 * itself: scripts/journey-pictures.mts runs it and stores the files in public/journey.
 */
export async function takePictures(journey: Journey): Promise<Record<string, string>> {
  const renderer = makeRenderer();
  renderer.setSize(720, 540, false);
  const palette = readPalette();
  const kit = makeKit();
  kit.recolour(palette);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette.paper);
  const { sun } = lights(scene, palette, 6);
  sun.position.set(-6, 14, 8);
  const { floor, shade } = gridFloor(kit, palette);
  scene.add(floor, shade);
  const camera = new THREE.PerspectiveCamera(30, 4 / 3, 0.1, 100);
  camera.position.set(-3.4, 4.2, 10.4);
  camera.lookAt(0, 1.4, 0);
  const pictures: Record<string, string> = {};
  const stops = [...journey.stops, { ...journey.stops[0], kind: "general" as const }];
  for (const stop of stops) {
    if (stop.kind === "opening" || stop.kind === "about") continue;
    const model = builders[stop.kind](kit, stop, palette);
    scene.add(model.group);
    model.tick?.(4, 1);
    (model.group.userData.place as ((caught: number, time: number) => void) | undefined)?.(0, 0);
    renderer.render(scene, camera);
    pictures[stop.kind] = renderer.domElement.toDataURL("image/webp", 0.88);
    scene.remove(model.group);
  }
  kit.dispose();
  renderer.dispose();
  return pictures;
}
