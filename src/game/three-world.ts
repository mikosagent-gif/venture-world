import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { Bot, CombatWorld, Enemy } from "@/lib/combat";
import { COLS, ROWS, T_PATH, T_PLAZA, TILE, type Building, type Tree, type World } from "./types";
import { tileAt } from "./world";

export type PickHit =
  | { kind: "enemy"; id: string }
  | { kind: "bot"; id: string }
  | { kind: "building"; id: string }
  | { kind: "ground"; x: number; z: number }
  | null;

export type WorldSnapshot = {
  player: { x: number; y: number; dirYaw: number; walking: boolean; running: boolean; attacking: boolean };
  bots: {
    id: string;
    name: string;
    x: number;
    y: number;
    status: Bot["status"];
    enemy: Enemy | null;
  }[];
  enemies: Enemy[];
  buildings: Building[];
  tiers: Record<string, number>;
  trees: Tree[];
  floats: { x: number; y: number; text: string; life: number; color: string }[];
  shockwaves: { x: number; y: number; life: number; max: number }[];
  combat: CombatWorld | null;
};

type ActorMode = "Idle" | "Walk" | "Run" | "Attack";

type Actor = {
  root: THREE.Group;
  mixer: THREE.AnimationMixer | null;
  idle: THREE.AnimationAction | null;
  walk: THREE.AnimationAction | null;
  run: THREE.AnimationAction | null;
  attack: THREE.AnimationAction | null;
  mode: ActorMode;
  pickId: string;
  pickKind: "bot" | "enemy" | "player";
};

type SwordGrip = {
  gripCenterY: number;
};

const HERO_FILE: Record<string, string> = {
  jonathan: "hero-commander.glb",
  mikos: "hero-mikos.glb",
  mary: "hero-mary.glb",
  mettie: "hero-mettie.glb",
  sniper: "hero-data-sniper.glb",
  brandy: "hero-brandy.glb",
  noggie: "hero-noggie.glb",
  mike: "hero-mikos.glb",
  finnie: "hero-finnie.glb",
  rory: "hero-rory.glb",
  pinky: "hero-finnie.glb",
};

const RING: Record<string, string> = {
  mike: "#f0c14a",
  pinky: "#ff5d7a",
};

const ENV_FILES = [
  "building-fund-hq.glb",
  "building-trophy-garage.glb",
  "building-project-hq.glb",
  "prop-pine-tree.glb",
  "prop-stone-lantern.glb",
  "weapon-commander-greatsword.glb",
];

const MODEL_YAW: Record<string, number> = {
  hq: 0,
  garage: 0,
};

function px(n: number) {
  return n / TILE;
}

function makeLabel(text: string, color = "#e8fbff") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = "rgba(8,12,20,0.78)";
    ctx.fillRect(10, 14, 236, 36);
    ctx.strokeStyle = "rgba(92,225,255,0.55)";
    ctx.strokeRect(10, 14, 236, 36);
    ctx.fillStyle = color;
    ctx.font = "700 22px Rajdhani, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(text.slice(0, 22), 128, 40);
  }
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(2.2, 0.55, 1);
  sprite.position.y = 2.7;
  return sprite;
}

function enableShadows(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
    }
  });
}

function visualBounds(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    const skinned = obj as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh) {
      skinned.skeleton.update();
      skinned.computeBoundingBox();
    }
  });
  const box = new THREE.Box3();
  let found = false;
  root.traverse((obj) => {
    const skinned = obj as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh && skinned.boundingBox) {
      box.union(skinned.boundingBox.clone().applyMatrix4(skinned.matrixWorld));
      found = true;
      return;
    }
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    mesh.geometry.computeBoundingBox();
    if (!mesh.geometry.boundingBox) return;
    box.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
    found = true;
  });
  if (!found) box.setFromObject(root);
  return box;
}

function normalizeHeight(root: THREE.Object3D, height: number) {
  const size = visualBounds(root).getSize(new THREE.Vector3());
  const scale = height / Math.max(0.001, size.y);
  root.scale.multiplyScalar(scale);
  const grounded = visualBounds(root);
  const center = grounded.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= grounded.min.y;
}

function normalizeLength(root: THREE.Object3D, length: number) {
  const size = visualBounds(root).getSize(new THREE.Vector3());
  const scale = length / Math.max(0.001, Math.max(size.x, size.y, size.z));
  root.scale.multiplyScalar(scale);
  const grounded = visualBounds(root);
  const center = grounded.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= grounded.min.y;
}

