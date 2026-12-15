"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { venueScenery, venues, type Venue } from "./RobotScenery";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Locale } from "@/config/site";
import { pickText, tLocale } from "@/utils/zhConvert";

export type SimRobotId = "aloha" | "openduck" | "go2" | "so101" | "microduck" | "pupper";
type SimActionId =
  | "drive"
  | "crouch"
  | "wave"
  | "roll"
  | "hop"
  | "stretch"
  | "pick"
  | "lift"
  | "grip";
type HumanScaleMode = "adult" | "student" | "off";
type CameraViewMode = "lineup" | "focus";

interface UnitreeGo2MujocoSimProps {
  locale: Locale;
  theme: "light" | "dark";
  robot: SimRobotId;
  onRobotChange: (robot: SimRobotId) => void;
  onBookRobot: (robot: SimRobotId) => void;
}

interface RobotMeta {
  id: SimRobotId;
  shortName: string;
  heightLabel: string;
  heightM: number;
  slotX: number; // Tallest (left) -> Shortest (right)
  facingYaw: number; // Three.js Y rotation so robot faces camera (+Z)
  ringInner: number;
  ringOuter: number;
  focusDist: number;
  focusY: number;
  isDeveloping?: boolean;
  actions: Array<{ id: SimActionId; en: string; zh: string }>;
}

// Strict Tallest -> Shortest 6-robot lineup beside Unitree G1 Ref (1.70m / 1.25m at x = -1.62m)
const LINEUP_META: RobotMeta[] = [
  {
    id: "aloha",
    shortName: "Aloha Mini",
    heightLabel: "1.06m",
    heightM: 1.06,
    slotX: -0.96,
    facingYaw: 0, // Aloha URDF true front (slotted rail + arms) is -Y -> Three.js +Z with yaw = 0
    ringInner: 0.25,
    ringOuter: 0.275,
    focusDist: 2.15,
    focusY: 0.56,
    actions: [
      { id: "drive", en: "Drive Base", zh: "底盤遙控" },
      { id: "pick", en: "Pick & Place", zh: "雙臂抓取" },
      { id: "wave", en: "Wave Arms", zh: "雙臂揮手" },
      { id: "lift", en: "Elevator Lift", zh: "升降展示" },
    ],
  },
  {
    id: "openduck",
    shortName: "Open Duck",
    heightLabel: "0.42m",
    heightM: 0.42,
    slotX: -0.34,
    facingYaw: -Math.PI / 2,
    ringInner: 0.16,
    ringOuter: 0.18,
    focusDist: 1.25,
    focusY: 0.22,
    isDeveloping: true,
    actions: [
      { id: "drive", en: "Stand / Drive", zh: "站立 / 遙控" },
      { id: "wave", en: "BDX Greet", zh: "BDX 打招呼" },
      { id: "crouch", en: "Crouch", zh: "蹲下" },
      { id: "hop", en: "Hop", zh: "跳躍" },
    ],
  },
  {
    id: "go2",
    shortName: "Go2 Pro",
    heightLabel: "0.40m",
    heightM: 0.4,
    slotX: 0.26,
    facingYaw: -Math.PI / 2, // MuJoCo +X -> Three.js +X -> rotate -PI/2 to face +Z
    ringInner: 0.34,
    ringOuter: 0.365,
    focusDist: 1.85,
    focusY: 0.28,
    actions: [
      { id: "drive", en: "Stand / Drive", zh: "站立 / 遙控" },
      { id: "crouch", en: "Squat", zh: "深蹲" },
      { id: "wave", en: "Wave", zh: "揮手" },
      { id: "stretch", en: "Stretch", zh: "伸展" },
    ],
  },
  {
    id: "so101",
    shortName: "SO-101 Arm",
    heightLabel: "0.35m",
    heightM: 0.35,
    slotX: 0.86,
    facingYaw: -Math.PI / 2,
    ringInner: 0.16,
    ringOuter: 0.18,
    focusDist: 1.05,
    focusY: 0.18,
    actions: [
      { id: "drive", en: "Control", zh: "手動遙控" },
      { id: "pick", en: "Pick & Place", zh: "抓取示範" },
      { id: "wave", en: "Wave", zh: "揮手" },
      { id: "grip", en: "Gripper", zh: "夾爪測試" },
    ],
  },
  {
    id: "microduck",
    shortName: "Microduck",
    heightLabel: "0.27m",
    heightM: 0.27,
    slotX: 1.36,
    facingYaw: -Math.PI / 2,
    ringInner: 0.13,
    ringOuter: 0.15,
    focusDist: 1.0,
    focusY: 0.15,
    actions: [
      { id: "drive", en: "Stand / Drive", zh: "站立 / 遙控" },
      { id: "roll", en: "Roll & Rise", zh: "翻滾起身" },
      { id: "hop", en: "Hop", zh: "跳躍" },
      { id: "crouch", en: "Crouch", zh: "蹲下" },
      { id: "wave", en: "Greet", zh: "打招呼" },
    ],
  },
  {
    id: "pupper",
    shortName: "Pupper V3",
    heightLabel: "0.25m",
    heightM: 0.25,
    slotX: 1.84,
    facingYaw: -Math.PI / 2,
    ringInner: 0.19,
    ringOuter: 0.21,
    focusDist: 1.15,
    focusY: 0.15,
    isDeveloping: true,
    actions: [
      { id: "drive", en: "Stand / Drive", zh: "站立 / 遙控" },
      { id: "crouch", en: "Squat", zh: "深蹲" },
      { id: "wave", en: "Wave", zh: "揮手" },
    ],
  },
];

const ROBOT_ASSETS: Record<SimRobotId, { dir: string; files: string[] }> = {
  aloha: {
    dir: "aloha_mini",
    files: [
      "scene.xml",
      "meshes/base_link.STL",
      "meshes/vertical_link.STL",
      "meshes/wheel1.STL",
      "meshes/wheel2.STL",
      "meshes/wheel3.STL",
      "meshes/left_base.STL",
      "meshes/left_link1.STL",
      "meshes/left_link2.STL",
      "meshes/left_link3.STL",
      "meshes/left_link4.STL",
      "meshes/left_link5.STL",
      "meshes/left_link6.STL",
      "meshes/right_base.STL",
      "meshes/right_link1.STL",
      "meshes/right_link2.STL",
      "meshes/right_link3.STL",
      "meshes/right_link4.STL",
      "meshes/right_link5.STL",
      "meshes/right_link6.STL",
    ],
  },
  openduck: {
    dir: "openduck",
    files: [
      "scene.xml",
      "open_duck_mini_v2.xml",
      "assets/antenna.stl",
      "assets/body_back.stl",
      "assets/body_front.stl",
      "assets/body_middle_bottom.stl",
      "assets/body_middle_top.stl",
      "assets/foot_bottom_pla.stl",
      "assets/foot_bottom_tpu.stl",
      "assets/foot_side.stl",
      "assets/foot_top.stl",
      "assets/head.stl",
      "assets/head_bot_sheet.stl",
      "assets/head_pitch_to_yaw.stl",
      "assets/head_yaw_to_roll.stl",
      "assets/left_antenna_holder.stl",
      "assets/left_cache.stl",
      "assets/left_knee_to_ankle_left_sheet.stl",
      "assets/left_knee_to_ankle_right_sheet.stl",
      "assets/left_roll_to_pitch.stl",
      "assets/leg_spacer.stl",
      "assets/neck_left_sheet.stl",
      "assets/neck_right_sheet.stl",
      "assets/right_antenna_holder.stl",
      "assets/right_cache.stl",
      "assets/right_roll_to_pitch.stl",
      "assets/roll_motor_bottom.stl",
      "assets/roll_motor_top.stl",
      "assets/trunk_bottom.stl",
      "assets/trunk_top.stl",
    ],
  },
  go2: {
    dir: "unitree_go2",
    files: [
      "scene.xml",
      "go2.xml",
      "assets/base_0.obj",
      "assets/base_1.obj",
      "assets/base_2.obj",
      "assets/base_3.obj",
      "assets/base_4.obj",
      "assets/calf_0.obj",
      "assets/calf_1.obj",
      "assets/calf_mirror_0.obj",
      "assets/calf_mirror_1.obj",
      "assets/foot.obj",
      "assets/hip_0.obj",
      "assets/hip_1.obj",
      "assets/thigh_0.obj",
      "assets/thigh_1.obj",
      "assets/thigh_mirror_0.obj",
      "assets/thigh_mirror_1.obj",
    ],
  },
  so101: {
    dir: "so101",
    files: [
      "scene.xml",
      "so101_new_calib.xml",
      "assets/base_motor_holder_so101_v1.stl",
      "assets/base_so101_v2.stl",
      "assets/motor_holder_so101_base_v1.stl",
      "assets/motor_holder_so101_wrist_v1.stl",
      "assets/moving_jaw_so101_v1.stl",
      "assets/rotation_pitch_so101_v1.stl",
      "assets/sts3215_03a_no_horn_v1.stl",
      "assets/sts3215_03a_v1.stl",
      "assets/under_arm_so101_v1.stl",
      "assets/upper_arm_so101_v1.stl",
      "assets/waveshare_mounting_plate_so101_v2.stl",
      "assets/wrist_roll_follower_so101_v1.stl",
      "assets/wrist_roll_pitch_so101_v2.stl",
    ],
  },
  microduck: {
    dir: "microduck_replica",
    files: [
      "scene.xml",
      "robot_walk.xml",
      "assets/ankle_left.stl",
      "assets/ankle_right.stl",
      "assets/banana_pcb_locker.stl",
      "assets/bearing_roll.stl",
      "assets/bottom_head_shell.stl",
      "assets/elec_rpi_robot_hat_pcb.stl",
      "assets/face_part.stl",
      "assets/foot_left.stl",
      "assets/foot_right.stl",
      "assets/hip_l.stl",
      "assets/jaw.stl",
      "assets/jaw_soft.stl",
      "assets/left_shell.stl",
      "assets/leg.stl",
      "assets/lens.stl",
      "assets/m12_lens_holder.stl",
      "assets/motor_support.stl",
      "assets/neck.stl",
      "assets/neck_pitch.stl",
      "assets/noenoeil.stl",
      "assets/np_f970.stl",
      "assets/pcb__raspberry_pi_zero_2_w.stl",
      "assets/power_support.stl",
      "assets/right_shell.stl",
      "assets/seeed_bearing__configuration__22x16x4.stl",
      "assets/seeed_bearing__configuration_default.stl",
      "assets/soft_mouth_top.stl",
      "assets/sole_left.stl",
      "assets/sole_right.stl",
      "assets/speaker.stl",
      "assets/top_head_shell.stl",
      "assets/trunk_base.stl",
      "assets/upper_leg_left.stl",
      "assets/upper_leg_rigidity_plate.stl",
      "assets/upper_leg_right.stl",
      "assets/xl330.stl",
      "assets/yaw_roll_motion.stl",
      "assets/yaw2roll.stl",
    ],
  },
  pupper: {
    dir: "pupper_v3",
    files: [
      "scene.xml",
      "meshes/stl/BodyV4v70_001.stl",
      "meshes/stl/LegAssemblyForFlangedv26_001.stl",
      "meshes/stl/LegAssemblyForFlangedv26_002.stl",
      "meshes/stl/LegAssemblyForFlangedv26_003.stl",
      "meshes/stl/LegAssemblyForFlangedv26_005.stl",
      "meshes/stl/LegAssemblyForFlangedv26_006.stl",
      "meshes/stl/LegAssemblyForFlangedv26_007.stl",
      "meshes/stl/LegAssemblyForFlangedv26_010.stl",
      "meshes/stl/LegAssemblyForFlangedv26_011.stl",
      "meshes/stl/LegAssemblyForFlangedv26_012.stl",
      "meshes/stl/LegAssemblyForFlangedv26_013.stl",
      "meshes/stl/LegAssemblyForFlangedv26_014.stl",
      "meshes/stl/LegAssemblyForFlangedv26_015.stl",
    ],
  },
};

