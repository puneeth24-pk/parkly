import { ChevronDown, ChevronUp, Pause, Play, RotateCcw, Sun, Sunset } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface HubZoneInfo {
  id: string;
  title: string;
  category: string;
  summary: string;
  capacityLabel: string;
  availableCount?: number;
  occupiedCount?: number;
  rateLabel?: string;
  facilities: string[];
  target: [number, number, number];
  cameraPos: [number, number, number];
}

export const HUB_ZONES: HubZoneInfo[] = [
  {
    id: 'overview',
    title: 'Smart Mobility Hub',
    category: 'Corridor Overview',
    summary:
      'Integrated multi-lane highway rest ecosystem uniting heavy freight bays, intercity coach lanes, EV fast chargers, dining, fuel, and 24/7 emergency response.',
    capacityLabel: '214 total bays across 5 zones',
    availableCount: 68,
    occupiedCount: 146,
    facilities: ['ANPR Gate Entry', 'Solar Canopy', 'CCTV Towers', 'Emergency Bay'],
    target: [0, 0, 2],
    cameraPos: [42, 30, 48],
  },
  {
    id: 'truck-zone',
    title: 'Heavy Truck Parking Zone',
    category: 'Commercial Freight',
    summary:
      'Reinforced concrete angled bays designed for 40-ft multi-axle trailers and tankers with wide turning aprons, floodlight masts, and driver rest access.',
    capacityLabel: '40 heavy trailer bays',
    availableCount: 14,
    occupiedCount: 26,
    rateLabel: '₹90 / hr · ₹480 / day',
    facilities: ['High-Mast LED', 'Weighbridge Link', 'Driver Showers', '24/7 Guard'],
    target: [-22, 0, 8],
    cameraPos: [-36, 16, 30],
  },
  {
    id: 'bus-zone',
    title: 'Bus & Coach Terminal',
    category: 'Passenger Transit',
    summary:
      'Dedicated pull-through lanes for intercity sleeper coaches and charter buses linked directly to the shaded walkway pavilion and clean restrooms.',
    capacityLabel: '16 coach bays',
    availableCount: 6,
    occupiedCount: 10,
    rateLabel: '₹60 / hr · ₹320 / day',
    facilities: ['Covered Walkway', 'Passenger Lounge', 'Luggage Drop', 'Water ATM'],
    target: [-3, 0, 11],
    cameraPos: [-4, 14, 32],
  },
  {
    id: 'ev-plaza',
    title: 'EV Charging & Car Zone',
    category: 'Electric Mobility',
    summary:
      'Sweeping solar-canopy fast charging bays with 120 kW CCS2 dispensers, numbered smart car stalls, and real-time bay status markers.',
    capacityLabel: '24 car & EV bays',
    availableCount: 11,
    occupiedCount: 13,
    rateLabel: '₹50 / hr · ₹290 / day',
    facilities: ['120 kW DC Chargers', 'Solar Roof', 'Covered Stalls', 'ANPR Entry'],
    target: [19, 0, 8],
    cameraPos: [34, 14, 28],
  },
  {
    id: 'rest-stop',
    title: 'Restaurant & Rest Stop Pavilion',
    category: 'Highway Services',
    summary:
      'Glass-walled highway food court, coffee lounge, convenience store, and landscaped courtyard with accessible restrooms and drinking water.',
    capacityLabel: 'Open 24 Hours',
    facilities: ['Food Court', 'Filter Coffee Cafe', 'Clean Restrooms', 'Outdoor Courtyard'],
    target: [8, 2, -2],
    cameraPos: [20, 13, 19],
  },
  {
    id: 'fuel-station',
    title: 'Fuel & Emergency Station',
    category: 'Service & Safety',
    summary:
      'High-flow diesel & petrol island with AdBlue dispensing, adjacent security command booth, tyre repair bay, and emergency response ambulance stall.',
    capacityLabel: '6 fuel islands · Emergency 24/7',
    facilities: ['High-Flow Diesel', 'AdBlue', 'Tyre Assist', 'Emergency Booth'],
    target: [-21, 1, -7],
    cameraPos: [-32, 13, 14],
  },
  {
    id: 'bike-zone',
    title: 'Motorcycle Covered Shed',
    category: 'Two-Wheelers',
    summary:
      'Weather-sheltered lockable parking racks directly under overhead security cameras with lighting and quick exit to the highway service road.',
    capacityLabel: '28 two-wheeler racks',
    availableCount: 17,
    occupiedCount: 11,
    rateLabel: '₹20 / hr · ₹80 / day',
    facilities: ['Weather Roof', 'Lock Rails', 'CCTV Overhead', 'Helmet Lockers'],
    target: [25, 0, -4],
    cameraPos: [37, 10, 12],
  },
];