function fitFootprint(root: THREE.Object3D, width: number) {
  const size = visualBounds(root).getSize(new THREE.Vector3());
  const scale = width / Math.max(0.001, Math.max(size.x, size.z));
  root.scale.multiplyScalar(scale);
  const grounded = visualBounds(root);
  const center = grounded.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= grounded.min.y;
}

function bakeProp(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const found: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if (!found.length && (obj as THREE.Mesh).isMesh) found.push(obj as THREE.Mesh);
  });
  const mesh = found[0];
  if (!mesh) return null;
  const geometry = mesh.geometry.clone();
  geometry.applyMatrix4(mesh.matrixWorld);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) return null;
  geometry.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  const source = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const material = source.clone();
  return { geometry, material, height: Math.max(0.001, box.max.y - box.min.y) };
}

function animPath(file: string) {
  return `anims/${file.replace(/\.glb$/, "-anims.glb")}`;
}

function glassMaterial() {
  return new THREE.MeshStandardMaterial({
    color: "#163044",
    transparent: true,
    opacity: 0.28,
    roughness: 0.08,
    metalness: 0.42,
    emissive: "#123044",
    emissiveIntensity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

export class ThreeWorld {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  world: World;
  ready = false;
  zoom = 15;
  private loader = new GLTFLoader();
  private textureLoader = new THREE.TextureLoader();
  private templates = new Map<string, THREE.Group>();
  private clips = new Map<string, THREE.AnimationClip[]>();
  private actors = new Map<string, Actor>();
  private lastBotPos = new Map<string, { x: number; z: number }>();
  private pickables: THREE.Object3D[] = [];
  private buildingGroups = new Map<string, THREE.Group>();
  private porsche: THREE.Object3D | null = null;
  private boat: THREE.Object3D | null = null;
  private boatBaseY = 0;
  private turntable: THREE.Group | null = null;
  private vfx = new THREE.Group();
  private labels = new THREE.Group();
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private sun: THREE.DirectionalLight;
  private camTarget = new THREE.Vector3(39.5, 1.2, 33.5);
  private camPos = new THREE.Vector3(50, 16, 44);
  private sword: THREE.Group | null = null;
  private handBone: THREE.Object3D | null = null;
  private grip: SwordGrip = { gripCenterY: -0.238 };
  private shot: string | null = null;

  constructor(canvas: HTMLCanvasElement, world: World) {
    this.canvas = canvas;
    this.world = world;
    this.shot = new URLSearchParams(window.location.search).get("shot");
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.42;
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 280);
    this.scene.background = new THREE.Color("#070b12");
    this.scene.fog = new THREE.Fog("#070b12", 36, 108);
    this.sun = new THREE.DirectionalLight("#d5e6ff", 2.35);
    this.sun.position.set(-16, 28, 12);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.radius = 2.5;
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 90;
    this.sun.shadow.camera.left = -32;
    this.sun.shadow.camera.right = 32;
    this.sun.shadow.camera.top = 32;
    this.sun.shadow.camera.bottom = -32;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    this.scene.add(new THREE.HemisphereLight("#b7d4f0", "#2a2118", 0.95));
    this.scene.add(new THREE.AmbientLight("#8aa4c4", 0.32));
    this.scene.add(this.vfx, this.labels);
    this.buildCampus();
    this.canvas.dataset.worldReady = "0";
    void this.loadModels();
  }

  resize(width: number, height: number) {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  zoomBy(delta: number) {
    this.zoom = THREE.MathUtils.clamp(this.zoom + delta, 12, 36);
  }

  private buildCampus() {
    const forest = new THREE.Mesh(
      new THREE.PlaneGeometry(COLS + 28, ROWS + 28),
      new THREE.MeshStandardMaterial({ color: "#07140e", roughness: 0.95, metalness: 0.02 }),
    );
    forest.rotation.x = -Math.PI / 2;
    forest.position.set(COLS / 2, -0.04, ROWS / 2);
    forest.receiveShadow = true;
    this.scene.add(forest);

    const stoneMat = new THREE.MeshStandardMaterial({
      color: "#c5ccd4",
      roughness: 0.38,
      metalness: 0.28,
    });
    this.textureLoader.load("/models/courtyard-stone-tile.jpg", (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(COLS / 2.15, ROWS / 2.15);
      texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      stoneMat.map = texture;
      stoneMat.needsUpdate = true;
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(COLS - 5.2, ROWS - 5.2), stoneMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(COLS / 2, 0, ROWS / 2);
    ground.receiveShadow = true;
    ground.userData.ground = true;
    this.scene.add(ground);
    this.pickables.push(ground);

    this.addWater();
    this.addWalls();

    for (const building of this.world.buildings) {
      const group = new THREE.Group();
      group.position.set(building.x + building.w / 2, 0, building.y + building.h / 2);
      const label = makeLabel(building.sign, building.id === "hq" ? "#ffe08a" : building.accent);
      label.position.y = building.id === "hq" ? 8.4 : building.id === "garage" ? 6.2 : 5.6;
      group.add(label);
      group.traverse((obj) => {
        obj.userData.buildingId = building.id;
      });
      this.scene.add(group);
      this.buildingGroups.set(building.id, group);
      this.pickables.push(group);
      this.lightBuilding(group, building);
    }
  }

  private addWater() {
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(6.2, 5.2),
      new THREE.MeshStandardMaterial({
        color: "#123044",
        emissive: "#0c4a66",
        emissiveIntensity: 0.35,
        roughness: 0.12,
        metalness: 0.62,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(25, 0.03, 20.5);
    water.receiveShadow = true;
    this.scene.add(water);
  }

  private addWalls() {
    const mat = new THREE.MeshStandardMaterial({ color: "#2a3138", roughness: 0.72, metalness: 0.12 });
    const inset = 2.7;
    const height = 0.62;
    const thick = 0.42;
    const specs: Array<[number, number, number, number]> = [
      [COLS / 2, inset, COLS - inset * 2, thick],
      [COLS / 2, ROWS - inset, COLS - inset * 2, thick],
      [inset, ROWS / 2, thick, ROWS - inset * 2],
      [COLS - inset, ROWS / 2, thick, ROWS - inset * 2],
    ];
    for (const [x, z, w, d] of specs) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, height, d), mat);
      wall.position.set(x, height / 2, z);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.scene.add(wall);
    }
  }

  private lightBuilding(group: THREE.Group, building: Building) {
    if (building.id === "hq") {
      const amber = new THREE.PointLight("#ffb15a", 8.5, 22);
      amber.position.set(0, 3.2, 5.4);
      const amberL = new THREE.PointLight("#ffc27a", 4.2, 14);
      amberL.position.set(-3.6, 2.6, 3.4);
      const amberR = amberL.clone();
      amberR.position.x = 3.6;
      const interior = new THREE.PointLight("#ff9a3c", 3.4, 12);
      interior.position.set(0, 2.4, 0.4);
      group.add(amber, amberL, amberR, interior);
      return;
    }
    if (building.id === "garage") {
      const cyan = new THREE.PointLight("#5ce1ff", 5.4, 16);
      cyan.position.set(-1.2, 2.6, 2.4);
      const magenta = new THREE.PointLight("#e070ff", 4.2, 16);
      magenta.position.set(2.2, 2.4, 1.2);
      group.add(cyan, magenta);
      return;
    }
    const accent = new THREE.PointLight(building.accent, 2.4, 12);
    accent.position.set(0, 2.3, building.doorY >= building.y + building.h / 2 ? 3.2 : -3.2);
    group.add(accent);
  }

  private dressBuildings() {
    for (const building of this.world.buildings) {
      const group = this.buildingGroups.get(building.id);
      if (!group) continue;
      const file =
        building.id === "hq" ? "building-fund-hq.glb" : building.id === "garage" ? "building-trophy-garage.glb" : "building-project-hq.glb";
      const template = this.templates.get(file);
      if (!template) continue;
      const model = template.clone(true);
      const width = building.id === "hq" ? 12.4 : building.id === "garage" ? 12.4 : Math.min(building.w, building.h) * 0.92;
      fitFootprint(model, width);
      const faceSouth = building.doorY >= building.y + building.h / 2;
      const yaw = (MODEL_YAW[building.id] ?? 0) + (faceSouth ? 0 : Math.PI);
      model.rotation.y = yaw;
      enableShadows(model);
      group.add(model);
      group.traverse((obj) => {
        obj.userData.buildingId = building.id;
      });
      if (building.id === "garage") this.frameGarage(group, width);
    }
  }

  private frameGarage(group: THREE.Group, width: number) {
    const glass = glassMaterial();
    const depth = width * 0.72;
    const height = 4.8;
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.9, height, 0.08),
      new THREE.MeshStandardMaterial({ color: "#0b1218", roughness: 0.42, metalness: 0.35, emissive: "#102030", emissiveIntensity: 0.18 }),
    );
    back.position.set(0, height / 2, -depth / 2);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.05, height, depth), glass);
    left.position.set(-width * 0.44, height / 2, 0);
    const right = left.clone();
    right.position.x = width * 0.44;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, 0.05, depth + 0.15), glass);
    roof.position.y = height;
    group.add(back, left, right, roof);

    const arch = (color: string, scale: number, z: number) => {
      const curve = new THREE.EllipseCurve(0, 0.2, width * 0.4 * scale, height * 0.7 * scale, 0, Math.PI, false, 0);
      const points = curve.getPoints(40).map((point) => new THREE.Vector3(point.x, point.y, 0));
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 40, 0.038, 8, false),
        new THREE.MeshBasicMaterial({ color }),
      );
      tube.position.z = z;
      return tube;
    };
    group.add(arch("#5ce1ff", 1, depth / 2 + 0.06), arch("#e070ff", 1.08, depth / 2 + 0.14));

    this.turntable = new THREE.Group();
    const disk = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.15, 0.12, 36),
      new THREE.MeshStandardMaterial({
        color: "#1a4058",
        emissive: "#1d7ea8",
        emissiveIntensity: 0.85,
        metalness: 0.65,
        roughness: 0.18,
      }),
    );
    disk.position.y = 0.2;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.035, 8, 40),
      new THREE.MeshStandardMaterial({ color: "#5ce1ff", emissive: "#5ce1ff", emissiveIntensity: 2.2 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.28;
    this.turntable.add(disk, ring);
    this.turntable.position.set(-2.7, 0, -0.15);
    group.add(this.turntable);
  }

  private plantTrees() {
    const template = this.templates.get("prop-pine-tree.glb");
    if (!template) return;
    const baked = bakeProp(template);
    if (!baked) return;
    const material = baked.material as THREE.MeshStandardMaterial;
    material.color = new THREE.Color("#3f9a64");
    material.roughness = 0.78;
    material.emissive = new THREE.Color("#0c2418");
    material.emissiveIntensity = 0.22;
    const placements: Array<{ x: number; z: number; yaw: number; height: number }> = this.world.trees.map((tree) => ({
      x: tree.x + 0.5,
      z: tree.y + 0.5,
      yaw: tree.kind * 1.7,
      height: 4.4 + tree.kind * 0.55,
    }));
    for (let i = 0; i < 46; i++) {
      const side = i % 4;
      const t = (i * 1.7) % 1;
      const x = side === 0 ? -1.5 - (i % 3) : side === 1 ? COLS + 1.5 + (i % 3) : 2 + t * (COLS - 4);
      const z = side === 2 ? -1.5 - (i % 3) : side === 3 ? ROWS + 1.5 + (i % 3) : 2 + ((i * 3) % (ROWS - 4));
      placements.push({ x, z, yaw: i * 0.7, height: 5.1 + (i % 4) * 0.35 });
    }
    const inst = new THREE.InstancedMesh(baked.geometry, material, placements.length);
    inst.castShadow = true;
    inst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    placements.forEach((tree, index) => {
      dummy.position.set(tree.x, 0, tree.z);
      dummy.rotation.y = tree.yaw;
      dummy.scale.setScalar(tree.height / baked.height);
      dummy.updateMatrix();
      inst.setMatrixAt(index, dummy.matrix);
    });
    this.scene.add(inst);
  }

  private plantLanterns() {
    const template = this.templates.get("prop-stone-lantern.glb");
    if (!template) return;
    const baked = bakeProp(template);
    if (!baked) return;
    const spots: Array<{ x: number; z: number }> = [];
    for (let y = 2; y < ROWS - 2; y++) {
      for (let x = 2; x < COLS - 2; x++) {
        const tile = tileAt(this.world, x, y);
        if (tile !== T_PATH && tile !== T_PLAZA) continue;
        const edge =
          tileAt(this.world, x - 1, y) !== T_PATH &&
          tileAt(this.world, x - 1, y) !== T_PLAZA;
        if (!edge) continue;
        if ((x + y) % 4 !== 0) continue;
        if (this.world.buildings.some((building) => x >= building.x - 1 && x <= building.x + building.w && y >= building.y - 1 && y <= building.y + building.h)) {
          continue;
        }
        spots.push({ x: x + 0.5, z: y + 0.5 });
      }
    }
    if (spots.length === 0) return;
    const inst = new THREE.InstancedMesh(baked.geometry, baked.material, spots.length);
    inst.castShadow = true;
    inst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const scale = 1.35 / baked.height;
    spots.forEach((spot, index) => {
      dummy.position.set(spot.x, 0, spot.z);
      dummy.rotation.y = (index % 4) * 0.4;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      inst.setMatrixAt(index, dummy.matrix);
    });
    this.scene.add(inst);

    const lit = spots.filter((_, index) => index % 3 === 0).slice(0, 14);
    for (const spot of lit) {
      const glow = new THREE.PointLight("#ffb15a", 2.6, 9);
      glow.position.set(spot.x, 1.15, spot.z);
      this.scene.add(glow);
    }
  }

  private async loadModels() {
    const files = [
      ...new Set([
        ...Object.values(HERO_FILE),
        "enemy-minion.glb",
        "enemy-wraith.glb",
        "enemy-boss.glb",
        "porsche-gt3rs.glb",
        "fishing-boat.glb",
        ...ENV_FILES,
      ]),
    ];
    try {
      const manifest = (await fetch("/models/manifest.json").then((response) => response.json())) as {
        models: { "weapon-commander-greatsword.glb": { grip: SwordGrip } };
      };
      this.grip = manifest.models["weapon-commander-greatsword.glb"].grip;
      await Promise.all(
        files.map(async (file) => {
          const gltf = await this.loader.loadAsync(`/models/${file}`);
          const root = gltf.scene;
          enableShadows(root);
          this.templates.set(file, root);
          const clips = [...gltf.animations];
          if (file.startsWith("hero-") || file.startsWith("enemy-")) {
            const anims = await this.loader.loadAsync(`/models/${animPath(file)}`);
            clips.push(...anims.animations);
          }
          this.clips.set(file, clips);
        }),
      );
    } catch (error) {
      console.error("Failed to load Venture World models", error);
      return;
    }
    this.dressBuildings();
    this.plantTrees();
    this.plantLanterns();
    this.spawnActor("jonathan", "hero-commander.glb", 2.05, "player");
    const commander = this.actors.get("jonathan");
    if (commander) {
      commander.mixer?.update(0);
      this.attachSword(commander.root);
    }
    if (this.turntable) {
      const porscheTemplate = this.templates.get("porsche-gt3rs.glb");
      const boatTemplate = this.templates.get("fishing-boat.glb");
      if (porscheTemplate) {
        const porsche = porscheTemplate.clone(true);
        normalizeLength(porsche, 3.8);
        porsche.position.y += 0.28;
        this.turntable.add(porsche);
        this.porsche = porsche;
      }
      if (boatTemplate) {
        const boat = boatTemplate.clone(true);
        normalizeLength(boat, 5.75);
        boat.rotation.y = Math.PI;
        boat.position.set(3.15, boat.position.y + 0.02, 0.85);
        this.boatBaseY = boat.position.y;
        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(2.55, 2.7, 0.08, 28),
          new THREE.MeshStandardMaterial({ color: "#10202c", roughness: 0.28, metalness: 0.45, emissive: "#123044", emissiveIntensity: 0.25 }),
        );
        pad.position.set(3.15, 0.04, 0.85);
        pad.receiveShadow = true;
        this.buildingGroups.get("garage")?.add(pad, boat);
        this.boat = boat;
      }
    }
    this.ready = true;
    this.canvas.dataset.worldReady = "1";
  }

  private spawnActor(id: string, file: string, height: number, kind: Actor["pickKind"]) {
    const template = this.templates.get(file);
    if (!template) return;
    const root = new THREE.Group();
    const model = cloneSkinned(template);
    normalizeHeight(model, height);
    root.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const clips = this.clips.get(file) ?? [];
    const idleClip = clips.find((clip) => clip.name === "Idle") ?? clips[0];
    const attackClip = clips.find((clip) => clip.name === "Attack") ?? idleClip;
    const walkClip = clips.find((clip) => clip.name === "Walk") ?? idleClip;
    const runClip = clips.find((clip) => clip.name === "Run") ?? walkClip;
    const idle = idleClip ? mixer.clipAction(idleClip) : null;
    const attack = attackClip ? mixer.clipAction(attackClip) : null;
    const walk = walkClip ? mixer.clipAction(walkClip) : null;
    const run = runClip ? mixer.clipAction(runClip) : null;
    idle?.play();
    const label = makeLabel(id === "jonathan" ? "Jonathan" : id);
    root.add(label);
    const ringColor = RING[id];
    if (ringColor) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.48, 0.66, 28),
        new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      const glow = new THREE.PointLight(ringColor, 1.3, 4);
      glow.position.y = 0.7;
      root.add(ring, glow);
    }
    root.traverse((obj) => {
      obj.userData.pickKind = kind;
      obj.userData.pickId = id;
    });
    this.scene.add(root);
    this.pickables.push(root);
    this.actors.set(id, { root, mixer, idle, walk, run, attack, mode: "Idle", pickId: id, pickKind: kind });
  }

  private attachSword(root: THREE.Object3D) {
    const template = this.templates.get("weapon-commander-greatsword.glb");
    if (!template) return;
    root.traverse((obj) => {
      if (obj.name === "RightHand") this.handBone = obj;
    });
    const holder = new THREE.Group();
    holder.name = "commander-greatsword";
    const sword = template.clone(true);
    sword.position.y = -this.grip.gripCenterY;
    sword.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const source = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const material = (source as THREE.MeshStandardMaterial).clone();
      material.emissive = new THREE.Color("#3ad7ff");
      material.emissiveIntensity = 0.24;
      mesh.material = material;
      mesh.castShadow = true;
      mesh.frustumCulled = false;
    });
    const glow = new THREE.PointLight("#5ce1ff", 1.15, 3.6);
    glow.position.y = 0.42;
    holder.add(sword, glow);
    holder.scale.setScalar(1.62 / 0.95068);
    this.scene.add(holder);
    this.sword = holder;
    this.poseSword();
  }

  private handPalm(root: THREE.Object3D) {
    const sum = new THREE.Vector3();
    let count = 0;
    const vertex = new THREE.Vector3();
    root.updateMatrixWorld(true);
    root.traverse((obj) => {
      const mesh = obj as THREE.SkinnedMesh;
      if (!mesh.isSkinnedMesh) return;
      const boneIndex = mesh.skeleton.bones.findIndex((bone) => bone.name === "RightHand");
      if (boneIndex < 0) return;
      mesh.skeleton.update();
      const position = mesh.geometry.getAttribute("position");
      const skinIndex = mesh.geometry.getAttribute("skinIndex");
      const skinWeight = mesh.geometry.getAttribute("skinWeight");
      if (!position || !skinIndex || !skinWeight) return;
      for (let i = 0; i < position.count; i++) {
        let weight = 0;
        for (let k = 0; k < 4; k++) {
          if (skinIndex.getComponent(i, k) === boneIndex) weight += skinWeight.getComponent(i, k);
        }
        if (weight < 0.4) continue;
        vertex.fromBufferAttribute(position, i);
        mesh.applyBoneTransform(i, vertex);
        vertex.applyMatrix4(mesh.matrixWorld);
        sum.add(vertex);
        count++;
      }
    });
    if (!count) return null;
    return sum.multiplyScalar(1 / count);
  }

  private poseSword() {
    const actor = this.actors.get("jonathan");
    if (!actor || !this.sword || !this.handBone) return;
    actor.root.updateMatrixWorld(true);
    const grip = this.handPalm(actor.root) ?? this.handBone.getWorldPosition(new THREE.Vector3());
    const yaw = actor.root.rotation.y;
    const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const right = new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw));
    const blade = forward.clone().multiplyScalar(0.7).add(right.clone().multiplyScalar(0.34)).add(new THREE.Vector3(0, 0.48, 0)).normalize();
    const side = new THREE.Vector3().crossVectors(blade, forward);
    if (side.lengthSq() < 0.001) side.set(1, 0, 0);
    else side.normalize();
    const face = new THREE.Vector3().crossVectors(side, blade).normalize();
    const basis = new THREE.Matrix4().makeBasis(side, blade, face);
    this.sword.position.copy(grip);
    this.sword.quaternion.setFromRotationMatrix(basis);
  }

  private actionFor(actor: Actor, mode: ActorMode) {
    if (mode === "Walk") return actor.walk ?? actor.idle;
    if (mode === "Run") return actor.run ?? actor.walk ?? actor.idle;
    if (mode === "Attack") return actor.attack ?? actor.idle;
    return actor.idle;
  }

  private setMode(actor: Actor, mode: ActorMode) {
    if (actor.mode === mode) return;
    const next = this.actionFor(actor, mode);
    const prev = this.actionFor(actor, actor.mode);
    actor.mode = mode;
    if (!next) return;
    next.reset();
    next.enabled = true;
    next.setEffectiveTimeScale(1);
    next.setEffectiveWeight(1);
    next.play();
    if (prev && prev !== next) prev.crossFadeTo(next, 0.18, false);
  }

  sync(snapshot: WorldSnapshot, dt: number, time: number) {
    if (this.ready) {
      for (const bot of snapshot.bots) {
        if (!this.actors.has(bot.id)) {
          const file = HERO_FILE[bot.id] ?? "hero-mikos.glb";
          this.spawnActor(bot.id, file, 1.92, "bot");
          const actor = this.actors.get(bot.id);
          const label = actor?.root.children.find((child) => child instanceof THREE.Sprite) as THREE.Sprite | undefined;
          if (label && actor) {
            actor.root.remove(label);
            actor.root.add(makeLabel(bot.name));
          }
        }
      }
      for (const enemy of snapshot.enemies) {
        if (enemy.status === "slain") {
          const actor = this.actors.get(enemy.id);
          if (actor) actor.root.visible = false;
          continue;
        }
        if (!this.actors.has(enemy.id)) {
          const file =
            enemy.kind === "boss" ? "enemy-boss.glb" : enemy.kind === "open_loop" || enemy.kind === "mirage" ? "enemy-wraith.glb" : "enemy-minion.glb";
          const height = enemy.kind === "boss" ? 3.6 : enemy.kind === "open_loop" ? 2.15 : 1.7;
          this.spawnActor(enemy.id, file, height, "enemy");
          const spawned = this.actors.get(enemy.id);
          const enemyLabel = spawned?.root.children.find((child) => child instanceof THREE.Sprite) as THREE.Sprite | undefined;
          if (spawned && enemyLabel) {
            spawned.root.remove(enemyLabel);
            const named = makeLabel(enemy.name, enemy.kind === "boss" ? "#ffb0c8" : "#e8fbff");
            named.position.y = height + 0.55;
            spawned.root.add(named);
          }
          if (enemy.kind === "boss" && spawned) {
            const aura = new THREE.PointLight("#d060ff", 2.4, 8);
            aura.position.y = 1.8;
            spawned.root.add(aura);
          }
        }
      }
    }

    const player = this.actors.get("jonathan");
    if (player) {
      player.root.position.set(px(snapshot.player.x), 0, px(snapshot.player.y));
      player.root.rotation.y = snapshot.player.dirYaw;
      player.root.visible = true;
      const mode: ActorMode = snapshot.player.attacking
        ? "Attack"
        : snapshot.player.running
          ? "Run"
          : snapshot.player.walking
            ? "Walk"
            : "Idle";
      this.setMode(player, mode);
      this.canvas.dataset.playerMode = mode;
      player.mixer?.update(dt);
      this.poseSword();
    }

    for (const bot of snapshot.bots) {
      const actor = this.actors.get(bot.id);
      if (!actor) continue;
      const x = px(bot.x);
      const z = px(bot.y);
      const prev = this.lastBotPos.get(bot.id);
      const moved = prev ? Math.hypot(x - prev.x, z - prev.z) > 0.002 : false;
      this.lastBotPos.set(bot.id, { x, z });
      actor.root.position.set(x, 0, z);
      actor.root.visible = true;
      if (bot.enemy && bot.status === "WORKING") {
        const dx = bot.enemy.x - x;
        const dz = bot.enemy.y - z;
        actor.root.rotation.y = Math.atan2(dx, dz);
        this.setMode(actor, "Attack");
      } else if (moved) {
        if (prev) actor.root.rotation.y = Math.atan2(x - prev.x, z - prev.z);
        this.setMode(actor, "Walk");
      } else {
        this.setMode(actor, "Idle");
      }
      actor.mixer?.update(dt);
    }

    for (const enemy of snapshot.enemies) {
      const actor = this.actors.get(enemy.id);
      if (!actor) continue;
      actor.root.visible = enemy.status !== "slain";
      actor.root.position.set(enemy.x, 0, enemy.y);
      const hunter = snapshot.bots.find((bot) => bot.enemy?.id === enemy.id);
      if (hunter) actor.root.rotation.y = Math.atan2(px(hunter.x) - enemy.x, px(hunter.y) - enemy.y);
      this.setMode(actor, hunter?.status === "WORKING" ? "Attack" : "Idle");
      actor.mixer?.update(dt);
    }

    if (this.turntable) this.turntable.rotation.y = time / 2800;
    if (this.boat) this.boat.position.y = this.boatBaseY + Math.sin(time / 400) * 0.035;
    if (this.porsche) this.porsche.rotation.y = 0;

    this.updateCamera(snapshot, dt);
    this.drawVfx(snapshot, time);
  }

  private updateCamera(snapshot: WorldSnapshot, dt: number) {
    const tx = px(snapshot.player.x);
    const tz = px(snapshot.player.y);
    if (this.shot === "garage") {
      this.camera.position.set(49.4, 1.72, 28.6);
      this.camera.lookAt(53.8, 1.05, 20.1);
      return;
    }
    if (this.shot === "sword") {
      this.camera.position.set(tx - 1.85, 1.38, tz + 2.15);
      this.camera.lookAt(tx - 0.28, 1.08, tz + 0.12);
      this.sun.position.set(tx - 6, 10, tz + 4);
      this.sun.target.position.set(tx, 1, tz);
      this.sun.target.updateMatrixWorld();
      return;
    }
    this.camTarget.lerp(new THREE.Vector3(tx, 1.15, tz), 1 - Math.pow(0.001, dt));
    const desired = new THREE.Vector3(tx + this.zoom * 0.58, this.zoom * 0.78, tz + this.zoom * 0.58);
    this.camPos.lerp(desired, 1 - Math.pow(0.0008, dt));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
    this.sun.position.set(tx - 14, 26, tz + 10);
    this.sun.target.position.set(tx, 0, tz);
    this.sun.target.updateMatrixWorld();
  }

  private drawVfx(snapshot: WorldSnapshot, time: number) {
    this.vfx.clear();
    this.labels.clear();
    for (const bot of snapshot.bots) {
      if (bot.status !== "WORKING" || !bot.enemy || bot.enemy.status === "slain") continue;
      const from = new THREE.Vector3(px(bot.x), 1.25, px(bot.y));
      const to = new THREE.Vector3(bot.enemy.x, 1.15, bot.enemy.y);
      if (bot.id === "sniper") {
        const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: "#ff4d4d" }));
        this.vfx.add(line);
      } else if (bot.id === "mary") {
        const dir = to.clone().sub(from).normalize();
        const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 6), new THREE.MeshBasicMaterial({ color: "#ff6fb5" }));
        const t = (time / 280) % 1;
        arrow.position.copy(from).lerp(to, t);
        arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        this.vfx.add(arrow);
      } else if (bot.id === "mettie") {
        const shield = new THREE.Mesh(
          new THREE.CircleGeometry(0.78, 6),
          new THREE.MeshBasicMaterial({ color: "#5ce1ff", transparent: true, opacity: 0.32, side: THREE.DoubleSide }),
        );
        shield.position.set(px(bot.x) + 0.75, 1.15, px(bot.y));
        shield.lookAt(to);
        this.vfx.add(shield);
      } else {
        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(0.75, 0.04, 6, 18, Math.PI * 0.95),
          new THREE.MeshBasicMaterial({ color: bot.id === "jonathan" ? "#5ce1ff" : "#ffe08a" }),
        );
        arc.position.copy(from);
        arc.rotation.x = Math.PI / 2;
        arc.rotation.z = time / 180;
        this.vfx.add(arc);
      }
    }
    for (const wave of snapshot.shockwaves) {
      const t = 1 - wave.life / wave.max;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.4 + t * 2.4, 0.58 + t * 2.4, 32),
        new THREE.MeshBasicMaterial({ color: "#f0c14a", transparent: true, opacity: Math.max(0, wave.life), side: THREE.DoubleSide }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(px(wave.x), 0.06, px(wave.y));
      this.vfx.add(ring);
    }
    for (const item of snapshot.floats) {
      const sprite = makeLabel(item.text, item.color);
      sprite.scale.set(1.5, 0.42, 1);
      sprite.position.set(px(item.x), 2.3 + (1 - item.life) * 0.8, px(item.y));
      sprite.material.opacity = Math.max(0, item.life);
      this.labels.add(sprite);
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  pick(clientX: number, clientY: number): PickHit {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, true);
    for (const hit of hits) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj) {
        if (obj.userData.pickKind === "enemy") return { kind: "enemy", id: obj.userData.pickId };
        if (obj.userData.pickKind === "bot") return { kind: "bot", id: obj.userData.pickId };
        if (obj.userData.buildingId) return { kind: "building", id: obj.userData.buildingId };
        obj = obj.parent;
      }
    }
    const point = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, point)) {
      return { kind: "ground", x: point.x, z: point.z };
    }
    return null;
  }

  dispose() {
    this.renderer.dispose();
  }
}