// Go2 kinematic constants
const GO2_L1 = 0.213;
const GO2_L2 = 0.213;
const GO2_NOMINAL_H = 0.315;
const GO2_KP = [80, 95, 110, 80, 95, 110, 80, 95, 110, 80, 95, 110];
const GO2_KD = [3.0, 3.6, 4.2, 3.0, 3.6, 4.2, 3.0, 3.6, 4.2, 3.0, 3.6, 4.2];
const GO2_TAU = [23.7, 23.7, 45.43, 23.7, 23.7, 45.43, 23.7, 23.7, 45.43, 23.7, 23.7, 45.43];
const DIAG_PHASE = [0, 0.5, 0.5, 0];

const ALOHA_READY = [0, 1.9, -1.45, -0.45, 0, 0.18];
const OPEN_DUCK_STAND_Q = [
  0, 0, -0.2, 0.42, -0.22,
  0.08, -0.08, 0, 0,
  0, 0, 0.2, -0.42, 0.22,
];

// Microduck official STAND & FOLD keyframes
const DUCK_STAND_Q = [
  0, -0.087266, -0.457924, -0.00494, 0.452984,
  0.349066, 0.349066, 0, 0,
  0, 0.087266, 0.457924, 0.00494, -0.452984,
];
const DUCK_FOLD_Q = [
  0, 0, 1.35, 1.45, 0,
  0.85, 0.9, 0, 0,
  0, 0, -1.35, -1.45, 0,
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyMujoco = any;

let cachedMujocoPromise: Promise<AnyMujoco> | null = null;
const loadedAssetDirs = new Set<string>();

async function getMujocoWasm(): Promise<AnyMujoco> {
  if (!cachedMujocoPromise) {
    cachedMujocoPromise = (async () => {
      const dynamicImport = new Function("url", "return import(url)") as (
        url: string
      ) => Promise<{ default: () => Promise<AnyMujoco> }>;
      const mod = await dynamicImport("/mujoco/mujoco_wasm.js");
      return mod.default();
    })();
  }
  return cachedMujocoPromise;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function solveGo2LegIK(fx: number, fz: number): [number, number] {
  const r = clamp(Math.hypot(fx, fz), 0.14, 0.395);
  const cosKnee = clamp((r * r - GO2_L1 * GO2_L1 - GO2_L2 * GO2_L2) / (2 * GO2_L1 * GO2_L2), -0.98, 0.98);
  const calf = -Math.acos(cosKnee);
  const alpha = Math.atan2(-fx, -fz);
  const beta = Math.acos(clamp((GO2_L1 * GO2_L1 + r * r - GO2_L2 * GO2_L2) / (2 * GO2_L1 * r), -1, 1));
  return [alpha + beta, calf];
}

function microduckLegDelta(side: 1 | -1, liftRad: number, strideRad: number): [number, number, number] {
  const dK = side * liftRad;
  const dHP = side * (0.62 * liftRad - strideRad);
  const dAn = dK - dHP;
  return [dHP, dK, dAn];
}

function uprightBodyError(w: number, x: number, y: number, z: number): [number, number] {
  const ux = 2 * (x * z - w * y);
  const uy = 2 * (y * z + w * x);
  const uz = 1 - 2 * (x * x + y * y);
  const boost = uz < 0.2 ? 2.6 : 1.0;
  return [-uy * boost, ux * boost];
}

function quatToRPY(w: number, x: number, y: number, z: number) {
  const roll = Math.atan2(2 * (w * x + y * z), 1 - 2 * (x * x + y * y));
  const pitch = Math.asin(clamp(2 * (w * y - z * x), -1, 1));
  const yaw = Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z));
  return { roll, pitch, yaw };
}

function makeLabelSprite(text: string, isDark: boolean, active = false, compact = false) {
  const font = compact
    ? "600 22px ui-monospace, SFMono-Regular, monospace"
    : "600 23px ui-monospace, SFMono-Regular, monospace";
  const canvas = document.createElement("canvas");
  const measureCtx = canvas.getContext("2d");
  let textWidth = 180;
  if (measureCtx) {
    measureCtx.font = font;
    textWidth = measureCtx.measureText(text).width;
  }
  canvas.width = Math.max(compact ? 220 : 256, Math.ceil(textWidth + 56));
  canvas.height = 68;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = active
      ? "rgba(26, 92, 255, 0.94)"
      : isDark
        ? "rgba(14, 23, 41, 0.86)"
        : "rgba(255, 255, 255, 0.92)";
    ctx.strokeStyle = active
      ? "rgba(147, 197, 253, 0.9)"
      : isDark
        ? "rgba(96, 165, 250, 0.45)"
        : "rgba(26, 92, 255, 0.32)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(6, 10, canvas.width - 12, 48, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = active ? "#ffffff" : isDark ? "#eef4fc" : "#0d1526";
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, 35);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(canvas.width / 640, 68 / 640, 1);
  return { sprite, tex, mat };
}

function ensureVfsDirs(mujoco: AnyMujoco, relPath: string) {
  const parts = relPath.split("/");
  let cur = "";
  for (let i = 0; i < parts.length - 1; i++) {
    if (!parts[i]) continue;
    cur += `/${parts[i]}`;
    try {
      mujoco.FS.mkdir(cur);
    } catch {
      // exists
    }
  }
}

// Official Unitree G1 CAD Reference Humanoid (49 real CAD links + articulated hands in unitree_g1_ref.glb)
// Normalized to exact 1.000m unit height flush on y=0, scaled cleanly to 1.70m (Adult Ref) or 1.25m (Kid Ref)
function createHumanoidScaleContainer() {
  const root = new THREE.Group();
  const humanoidRoot = new THREE.Group();
  root.add(humanoidRoot);

  const padMat = new THREE.MeshBasicMaterial({
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
  });
  const pad = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.305, 44), padMat);
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.005;
  root.add(pad);

  const rulerMat = new THREE.LineBasicMaterial({
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.62,
  });

  const makeRuler = (heightM: number) => {
    const g = new THREE.Group();
    const pts = [
      new THREE.Vector3(-0.38, 0, 0),
      new THREE.Vector3(-0.38, heightM, 0),
      new THREE.Vector3(-0.44, heightM, 0),
      new THREE.Vector3(-0.32, heightM, 0),
    ];
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), rulerMat));
    for (const tickH of [1.06, 0.4, 0.27]) {
      g.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-0.42, tickH, 0),
            new THREE.Vector3(-0.34, tickH, 0),
          ]),
          rulerMat
        )
      );
    }
    return g;
  };

  const adultRuler = makeRuler(1.7);
  const kidRuler = makeRuler(1.25);
  kidRuler.visible = false;
  root.add(adultRuler);
  root.add(kidRuler);

  // Authentic Unitree industrial CAD materials (matching Go2 Pro metallic sheen)
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0xcfd7e2,
    roughness: 0.32,
    metalness: 0.46,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.46,
    metalness: 0.32,
  });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b101a,
    roughness: 0.12,
    metalness: 0.68,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
  });

  const rig = new THREE.Group();
  humanoidRoot.add(rig);

  // Load real Unitree G1 CAD GLB (normalized 0..1m Y-up, facing +Z)
  const loader = new GLTFLoader();
  loader.load(
    "/mujoco/unitree_g1_ref.glb",
    (gltf) => {
      const model = gltf.scene;
      model.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        obj.castShadow = true;
        obj.receiveShadow = true;
        const n = (obj.name || "").toLowerCase();
        if (n.includes("visor")) {
          obj.material = visorMat;
        } else if (n.includes("carbon")) {
          obj.material = carbonMat;
        } else {
          obj.material = titaniumMat;
        }
      });
      rig.add(model);
    },
    undefined,
    (err) => {
      console.error("Failed to load Unitree G1 CAD reference:", err);
    }
  );

  // Default to Adult 1.70m scale
  humanoidRoot.scale.setScalar(1.7);

  const setScaleMode = (mode: HumanScaleMode) => {
    const targetH = mode === "student" ? 1.25 : 1.7;
    humanoidRoot.scale.setScalar(targetH);
    adultRuler.visible = mode === "adult";
    kidRuler.visible = mode === "student";
  };

  const applyHumanTheme = (isDark: boolean) => {
    if (isDark) {
      titaniumMat.color.setHex(0xb8c4d4);
      carbonMat.color.setHex(0x161c28);
      visorMat.color.setHex(0x070b14);
    } else {
      titaniumMat.color.setHex(0xcfd7e2);
      carbonMat.color.setHex(0x1e2430);
      visorMat.color.setHex(0x0b101a);
    }
  };

  const animateIdle = (tSec: number) => {
    // Subtle lifelike servo standby balance micro-sway
    rig.rotation.y = Math.sin(tSec * 0.55) * 0.035;
  };

  return { root, adultRuler, kidRuler, setScaleMode, applyHumanTheme, animateIdle };
}

interface SimRobotInstance {
  meta: RobotMeta;
  model: AnyMujoco;
  data: AnyMujoco;
  slotGroup: THREE.Group;
  mujocoRoot: THREE.Group;
  visualEntries: Array<{ geomId: number; mesh: THREE.Object3D }>;
  collisionEntries: Array<{ geomId: number; mesh: THREE.Object3D }>;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  badge: { sprite: THREE.Sprite; tex: THREE.CanvasTexture; mat: THREE.SpriteMaterial };
  state: {
    clock: number;
    phase: number;
    heading: number;
    walkBlend: number;
    actionTime: number;
    alohaYaw: number;
    alohaX: number;
    alohaY: number;
    wheelAngle: number;
  };
  reset: () => void;
  getWorldPos: () => THREE.Vector3;
  getSpeed: () => number;
  getDistance: () => number;
}