// Reusable math helpers outside animation loop (zero GC)
const _tmpVec = new THREE.Vector3();
const _tmpMat = new THREE.Matrix4();
const _tmpPos = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();
const _tmpColor = new THREE.Color();

interface MovingVehicle {
  group: THREE.Group;
  speed: number;
  laneXStart: number;
  laneXEnd: number;
  direction: 1 | -1;
  laneZ: number;
  wheelMeshes: THREE.Object3D[];
}

function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1b2230';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = 20 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 12})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Outer shoulder lines
  ctx.fillStyle = '#d1d5db';
  ctx.fillRect(0, 12, 512, 8);
  ctx.fillRect(0, 492, 512, 8);

  // Center median amber line
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 248, 512, 6);
  ctx.fillRect(0, 258, 512, 6);

  // Dashed lane dividers
  ctx.fillStyle = '#e5e7eb';
  for (let x = 0; x < 512; x += 64) {
    ctx.fillRect(x, 128, 34, 5);
    ctx.fillRect(x, 380, 34, 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(8, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSignTexture(text: string, sub: string, accent = '#22E58B'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0B1322';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 256, 78);
  ctx.fillStyle = accent;
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText(sub, 256, 122);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCompositeCar(bodyColor: number): { group: THREE.Group; wheels: THREE.Object3D[] } {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    roughness: 0.25,
    metalness: 0.65,
    clearcoat: 0.85,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.1,
    metalness: 0.9,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff3c4,
    emissiveIntensity: 1.6,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff2d2d,
    emissive: 0xef4444,
    emissiveIntensity: 1.4,
  });

  // Lower chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.72, 1.72), bodyMat);
  chassis.position.y = 0.62;
  chassis.castShadow = true;
  group.add(chassis);

  // Cabin greenhouse
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.58, 1.48), glassMat);
  cabin.position.set(-0.15, 1.2, 0);
  cabin.castShadow = true;
  group.add(cabin);

  // Roof cap
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.1, 1.42), bodyMat);
  roof.position.set(-0.15, 1.5, 0);
  group.add(roof);

  // Front & rear light bars
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 1.38), headlightMat);
  hl.position.set(1.9, 0.66, 0);
  group.add(hl);

  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 1.42), tailMat);
  tl.position.set(-1.9, 0.68, 0);
  group.add(tl);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 14);
  wheelGeo.rotateX(Math.PI / 2);
  const wheels: THREE.Object3D[] = [];
  const wheelCoords: [number, number][] = [
    [1.18, 0.84],
    [1.18, -0.84],
    [-1.18, 0.84],
    [-1.18, -0.84],
  ];
  wheelCoords.forEach(([x, z]) => {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(x, 0.32, z);
    w.castShadow = true;
    group.add(w);
    wheels.push(w);
  });

  return { group, wheels };
}

function buildCompositeTruck(cabColor: number, trailerColor: number): {
  group: THREE.Group;
  wheels: THREE.Object3D[];
} {
  const group = new THREE.Group();
  const cabMat = new THREE.MeshPhysicalMaterial({
    color: cabColor,
    roughness: 0.32,
    metalness: 0.5,
    clearcoat: 0.6,
  });
  const trailerMat = new THREE.MeshStandardMaterial({
    color: trailerColor,
    roughness: 0.62,
    metalness: 0.18,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.12,
    metalness: 0.9,
  });
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff5d6,
    emissiveIntensity: 1.5,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xef4444,
    emissiveIntensity: 1.3,
  });

  // Flatbed frame
  const frame = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.35, 2.2), darkMat);
  frame.position.set(0, 0.72, 0);
  group.add(frame);

  // Trailer container
  const trailer = new THREE.Mesh(new THREE.BoxGeometry(7.0, 2.45, 2.38), trailerMat);
  trailer.position.set(-1.35, 2.1, 0);
  trailer.castShadow = true;
  trailer.receiveShadow = true;
  group.add(trailer);

  // Roof trim rib
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(6.9, 0.14, 2.42),
    new THREE.MeshStandardMaterial({ color: 0x22e58b, roughness: 0.4, emissive: 0x0a4028 })
  );
  stripe.position.set(-1.35, 2.95, 0);
  group.add(stripe);

  // Cab body
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.15, 2.24), cabMat);
  cab.position.set(3.65, 1.9, 0);
  cab.castShadow = true;
  group.add(cab);

  // Aerodynamic cab fairing
  const fairing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 2.1), cabMat);
  fairing.position.set(3.2, 3.12, 0);
  fairing.rotation.z = -0.25;
  group.add(fairing);

  // Windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 1.98), glassMat);
  windshield.position.set(4.71, 2.28, 0);
  group.add(windshield);

  // Grille
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 1.48), darkMat);
  grille.position.set(4.73, 1.25, 0);
  group.add(grille);

  // Lights
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 2.0), hlMat);
  hl.position.set(4.74, 0.96, 0);
  group.add(hl);

  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 2.0), tailMat);
  tl.position.set(-4.88, 1.0, 0);
  group.add(tl);

  // Axles & wheels
  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 14);
  wheelGeo.rotateX(Math.PI / 2);
  const wheels: THREE.Object3D[] = [];
  const xs = [3.6, 1.5, -2.5, -3.7];
  xs.forEach((x) => {
    [-1.08, 1.08].forEach((z) => {
      const w = new THREE.Mesh(wheelGeo, darkMat);
      w.position.set(x, 0.46, z);
      w.castShadow = true;
      group.add(w);
      wheels.push(w);
    });
  });

  return { group, wheels };
}

