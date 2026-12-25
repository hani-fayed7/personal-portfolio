import * as THREE from "three";

// A beetle built from simple shapes, seen from above. It faces +y and is about 74 units
// long; the scene is set up so that one unit is one pixel on the page.

export type BugModel = {
  group: THREE.Group;
  /** Moves the legs: `phase` grows with the distance walked, `reach` is how far they swing. */
  walk: (phase: number, reach: number) => void;
  recolor: (dark: boolean) => void;
  dispose: () => void;
};

let shadowTexture: THREE.CanvasTexture | null = null;
function softShadow() {
  if (shadowTexture) return shadowTexture;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d")!;
  const fade = context.createRadialGradient(64, 64, 6, 64, 64, 62);
  fade.addColorStop(0, "rgba(6,12,24,0.5)");
  fade.addColorStop(1, "rgba(6,12,24,0)");
  context.fillStyle = fade;
  context.fillRect(0, 0, 128, 128);
  shadowTexture = new THREE.CanvasTexture(canvas);
  return shadowTexture;
}

export function makeBug(): BugModel {
  const group = new THREE.Group();
  const shell = new THREE.MeshPhysicalMaterial({ roughness: 0.32, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.25 });
  const skin = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.1 });
  const glow = new THREE.MeshStandardMaterial({ roughness: 0.3 });
  const ball = new THREE.SphereGeometry(1, 28, 20);
  const add = (material: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number, turn = 0) => {
    const mesh = new THREE.Mesh(ball, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.rotation.z = turn;
    group.add(mesh);
    return mesh;
  };
  add(skin, 0, -8, 9, 13, 24, 8);
  // Two wing cases with a gap down the middle.
  add(shell, -7.4, -9, 13, 10.4, 24, 12, -0.07);
  add(shell, 7.4, -9, 13, 10.4, 24, 12, 0.07);
  add(shell, 0, 16, 12, 14.5, 9.5, 10);
  add(skin, 0, 27, 10, 9, 7.5, 7);
  add(glow, -6.4, 31, 13, 2.8, 2.8, 2.8);
  add(glow, 6.4, 31, 13, 2.8, 2.8, 2.8);

  const tubes: THREE.BufferGeometry[] = [];
  const tube = (points: [number, number, number][], radius: number, parent: THREE.Object3D) => {
    const geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point))), 14, radius, 7);
    tubes.push(geometry);
    parent.add(new THREE.Mesh(geometry, skin));
  };
  for (const side of [-1, 1]) tube([[side * 3.5, 32, 11], [side * 9, 42, 17], [side * 17, 47, 12]], 0.9, group);
  const legs: { pivot: THREE.Group; side: number; offset: number; rest: number }[] = [];
  for (const side of [-1, 1]) {
    [14, 1, -14].forEach((y, index) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 9, y, 8);
      tube([[0, 0, 0], [side * 10, 1.5, 9], [side * 19, 0, 3], [side * 25, -3, -6]], 1.75, pivot);
      group.add(pivot);
      legs.push({ pivot, side, offset: (index + (side > 0 ? 1 : 0)) % 2 ? Math.PI : 0, rest: side * [0.55, 0.05, -0.55][index] });
    });
  }
  const shadowMaterial = new THREE.MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(82, 104), shadowMaterial);
  shadow.position.set(5, -9, -5);
  shadow.renderOrder = -1;
  shadow.name = "shadow";
  group.add(shadow);

  return {
    group,
    walk(phase, reach) {
      for (const leg of legs) {
        const swing = Math.sin(phase + leg.offset);
        leg.pivot.rotation.z = leg.rest + leg.side * swing * reach;
        leg.pivot.rotation.y = -leg.side * Math.max(0, Math.cos(phase + leg.offset)) * reach * 0.5;
      }
    },
    recolor(dark) {
      shell.color.set(dark ? "#3f8fd8" : "#123a6e");
      skin.color.set(dark ? "#7f93ad" : "#0a1220");
      glow.color.set(dark ? "#e6ecf5" : "#5ab0ff");
      shadowMaterial.opacity = dark ? 0.9 : 0.7;
    },
    dispose() {
      ball.dispose();
      tubes.forEach((geometry) => geometry.dispose());
      shadow.geometry.dispose();
      for (const material of [shell, skin, glow, shadowMaterial]) material.dispose();
    },
  };
}