export function UnitreeGo2MujocoSim({
  locale,
  theme,
  robot,
  onRobotChange,
  onBookRobot,
}: UnitreeGo2MujocoSimProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const onRobotChangeRef = useRef(onRobotChange);
  onRobotChangeRef.current = onRobotChange;

  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [loadMsg, setLoadMsg] = useState("Loading 6-robot Web MuJoCo lineup...");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [action, setAction] = useState<SimActionId>("drive");
  const [humanScale, setHumanScale] = useState<HumanScaleMode>("adult");
  const [cameraMode, setCameraMode] = useState<CameraViewMode>("lineup");
  const [isPlaying, setIsPlaying] = useState(true);
  const [showCollisions, setShowCollisions] = useState(false);
  const [visible, setVisible] = useState(() => LINEUP_META.map(m => m.id));
  const [venue, setVenue] = useState<Venue>("studio");
  const [telemetry, setTelemetry] = useState({ distance: 0, speed: 0 });

  const simCtrlRef = useRef({
    activeRobot: robot,
    action: "drive" as SimActionId,
    humanScale: "adult" as HumanScaleMode,
    cameraMode: "lineup" as CameraViewMode,
    isPlaying: true,
    showCollisions: false,
    theme,
    cmdFwd: 0,
    cmdYaw: 0,
    visible, venue,
    resetRequested: false,
    pushRequested: false,
  });

  useEffect(() => {
    setVisible(ids => ids.includes(robot) ? ids : [...ids,robot]);
    simCtrlRef.current.activeRobot = robot;
    setAction("drive");
    simCtrlRef.current.action = "drive";
    simCtrlRef.current.cmdFwd = 0;
    simCtrlRef.current.cmdYaw = 0;
  }, [robot]);

  useEffect(() => {
    simCtrlRef.current.action = action;
  }, [action]);

  useEffect(() => {
    simCtrlRef.current.humanScale = humanScale;
  }, [humanScale]);

  useEffect(() => {
    simCtrlRef.current.cameraMode = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    simCtrlRef.current.isPlaying = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    simCtrlRef.current.showCollisions = showCollisions;
  }, [showCollisions]);

  useEffect(() => {
    simCtrlRef.current.theme = theme;
  }, [theme]);

  useEffect(() => {
    simCtrlRef.current.visible = visible;
    simCtrlRef.current.venue = venue;
  }, [visible,venue]);

  const setDrive = useCallback((fwd: number, yaw: number) => {
    simCtrlRef.current.cmdFwd = fwd;
    simCtrlRef.current.cmdYaw = yaw;
    if (fwd !== 0 || yaw !== 0) {
      setAction("drive");
    }
  }, []);

  // Keyboard WASD / Arrow steering for the currently selected robot
  useEffect(() => {
    const keys = new Set<string>();
    const syncKeys = () => {
      const fwd =
        (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) -
        (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
      const yaw =
        (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) -
        (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0);
      simCtrlRef.current.cmdFwd = fwd;
      simCtrlRef.current.cmdYaw = yaw;
      if (fwd !== 0 || yaw !== 0) setAction("drive");
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (
        ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
          e.code
        )
      ) {
        if (e.code.startsWith("Arrow")) e.preventDefault();
        keys.add(e.code);
        syncKeys();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (keys.delete(e.code)) syncKeys();
    };
    const onBlur = () => {
      if (keys.size > 0) {
        keys.clear();
        syncKeys();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let rafId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let ro: ResizeObserver | null = null;
    let mujoco: AnyMujoco = null;
    let pointerCleanup: (() => void) | null = null;
    let spriteCleanup: (() => void) | null = null;
    const instances = new Map<SimRobotId, SimRobotInstance>();

    const scene = new THREE.Scene();

    (async () => {
      try {
        const curLoc = localeRef.current;
        setStatus("loading");
        setErrorMsg(null);
        setLoadMsg(
          curLoc === "en"
            ? "Loading MuJoCo WebAssembly engine..."
            : "正在載入 MuJoCo WebAssembly 物理引擎..."
        );

        mujoco = await getMujocoWasm();
        if (cancelled) return;

        try {
          mujoco.FS.mkdir("/working");
        } catch {
          // exists
        }
        try {
          mujoco.FS.mount(mujoco.MEMFS, { root: "." }, "/working");
        } catch {
          // mounted
        }

        setLoadMsg(
          tLocale(
            curLoc,
            "Loading all 6 CAD robot models (Aloha Mini · Open Duck · Go2 Pro · SO-101 · Microduck · Pupper V3)...",
            "正在載入全部 6 款機械人 CAD 模型（Aloha Mini · Open Duck · Go2 Pro · SO-101 · Microduck · Pupper V3）..."
          )
        );

        await Promise.all(
          LINEUP_META.map(async (meta) => {
            const cfg = ROBOT_ASSETS[meta.id];
            if (loadedAssetDirs.has(cfg.dir)) return;
            await Promise.all(
              cfg.files.map(async (relPath) => {
                const vfsPath = `/working/${cfg.dir}/${relPath}`;
                ensureVfsDirs(mujoco, vfsPath);
                const res = await fetch(`/mujoco/${cfg.dir}/${relPath}`);
                if (!res.ok) throw new Error(`Failed to fetch ${cfg.dir}/${relPath} (${res.status})`);
                const bytes = new Uint8Array(await res.arrayBuffer());
                mujoco.FS.writeFile(vfsPath, bytes);
              })
            );
            loadedAssetDirs.add(cfg.dir);
          })
        );
        if (cancelled) return;

        setLoadMsg(
          curLoc === "en"
            ? "Compiling 4 live MuJoCo physics rigs in 1:1 scale..."
            : "正在編譯 4 款 1:1 實物比例 MuJoCo 物理模型..."
        );

        // Setup Three.js WebGL Renderer
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          powerPreference: "high-performance",
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        host.innerHTML = "";
        host.appendChild(renderer.domElement);

        const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.03, 70);

        const hemiLight = new THREE.HemisphereLight(0xf3f8ff, 0x99afc9, 1.15);
        scene.add(hemiLight);

        const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
        keyLight.position.set(2.4, 5.8, 4.2);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(2048, 2048);
        keyLight.shadow.camera.near = 0.5;
        keyLight.shadow.camera.far = 20;
        keyLight.shadow.camera.left = -4.2;
        keyLight.shadow.camera.right = 4.2;
        keyLight.shadow.camera.top = 4.2;
        keyLight.shadow.camera.bottom = -4.2;
        keyLight.shadow.bias = -0.0004;
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0x3b82f6, 1.05);
        rimLight.position.set(-3.8, 2.8, -3.2);
        scene.add(rimLight);

        // Studio Floor & Grid
        const floorMat = new THREE.MeshStandardMaterial({
          color: 0xe3ecf6,
          roughness: 0.9,
          metalness: 0.04,
        });
        const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), floorMat);
        floorMesh.rotation.x = -Math.PI / 2;
        floorMesh.receiveShadow = true;
        scene.add(floorMesh);

        const gridHelper = new THREE.GridHelper(36, 72, 0x3b82f6, 0x9fb8d8);
        gridHelper.position.y = 0.002;
        const gridMats = Array.isArray(gridHelper.material)
          ? gridHelper.material
          : [gridHelper.material];
        gridMats.forEach((m) => {
          m.transparent = true;
          m.opacity = 0.34;
        });
        scene.add(gridHelper);
        const scenery = venueScenery();
        scene.add(scenery.root);
        let appliedVenue: Venue | null = null;

        // 1:1 Unitree G1 Reference Humanoid standing at tallest end (left: x = -1.62m)
        const human = createHumanoidScaleContainer();
        human.root.position.set(-1.62, 0, -0.08);
        human.root.rotation.y = 0.16;
        scene.add(human.root);

        let humanBadge = makeLabelSprite("1.70 m (Ref Bot)", simCtrlRef.current.theme === "dark");
        humanBadge.sprite.position.set(0.0, 1.82, 0);
        human.root.add(humanBadge.sprite);

        const rebuildHumanBadge = (scaleMode: HumanScaleMode, isDark: boolean) => {
          human.root.remove(humanBadge.sprite);
          humanBadge.tex.dispose();
          humanBadge.mat.dispose();
          const label = scaleMode === "student" ? "1.25 m (Kid Ref)" : "1.70 m (Adult Ref)";
          const yPos = scaleMode === "student" ? 1.36 : 1.82;
          humanBadge = makeLabelSprite(label, isDark);
          humanBadge.sprite.position.set(0.0, yPos, 0);
          human.root.add(humanBadge.sprite);
        };

        const [go2StandThigh, go2StandCalf] = solveGo2LegIK(0, -GO2_NOMINAL_H);
        const clickableMeshes: THREE.Object3D[] = [];

        // Build all 4 MuJoCo models in the exact same studio scene (Tallest -> Shortest)
        for (const meta of LINEUP_META) {
          const cfg = ROBOT_ASSETS[meta.id];
          const model = mujoco.MjModel.loadFromXML(`/working/${cfg.dir}/scene.xml`);
          const data = new mujoco.MjData(model);

          const slotGroup = new THREE.Group();
          slotGroup.position.set(meta.slotX, 0, 0);
          slotGroup.rotation.y = meta.facingYaw;
          scene.add(slotGroup);

          const mujocoRoot = new THREE.Group();
          mujocoRoot.rotation.x = -Math.PI / 2;
          slotGroup.add(mujocoRoot);

          const visualEntries: Array<{ geomId: number; mesh: THREE.Object3D }> = [];
          const collisionEntries: Array<{ geomId: number; mesh: THREE.Object3D }> = [];

          const meshVert = model.mesh_vert as Float32Array;
          const meshFace = model.mesh_face as Int32Array;
          const meshVertAdr = model.mesh_vertadr as Int32Array;
          const meshVertNum = model.mesh_vertnum as Int32Array;
          const meshFaceAdr = model.mesh_faceadr as Int32Array;
          const meshFaceNum = model.mesh_facenum as Int32Array;
          const geomType = model.geom_type as Int32Array;
          const geomGroup = model.geom_group as Int32Array;
          const geomDataId = model.geom_dataid as Int32Array;
          const geomMatId = model.geom_matid as Int32Array;
          const geomSize = model.geom_size as Float64Array;
          const geomRgba = model.geom_rgba as Float32Array;
          const matRgba = model.mat_rgba as Float32Array;

          const isDuck = meta.id === "microduck" || meta.id === "openduck";
          const meshGeoCache = new Map<number, THREE.BufferGeometry>();
          const getMeshGeometry = (meshId: number) => {
            const cached = meshGeoCache.get(meshId);
            if (cached) return cached;
            const vAdr = meshVertAdr[meshId];
            const vNum = meshVertNum[meshId];
            const fAdr = meshFaceAdr[meshId];
            const fNum = meshFaceNum[meshId];
            const verts = new Float32Array(vNum * 3);
            for (let i = 0; i < vNum * 3; i++) verts[i] = meshVert[vAdr * 3 + i];
            const indices = new Uint32Array(fNum * 3);
            for (let i = 0; i < fNum * 3; i++) indices[i] = meshFace[fAdr * 3 + i];
            const geo = new THREE.BufferGeometry();
            geo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
            geo.setIndex(new THREE.BufferAttribute(indices, 1));
            if (isDuck) {
              // Work in millimetres for Three's position hash, then restore exact CAD coordinates.
              const original = geo.toNonIndexed();
              geo.scale(1000, 1000, 1000);
              const smooth = toCreasedNormals(geo, THREE.MathUtils.degToRad(42));
              original.setAttribute("normal", smooth.getAttribute("normal"));
              meshGeoCache.set(meshId, original);
              return original;
            }
            geo.computeVertexNormals();
            meshGeoCache.set(meshId, geo);
            return geo;
          };

          for (let g = 0; g < model.ngeom; g++) {
            const type = geomType[g];
            if (type === 0) continue; // skip MuJoCo plane
            const isCollision = geomGroup[g] === 3;

            let geo: THREE.BufferGeometry | null = null;
            if (type === 7) {
              const meshId = geomDataId[g];
              if (meshId >= 0) geo = getMeshGeometry(meshId);
            } else if (type === 2) {
              geo = new THREE.SphereGeometry(geomSize[g * 3], 14, 10);
            } else if (type === 3) {
              geo = new THREE.CapsuleGeometry(geomSize[g * 3], geomSize[g * 3 + 1] * 2, 10, 14);
              geo.rotateX(Math.PI / 2);
            } else if (type === 5) {
              geo = new THREE.CylinderGeometry(
                geomSize[g * 3],
                geomSize[g * 3],
                geomSize[g * 3 + 1] * 2,
                16
              );
              geo.rotateX(Math.PI / 2);
            } else if (type === 6) {
              geo = new THREE.BoxGeometry(
                geomSize[g * 3] * 2,
                geomSize[g * 3 + 1] * 2,
                geomSize[g * 3 + 2] * 2
              );
            }
            if (!geo) continue;

            let r = geomRgba[g * 4];
            let gr = geomRgba[g * 4 + 1];
            let b = geomRgba[g * 4 + 2];
            const matId = geomMatId[g];
            if (matId >= 0) {
              r = matRgba[matId * 4];
              gr = matRgba[matId * 4 + 1];
              b = matRgba[matId * 4 + 2];
            }

            let material: THREE.Material;
            if (isCollision) {
              material = new THREE.MeshStandardMaterial({
                color: 0x3b82f6,
                transparent: true,
                opacity: 0.34,
                wireframe: true,
              });
            } else {
              const lum = 0.299 * r + 0.587 * gr + 0.114 * b;
              const color = new THREE.Color().setRGB(
                lum < 0.08 ? 0.09 : r,
                lum < 0.08 ? 0.11 : gr,
                lum < 0.08 ? 0.14 : b
              );
              if (isDuck) color.setRGB(r, gr, b, THREE.SRGBColorSpace);
              const isPrinted =
                meta.id === "microduck" || meta.id === "openduck" || meta.id === "pupper" || meta.id === "so101";
              material = new THREE.MeshStandardMaterial({
                color,
                roughness: isPrinted
                  ? lum > 0.65
                    ? 0.42
                    : 0.5
                  : lum > 0.85
                    ? 0.28
                    : lum < 0.15
                      ? 0.48
                      : 0.35,
                metalness: isPrinted ? 0.12 : lum > 0.85 ? 0.52 : 0.35,
              });
            }

            const mesh = new THREE.Mesh(geo, material);
            mesh.castShadow = !isCollision;
            mesh.receiveShadow = !isCollision;
            mesh.visible = !isCollision;
            mesh.userData.robotId = meta.id;
            mujocoRoot.add(mesh);

            if (isCollision) {
              collisionEntries.push({ geomId: g, mesh });
            } else {
              visualEntries.push({ geomId: g, mesh });
              clickableMeshes.push(mesh);
            }
          }

          // Selection ring on floor under each robot
          const ringMat = new THREE.MeshBasicMaterial({
            color: 0x2563eb,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
          });
          const ringMesh = new THREE.Mesh(
            new THREE.RingGeometry(meta.ringInner, meta.ringOuter, 44),
            ringMat
          );
          ringMesh.rotation.x = -Math.PI / 2;
          ringMesh.position.set(meta.slotX, 0.008, 0);
          ringMesh.userData.robotId = meta.id;
          scene.add(ringMesh);
          clickableMeshes.push(ringMesh);

          // Floating height tag above each robot
          const badge = makeLabelSprite(
            `${meta.shortName} · ${meta.heightLabel}`,
            simCtrlRef.current.theme === "dark",
            meta.id === simCtrlRef.current.activeRobot,
            true
          );
          badge.sprite.position.set(meta.slotX, meta.heightM + 0.14, 0);
          scene.add(badge.sprite);

          const state = {
            clock: 0,
            phase: 0,
            heading: 0,
            walkBlend: 0,
            actionTime: 0,
            alohaYaw: 0,
            alohaX: 0,
            alohaY: 0,
            wheelAngle: 0,
          };

          const reset = () => {
            state.clock = 0;
            state.phase = 0;
            state.heading = 0;
            state.walkBlend = 0;
            state.actionTime = 0;
            if (meta.id === "go2") {
              mujoco.mj_resetDataKeyframe(model, data, 0);
              data.qpos[2] = GO2_NOMINAL_H + 0.022;
              for (let leg = 0; leg < 4; leg++) {
                data.qpos[7 + leg * 3] = 0;
                data.qpos[7 + leg * 3 + 1] = go2StandThigh;
                data.qpos[7 + leg * 3 + 2] = go2StandCalf;
              }
              for (let i = 0; i < 12; i++) data.ctrl[i] = 0;
            } else if (meta.id === "openduck") {
              mujoco.mj_resetDataKeyframe(model, data, 0);
              data.qpos[2] = 0.195;
              for (let i = 0; i < 14; i++) {
                data.qpos[7 + i] = OPEN_DUCK_STAND_Q[i];
                data.ctrl[i] = OPEN_DUCK_STAND_Q[i];
              }
            } else if (meta.id === "microduck") {
              mujoco.mj_resetDataKeyframe(model, data, 1);
              for (let i = 0; i < 14; i++) {
                data.qpos[7 + i] = DUCK_STAND_Q[i];
                data.ctrl[i] = DUCK_STAND_Q[i];
              }
            } else if (meta.id === "pupper") {
              mujoco.mj_resetDataKeyframe(model, data, 0);
              data.qpos[2] = 0.135;
              for (let i = 0; i < 12; i++) data.ctrl[i] = 0;
            } else if (meta.id === "so101") {
              mujoco.mj_resetData(model, data);
              state.alohaYaw = 0; // stores manual shoulder_pan target
              state.alohaX = 0; // stores manual reach target
              const ready = [0, -0.45, 0.72, 0.65, 0, 0.25];
              for (let k = 0; k < 6; k++) {
                data.qpos[k] = ready[k];
                data.ctrl[k] = ready[k];
              }
            } else {
              mujoco.mj_resetData(model, data);
              state.alohaYaw = 0;
              state.alohaX = 0;
              state.alohaY = 0;
              // Neutral friendly ready pose for dual arms
              // actuators: [0:x,1:y,2:yaw, 3..5:wheels, 6:lift, 7..12:L1..6, 13..18:R1..6]
              data.ctrl[6] = 0.0;
              data.qpos[6] = 0.0;
              // Set arm ready bend slightly forward
              const armInit = ALOHA_READY;
              for (let k = 0; k < 6; k++) {
                data.qpos[7 + k] = armInit[k];
                data.ctrl[7 + k] = armInit[k];
                data.qpos[13 + k] = armInit[k];
                data.ctrl[13 + k] = armInit[k];
              }
            }
            mujoco.mj_forward(model, data);
          };

          reset();

          const tmpLocal = new THREE.Vector3();
          const getWorldPos = () => {
            if (meta.id === "so101") {
              return new THREE.Vector3(meta.slotX, meta.focusY, 0);
            }
            const gx = data.qpos[0];
            const gy = data.qpos[1];
            // Local inside mujocoRoot (rotated -PI/2 around X) -> Three.js local inside slotGroup: (gx, 0, -gy)
            tmpLocal.set(gx, 0, -gy);
            tmpLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), meta.facingYaw);
            return new THREE.Vector3(meta.slotX + tmpLocal.x, meta.focusY, tmpLocal.z);
          };

          const getSpeed = () =>
            meta.id === "so101"
              ? Math.hypot(data.qvel[0], data.qvel[1]) * 0.18
              : Math.hypot(data.qvel[0], data.qvel[1]);
          const getDistance = () =>
            meta.id === "so101" ? 0 : Math.hypot(data.qpos[0], data.qpos[1]);

          instances.set(meta.id, {
            meta,
            model,
            data,
            slotGroup,
            mujocoRoot,
            visualEntries,
            collisionEntries,
            ringMesh,
            ringMat,
            badge,
            state,
            reset,
            getWorldPos,
            getSpeed,
            getDistance,
          });
        }

        const rebuildAllBadges = (activeId: SimRobotId, isDark: boolean) => {
          for (const inst of instances.values()) {
            scene.remove(inst.badge.sprite);
            inst.badge.tex.dispose();
            inst.badge.mat.dispose();
            const isAct = inst.meta.id === activeId;
            const suffix = inst.meta.isDeveloping ? " · Dev" : "";
            inst.badge = makeLabelSprite(
              `${inst.meta.shortName} ${inst.meta.heightLabel}${suffix}`,
              isDark,
              isAct,
              true
            );
            scene.add(inst.badge.sprite);
          }
        };

        spriteCleanup = () => {
          humanBadge.tex.dispose();
          humanBadge.mat.dispose();
          for (const inst of instances.values()) {
            inst.badge.tex.dispose();
            inst.badge.mat.dispose();
          }
        };

        // Orbit + Click-to-Select Raycaster
        const orbit = {
          yaw: 0.12,
          targetYaw: 0.12,
          pitch: 0.22,
          targetPitch: 0.22,
          distance: 5.35,
          targetDistance: 5.35,
          lookX: 0.02,
          lookY: 0.62,
          lookZ: 0.0,
          dragging: false,
          movedDist: 0,
          lastX: 0,
          lastY: 0,
        };

        const raycaster = new THREE.Raycaster();
        const pointerNdc = new THREE.Vector2();
        const dom = renderer.domElement;

        let lastPick: {id:SimRobotId;time:number;x:number;y:number}|null=null;
        const onPointerDown = (e: PointerEvent) => {
          orbit.dragging = true;
          orbit.movedDist = 0;
          orbit.lastX = e.clientX;
          orbit.lastY = e.clientY;
          dom.setPointerCapture(e.pointerId);
        };
        const onPointerMove = (e: PointerEvent) => {
          if (!orbit.dragging) return;
          const dx = e.clientX - orbit.lastX;
          const dy = e.clientY - orbit.lastY;
          orbit.movedDist += Math.hypot(dx, dy);
          orbit.lastX = e.clientX;
          orbit.lastY = e.clientY;
          orbit.targetYaw -= dx * 0.008;
          orbit.targetPitch = clamp(orbit.targetPitch + dy * 0.006, 0.06, 1.15);
        };
        const onPointerUp = (e: PointerEvent) => {
          orbit.dragging = false;
          if (dom.hasPointerCapture(e.pointerId)) {
            dom.releasePointerCapture(e.pointerId);
          }
          // Clean click (not drag) -> raycast to select clicked robot directly in 3D!
          if(e.type==="pointercancel" || orbit.movedDist>=6 || !e.isPrimary || e.button!==0){
            lastPick=null;
            return;
          }
          // Use the first hit because the focus animation moves the mesh between taps.
          const previous=lastPick;
          lastPick=null;
          if(previous && e.timeStamp-previous.time<410 &&
            Math.hypot(e.clientX-previous.x,e.clientY-previous.y)<(e.pointerType==="touch"?26:10)
            && simCtrlRef.current.visible.includes(previous.id)){
            onRobotChangeRef.current(previous.id);
            setVisible([previous.id]);
            setHumanScale("off");
            setCameraMode("focus");
            return;
          }
          {
            const rect = dom.getBoundingClientRect();
            pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(pointerNdc, camera);
            const hits = raycaster.intersectObjects(clickableMeshes.filter(mesh => simCtrlRef.current.visible.includes(mesh.userData.robotId)), false);
            if (hits.length > 0) {
              const hitId = hits[0].object.userData.robotId as SimRobotId | undefined;
              if (hitId) {
                lastPick={id:hitId,time:e.timeStamp,x:e.clientX,y:e.clientY};
                onRobotChangeRef.current(hitId);
                setCameraMode("focus");
              }
            }
          }
        };
        const onWheel = (e: WheelEvent) => {
          e.preventDefault();
          orbit.targetDistance = clamp(orbit.targetDistance + e.deltaY * 0.0016, 0.65, 6.4);
        };

        dom.addEventListener("pointerdown", onPointerDown);
        dom.addEventListener("pointermove", onPointerMove);
        dom.addEventListener("pointerup", onPointerUp);
        dom.addEventListener("pointercancel", onPointerUp);
        dom.addEventListener("wheel", onWheel, { passive: false });
        pointerCleanup = () => {
          dom.removeEventListener("pointerdown", onPointerDown);
          dom.removeEventListener("pointermove", onPointerMove);
          dom.removeEventListener("pointerup", onPointerUp);
          dom.removeEventListener("pointercancel", onPointerUp);
          dom.removeEventListener("wheel", onWheel);
        };

        const resize = () => {
          if (!renderer || !host) return;
          const w = host.clientWidth || 720;
          const h = host.clientHeight || 500;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
        };
        resize();
        ro = new ResizeObserver(resize);
        ro.observe(host);

        const applyTheme = (mode: "light" | "dark") => {
          const isDark = mode === "dark";
          if (isDark) {
            scene.background = new THREE.Color(0x0a101d);
            scene.fog = new THREE.Fog(0x0a101d, 9, 26);
            floorMat.color.setHex(0x0e1729);
            gridMats.forEach((m) => {
              (m as THREE.LineBasicMaterial).color.setHex(0x284778);
              m.opacity = 0.42;
            });
            hemiLight.color.setHex(0xb3d4ff);
            hemiLight.groundColor.setHex(0x09111f);
            keyLight.intensity = 1.65;
            rimLight.intensity = 1.5;
          } else {
            scene.background = new THREE.Color(0xe7eff8);
            scene.fog = new THREE.Fog(0xe7eff8, 10, 28);
            floorMat.color.setHex(0xe2ebf6);
            gridMats.forEach((m) => {
              (m as THREE.LineBasicMaterial).color.setHex(0x95b2d6);
              m.opacity = 0.36;
            });
            hemiLight.color.setHex(0xf8fbff);
            hemiLight.groundColor.setHex(0xb4c7de);
            keyLight.intensity = 1.55;
            rimLight.intensity = 0.95;
          }
          human.applyHumanTheme(isDark);
          rebuildHumanBadge(simCtrlRef.current.humanScale, isDark);
          rebuildAllBadges(simCtrlRef.current.activeRobot, isDark);
        };

        // --- Per-Robot Physics Controllers ---
        const qDesGo2 = new Float64Array(12);
        const qDesDuck = new Float64Array(14);

        const stepGo2 = (
          inst: SimRobotInstance,
          dtStep: number,
          act: SimActionId,
          cmdFwd: number,
          cmdYaw: number
        ) => {
          const { data, state } = inst;
          const t = data.time;
          const { roll, pitch, yaw } = quatToRPY(
            data.qpos[3],
            data.qpos[4],
            data.qpos[5],
            data.qpos[6]
          );
          const wx = data.qvel[3];
          const wy = data.qvel[4];
          const cosY = Math.cos(yaw);
          const sinY = Math.sin(yaw);
          const vxBody = data.qvel[0] * cosY + data.qvel[1] * sinY;
          const vyBody = -data.qvel[0] * sinY + data.qvel[1] * cosY;

          const rollZ = clamp(roll * 0.16 + wx * 0.03, -0.055, 0.055);
          const pitchZ = clamp(pitch * 0.22 + wy * 0.04, -0.06, 0.06);
          const isDriving = act === "drive" && (Math.abs(cmdFwd) > 0.01 || Math.abs(cmdYaw) > 0.01);

          if (isDriving) {
            state.clock += dtStep;
            const vxCmd = cmdFwd * 0.55;
            const duty = 0.6;
            const freq = 2.0;
            const swingFrac = 1 - duty;
            const strideHalf = clamp(0.5 * vxCmd * (duty / freq) + 0.07 * (vxCmd - vxBody), -0.085, 0.085);
            const yRaibert = clamp(0.06 * (0 - vyBody), -0.04, 0.04);

            for (let leg = 0; leg < 4; leg++) {
              const isLeft = leg === 0 || leg === 2;
              const isFront = leg === 0 || leg === 1;
              const p = (state.clock * freq + DIAG_PHASE[leg]) % 1.0;
              const xBias = isFront ? 0.0 : -0.015;
              const yawLat = (isFront ? 1 : -1) * cmdYaw * 0.055;
              const stanceZ = -GO2_NOMINAL_H - 0.012 + (isFront ? -pitchZ : pitchZ) + (isLeft ? rollZ : -rollZ);
              let fx = xBias;
              let fz = -GO2_NOMINAL_H;
              let fy = 0;
              if (p < swingFrac) {
                const u = p / swingFrac;
                const s = u - Math.sin(2 * Math.PI * u) / (2 * Math.PI);
                fx = xBias - strideHalf + 2 * strideHalf * s;
                fz = -GO2_NOMINAL_H + 0.05 * Math.sin(Math.PI * u) ** 2;
                fy = -yawLat + 2 * yawLat * s + yRaibert * s;
              } else {
                const u = (p - swingFrac) / duty;
                fx = xBias + strideHalf - 2 * strideHalf * u;
                fz = stanceZ;
                fy = yawLat - 2 * yawLat * u + yRaibert * (1 - u);
              }
              const [qT, qC] = solveGo2LegIK(fx, fz);
              qDesGo2[leg * 3] = clamp(Math.atan2(fy, GO2_NOMINAL_H) - roll * 0.45 - wx * 0.05, -0.45, 0.45);
              qDesGo2[leg * 3 + 1] = qT;
              qDesGo2[leg * 3 + 2] = qC;
            }
          } else if (act === "crouch") {
            const targetH = 0.225 + 0.115 * (0.5 + 0.5 * Math.sin(t * 3.0));
            for (let leg = 0; leg < 4; leg++) {
              const isLeft = leg === 0 || leg === 2;
              const isFront = leg === 0 || leg === 1;
              const fz = -targetH + (isFront ? -pitchZ : pitchZ) + (isLeft ? rollZ : -rollZ);
              const [qT, qC] = solveGo2LegIK(0, fz);
              qDesGo2[leg * 3] = clamp(-roll * 0.35, -0.25, 0.25);
              qDesGo2[leg * 3 + 1] = qT;
              qDesGo2[leg * 3 + 2] = qC;
            }
          } else if (act === "stretch") {
            // Playful downward-dog front stretch
            const s = 0.5 + 0.5 * Math.sin(t * 1.8);
            for (let leg = 0; leg < 4; leg++) {
              const isFront = leg === 0 || leg === 1;
              const fz = isFront ? -0.315 + 0.13 * s : -0.315 - 0.03 * s;
              const fx = isFront ? 0.09 * s : -0.05 * s;
              const [qT, qC] = solveGo2LegIK(fx, fz);
              qDesGo2[leg * 3] = 0;
              qDesGo2[leg * 3 + 1] = qT;
              qDesGo2[leg * 3 + 2] = qC;
            }
          } else if (act === "wave") {
            for (let leg = 0; leg < 4; leg++) {
              const isLeft = leg === 0 || leg === 2;
              if (leg === 1) {
                qDesGo2[3] = -0.18;
                qDesGo2[4] = -0.35 + Math.sin(t * 6.5) * 0.25;
                qDesGo2[5] = -1.15 + Math.cos(t * 6.5) * 0.25;
              } else if (leg === 0) {
                const [qT, qC] = solveGo2LegIK(0.02, -0.33);
                qDesGo2[0] = -0.16;
                qDesGo2[1] = qT;
                qDesGo2[2] = qC;
              } else {
                const [qT, qC] = solveGo2LegIK(-0.04, -0.19);
                qDesGo2[leg * 3] = isLeft ? 0.05 : -0.05;
                qDesGo2[leg * 3 + 1] = qT;
                qDesGo2[leg * 3 + 2] = qC;
              }
            }
          } else {
            state.clock = 0;
            for (let leg = 0; leg < 4; leg++) {
              const isLeft = leg === 0 || leg === 2;
              const isFront = leg === 0 || leg === 1;
              const fz = -GO2_NOMINAL_H + (isFront ? -pitchZ : pitchZ) + (isLeft ? rollZ : -rollZ);
              const [qT, qC] = solveGo2LegIK(isFront ? 0 : -0.01, fz);
              qDesGo2[leg * 3] = clamp(-roll * 0.4, -0.25, 0.25);
              qDesGo2[leg * 3 + 1] = qT;
              qDesGo2[leg * 3 + 2] = qC;
            }
          }

          for (let i = 0; i < 12; i++) {
            const tau = GO2_KP[i] * (qDesGo2[i] - data.qpos[7 + i]) - GO2_KD[i] * data.qvel[6 + i];
            data.ctrl[i] = clamp(tau, -GO2_TAU[i], GO2_TAU[i]);
          }
        };

        const stepOpenDuck = (
          inst: SimRobotInstance,
          dtStep: number,
          act: SimActionId,
          cmdFwd: number,
          cmdYaw: number
        ) => {
          const { data, state } = inst;
          const t = data.time;
          const qDes = [...OPEN_DUCK_STAND_Q];
          const wx = data.qvel[3];
          const wy = data.qvel[4];

          let lRoll = 0;
          let rRoll = 0;
          let lLift = 0;
          let rLift = 0;
          let lStride = 0;
          let rStride = 0;

          const isDriving =
            act === "drive" && (Math.abs(cmdFwd) > 0.01 || Math.abs(cmdYaw) > 0.01);
          const targetBlend = isDriving ? 1 : 0;
          state.walkBlend +=
            (targetBlend - state.walkBlend) * Math.min(1, dtStep * (isDriving ? 5.0 : 12.0));

          if (state.walkBlend > 0.01) {
            state.phase = (state.phase + dtStep * 1.55) % 1.0;
            const p = state.phase;
            const th = 2 * Math.PI * p;
            const wb = state.walkBlend;

            const sway = -0.045 * Math.sin(th) * wb;
            lRoll += sway;
            rRoll += sway;

            const swingL = Math.max(0, Math.sin(th));
            const swingR = Math.max(0, -Math.sin(th));
            lLift += 0.16 * swingL * wb;
            rLift += 0.16 * swingR * wb;
            lStride += -0.16 * Math.cos(th) * cmdFwd * wb;
            rStride -= -0.16 * Math.cos(th) * cmdFwd * wb;

            qDes[0] += cmdYaw * 0.14 * Math.sin(th) * wb;
            qDes[9] += cmdYaw * 0.14 * Math.sin(th) * wb;
            qDes[7] += clamp(cmdYaw * 0.35, -0.45, 0.45);
            qDes[8] += -0.12 * Math.sin(th) * wb;

            const yawNow = Math.atan2(
              2 * (data.qpos[3] * data.qpos[6] + data.qpos[4] * data.qpos[5]),
              1 - 2 * (data.qpos[5] * data.qpos[5] + data.qpos[6] * data.qpos[6])
            );
            const vDes = cmdFwd * 0.13 * wb;
            data.qvel[0] += (Math.cos(yawNow) * vDes - data.qvel[0]) * Math.min(1, dtStep * 24);
            data.qvel[1] += (Math.sin(yawNow) * vDes - data.qvel[1]) * Math.min(1, dtStep * 24);
            const turnRate = cmdYaw * 0.9 * wb;
            state.heading += turnRate * dtStep;
            const headingError = Math.sin(state.heading - yawNow);
            data.qvel[5] += (turnRate + 12 * headingError - data.qvel[5]) * dtStep * 72;
          } else if (act === "crouch") {
            const c = 0.5 + 0.5 * Math.sin(t * 2.0);
            lLift += 0.36 * c;
            rLift += 0.36 * c;
            qDes[5] += 0.24 * c;
            qDes[6] -= 0.18 * c;
          } else if (act === "hop") {
            const hPhase = (t * 1.7) % 1.0;
            const dip = hPhase < 0.35 ? Math.sin((hPhase / 0.35) * Math.PI) : 0;
            lLift += 0.32 * dip;
            rLift += 0.32 * dip;
            if (hPhase >= 0.32 && hPhase < 0.32 + dtStep * 1.7 && data.qpos[2] < 0.245) {
              data.qvel[2] = 0.95;
            }
            qDes[6] = -0.22 * Math.sin(hPhase * Math.PI);
          } else if (act === "wave") {
            // Expressive BDX-style head nod, yaw look-around & playful tilt
            qDes[5] += 0.18 * Math.sin(t * 2.6);
            qDes[6] += -0.24 * Math.sin(t * 3.4);
            qDes[7] += 0.65 * Math.sin(t * 1.9);
            qDes[8] += 0.28 * Math.sin(t * 2.8);
            const bob = 0.08 * (0.5 + 0.5 * Math.sin(t * 2.6));
            lLift += bob;
            rLift += bob;
          } else {
            data.qvel[0] *= 0.9;
            data.qvel[1] *= 0.9;
            data.qvel[5] *= 0.9;
            qDes[7] += 0.18 * Math.sin(t * 0.9);
            qDes[8] += 0.07 * Math.sin(t * 1.3);
          }

          qDes[1] += lRoll;
          qDes[2] -= lLift * 0.85 - lStride;
          qDes[3] += lLift * 1.65;
          qDes[4] -= lLift * 0.8 + lStride;

          qDes[10] += rRoll;
          qDes[11] += rLift * 0.85 - rStride;
          qDes[12] -= rLift * 1.65;
          qDes[13] += rLift * 0.8 + rStride;

          const [ex, ey] = uprightBodyError(
            data.qpos[3],
            data.qpos[4],
            data.qpos[5],
            data.qpos[6]
          );
          data.qvel[3] += (ex * 360 - wx * 32) * dtStep;
          data.qvel[4] += (ey * 360 - wy * 32) * dtStep;
          for (let i = 0; i < 14; i++) {
            data.ctrl[i] = qDes[i];
          }
        };

        const stepMicroduck = (
          inst: SimRobotInstance,
          dtStep: number,
          act: SimActionId,
          cmdFwd: number,
          cmdYaw: number
        ) => {
          const { data, state } = inst;
          const t = data.time;
          const { roll, pitch } = quatToRPY(
            data.qpos[3],
            data.qpos[4],
            data.qpos[5],
            data.qpos[6]
          );
          const wx = data.qvel[3];
          const wy = data.qvel[4];

          for (let i = 0; i < 14; i++) qDesDuck[i] = DUCK_STAND_Q[i];

          if (act === "roll") {
            // Verified real-physics Roll & Rise (tuck -> barrel roll -> kick feet -> self-right -> stand!)
            state.actionTime += dtStep;
            const cyc = state.actionTime % 4.5;
            if (cyc < 1.1) {
              const u = clamp(cyc / 0.45, 0, 1);
              for (let i = 0; i < 14; i++) qDesDuck[i] = DUCK_STAND_Q[i] * (1 - u) + DUCK_FOLD_Q[i] * u;
              qDesDuck[1] = -0.35 * u;
              qDesDuck[10] = -0.35 * u;
              qDesDuck[8] = 0.4 * u;
              if (cyc >= 0.138 && cyc < 0.138 + dtStep) {
                data.qvel[3] += 6.2;
              }
            } else if (cyc < 2.0) {
              for (let i = 0; i < 14; i++) qDesDuck[i] = DUCK_FOLD_Q[i];
              const kick = Math.sin((cyc - 1.1) * 14) * 0.45;
              qDesDuck[3] += kick;
              qDesDuck[12] += kick;
              qDesDuck[7] = Math.sin((cyc - 1.1) * 8) * 0.7;
            } else if (cyc < 3.1) {
              const u = clamp((cyc - 2.0) / 0.75, 0, 1);
              for (let i = 0; i < 14; i++) qDesDuck[i] = DUCK_FOLD_Q[i] * (1 - u) + DUCK_STAND_Q[i] * u;
              const [ex, ey] = uprightBodyError(
                data.qpos[3],
                data.qpos[4],
                data.qpos[5],
                data.qpos[6]
              );
              data.qvel[3] += (ex * 110 - wx * 12.0) * dtStep;
              data.qvel[4] += (ey * 110 - wy * 12.0) * dtStep;
              data.qvel[5] *= 0.985;
              if (u > 0.15) {
                data.qvel[2] += ((0.125 - data.qpos[2]) * 95 - data.qvel[2] * 11.0) * dtStep;
              }
              data.qvel[0] *= 0.985;
              data.qvel[1] *= 0.985;
            } else {
              const pFb = clamp(pitch * 1.45 + wy * 0.15, -0.55, 0.55);
              const rFb = clamp(roll * 1.25 + wx * 0.12, -0.4, 0.4);
              qDesDuck[1] += rFb;
              qDesDuck[10] += rFb;
              qDesDuck[2] -= pFb * 0.25;
              qDesDuck[11] += pFb * 0.25;
              qDesDuck[4] += pFb;
              qDesDuck[13] -= pFb;
              qDesDuck[7] = 0.35 * Math.sin((cyc - 3.1) * 5.5);
            }
          } else if (Math.abs(roll) > 0.45 || Math.abs(pitch) > 0.45 || data.qpos[2] < 0.092) {
            // Smooth self-righting recovery if switched away from Roll & Rise mid-roll!
            state.actionTime = 0;
            state.walkBlend = 0;
            const [ex, ey] = uprightBodyError(
              data.qpos[3],
              data.qpos[4],
              data.qpos[5],
              data.qpos[6]
            );
            data.qvel[3] += (ex * 115 - wx * 12.5) * dtStep;
            data.qvel[4] += (ey * 115 - wy * 12.5) * dtStep;
            data.qvel[5] *= 0.985;
            data.qvel[2] += ((0.122 - data.qpos[2]) * 95 - data.qvel[2] * 11.0) * dtStep;
            data.qvel[0] *= 0.985;
            data.qvel[1] *= 0.985;
          } else {
            state.actionTime = 0;
            let lYaw = 0;
            let rYaw = 0;
            let lRoll = 0;
            let rRoll = 0;
            let lLift = 0;
            let rLift = 0;
            let lStride = 0;
            let rStride = 0;

            const isDriving =
              act === "drive" && (Math.abs(cmdFwd) > 0.01 || Math.abs(cmdYaw) > 0.01);
            const targetBlend = isDriving ? 1 : 0;
            state.walkBlend +=
              (targetBlend - state.walkBlend) * Math.min(1, dtStep * (isDriving ? 5.0 : 12.0));

            if (state.walkBlend > 0.01) {
              state.phase = (state.phase + dtStep * 2.4) % 1.0;
              const p = state.phase;
              const th = 2 * Math.PI * p;
              const wb = state.walkBlend;

              lLift += 0.16 * wb;
              rLift += 0.16 * wb;
              const sway = -0.14 * Math.sin(th) * wb;
              lRoll += sway;
              rRoll += sway;

              const swingPulse = (u: number) => (u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 2 : 0);
              const swingRamp = (u: number) => (u <= 0 ? -1 : u >= 1 ? 1 : -Math.cos(Math.PI * u));
              const uL = (p - 0.08) / 0.36;
              const uR = (p - 0.58) / 0.36;
              lLift += 0.34 * swingPulse(uL) * wb;
              rLift += 0.34 * swingPulse(uR) * wb;

              const strL =
                p >= 0.08 && p <= 0.44
                  ? swingRamp(uL)
                  : 1 - 2 * (((p - 0.44 + 1) % 1) / 0.64);
              const strR =
                p >= 0.58 && p <= 0.94
                  ? swingRamp(uR)
                  : 1 - 2 * (((p - 0.94 + 1) % 1) / 0.64);

              const fAmp = 0.28 * cmdFwd * wb;
              const tDiff = 0.08 * cmdYaw * wb;
              lStride += (fAmp - tDiff) * strL;
              rStride += (fAmp + tDiff) * strR;
              lYaw += 0.18 * cmdYaw * wb * strL;
              rYaw += 0.18 * cmdYaw * wb * strR;

              qDesDuck[5] = DUCK_STAND_Q[5] + 0.05 * Math.sin(2 * th) * wb;
              qDesDuck[6] = DUCK_STAND_Q[6] - 0.07 * Math.sin(2 * th) * wb;
              qDesDuck[7] = clamp(cmdYaw * 0.45, -0.55, 0.55);
              qDesDuck[8] = -sway * 0.95;
            } else if (act === "hop") {
              // Playful 4.3cm vertical spring hop!
              const cyc = t % 1.4;
              let lift = 0;
              if (cyc < 0.45) {
                lift = 0.55 * Math.sin((cyc / 0.45) * Math.PI * 0.5);
              } else if (cyc < 0.62) {
                lift = 0.55 * (1 - (cyc - 0.45) / 0.17);
                if (cyc >= 0.468 && cyc < 0.468 + dtStep) data.qvel[2] += 1.05;
              } else if (cyc < 0.85) {
                lift = 0.35 * Math.sin(((cyc - 0.62) / 0.23) * Math.PI);
              }
              lLift += lift;
              rLift += lift;
              qDesDuck[5] = DUCK_STAND_Q[5] + 0.14 * lift;
              qDesDuck[6] = DUCK_STAND_Q[6] - 0.18 * lift;
            } else if (act === "crouch") {
              const c = 0.5 + 0.5 * Math.sin(t * 2.2);
              lLift += 0.65 * c;
              rLift += 0.65 * c;
              qDesDuck[5] = DUCK_STAND_Q[5] + 0.12 * c;
              qDesDuck[6] = DUCK_STAND_Q[6] - 0.12 * c;
            } else if (act === "wave") {
              const b = 0.5 + 0.5 * Math.sin(t * 3.6);
              lLift += 0.24 * b;
              rLift += 0.24 * b;
              qDesDuck[5] = DUCK_STAND_Q[5] + 0.06 * Math.sin(t * 3.6);
              qDesDuck[6] = DUCK_STAND_Q[6] - 0.34 * Math.sin(t * 3.6);
              qDesDuck[7] = 0.58 * Math.sin(t * 2.0);
              qDesDuck[8] = 0.28 * Math.cos(t * 2.8);
            } else {
              state.phase = 0;
              qDesDuck[7] = 0.05 * Math.sin(t * 0.9);
              qDesDuck[8] = 0.025 * Math.sin(t * 1.2);
            }

            const [lHP, lKn, lAn] = microduckLegDelta(1, lLift, lStride);
            const [rHP, rKn, rAn] = microduckLegDelta(-1, rLift, rStride);
            const pFb = clamp(pitch * 1.45 + wy * 0.15, -0.55, 0.55);
            const rFb = clamp(
              roll * (state.walkBlend > 0.1 ? 0.9 : 1.25) + wx * 0.12,
              -0.4,
              0.4
            );

            qDesDuck[0] += lYaw;
            qDesDuck[1] += lRoll + rFb;
            qDesDuck[2] += lHP - pFb * 0.25;
            qDesDuck[3] += lKn;
            qDesDuck[4] += lAn + pFb;
            qDesDuck[9] += rYaw;
            qDesDuck[10] += rRoll + rFb;
            qDesDuck[11] += rHP + pFb * 0.25;
            qDesDuck[12] += rKn;
            qDesDuck[13] += rAn - pFb;
          }

          for (let i = 0; i < 14; i++) {
            const err = qDesDuck[i] - data.qpos[7 + i];
            const dq = data.qvel[6 + i];
            data.ctrl[i] = clamp(qDesDuck[i] + 3.0 * err - 0.1 * dq, -4.0, 4.0);
          }
        };

        const stepPupper = (
          inst: SimRobotInstance,
          dtStep: number,
          act: SimActionId,
          cmdFwd: number,
          cmdYaw: number
        ) => {
          const { data, state } = inst;
          const t = data.time;
          const { roll, pitch } = quatToRPY(
            data.qpos[3],
            data.qpos[4],
            data.qpos[5],
            data.qpos[6]
          );
          const wx = data.qvel[3];
          const wy = data.qvel[4];
          const rollC = clamp(roll * 0.55 + wx * 0.06, -0.35, 0.35);
          const pitchC = clamp(pitch * 0.65 + wy * 0.07, -0.35, 0.35);
          const isDriving = act === "drive" && (Math.abs(cmdFwd) > 0.01 || Math.abs(cmdYaw) > 0.01);

          if (isDriving) {
            state.clock += dtStep;
            const freq = 2.6;
            const duty = 0.6;
            const swingFrac = 1 - duty;
            for (let leg = 0; leg < 4; leg++) {
              const isRight = leg === 0 || leg === 2;
              const isFront = leg === 0 || leg === 1;
              const side = isRight ? 1 : -1;
              const p = (state.clock * freq + DIAG_PHASE[leg]) % 1.0;

              let stride = 0;
              let lift = 0;
              let lat = 0;
              const strideAmp = 0.24 * cmdFwd;
              const yawAmp = (isFront ? -1 : 1) * 0.22 * cmdYaw;

              if (p < swingFrac) {
                const u = p / swingFrac;
                const s = u - Math.sin(2 * Math.PI * u) / (2 * Math.PI);
                stride = -strideAmp + 2 * strideAmp * s;
                lat = -yawAmp + 2 * yawAmp * s;
                lift = 0.38 * Math.sin(Math.PI * u) ** 2;
              } else {
                const u = (p - swingFrac) / duty;
                stride = strideAmp - 2 * strideAmp * u;
                lat = yawAmp - 2 * yawAmp * u;
                lift = (isFront ? -pitchC : pitchC) + (isRight ? -rollC : rollC);
              }

              data.ctrl[leg * 3 + 0] = clamp(side * (stride - 0.52 * lift), -1.1, 1.1);
              data.ctrl[leg * 3 + 1] = clamp(lat - roll * 0.35, -0.45, 0.45);
              data.ctrl[leg * 3 + 2] = clamp(side * lift, -1.2, 1.2);
            }
          } else if (act === "crouch") {
            const lift = 0.55 * (0.5 + 0.5 * Math.sin(t * 2.8));
            for (let leg = 0; leg < 4; leg++) {
              const side = leg === 0 || leg === 2 ? 1 : -1;
              data.ctrl[leg * 3 + 0] = side * (-0.52 * lift);
              data.ctrl[leg * 3 + 1] = 0;
              data.ctrl[leg * 3 + 2] = side * lift;
            }
          } else if (act === "wave") {
            for (let leg = 0; leg < 4; leg++) {
              const side = leg === 0 || leg === 2 ? 1 : -1;
              if (leg === 0) {
                data.ctrl[0] = 0.85 + 0.25 * Math.sin(t * 6.0);
                data.ctrl[1] = -0.12;
                data.ctrl[2] = 0.55 + 0.25 * Math.cos(t * 6.0);
              } else if (leg === 1) {
                data.ctrl[3] = -0.05;
                data.ctrl[4] = 0.14;
                data.ctrl[5] = 0.08;
              } else {
                const lift = 0.58;
                data.ctrl[leg * 3 + 0] = side * (-0.52 * lift - 0.1);
                data.ctrl[leg * 3 + 1] = 0;
                data.ctrl[leg * 3 + 2] = side * lift;
              }
            }
          } else {
            state.clock = 0;
            for (let leg = 0; leg < 4; leg++) {
              const isRight = leg === 0 || leg === 2;
              const isFront = leg === 0 || leg === 1;
              const side = isRight ? 1 : -1;
              const lift = (isFront ? -pitchC : pitchC) + (isRight ? -rollC : rollC);
              data.ctrl[leg * 3 + 0] = side * (-0.52 * lift);
              data.ctrl[leg * 3 + 1] = clamp(-roll * 0.3, -0.3, 0.3);
              data.ctrl[leg * 3 + 2] = side * lift;
            }
          }
        };

        const stepAloha = (
          inst: SimRobotInstance,
          act: SimActionId,
          cmdFwd: number,
          cmdYaw: number
        ) => {
          const { data } = inst;
          const t = data.time;
          // Aloha Mini facing -Y in MuJoCo (Three.js +Z with facingYaw = 0): forward velocity along local -Y!
          const yaw = data.qpos[2];
          const speedFwd = act === "drive" ? cmdFwd * 0.42 : 0;
          const speedYaw = act === "drive" ? cmdYaw * 1.15 : 0;
          data.ctrl[0] = Math.sin(yaw) * speedFwd;
          data.ctrl[1] = -Math.cos(yaw) * speedFwd;
          data.ctrl[2] = speedYaw;
          // Spin the 3 omni wheels proportionally
          const wSpin = speedFwd * 8 + speedYaw * 3;
          data.ctrl[3] = wSpin;
          data.ctrl[4] = -wSpin;
          data.ctrl[5] = speedYaw * 4;

          // Both arms use the same pitch axes. Only pan and wrist roll mirror.
          const cycle = (t % 5) / 5;
          const ramp = (start: number, end: number) => {
            const u = clamp((cycle - start) / (end - start), 0, 1);
            return u * u * (3 - 2 * u);
          };
          const picking = act === "pick";
          const waving = act === "wave";
          const reach = picking ? ramp(0, .25) - ramp(.72, 1) : 0;
          const grip = picking ? ramp(.25, .34) - ramp(.62, .72) : 0;
          const raise = picking ? ramp(.34, .46) - ramp(.5, .62) : 0;
          const lift = waving ? .06 : act === "lift" ? .1 + .095 * Math.sin(t * 1.4) : .075 * raise;
          const shoulder = ALOHA_READY[1] + .43 * reach - .3 * Number(waving);
          const elbow = ALOHA_READY[2] - .45 * reach + .14 * Number(waving);
          const wrist = -shoulder - elbow + .45 * reach - 1.12 * Number(waving);
          // Filter position targets at the physics rate on action changes.
          data.ctrl[6] += clamp(lift - data.ctrl[6], -.00032, .00032);
          for (const side of [1, -1]) {
            const offset = side === 1 ? 7 : 13;
            const targets = [
              side * (waving ? -.23 : .16 * reach), shoulder, elbow, wrist,
              waving ? side * .52 * Math.sin(t * 4) : 0, .18 + .46 * grip
            ];
            for (let k = 0; k < targets.length; k++) {
              data.ctrl[offset + k] += clamp(targets[k] - data.ctrl[offset + k], -.004, .004);
            }
          }
        };

        const stepSo101 = (
          inst: SimRobotInstance,
          dtStep: number,
          act: SimActionId,
          cmdFwd: number,
          cmdYaw: number
        ) => {
          const { data, state } = inst;
          const t = data.time;
          // [0: shoulder_pan, 1: shoulder_lift, 2: elbow_flex, 3: wrist_flex, 4: wrist_roll, 5: gripper]
          const q = [0, -0.45, 0.72, 0.65, 0, 0.25];

          if (act === "pick") {
            const p = Math.sin(t * 1.7);
            const dip = 0.5 + 0.5 * Math.cos(t * 3.4);
            const grip = 0.5 + 0.5 * Math.sin(t * 1.7 - 0.6);
            q[0] = 0.85 * p;
            q[1] = -0.35 + 0.58 * dip;
            q[2] = 0.55 + 0.35 * (1 - dip);
            q[3] = 0.72 + 0.22 * dip;
            q[4] = 0.35 * p;
            q[5] = 0.05 + 0.95 * grip;
          } else if (act === "wave") {
            q[0] = 0.35 * Math.sin(t * 2.2);
            q[1] = -0.78;
            q[2] = -0.15 + 0.38 * Math.sin(t * 5.2);
            q[3] = 0.15 + 0.35 * Math.cos(t * 5.2);
            q[4] = 0.8 * Math.sin(t * 3.6);
            q[5] = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 6.5));
          } else if (act === "grip") {
            q[0] = 0;
            q[1] = 0.05;
            q[2] = 0.42;
            q[3] = 0.45;
            q[4] = 1.45 * Math.sin(t * 2.2);
            q[5] = 0.05 + 1.25 * (0.5 + 0.5 * Math.sin(t * 3.5));
          } else {
            // Hold-to-move manual pan (<- / ->) and reach (^ / v)
            state.alohaYaw = clamp(state.alohaYaw + cmdYaw * 1.35 * dtStep, -1.55, 1.55);
            state.alohaX = clamp(state.alohaX + cmdFwd * 0.95 * dtStep, -0.55, 0.72);
            q[0] = state.alohaYaw;
            q[1] = -0.45 + state.alohaX * 0.85;
            q[2] = 0.72 - state.alohaX * 0.55;
            q[3] = 0.65 - state.alohaX * 0.25;
            q[4] = 0;
            q[5] = 0.25 + Math.max(0, state.alohaX) * 0.65;
          }

          for (let k = 0; k < 6; k++) data.ctrl[k] = q[k];
        };

        const rotMat = new THREE.Matrix4();
        const quat = new THREE.Quaternion();

        const syncInstanceMeshes = (inst: SimRobotInstance, showCol: boolean) => {
          const geomXpos = inst.data.geom_xpos as Float64Array;
          const geomXmat = inst.data.geom_xmat as Float64Array;
          const updateEntry = (entry: { geomId: number; mesh: THREE.Object3D }, visible: boolean) => {
            entry.mesh.visible = visible;
            if (!visible) return;
            const g = entry.geomId;
            const p = g * 3;
            const m = g * 9;
            entry.mesh.position.set(geomXpos[p], geomXpos[p + 1], geomXpos[p + 2]);
            rotMat.set(
              geomXmat[m + 0],
              geomXmat[m + 1],
              geomXmat[m + 2],
              0,
              geomXmat[m + 3],
              geomXmat[m + 4],
              geomXmat[m + 5],
              0,
              geomXmat[m + 6],
              geomXmat[m + 7],
              geomXmat[m + 8],
              0,
              0,
              0,
              0,
              1
            );
            quat.setFromRotationMatrix(rotMat);
            entry.mesh.quaternion.copy(quat);
          };
          for (const e of inst.visualEntries) updateEntry(e, true);
          for (const e of inst.collisionEntries) updateEntry(e, showCol);

          const wPos = inst.getWorldPos();
          inst.ringMesh.position.set(wPos.x, 0.008, wPos.z);
          inst.badge.sprite.position.set(wPos.x, inst.meta.heightM + 0.14, wPos.z);
        };

        setStatus("ready");

        let appliedTheme: "light" | "dark" | null = null;
        let appliedScale: HumanScaleMode | null = null;
        let appliedActiveRobot: SimRobotId | null = null;
        let appliedCamMode: CameraViewMode | null = null;
        let lastUiUpdate = 0;

        const stepDt = 0.002;
        let lastNow = performance.now();
        let simAccum = 0;

        const loop = (now: number) => {
          rafId = requestAnimationFrame(loop);
          const realDt = Math.min(0.04, Math.max(0, (now - lastNow) / 1000));
          lastNow = now;
          if (cancelled || document.hidden || !renderer) return;

          const {
            theme: curTheme,
            humanScale: curScale,
            activeRobot: curRobot,
            cameraMode: curCamMode,
            action: curAction,
            cmdFwd,
            cmdYaw,
            showCollisions: showCol,
          } = simCtrlRef.current;

          const { venue, visible } = simCtrlRef.current;
          if (curTheme !== appliedTheme || appliedVenue !== venue) {
            appliedVenue = venue;
            applyTheme(curTheme);
            gridHelper.visible = venue === "studio";
            scenery.root.children.forEach(group => { group.visible = group.name === venue; });
            if (venue !== "studio") {
              const [sky,ground] = scenery.palettes[venue];
              scene.background = new THREE.Color(sky);
              scene.fog = new THREE.Fog(sky,5,20);
              floorMat.color.setHex(ground);
              hemiLight.color.setHex(0xffffff);
              hemiLight.groundColor.setHex(ground);
            }
            appliedTheme = curTheme;
            appliedScale = curScale;
            appliedActiveRobot = curRobot;
          } else {
            if (curScale !== appliedScale) {
              appliedScale = curScale;
              if (curScale !== "off") rebuildHumanBadge(curScale, curTheme === "dark");
            }
            if (curRobot !== appliedActiveRobot) {
              appliedActiveRobot = curRobot;
              rebuildAllBadges(curRobot, curTheme === "dark");
              if (curCamMode === "focus") {
                const meta = LINEUP_META.find((m) => m.id === curRobot)!;
                orbit.targetDistance = meta.focusDist;
              }
            }
          }

          if (curCamMode !== appliedCamMode || simCtrlRef.current.resetRequested) {
            appliedCamMode = curCamMode;
            if (curCamMode === "lineup") {
              orbit.targetDistance = 5.35;
              orbit.targetYaw = 0.12;
              orbit.targetPitch = 0.22;
            } else {
              const meta = LINEUP_META.find((m) => m.id === curRobot)!;
              orbit.targetDistance = meta.focusDist;
              orbit.targetYaw = 0.42;
              orbit.targetPitch = 0.22;
            }
          }

          // Reference Humanoid visibility, scale & subtle idle breathing
          human.root.visible = curScale !== "off";
          if (curScale !== "off") {
            human.setScaleMode(curScale);
            human.animateIdle(now * 0.001);
          }

          if (simCtrlRef.current.resetRequested) {
            simCtrlRef.current.resetRequested = false;
            simAccum = 0;
            for (const inst of instances.values()) inst.reset();
          }

          if (simCtrlRef.current.pushRequested) {
            simCtrlRef.current.pushRequested = false;
            const actInst = instances.get(curRobot);
            if (actInst) {
              const imp =
                curRobot === "go2"
                  ? 0.95
                  : curRobot === "microduck"
                    ? 0.22
                    : curRobot === "pupper"
                      ? 0.45
                      : 0.6;
              actInst.data.qvel[1] += (Math.random() > 0.5 ? 1 : -1) * imp;
            }
          }

          // Exact 1.0x real-time physics for all 4 robots simultaneously!
          if (simCtrlRef.current.isPlaying) {
            simAccum += realDt;
            let steps = 0;
            while (simAccum >= stepDt && steps < 14) {
              for (const inst of instances.values()) {
                if (!visible.includes(inst.meta.id)) continue;
                const isAct = inst.meta.id === curRobot;
                const rAct: SimActionId = isAct ? curAction : "drive";
                const rFwd = isAct ? cmdFwd : 0;
                const rYaw = isAct ? cmdYaw : 0;
                if (inst.meta.id === "go2") stepGo2(inst, stepDt, rAct, rFwd, rYaw);
                else if (inst.meta.id === "so101") stepSo101(inst, stepDt, rAct, rFwd, rYaw);
                else if (inst.meta.id === "openduck") stepOpenDuck(inst, stepDt, rAct, rFwd, rYaw);
                else if (inst.meta.id === "microduck") stepMicroduck(inst, stepDt, rAct, rFwd, rYaw);
                else if (inst.meta.id === "pupper") stepPupper(inst, stepDt, rAct, rFwd, rYaw);
                else stepAloha(inst, rAct, rFwd, rYaw);
                mujoco.mj_step(inst.model, inst.data);
              }
              simAccum -= stepDt;
              steps++;
            }
            if (steps === 14) simAccum = 0;

            // Auto-recover if any non-rolling robot somehow tips over
            for (const inst of instances.values()) {
              if (!visible.includes(inst.meta.id) || inst.meta.id === "aloha" || inst.meta.id === "so101") continue;
              if (inst.meta.id === "microduck" && curRobot === "microduck" && curAction === "roll") {
                continue;
              }
              const minZ = inst.meta.id === "go2" ? 0.11 : 0.04;
              if (inst.data.qpos[2] < minZ || !Number.isFinite(inst.data.qpos[2])) {
                inst.reset();
              }
            }
          }

          // Sync meshes & highlight active robot's floor ring (show 3D tags only in Lineup to prevent Focus HUD overlap)
          const pulse = 0.5 + 0.5 * Math.sin(now * 0.005);
          for (const inst of instances.values()) {
            const shown = visible.includes(inst.meta.id);
            inst.slotGroup.visible = inst.ringMesh.visible = shown;
            inst.badge.sprite.visible = shown && curCamMode === "lineup";
            if (!shown) continue;
            syncInstanceMeshes(inst, showCol);
            const isAct = inst.meta.id === curRobot;
            inst.ringMat.opacity = isAct ? 0.55 + 0.3 * pulse : 0.16;
            const s = isAct ? 1.0 + 0.08 * pulse : 1.0;
            inst.ringMesh.scale.set(s, s, 1);

          }

          // Smooth camera target interpolation between Full Lineup and Focused Robot
          const actInst = instances.get(curRobot);
          let tgtX = 0.02;
          let tgtY = curScale === "off" ? 0.45 : curScale === "student" ? 0.62 : 0.78;
          let tgtZ = 0;
          if (curCamMode === "focus" && actInst) {
            const wp = actInst.getWorldPos();
            tgtX = wp.x;
            tgtY = actInst.meta.focusY;
            tgtZ = wp.z;
          }

          orbit.lookX += (tgtX - orbit.lookX) * 0.1;
          orbit.lookY += (tgtY - orbit.lookY) * 0.1;
          orbit.lookZ += (tgtZ - orbit.lookZ) * 0.1;
          orbit.yaw += (orbit.targetYaw - orbit.yaw) * 0.12;
          orbit.pitch += (orbit.targetPitch - orbit.pitch) * 0.12;
          orbit.distance += (orbit.targetDistance - orbit.distance) * 0.12;

          camera.position.set(
            orbit.lookX + Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * orbit.distance,
            orbit.lookY + Math.sin(orbit.pitch) * orbit.distance,
            orbit.lookZ + Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * orbit.distance
          );
          camera.lookAt(orbit.lookX, orbit.lookY, orbit.lookZ);

          renderer.render(scene, camera);

          if (now - lastUiUpdate > 140 && actInst) {
            lastUiUpdate = now;
            setTelemetry({
              distance: actInst.getDistance(),
              speed: actInst.getSpeed(),
            });
          }
        };

        for (const inst of instances.values()) syncInstanceMeshes(inst, false);
        rafId = requestAnimationFrame(loop);
      } catch (err) {
        if (!cancelled) {
          setStatus("error");
          setErrorMsg(err instanceof Error ? err.message : "Failed to initialize MuJoCo lineup.");
        }
      }
    })();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro?.disconnect();
      pointerCleanup?.();
      spriteCleanup?.();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          if (obj instanceof THREE.InstancedMesh) obj.dispose();
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer?.dispose();
      for (const inst of instances.values()) {
        inst.data?.delete?.();
        inst.model?.delete?.();
      }
    };
  }, []);

  const activeMeta = LINEUP_META.find((m) => m.id === robot) || LINEUP_META[1];

  function showRobots(ids: SimRobotId[]) {
    if (!ids.length) return;
    if (!ids.includes(robot)) onRobotChangeRef.current(ids[0]);
    setVisible(ids);
    setCameraMode(ids.length === 1 ? "focus" : "lineup");
    if (ids.length === 1) setHumanScale("off");
  }
  function resetLineup() {
    const all = LINEUP_META.map(m => m.id);
    setVisible(all);
    setCameraMode("lineup");
    setAction("drive");
    Object.assign(simCtrlRef.current, {
      visible: all, cameraMode: "lineup", action: "drive",
      cmdFwd: 0, cmdYaw: 0, pushRequested: false, resetRequested: true
    });
  }
  return (
    <>
    <div className="mujoco-stage-box">
      <div
        ref={hostRef}
        className="mujoco-canvas-host"
        role="application"
        aria-label="Live 1:1 Web MuJoCo 6-robot lineup simulator ordered tallest to shortest"
      />

      {status === "loading" && (
        <div className="mujoco-overlay-state">
          <div className="mujoco-spinner" aria-hidden="true" />
          <p className="mono">{loadMsg}</p>
        </div>
      )}

      {status === "error" && (
        <div className="mujoco-overlay-state">
          <p style={{ color: "var(--danger)", fontWeight: 600 }}>{errorMsg}</p>
        </div>
      )}

      {/* Top HUD Overlay: Tallest->Shortest Robot Selector (left) + View/Scale/Utils (right) */}
      <div className="sim-hud-top">
        <div className="sim-hud-left">
          <div
            className="sim-hud-pill"
            role="group"
            aria-label={tLocale(locale, "Select robot to control", "選擇要控制的機械人")}
          >
            {LINEUP_META.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`sim-chip-btn ${robot === m.id ? "active" : ""}`}
                aria-pressed={visible.includes(m.id)}
                data-hidden={!visible.includes(m.id)}
                onDoubleClick={()=>showRobots([m.id])}
                onClick={(e) => {
                  if(e.shiftKey){
                    showRobots(visible.includes(m.id)?visible.filter(id=>id!==m.id):[...visible,m.id]);
                    return;
                  }
                  if(!visible.includes(m.id)){showRobots([m.id]);return}
                  onRobotChange(m.id);
                  setCameraMode("focus");
                }}
              >
                {m.shortName}
                <span className="sim-chip-h">{m.heightLabel}</span>
              </button>
            ))}
          </div>

          <div className="sim-hud-pill mono tabular">
            <span className="sim-dot" aria-hidden="true" />
            <span>{telemetry.distance.toFixed(1)}m</span>
            <span className="sim-sep" aria-hidden="true">·</span>
            <span>{telemetry.speed.toFixed(2)} m/s</span>
          </div>
        </div>

        <div className="sim-hud-right">
          <div className="sim-hud-pill" role="group" aria-label={tLocale(locale, "Camera view", "鏡頭視角")}>
            <button
              type="button"
              className={`sim-chip-btn ${cameraMode === "lineup" ? "active" : ""}`}
              onClick={resetLineup}
              title={tLocale(locale,"Reset all robots to their starting positions","將所有機械人重置到起點")}
            >
              {tLocale(locale, "Lineup", "全列")}
            </button>
            <button
              type="button"
              className={`sim-chip-btn ${cameraMode === "focus" ? "active" : ""}`}
              onClick={() => setCameraMode("focus")}
            >
              {tLocale(locale, "Focus", "特寫")}
            </button>
            <button type="button" className="sim-chip-btn" aria-pressed={visible.length===1} onClick={()=>showRobots([robot])}>{tLocale(locale,"Solo","單機")}</button>
          </div>

          <div
            className="sim-hud-pill"
            role="group"
            aria-label={tLocale(locale, "Human scale", "人物比例")}
          >
            {(
              [
                { id: "adult", en: "1.7m", zh: "成人 1.7m" },
                { id: "student", en: "1.25m", zh: "兒童 1.25m" },
                { id: "off", en: "Off", zh: "關" },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                className={`sim-chip-btn ${humanScale === s.id ? "active" : ""}`}
                onClick={() => setHumanScale(s.id)}
              >
                {pickText(s, locale)}
              </button>
            ))}
          </div>

          <div className="sim-hud-pill">
            <button
              type="button"
              className="sim-chip-btn"
              onClick={() => {
                simCtrlRef.current.pushRequested = true;
              }}
              title={tLocale(locale, "Push impulse", "推力測試")}
            >
              {tLocale(locale, "Push", "推力")}
            </button>
            <button
              type="button"
              className={`sim-chip-btn ${showCollisions ? "active" : ""}`}
              onClick={() => setShowCollisions((v) => !v)}
              title={tLocale(locale, "Toggle collision mesh", "碰撞體")}
            >
              {tLocale(locale, "Mesh", "碰撞")}
            </button>
            <button
              type="button"
              className="sim-chip-btn"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? "Pause simulation" : "Resume simulation"}
              title={isPlaying ? "Pause" : "Resume"}
            >
              {isPlaying ? tLocale(locale,"Pause","暫停") : tLocale(locale,"Play","播放")}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom HUD Overlay: Active Robot Actions (left) + Compact WASD & Rent CTA (right) */}
      <div className="sim-hud-bottom">
        <div
          className="glass-pill"
          role="group"
          aria-label={tLocale(locale, `${activeMeta.shortName} actions`, `${activeMeta.shortName} 動作`)}
        >
          {activeMeta.actions.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`pill-switch-btn ${action === m.id ? "active" : ""}`}
              onClick={() => setAction(m.id)}
            >
              {action === m.id && <span className="pill-blue-dot" aria-hidden="true" />}
              {pickText(m, locale)}
            </button>
          ))}
        </div>

        <div className="sim-bottom-right">
          <div className="sim-mini-dpad" aria-label={tLocale(locale, "Steer active robot", "方向控制")}>
            <button
              type="button"
              className="sim-dpad-btn"
              onPointerDown={() => setDrive(0.35, 1)}
              onPointerUp={() => setDrive(0, 0)}
              onPointerLeave={() => setDrive(0, 0)}
              aria-label="Turn left"
              title="Left (A)"
            >
              ←
            </button>
            <button
              type="button"
              className="sim-dpad-btn"
              onPointerDown={() => setDrive(1, 0)}
              onPointerUp={() => setDrive(0, 0)}
              onPointerLeave={() => setDrive(0, 0)}
              aria-label="Walk forward"
              title="Forward (W)"
            >
              ↑
            </button>
            <button
              type="button"
              className="sim-dpad-btn"
              onPointerDown={() => setDrive(-0.85, 0)}
              onPointerUp={() => setDrive(0, 0)}
              onPointerLeave={() => setDrive(0, 0)}
              aria-label="Walk backward"
              title="Backward (S)"
            >
              ↓
            </button>
            <button
              type="button"
              className="sim-dpad-btn"
              onPointerDown={() => setDrive(0.35, -1)}
              onPointerUp={() => setDrive(0, 0)}
              onPointerLeave={() => setDrive(0, 0)}
              aria-label="Turn right"
              title="Right (D)"
            >
              →
            </button>
          </div>

          <div className="sim-rental-stack">
            <div className="sim-hud-pill sim-venue">
              <label>
                {tLocale(locale,"Venue","場地")}
                <select value={venue} onChange={e=>setVenue(e.target.value as Venue)}>
                  {venues.map(([id,en,zh])=><option key={id} value={id}>{tLocale(locale,en,zh)}</option>)}
                </select>
              </label>
            </div>
            <button
              type="button"
              className="hero-action-pill secondary-pill"
              onClick={() => onBookRobot(robot)}
            >
              <span>
                {activeMeta.isDeveloping
                  ? tLocale(locale, `Waitlist ${activeMeta.shortName}`, `查詢 ${activeMeta.shortName}`)
                  : tLocale(locale, `Rent ${activeMeta.shortName}`, `預約 ${activeMeta.shortName}`)}
              </span>
              <span className="pill-arrow-circle" aria-hidden="true">
                ↗
              </span>
            </button>
          </div>

        </div>
      </div>
    </div>
    <aside className="sim-guide">
      <strong>{tLocale(locale,"Quick guide","操作指南")}</strong>
      <span>{tLocale(locale,"Click to focus · Double-click or double-tap for solo","點選聚焦 · 連按兩下只看單機")}</span>
      <span>{tLocale(locale,"Shift + click names to mix robots · Lineup resets all robots to the start","Shift + 點選名稱自由組合 · 選擇排列重置所有機械人至起點")}</span>
      <span>{tLocale(locale,"Drag to orbit · Scroll to zoom","拖曳旋轉 · 滾輪縮放")}</span>
      <span>{tLocale(locale,"WASD or arrows to control","WASD 或方向鍵操控")}</span>
    </aside>
    </>
  );
}