function buildCompositeBus(color: number): { group: THREE.Group; wheels: THREE.Object3D[] } {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.28,
    metalness: 0.45,
    clearcoat: 0.7,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x091321,
    roughness: 0.08,
    metalness: 0.92,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const acMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(8.6, 2.5, 2.38), bodyMat);
  hull.position.set(0, 1.72, 0);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // Panoramic side window band
  const sideWindows = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.88, 2.42), glassMat);
  sideWindows.position.set(0.05, 2.15, 0);
  group.add(sideWindows);

  // Roof AC pod
  const acUnit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.34, 1.3), acMat);
  acUnit.position.set(0.2, 3.12, 0);
  group.add(acUnit);

  // Front destination strip
  const dest = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.24, 1.4),
    new THREE.MeshStandardMaterial({ color: 0x22e58b, emissive: 0x22e58b, emissiveIntensity: 0.9 })
  );
  dest.position.set(4.32, 2.65, 0);
  group.add(dest);

  const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.32, 14);
  wheelGeo.rotateX(Math.PI / 2);
  const wheels: THREE.Object3D[] = [];
  [2.7, -2.1, -3.2].forEach((x) => {
    [-1.08, 1.08].forEach((z) => {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(x, 0.45, z);
      group.add(w);
      wheels.push(w);
    });
  });

  return { group, wheels };
}

interface HighwaySceneProps {
  compact?: boolean;
  initialZoneId?: string;
  onZoneSelect?: (zone: HubZoneInfo) => void;
  onBookZone?: (zone: HubZoneInfo) => void;
}

export function HighwayScene({
  compact = false,
  initialZoneId = 'overview',
  onZoneSelect,
  onBookZone,
}: HighwaySceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedZone, setSelectedZone] = useState<HubZoneInfo>(
    HUB_ZONES.find((z) => z.id === initialZoneId) ?? HUB_ZONES[0]
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const [lightingMode, setLightingMode] = useState<'twilight' | 'day'>('day');
  const [hudExpanded, setHudExpanded] = useState(true);
  const [clickedSlotText, setClickedSlotText] = useState<string | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const stateRef = useRef({
    isPlaying: true,
    lightingMode: 'day' as 'twilight' | 'day',
    desiredPos: null as THREE.Vector3 | null,
    desiredTarget: null as THREE.Vector3 | null,
  });

  const onZoneSelectRef = useRef(onZoneSelect);
  useEffect(() => {
    onZoneSelectRef.current = onZoneSelect;
  });

  useEffect(() => {
    stateRef.current.isPlaying = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    stateRef.current.lightingMode = lightingMode;
  }, [lightingMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h' && document.activeElement?.tagName !== 'INPUT') {
        setHudExpanded((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const focusZone = (zone: HubZoneInfo) => {
    setSelectedZone(zone);
    setClickedSlotText(null);
    onZoneSelectRef.current?.(zone);
    stateRef.current.desiredPos = new THREE.Vector3(...zone.cameraPos);
    stateRef.current.desiredTarget = new THREE.Vector3(...zone.target);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL per threejs skill
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 500);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#09101f');
    scene.fog = new THREE.FogExp2('#09101f', 0.0085);

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 800) / Math.max(1, container.clientHeight || 500),
      0.5,
      260
    );
    camera.position.set(42, 30, 48);

    // Studio environment map for PBR reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Lighting rig (warm key + cool hemi + rim)
    const hemiLight = new THREE.HemisphereLight(0x88b4ff, 0x162238, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.9);
    keyLight.position.set(40, 56, 30);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -52;
    keyLight.shadow.camera.right = 52;
    keyLight.shadow.camera.top = 42;
    keyLight.shadow.camera.bottom = -42;
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 140;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22e58b, 0.45);
    rimLight.position.set(-45, 22, -40);
    scene.add(rimLight);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 14;
    controls.maxDistance = 95;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.target.set(0, 0, 2);
    controls.update();

    controls.addEventListener('start', () => {
      stateRef.current.desiredPos = null;
      stateRef.current.desiredTarget = null;
    });

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Extended outdoor terrain (never floating box)
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0f1a1b,
      roughness: 0.94,
      metalness: 0.04,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Concrete hub plaza apron
    const apronMat = new THREE.MeshStandardMaterial({
      color: 0x1c2535,
      roughness: 0.88,
      metalness: 0.06,
    });
    const apron = new THREE.Mesh(new THREE.BoxGeometry(72, 0.16, 36), apronMat);
    apron.position.set(2, 0.08, 4);
    apron.receiveShadow = true;
    scene.add(apron);

    // Subtle green perimeter curb stripe
    const curbMat = new THREE.MeshStandardMaterial({
      color: 0x22e58b,
      emissive: 0x114f34,
      roughness: 0.4,
    });
    const curbFront = new THREE.Mesh(new THREE.BoxGeometry(72.2, 0.22, 0.35), curbMat);
    curbFront.position.set(2, 0.11, 22);
    scene.add(curbFront);

    // Multi-lane Highway behind the hub (z = -24)
    const roadTex = createRoadTexture(maxAniso);
    const roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: 0.78,
      metalness: 0.08,
    });
    const highway = new THREE.Mesh(new THREE.PlaneGeometry(240, 18), roadMat);
    highway.rotation.x = -Math.PI / 2;
    highway.position.set(0, 0.06, -24);
    highway.receiveShadow = true;
    scene.add(highway);

    // Entry & exit ramps connecting highway to hub
    const rampMat = new THREE.MeshStandardMaterial({ color: 0x1e2636, roughness: 0.82 });
    const entryRamp = new THREE.Mesh(new THREE.BoxGeometry(10, 0.12, 16), rampMat);
    entryRamp.position.set(-28, 0.06, -15);
    entryRamp.rotation.y = 0.25;
    scene.add(entryRamp);
    const exitRamp = new THREE.Mesh(new THREE.BoxGeometry(10, 0.12, 16), rampMat);
    exitRamp.position.set(32, 0.06, -15);
    exitRamp.rotation.y = -0.25;
    scene.add(exitRamp);

    // Highway direction gantry
    const gantryGroup = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.3 });
    const pLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 7.6, 10), poleMat);
    pLeft.position.set(0, 3.8, -33.5);
    const pRight = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 7.6, 10), poleMat);
    pRight.position.set(0, 3.8, -14.5);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 19.6), poleMat);
    beam.position.set(0, 7.2, -24);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 2.2, 11.5),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('PARKLY HUB EXIT 14', 'TRUCKS · EV · FOOD · REST'),
        roughness: 0.3,
      })
    );
    signBoard.position.set(0.3, 7.2, -24);
    gantryGroup.add(pLeft, pRight, beam, signBoard);
    gantryGroup.position.x = -12;
    scene.add(gantryGroup);

    // Clickable meshes registry
    const clickables: THREE.Object3D[] = [];

    const registerZoneClickable = (obj: THREE.Object3D, zoneId: string, label?: string) => {
      obj.userData = { zoneId, label };
      clickables.push(obj);
    };

    // Slot painting helper
    const addParkingSlots = (
      xStart: number,
      zStart: number,
      cols: number,
      rows: number,
      slotW: number,
      slotD: number,
      gapX: number,
      gapZ: number,
      zoneId: string,
      prefix: string,
      occupiedIndices: number[]
    ) => {
      let idx = 1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isOccupied = occupiedIndices.includes(idx);
          const slotMat = new THREE.MeshStandardMaterial({
            color: isOccupied ? 0xf59e0b : 0x22e58b,
            emissive: isOccupied ? 0x5c3400 : 0x0a5934,
            emissiveIntensity: 0.5,
            roughness: 0.5,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          });
          const pad = new THREE.Mesh(new THREE.BoxGeometry(slotW - 0.3, 0.08, slotD - 0.3), slotMat);
          pad.position.set(xStart + c * (slotW + gapX), 0.2, zStart + r * (slotD + gapZ));
          registerZoneClickable(
            pad,
            zoneId,
            `${prefix}-${String(idx).padStart(2, '0')} (${isOccupied ? 'Occupied' : 'Available'})`
          );
          scene.add(pad);
          idx++;
        }
      }
    };

    // 1. HEAVY TRUCK ZONE (west)
    addParkingSlots(-29, 3, 5, 2, 3.3, 10.2, 0.9, 2.2, 'truck-zone', 'T', [1, 3, 4, 6, 8, 9]);
    // Park realistic composite trucks in occupied bays
    const truckPositions: [number, number, number, number][] = [
      [-29, 3, 0x0ea5e9, 0xe2e8f0],
      [-20.6, 3, 0xf97316, 0xcbd5e1],
      [-16.4, 3, 0x10b981, 0xf1f5f9],
      [-29, 15.4, 0xef4444, 0xdbeafe],
      [-20.6, 15.4, 0xf59e0b, 0xe5e7eb],
      [-16.4, 15.4, 0x6366f1, 0xf8fafc],
    ];
    truckPositions.forEach(([x, z, cab, tr]) => {
      const t = buildCompositeTruck(cab, tr);
      t.group.position.set(x, 0.16, z);
      t.group.rotation.y = Math.PI / 2;
      registerZoneClickable(t.group, 'truck-zone');
      scene.add(t.group);
    });

    // 2. BUS & COACH TERMINAL (center south)
    addParkingSlots(-7.5, 11, 4, 1, 3.4, 9.2, 1.1, 0, 'bus-zone', 'B', [1, 3]);
    const bus1 = buildCompositeBus(0x2563eb);
    bus1.group.position.set(-7.5, 0.16, 11);
    bus1.group.rotation.y = Math.PI / 2;
    scene.add(bus1.group);
    const bus2 = buildCompositeBus(0x0d9488);
    bus2.group.position.set(1.5, 0.16, 11);
    bus2.group.rotation.y = Math.PI / 2;
    scene.add(bus2.group);

    // 3. EV CHARGING & CAR PLAZA (east)
    addParkingSlots(12, 4, 5, 2, 2.8, 5.2, 0.65, 3.4, 'ev-plaza', 'EV', [2, 4, 6, 7, 10]);
    const evColors = [0xe2e8f0, 0x22e58b, 0x38bdf8, 0x94a3b8, 0xf8fafc];
    const parkedEvCoords: [number, number][] = [
      [15.45, 4],
      [22.35, 4],
      [12, 12.6],
      [15.45, 12.6],
      [25.8, 12.6],
    ];
    parkedEvCoords.forEach(([x, z], i) => {
      const c = buildCompositeCar(evColors[i % evColors.length]);
      c.group.position.set(x, 0.16, z);
      c.group.rotation.y = Math.PI / 2;
      scene.add(c.group);
    });

    // Solar EV Canopy Structure
    const evCanopyGroup = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.32 });
    const solarMat = new THREE.MeshStandardMaterial({ color: 0x0f2544, metalness: 0.65, roughness: 0.28 });
    const evRoof = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.38, 14.5), solarMat);
    evRoof.position.set(19, 4.9, 8.3);
    evRoof.castShadow = true;
    const evGlow = new THREE.Mesh(
      new THREE.BoxGeometry(19.2, 0.12, 14.2),
      new THREE.MeshStandardMaterial({ color: 0x22e58b, emissive: 0x22e58b, emissiveIntensity: 0.7 })
    );
    evGlow.position.set(19, 4.66, 8.3);
    evCanopyGroup.add(evRoof, evGlow);
    [[11, 8.3], [19, 8.3], [27, 8.3]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 4.9, 10), steelMat);
      col.position.set(px, 2.45, pz);
      col.castShadow = true;
      evCanopyGroup.add(col);
      // EV charger pedestals
      const pedestal = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 1.5, 0.5),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.6 })
      );
      pedestal.position.set(px, 0.9, pz + 1.1);
      evCanopyGroup.add(pedestal);
    });
    registerZoneClickable(evCanopyGroup, 'ev-plaza');
    scene.add(evCanopyGroup);

    // 4. RESTAURANT & REST STOP PAVILION (center-north)
    const restGroup = new THREE.Group();
    const restBase = new THREE.Mesh(
      new THREE.BoxGeometry(17.5, 0.4, 10.5),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
    );
    restBase.position.set(8, 0.35, -3.2);
    const restGlass = new THREE.Mesh(
      new THREE.BoxGeometry(15.2, 4.4, 8.2),
      new THREE.MeshPhysicalMaterial({
        color: 0xfde68a,
        emissive: 0x7c4a12,
        emissiveIntensity: 0.45,
        roughness: 0.15,
        metalness: 0.2,
        transparent: true,
        opacity: 0.9,
      })
    );
    restGlass.position.set(8, 2.7, -3.2);
    restGlass.castShadow = true;
    const restRoof = new THREE.Mesh(new THREE.BoxGeometry(19, 0.65, 12), steelMat);
    restRoof.position.set(8, 5.2, -3.2);
    restRoof.castShadow = true;
    const restSign = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 1.4, 0.2),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('REST STOP', 'FOOD · CAFE · LOUNGE', '#FBBF24'),
        roughness: 0.35,
      })
    );
    restSign.position.set(8, 5.9, 2.9);
    restGroup.add(restBase, restGlass, restRoof, restSign);
    registerZoneClickable(restGroup, 'rest-stop');
    scene.add(restGroup);

    // 5. FUEL STATION & EMERGENCY ASSISTANCE (northwest)
    const fuelGroup = new THREE.Group();
    const fuelRoof = new THREE.Mesh(new THREE.BoxGeometry(12, 0.48, 7.5), steelMat);
    fuelRoof.position.set(-20.5, 4.8, -6.5);
    fuelRoof.castShadow = true;
    const fuelTrim = new THREE.Mesh(
      new THREE.BoxGeometry(12.2, 0.22, 7.7),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x7c3a00, emissiveIntensity: 0.6 })
    );
    fuelTrim.position.set(-20.5, 5.05, -6.5);
    fuelGroup.add(fuelRoof, fuelTrim);
    [-24.2, -20.5, -16.8].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.8, 0.45), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }));
      col.position.set(px, 2.4, -6.5);
      fuelGroup.add(col);
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.7, 0.6), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }));
      pump.position.set(px, 1.0, -5.6);
      fuelGroup.add(pump);
    });
    // Security / Emergency Booth
    const booth = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 2.8, 3.0),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.4 })
    );
    booth.position.set(-10.5, 1.56, -7.2);
    const boothStrip = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 0.25, 3.1),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.9 })
    );
    boothStrip.position.set(-10.5, 3.0, -7.2);
    fuelGroup.add(booth, boothStrip);
    registerZoneClickable(fuelGroup, 'fuel-station');
    scene.add(fuelGroup);

    // 6. MOTORCYCLE COVERED SHED (northeast)
    const bikeGroup = new THREE.Group();
    const bikeRoof = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.22, 4.8), steelMat);
    bikeRoof.position.set(25, 2.8, -4.5);
    bikeRoof.castShadow = true;
    bikeGroup.add(bikeRoof);
    [20.5, 25, 29.5].forEach((bx) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.8, 8), poleMat);
      p.position.set(bx, 1.4, -6.4);
      bikeGroup.add(p);
    });
    for (let i = 0; i < 6; i++) {
      const bikeRack = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.8, 1.8),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xa78bfa : 0x22e58b, roughness: 0.4 })
      );
      bikeRack.position.set(21.2 + i * 1.45, 0.55, -4.4);
      bikeGroup.add(bikeRack);
    }
    registerZoneClickable(bikeGroup, 'bike-zone');
    scene.add(bikeGroup);

    // High-mast LED light towers
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffe49e, emissiveIntensity: 1.8 });
    [[-31, 20], [-6, 20], [29, 20], [-30, -13], [32, -13]].forEach(([lx, lz]) => {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 9.5, 8), poleMat);
      mast.position.set(lx, 4.75, lz);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 0.7), lampMat);
      lamp.position.set(lx, 9.6, lz);
      scene.add(mast, lamp);
    });

    // Instanced Trees around perimeter (grounded, subtle tint variance)
    const treeCoords: [number, number, number][] = [];
    for (let x = -64; x <= 68; x += 9) {
      treeCoords.push([x + (Math.random() - 0.5) * 3, -38 - Math.random() * 8, 0.85 + Math.random() * 0.4]);
      treeCoords.push([x + (Math.random() - 0.5) * 3, 28 + Math.random() * 10, 0.85 + Math.random() * 0.45]);
    }
    for (let z = -12; z <= 26; z += 7.5) {
      treeCoords.push([-42 - Math.random() * 10, z, 0.9 + Math.random() * 0.35]);
      treeCoords.push([44 + Math.random() * 10, z, 0.9 + Math.random() * 0.35]);
    }
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 2.2, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3621, roughness: 0.95 });
    const canopyGeo = new THREE.ConeGeometry(1.9, 4.6, 7);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1b5e3c, roughness: 0.88 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCoords.length);
    treeCoords.forEach(([tx, tz, sc], idx) => {
      _tmpPos.set(tx, 1.1 * sc, tz);
      _tmpScale.setScalar(sc);
      _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
      trunks.setMatrixAt(idx, _tmpMat);
      _tmpPos.set(tx, 3.6 * sc, tz);
      _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
      canopies.setMatrixAt(idx, _tmpMat);
      _tmpColor.setHSL(0.39 + (Math.random() - 0.5) * 0.05, 0.45, 0.25 + Math.random() * 0.12);
      canopies.setColorAt(idx, _tmpColor);
    });
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    scene.add(trunks, canopies);

    // Moving Highway Vehicles
    const moving: MovingVehicle[] = [];
    const spawnHighwayTraffic = () => {
      const car1 = buildCompositeCar(0x38bdf8);
      car1.group.position.set(-40, 0.06, -18.5);
      scene.add(car1.group);
      moving.push({ group: car1.group, speed: 18, laneXStart: -110, laneXEnd: 110, direction: 1, laneZ: -18.5, wheelMeshes: car1.wheels });

      const car2 = buildCompositeCar(0x22e58b);
      car2.group.position.set(22, 0.06, -21.2);
      scene.add(car2.group);
      moving.push({ group: car2.group, speed: 24, laneXStart: -110, laneXEnd: 110, direction: 1, laneZ: -21.2, wheelMeshes: car2.wheels });

      const truck1 = buildCompositeTruck(0xf59e0b, 0xf1f5f9);
      truck1.group.position.set(-12, 0.06, -18.5);
      scene.add(truck1.group);
      moving.push({ group: truck1.group, speed: 12.5, laneXStart: -110, laneXEnd: 110, direction: 1, laneZ: -18.5, wheelMeshes: truck1.wheels });

      const busMove = buildCompositeBus(0x6366f1);
      busMove.group.position.set(55, 0.06, -26.8);
      busMove.group.rotation.y = Math.PI;
      scene.add(busMove.group);
      moving.push({ group: busMove.group, speed: 16, laneXStart: -110, laneXEnd: 110, direction: -1, laneZ: -26.8, wheelMeshes: busMove.wheels });

      const car3 = buildCompositeCar(0xf43f5e);
      car3.group.position.set(-15, 0.06, -29.8);
      car3.group.rotation.y = Math.PI;
      scene.add(car3.group);
      moving.push({ group: car3.group, speed: 22, laneXStart: -110, laneXEnd: 110, direction: -1, laneZ: -29.8, wheelMeshes: car3.wheels });

      const truck2 = buildCompositeTruck(0x0ea5e9, 0xe2e8f0);
      truck2.group.position.set(20, 0.06, -29.8);
      truck2.group.rotation.y = Math.PI;
      scene.add(truck2.group);
      moving.push({ group: truck2.group, speed: 11, laneXStart: -110, laneXEnd: 110, direction: -1, laneZ: -29.8, wheelMeshes: truck2.wheels });
    };
    spawnHighwayTraffic();

    // Raycasting for clicking zones / slots
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData?.zoneId) {
          obj = obj.parent;
        }
        if (obj?.userData?.zoneId) {
          const found = HUB_ZONES.find((z) => z.id === obj!.userData.zoneId);
          if (found) {
            setSelectedZone(found);
            setClickedSlotText(obj.userData.label || null);
            onZoneSelectRef.current?.(found);
            stateRef.current.desiredPos = new THREE.Vector3(...found.cameraPos);
            stateRef.current.desiredTarget = new THREE.Vector3(...found.target);
          }
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Pre-compile shaders on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize observer
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = Math.max(1, container.clientHeight || 500);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // Animation loop with software WebGL afterDraw pacing
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Update lighting mood smoothly
      const isDay = stateRef.current.lightingMode === 'day';
      const targetBgHex = isDay ? 0x2a4569 : 0x09101f;
      _tmpColor.setHex(targetBgHex);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(_tmpColor, 1 - Math.exp(-4 * dt));
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(_tmpColor, 1 - Math.exp(-4 * dt));
        scene.fog.density = THREE.MathUtils.damp(scene.fog.density, isDay ? 0.0048 : 0.0082, 4, dt);
      }
      keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, isDay ? 2.4 : 1.85, 4, dt);
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, isDay ? 1.35 : 0.85, 4, dt);

      // Smooth camera transition
      if (stateRef.current.desiredPos && stateRef.current.desiredTarget) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, stateRef.current.desiredPos.x, 4.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, stateRef.current.desiredPos.y, 4.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, stateRef.current.desiredPos.z, 4.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, stateRef.current.desiredTarget.x, 4.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, stateRef.current.desiredTarget.y, 4.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, stateRef.current.desiredTarget.z, 4.5, dt);

        _tmpVec.copy(camera.position).sub(stateRef.current.desiredPos);
        if (_tmpVec.lengthSq() < 0.08) {
          stateRef.current.desiredPos = null;
          stateRef.current.desiredTarget = null;
        }
      }

      // Move highway vehicles
      if (stateRef.current.isPlaying) {
        for (let i = 0; i < moving.length; i++) {
          const v = moving[i];
          v.group.position.x += v.direction * v.speed * dt;
          if (v.direction === 1 && v.group.position.x > v.laneXEnd) {
            v.group.position.x = v.laneXStart;
          } else if (v.direction === -1 && v.group.position.x < v.laneXStart) {
            v.group.position.x = v.laneXEnd;
          }
          for (let w = 0; w < v.wheelMeshes.length; w++) {
            v.wheelMeshes[w].rotation.z -= v.speed * dt * 1.4;
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      roadTex.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        className={`relative w-full ${
          compact ? 'h-[420px]' : 'h-[calc(100vh-140px)] min-h-[540px]'
        } rounded-3xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm`}
      >
        <img
          src="/src/assets/images/mobility_aerial_hero_1798396057910.jpg"
          alt="PARKLY Smart Highway Mobility Hub aerial view"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent flex items-end p-6">
          <div>
            <p className="text-xs text-blue-200 font-semibold">3D Preview</p>
            <h3 className="text-xl font-bold text-white mt-1">Parkly Smart Highway Mobility Hub</h3>
            <p className="text-sm text-white/85 max-w-lg mt-1">
              WebGL is unavailable on this browser context. Showing aerial hub preview.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${
        compact ? 'h-[440px] sm:h-[500px]' : 'h-[calc(100vh-132px)] min-h-[560px]'
      } rounded-3xl overflow-hidden border border-slate-200 bg-[#e0f2fe] shadow-md`}
    >
      {/* Isolated WebGL canvas container (zero sibling React HUD inside) */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal Top-Left Selected Zone Info */}
      <div className="absolute top-4 left-4 max-w-xs sm:max-w-sm rounded-2xl bg-white/95 border border-slate-200 shadow-lg p-4 pointer-events-auto">
        <div className="flex items-center justify-between gap-2 text-xs text-purple-700 font-semibold">
          <span>{selectedZone.category}</span>
          {clickedSlotText && (
            <span className="font-mono text-blue-700">{clickedSlotText}</span>
          )}
        </div>
        <h3 className="text-base font-bold text-slate-900 mt-0.5">{selectedZone.title}</h3>
        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{selectedZone.summary}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold tabular-nums text-slate-700">
          <span>{selectedZone.capacityLabel}</span>
          {selectedZone.availableCount !== undefined && (
            <>
              <span className="text-slate-300">·</span>
              <span className="text-blue-600">{selectedZone.availableCount} open</span>
            </>
          )}
          {selectedZone.rateLabel && (
            <>
              <span className="text-slate-300">·</span>
              <span className="text-pink-600">{selectedZone.rateLabel}</span>
            </>
          )}
        </div>
        {onBookZone && selectedZone.id !== 'overview' && selectedZone.id !== 'rest-stop' && (
          <button
            type="button"
            onClick={() => onBookZone(selectedZone)}
            className="mt-3 px-4 py-1.5 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs font-semibold hover:from-blue-700 hover:to-purple-700 transition-colors"
          >
            Reserve Slot in This Zone
          </button>
        )}
      </div>

      {/* Subtle Color Key (top-right, compact) */}
      <div className="hidden sm:flex absolute top-4 right-4 items-center gap-3 rounded-full bg-white/95 border border-slate-200 shadow-sm px-3.5 py-1.5 text-[11px] font-medium text-slate-700 pointer-events-none">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Available
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Occupied
        </span>
        <span className="text-slate-400">Drag to orbit · Scroll to zoom</span>
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center max-w-[94vw] z-10">
        <button
          type="button"
          onClick={() => setHudExpanded((e) => !e)}
          className="mb-1.5 px-3.5 py-1 rounded-full bg-white/95 border border-slate-200 shadow text-[11px] font-semibold text-slate-700 hover:text-purple-700 flex items-center gap-1 transition-colors"
        >
          {hudExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {hudExpanded ? 'Hide 3D Controls' : 'Show 3D Controls'}
        </button>

        {hudExpanded && (
          <div className="rounded-full bg-white/95 border border-slate-200 shadow-lg px-2.5 py-1.5 flex items-center gap-1 overflow-x-auto max-w-full">
            {HUB_ZONES.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => focusZone(z)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  selectedZone.id === z.id
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {z.id === 'overview'
                  ? 'Overview'
                  : z.id === 'truck-zone'
                  ? 'Trucks'
                  : z.id === 'bus-zone'
                  ? 'Buses'
                  : z.id === 'ev-plaza'
                  ? 'EV Plaza'
                  : z.id === 'rest-stop'
                  ? 'Rest Stop'
                  : z.id === 'fuel-station'
                  ? 'Fuel & Safety'
                  : 'Bikes'}
              </button>
            ))}

            <div className="w-px h-5 bg-slate-200 mx-1 shrink-0" />

            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pause traffic' : 'Resume traffic'}
              className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 shrink-0"
              title={isPlaying ? 'Pause traffic' : 'Play traffic'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setLightingMode((m) => (m === 'twilight' ? 'day' : 'twilight'))}
              aria-label="Toggle lighting mode"
              className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 shrink-0"
              title={lightingMode === 'twilight' ? 'Switch to daylight' : 'Switch to twilight'}
            >
              {lightingMode === 'twilight' ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Sunset className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => focusZone(HUB_ZONES[0])}
              aria-label="Reset camera"
              className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 shrink-0"
              title="Reset view"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
