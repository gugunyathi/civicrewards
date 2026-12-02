import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Cpu,
  Droplets,
  ExternalLink,
  Layers,
  Radio,
  RotateCcw,
  TrainFront,
  X,
  Zap,
} from "lucide-react";

export type CityStateMode = "normal" | "peak" | "eco";

export type DistrictId = "energy-grid" | "transit-hub" | "civic-comms" | "water-infra";

export interface DistrictTelemetry {
  id: DistrictId;
  name: string;
  sectorCode: string;
  status: string;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  secondaryMetricLabel: string;
  secondaryMetricValue: string;
  airQualityIndex: number;
  slaCompliance: string;
}

export interface CityTelemetrySnapshot {
  timestamp: string;
  cityState: CityStateMode;
  globalGridLoadPct: number;
  activeTransitUnits: number;
  airQualityIndex: number;
  telemetryLatencyMs: number;
  districts: Record<DistrictId, DistrictTelemetry>;
}

const CITY_MODE_CONFIG: Record<
  CityStateMode,
  {
    label: string;
    accentHex: number;
    accentCss: string;
    ringSpeedMul: number;
    trafficSpeedMul: number;
  }
> = {
  normal: {
    label: "Normal",
    accentHex: 0x38bdf8,
    accentCss: "#38bdf8",
    ringSpeedMul: 1.0,
    trafficSpeedMul: 1.0,
  },
  peak: {
    label: "Peak Rush",
    accentHex: 0xf59e0b,
    accentCss: "#f59e0b",
    ringSpeedMul: 1.95,
    trafficSpeedMul: 2.3,
  },
  eco: {
    label: "Eco Mode",
    accentHex: 0x10b981,
    accentCss: "#10b981",
    ringSpeedMul: 0.65,
    trafficSpeedMul: 0.78,
  },
};

const DISTRICT_COORDS: Record<
  DistrictId,
  { pos: [number, number, number]; camOffset: [number, number, number] }
> = {
  "energy-grid": { pos: [-7.5, 0, -6.5], camOffset: [-15.5, 9.5, -15.5] },
  "transit-hub": { pos: [7.8, 0, -5.8], camOffset: [16.0, 9.0, -14.5] },
  "civic-comms": { pos: [-6.8, 0, 7.2], camOffset: [-15.0, 10.5, 16.0] },
  "water-infra": { pos: [7.4, 0, 6.8], camOffset: [16.0, 9.0, 15.5] },
};

/**
 * API-Ready Telemetry Fetcher
 * Swap the mock computation below with `fetch("/api/city-telemetry")` or a WebSocket stream
 * returning `CityTelemetrySnapshot` JSON to drive live district HUD readouts & 3D accents.
 */
async function fetchCityTelemetry(mode: CityStateMode): Promise<CityTelemetrySnapshot> {
  const jitter = (base: number, spread: number) =>
    Math.round((base + (Math.random() - 0.5) * spread) * 10) / 10;

  const baseLoad = mode === "peak" ? 86 : mode === "eco" ? 44 : 63;
  const baseUnits = mode === "peak" ? 412 : mode === "eco" ? 218 : 294;
  const baseAqi = mode === "peak" ? 48 : mode === "eco" ? 19 : 28;

  const gridLoad = Math.min(99, Math.max(20, Math.round(jitter(baseLoad, 5))));
  const transitUnits = Math.round(jitter(baseUnits, 18));
  const aqi = Math.round(jitter(baseAqi, 4));

  return {
    timestamp: new Date().toISOString(),
    cityState: mode,
    globalGridLoadPct: gridLoad,
    activeTransitUnits: transitUnits,
    airQualityIndex: aqi,
    telemetryLatencyMs: Math.round(jitter(18, 6)),
    districts: {
      "energy-grid": {
        id: "energy-grid",
        name: "Energy Grid",
        sectorCode: "SECTOR E-01 · SUBSTATION CORE",
        status:
          mode === "peak"
            ? "High Dispatch Load"
            : mode === "eco"
              ? "Solar Surplus"
              : "Nominal Sync",
        primaryMetricLabel: "Grid Load",
        primaryMetricValue: `${gridLoad}%`,
        secondaryMetricLabel: "Frequency",
        secondaryMetricValue: `${(50 + (Math.random() - 0.5) * 0.04).toFixed(2)} Hz`,
        airQualityIndex: aqi,
        slaCompliance: "99.4%",
      },
      "transit-hub": {
        id: "transit-hub",
        name: "Transit Hub",
        sectorCode: "SECTOR T-02 · MOBILITY INTERCHANGE",
        status: mode === "peak" ? "Express Green-Wave" : "Synchronized Flow",
        primaryMetricLabel: "Active Transit Units",
        primaryMetricValue: `${transitUnits} Units`,
        secondaryMetricLabel: "Corridor Speed",
        secondaryMetricValue: mode === "peak" ? "38 km/h" : "54 km/h",
        airQualityIndex: aqi + 3,
        slaCompliance: "98.7%",
      },
      "civic-comms": {
        id: "civic-comms",
        name: "Civic Comms",
        sectorCode: "SECTOR C-03 · CITIZEN LEDGER NODE",
        status: "Telemetry Online",
        primaryMetricLabel: "Verified Ward Tickets",
        primaryMetricValue: `${Math.round(jitter(1420, 24)).toLocaleString("en-ZA")}`,
        secondaryMetricLabel: "Dispatch Latency",
        secondaryMetricValue: `${Math.round(jitter(18, 6))} ms`,
        airQualityIndex: aqi - 2,
        slaCompliance: "99.8%",
      },
      "water-infra": {
        id: "water-infra",
        name: "Water & Infrastructure",
        sectorCode: "SECTOR W-04 · PRESSURE & RESERVOIR",
        status: "Zero Trunk Leaks",
        primaryMetricLabel: "Trunk Pressure",
        primaryMetricValue: `${(4.2 + (Math.random() - 0.5) * 0.14).toFixed(2)} bar`,
        secondaryMetricLabel: "Reservoir Reserve",
        secondaryMetricValue: `${Math.round(jitter(91, 2))}%`,
        airQualityIndex: aqi - 4,
        slaCompliance: "98.9%",
      },
    },
  };
}

interface GyroSmartCityProps {
  className?: string;
}

export function GyroSmartCity({ className = "" }: GyroSmartCityProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [cityState, setCityState] = useState<CityStateMode>("normal");
  const [layers, setLayers] = useState({
    trafficFlow: true,
    powerGrid: true,
    kineticRings: true,
  });
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictId | null>("civic-comms");
  const [hoveredDistrict, setHoveredDistrict] = useState<DistrictId | null>(null);
  const [telemetry, setTelemetry] = useState<CityTelemetrySnapshot | null>(null);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);

  const cityStateRef = useRef<CityStateMode>(cityState);
  const layersRef = useRef(layers);
  const selectedDistrictRef = useRef<DistrictId | null>(selectedDistrict);
  const hoveredDistrictRef = useRef<DistrictId | null>(hoveredDistrict);
  const focusTriggerRef = useRef<((districtId: DistrictId | null) => void) | null>(null);

  cityStateRef.current = cityState;
  layersRef.current = layers;
  selectedDistrictRef.current = selectedDistrict;
  hoveredDistrictRef.current = hoveredDistrict;

  // Poll API-ready telemetry loop
  useEffect(() => {
    let active = true;
    const pull = async () => {
      const next = await fetchCityTelemetry(cityStateRef.current);
      if (active) setTelemetry(next);
    };
    pull();
    const timer = window.setInterval(pull, 2600);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [cityState]);

  const handleSelectDistrict = useCallback((id: DistrictId | null) => {
    setSelectedDistrict(id);
    selectedDistrictRef.current = id;
    if (focusTriggerRef.current) {
      focusTriggerRef.current(id);
    }
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL probe
    const probeCanvas = document.createElement("canvas");
    const probeGl =
      probeCanvas.getContext("webgl2") ||
      probeCanvas.getContext("webgl") ||
      probeCanvas.getContext("experimental-webgl");

    if (!probeGl) return;

    let rendererName = "";
    try {
      const dbg = (probeGl as WebGLRenderingContext).getExtension("WEBGL_debug_renderer_info");
      if (dbg) {
        rendererName = String(
          (probeGl as WebGLRenderingContext).getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "",
        );
      }
    } catch {
      rendererName = "";
    }
    const isSoftwareGl = /swiftshader|llvmpipe|softpipe|mesa|software/i.test(rendererName);

    // 2. Renderer & Tone Mapping
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
      alpha: false,
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 600);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.outline = "none";

    // 3. Scene & Environment Map (critical for metalness 0.9 titanium gleam against #000000)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x000000, 0.0155);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.85;

    // 4. Camera & OrbitControls
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 160);
    const defaultCamPos = new THREE.Vector3(18.5, 13.5, 22.0);
    const defaultTarget = new THREE.Vector3(0, 2.2, 0);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.47; // Prevent clipping below ground plane y = 0
    controls.minPolarAngle = 0.2;
    controls.minDistance = 12;
    controls.maxDistance = 42;
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.45;
    controls.update();

    // Camera transition state (yields immediately if user interacts)
    let isCameraGliding = false;
    const glideDestPos = new THREE.Vector3().copy(defaultCamPos);
    const glideDestTarget = new THREE.Vector3().copy(defaultTarget);

    const onControlStart = () => {
      isCameraGliding = false;
      controls.autoRotate = false;
    };
    controls.addEventListener("start", onControlStart);

    focusTriggerRef.current = (districtId: DistrictId | null) => {
      if (!districtId) {
        glideDestPos.copy(defaultCamPos);
        glideDestTarget.copy(defaultTarget);
        controls.autoRotate = true;
      } else {
        const cfg = DISTRICT_COORDS[districtId];
        glideDestTarget.set(cfg.pos[0], 2.2, cfg.pos[2]);
        glideDestPos.set(cfg.camOffset[0], cfg.camOffset[1], cfg.camOffset[2]);
        controls.autoRotate = false;
      }
      isCameraGliding = true;
    };

    // 5. Dramatic Specular Rim Lighting (#ffffff + #38bdf8)
    const ambientLight = new THREE.AmbientLight(0x0f172a, 0.55);
    scene.add(ambientLight);

    const whiteRimLight = new THREE.DirectionalLight(0xffffff, 3.6);
    whiteRimLight.position.set(18, 22, -16);
    whiteRimLight.castShadow = !isSoftwareGl;
    whiteRimLight.shadow.mapSize.set(1024, 1024);
    scene.add(whiteRimLight);

    const cyanRimLight = new THREE.DirectionalLight(0x38bdf8, 3.2);
    cyanRimLight.position.set(-18, 12, 16);
    scene.add(cyanRimLight);

    const keyTopLight = new THREE.DirectionalLight(0xe2e8f0, 1.35);
    keyTopLight.position.set(6, 20, 14);
    scene.add(keyTopLight);

    const coreAccentLight = new THREE.PointLight(0x38bdf8, 3.2, 26, 1.5);
    coreAccentLight.position.set(0, 6.2, 0);
    scene.add(coreAccentLight);

    // 6. Shared Brushed Titanium & Accent Materials (PBR metalness 0.9, roughness 0.15)
    const disposables: Array<{ dispose: () => void }> = [envRT, pmremGenerator];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };

    const brushedTitaniumMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b424d,
        metalness: 0.9,
        roughness: 0.15,
        clearcoat: 0.7,
        clearcoatRoughness: 0.14,
        reflectivity: 1.0,
      }),
    );

    const darkObsidianMetalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x161a22,
        metalness: 0.9,
        roughness: 0.22,
      }),
    );

    const chromeTrimMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x94a3b8,
        metalness: 0.94,
        roughness: 0.12,
        clearcoat: 0.9,
      }),
    );

    const sharedAccentEmissiveMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 2.2,
        metalness: 0.3,
        roughness: 0.2,
      }),
    );

    // 7. Obsidian Ground Plane & Architectural Grid
    const floorGeo = trackGeo(new THREE.CircleGeometry(34, 64));
    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x050608,
        metalness: 0.86,
        roughness: 0.28,
      }),
    );
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.02;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    const gridHelper = new THREE.GridHelper(52, 26, 0x334155, 0x111827);
    gridHelper.position.y = 0.002;
    scene.add(gridHelper);

    // 8. Central Kinetic Gyroscope + Polyhedral Core
    const gyroGroup = new THREE.Group();
    gyroGroup.position.set(0, 6.2, 0);
    scene.add(gyroGroup);

    const corePolyGeo = trackGeo(new THREE.IcosahedronGeometry(2.15, 0));
    const corePolyMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1e242d,
        metalness: 0.92,
        roughness: 0.14,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
        flatShading: true,
      }),
    );
    const corePolyMesh = new THREE.Mesh(corePolyGeo, corePolyMat);
    gyroGroup.add(corePolyMesh);

    const coreWireGeo = trackGeo(new THREE.EdgesGeometry(corePolyGeo));
    const coreWireMat = trackMat(
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 }),
    );
    const coreWire = new THREE.LineSegments(coreWireGeo, coreWireMat);
    coreWire.scale.setScalar(1.01);
    gyroGroup.add(coreWire);

    const ringSpecs = [
      { radius: 4.5, tube: 0.22, tiltX: 0.42, tiltZ: 0.15, speed: [0.32, 0.48, 0.1] },
      { radius: 6.1, tube: 0.15, tiltX: -0.58, tiltZ: 0.52, speed: [-0.24, 0.36, -0.18] },
      { radius: 7.8, tube: 0.085, tiltX: 0.92, tiltZ: -0.45, speed: [0.16, -0.28, 0.25] },
    ];
    const orbitalRings: Array<{ mesh: THREE.Mesh; speed: number[] }> = [];

    ringSpecs.forEach((spec) => {
      const rGeo = trackGeo(new THREE.TorusGeometry(spec.radius, spec.tube, 24, 140));
      const rMesh = new THREE.Mesh(rGeo, brushedTitaniumMat);
      rMesh.rotation.set(spec.tiltX, 0, spec.tiltZ);
      gyroGroup.add(rMesh);
      orbitalRings.push({ mesh: rMesh, speed: spec.speed });
    });

    // Central core pedestal spire at ground (0,0,0)
    const plazaGroup = new THREE.Group();
    const plazaRingGeo = trackGeo(new THREE.CylinderGeometry(3.2, 3.8, 0.25, 32));
    const plazaRing = new THREE.Mesh(plazaRingGeo, darkObsidianMetalMat);
    plazaRing.position.y = 0.125;
    plazaGroup.add(plazaRing);

    const plazaTrimGeo = trackGeo(new THREE.TorusGeometry(3.22, 0.05, 12, 64));
    const plazaTrim = new THREE.Mesh(plazaTrimGeo, sharedAccentEmissiveMat);
    plazaTrim.rotation.x = Math.PI / 2;
    plazaTrim.position.y = 0.26;
    plazaGroup.add(plazaTrim);
    scene.add(plazaGroup);

    // 9. Procedural Cityscape Grid (InstancedMesh dark metallic towers + glowing window slits)
    const towerCoords: Array<{ x: number; z: number; h: number; w: number; d: number }> = [];
    const districtZones = Object.values(DISTRICT_COORDS).map((d) => ({ x: d.pos[0], z: d.pos[2] }));

    for (let gx = -20; gx <= 20; gx += 4) {
      for (let gz = -20; gz <= 20; gz += 4) {
        // Keep central core and main transit avenues clear
        if (Math.abs(gx) <= 2 || Math.abs(gz) <= 2) continue;
        // Keep hero districts unobstructed
        const nearDistrict = districtZones.some((dz) => Math.hypot(gx - dz.x, gz - dz.z) < 4.2);
        if (nearDistrict) continue;
        if (Math.hypot(gx, gz) > 22.5) continue;

        const seed = Math.abs(Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453) % 1;
        if (seed < 0.18) continue;

        const distFromCenter = Math.hypot(gx, gz);
        const h = Math.max(1.4, (1 - distFromCenter / 26) * 7.2 + seed * 3.8);
        const w = 1.45 + seed * 0.85;
        const d = 1.45 + ((seed * 7) % 1) * 0.85;
        towerCoords.push({ x: gx, z: gz, h, w, d });
      }
    }

    const towerGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
    const towerInstanced = new THREE.InstancedMesh(
      towerGeo,
      darkObsidianMetalMat,
      towerCoords.length,
    );
    towerInstanced.frustumCulled = false;

    const slitGeo = trackGeo(new THREE.BoxGeometry(1.03, 0.08, 1.03));
    const slitMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.45,
        metalness: 0.2,
        roughness: 0.3,
      }),
    );
    const slitInstanced = new THREE.InstancedMesh(slitGeo, slitMat, towerCoords.length);
    slitInstanced.frustumCulled = false;

    const _mat4 = new THREE.Matrix4();
    const _pos = new THREE.Vector3();
    const _quat = new THREE.Quaternion();
    const _scale = new THREE.Vector3();

    towerCoords.forEach((t, idx) => {
      _pos.set(t.x, t.h / 2, t.z);
      _scale.set(t.w, t.h, t.d);
      _mat4.compose(_pos, _quat, _scale);
      towerInstanced.setMatrixAt(idx, _mat4);

      _pos.set(t.x, t.h * 0.82, t.z);
      _scale.set(t.w, 1, t.d);
      _mat4.compose(_pos, _quat, _scale);
      slitInstanced.setMatrixAt(idx, _mat4);
    });
    towerInstanced.instanceMatrix.needsUpdate = true;
    slitInstanced.instanceMatrix.needsUpdate = true;
    scene.add(towerInstanced);
    scene.add(slitInstanced);

    // 10. 4 Composite Clickable & Hoverable Smart City Districts
    const districtGroups: Record<DistrictId, THREE.Group> = {} as Record<DistrictId, THREE.Group>;
    const districtEmissives: Record<DistrictId, THREE.MeshStandardMaterial> = {} as Record<
      DistrictId,
      THREE.MeshStandardMaterial
    >;
    const districtHalos: Record<DistrictId, THREE.Mesh> = {} as Record<DistrictId, THREE.Mesh>;
    const interactiveMeshes: THREE.Object3D[] = [];

    const createDistrictBase = (id: DistrictId, x: number, z: number) => {
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      group.userData["districtId"] = id;

      const matEmissive = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x38bdf8,
          emissiveIntensity: 1.8,
          metalness: 0.25,
          roughness: 0.2,
        }),
      );
      districtEmissives[id] = matEmissive;

      // Pedestal
      const baseMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(4.2, 0.3, 4.2)),
        brushedTitaniumMat,
      );
      baseMesh.position.y = 0.15;
      baseMesh.castShadow = !isSoftwareGl;
      baseMesh.receiveShadow = !isSoftwareGl;
      group.add(baseMesh);

      // Selection / hover ground halo ring
      const haloMesh = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(2.65, 2.86, 48)),
        trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.28,
          }),
        ),
      );
      haloMesh.rotation.x = -Math.PI / 2;
      haloMesh.position.y = 0.03;
      group.add(haloMesh);
      districtHalos[id] = haloMesh;

      return { group, matEmissive };
    };

    // District 1: Energy Grid
    {
      const [x, , z] = DISTRICT_COORDS["energy-grid"].pos;
      const { group, matEmissive } = createDistrictBase("energy-grid", x, z);

      const coreTower = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.85, 1.25, 5.4, 8)),
        brushedTitaniumMat,
      );
      coreTower.position.y = 2.85;
      group.add(coreTower);

      // Twin angled solar/turbine fins + busbars
      [-1.35, 1.35].forEach((offsetX) => {
        const pylon = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.55, 3.8, 1.8)),
          darkObsidianMetalMat,
        );
        pylon.position.set(offsetX, 2.05, 0);
        group.add(pylon);

        const busbar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.14, 3.4, 0.14)),
          matEmissive,
        );
        busbar.position.set(offsetX * 1.15, 2.1, 0.72);
        group.add(busbar);
      });

      const topRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.15, 0.08, 16, 48)),
        matEmissive,
      );
      topRing.rotation.x = Math.PI / 2;
      topRing.position.y = 5.4;
      group.add(topRing);

      group.traverse((obj) => {
        obj.userData["districtId"] = "energy-grid";
      });
      scene.add(group);
      districtGroups["energy-grid"] = group;
      interactiveMeshes.push(group);
    }

    // District 2: Transit Hub
    {
      const [x, , z] = DISTRICT_COORDS["transit-hub"].pos;
      const { group, matEmissive } = createDistrictBase("transit-hub", x, z);

      [-1.2, 1.2].forEach((oz) => {
        const hall = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(3.4, 2.4, 0.95)),
          brushedTitaniumMat,
        );
        hall.position.set(0, 1.5, oz);
        group.add(hall);
      });

      const skybridge = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.2, 0.85, 3.6)),
        chromeTrimMat,
      );
      skybridge.position.set(0, 3.1, 0);
      group.add(skybridge);

      const stripFront = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.26, 0.14, 3.64)),
        matEmissive,
      );
      stripFront.position.set(0, 3.1, 0);
      group.add(stripFront);

      const beaconSpire = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.1, 0.25, 2.2, 12)),
        brushedTitaniumMat,
      );
      beaconSpire.position.set(0, 4.6, 0);
      group.add(beaconSpire);

      group.traverse((obj) => {
        obj.userData["districtId"] = "transit-hub";
      });
      scene.add(group);
      districtGroups["transit-hub"] = group;
      interactiveMeshes.push(group);
    }

    // District 3: Civic Comms
    {
      const [x, , z] = DISTRICT_COORDS["civic-comms"].pos;
      const { group, matEmissive } = createDistrictBase("civic-comms", x, z);

      const lowerBlock = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.4, 3.2, 2.4)),
        darkObsidianMetalMat,
      );
      lowerBlock.position.y = 1.9;
      group.add(lowerBlock);

      const upperSpire = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.35, 3.8, 1.35)),
        brushedTitaniumMat,
      );
      upperSpire.position.y = 5.2;
      group.add(upperSpire);

      const mast = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.08, 0.18, 2.6, 12)),
        chromeTrimMat,
      );
      mast.position.y = 8.4;
      group.add(mast);

      const commsRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.05, 0.07, 14, 48)),
        matEmissive,
      );
      commsRing.rotation.x = Math.PI / 2;
      commsRing.position.y = 6.9;
      group.add(commsRing);

      const beaconOrb = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.32, 0)),
        matEmissive,
      );
      beaconOrb.position.y = 9.8;
      group.add(beaconOrb);

      group.traverse((obj) => {
        obj.userData["districtId"] = "civic-comms";
      });
      scene.add(group);
      districtGroups["civic-comms"] = group;
      interactiveMeshes.push(group);
    }

    // District 4: Water & Infrastructure
    {
      const [x, , z] = DISTRICT_COORDS["water-infra"].pos;
      const { group, matEmissive } = createDistrictBase("water-infra", x, z);

      [-1.05, 1.05].forEach((ox) => {
        const tank = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 3.8, 24)),
          brushedTitaniumMat,
        );
        tank.position.set(ox, 2.2, 0);
        group.add(tank);

        const collar = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.98, 0.06, 12, 36)),
          matEmissive,
        );
        collar.rotation.x = Math.PI / 2;
        collar.position.set(ox, 3.6, 0);
        group.add(collar);
      });

      const aqueductBridge = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.1, 0.55, 1.2)),
        chromeTrimMat,
      );
      aqueductBridge.position.set(0, 4.35, 0);
      group.add(aqueductBridge);

      group.traverse((obj) => {
        obj.userData["districtId"] = "water-infra";
      });
      scene.add(group);
      districtGroups["water-infra"] = group;
      interactiveMeshes.push(group);
    }

    // 11. Floating Data Cubes & Nodes (echoing SignalDesk metallic cubes + data nodes)
    const floatingNodesGroup = new THREE.Group();
    scene.add(floatingNodesGroup);

    const cubeNodeGeo = trackGeo(new THREE.BoxGeometry(0.65, 0.65, 0.65));
    const floatingNodes: Array<{
      mesh: THREE.Group;
      basePos: THREE.Vector3;
      phase: number;
      orbitSpeed: number;
    }> = [];

    const nodeAnchors: Array<[number, number, number]> = [
      [-7.5, 7.6, -6.5],
      [7.8, 6.8, -5.8],
      [-6.8, 11.1, 7.2],
      [7.4, 6.7, 6.8],
      [-9.8, 5.2, 1.2],
      [10.2, 7.9, 0.8],
    ];

    nodeAnchors.forEach((anchor, i) => {
      const nodeHolder = new THREE.Group();
      const outerCube = new THREE.Mesh(cubeNodeGeo, brushedTitaniumMat);
      const innerCore = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.32, 0.32, 0.32)),
        sharedAccentEmissiveMat,
      );
      nodeHolder.add(outerCube, innerCore);
      nodeHolder.position.set(anchor[0], anchor[1], anchor[2]);
      floatingNodesGroup.add(nodeHolder);
      floatingNodes.push({
        mesh: nodeHolder,
        basePos: new THREE.Vector3(anchor[0], anchor[1], anchor[2]),
        phase: i * 1.15,
        orbitSpeed: 0.5 + (i % 3) * 0.2,
      });
    });

    // 12. Ground-Level Traffic & Data Pulses (InstancedMesh gliding along grid lanes)
    const pulseCount = 36;
    const pulseGeo = trackGeo(new THREE.BoxGeometry(0.85, 0.14, 0.22));
    const pulseMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
      }),
    );
    const pulseInstanced = new THREE.InstancedMesh(pulseGeo, pulseMat, pulseCount);
    pulseInstanced.frustumCulled = false;
    scene.add(pulseInstanced);

    const pulseTracks = Array.from({ length: pulseCount }, (_, idx) => {
      const axis: "x" | "z" = idx % 2 === 0 ? "x" : "z";
      const laneOptions = [-14, -10, -6, -2, 2, 6, 10, 14];
      const lane = laneOptions[idx % laneOptions.length]!;
      const dir = idx % 4 < 2 ? 1 : -1;
      const offset = ((idx * 3.7) % 44) - 22;
      const speed = 3.2 + (idx % 5) * 0.9;
      return { axis, lane, dir, offset, speed };
    });

    // Power Grid Layer Group (ground conduit busbars linking core to 4 districts)
    const powerGridGroup = new THREE.Group();
    Object.values(DISTRICT_COORDS).forEach((d) => {
      const pts = [new THREE.Vector3(0, 0.08, 0), new THREE.Vector3(d.pos[0], 0.08, d.pos[2])];
      const lineGeo = trackGeo(new THREE.BufferGeometry().setFromPoints(pts));
      const lineMat = trackMat(
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 }),
      );
      powerGridGroup.add(new THREE.Line(lineGeo, lineMat));
    });
    scene.add(powerGridGroup);

    // 13. Raycasting (Hover & Click District Selection)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickDistrict = (): DistrictId | null => {
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, true);
      if (hits.length > 0) {
        const hitObj = hits[0]!.object;
        const found = hitObj.userData?.["districtId"] as DistrictId | undefined;
        return found ?? null;
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      updateNdc(e.clientX, e.clientY);
      const hitId = pickDistrict();
      if (hitId !== hoveredDistrictRef.current) {
        hoveredDistrictRef.current = hitId;
        setHoveredDistrict(hitId);
        renderer.domElement.style.cursor = hitId ? "pointer" : "grab";
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // Ignore OrbitControls drag
      updateNdc(e.clientX, e.clientY);
      const hitId = pickDistrict();
      if (hitId) {
        setSelectedDistrict(hitId);
        selectedDistrictRef.current = hitId;
        focusTriggerRef.current?.(hitId);
      }
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    // 14. ResizeObserver
    const handleResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // 15. Animation Loop (zero per-frame heap allocations)
    const clock = new THREE.Clock();
    const _accentColor = new THREE.Color(0x38bdf8);
    const _targetColor = new THREE.Color(0x38bdf8);
    const _pulsePos = new THREE.Vector3();
    const _pulseQuat = new THREE.Quaternion();
    const _pulseScale = new THREE.Vector3(1, 1, 1);
    const _rotYQuat = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      Math.PI / 2,
    );
    const _idQuat = new THREE.Quaternion();

    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;

    const afterDraw = (cb: () => void) => {
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(cb);
        return;
      }
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === "function") {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const check = () => {
          if (disposed) return;
          if (!sync || gl.clientWaitSync(sync, 0, 0) !== gl.TIMEOUT_EXPIRED) {
            if (sync) gl.deleteSync(sync);
            timeoutId = window.setTimeout(cb, 80);
          } else {
            timeoutId = window.setTimeout(check, 16);
          }
        };
        timeoutId = window.setTimeout(check, 16);
      } else {
        timeoutId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      const modeCfg = CITY_MODE_CONFIG[cityStateRef.current];
      const activeLayers = layersRef.current;

      // Smoothly interpolate accent color for city mode
      _targetColor.setHex(modeCfg.accentHex);
      _accentColor.lerp(_targetColor, 0.08);
      sharedAccentEmissiveMat.color.copy(_accentColor);
      sharedAccentEmissiveMat.emissive.copy(_accentColor);
      slitMat.color.copy(_accentColor);
      slitMat.emissive.copy(_accentColor);
      pulseMat.color.copy(_accentColor);
      coreWireMat.color.copy(_accentColor);
      coreAccentLight.color.copy(_accentColor);

      // Kinetic Orbital Rings & Polyhedral Core
      gyroGroup.visible = activeLayers.kineticRings;
      if (activeLayers.kineticRings) {
        corePolyMesh.rotation.y += delta * 0.25 * modeCfg.ringSpeedMul;
        corePolyMesh.rotation.x += delta * 0.14 * modeCfg.ringSpeedMul;
        coreWire.rotation.copy(corePolyMesh.rotation);

        for (let i = 0; i < orbitalRings.length; i++) {
          const item = orbitalRings[i]!;
          item.mesh.rotation.x += delta * item.speed[0]! * modeCfg.ringSpeedMul;
          item.mesh.rotation.y += delta * item.speed[1]! * modeCfg.ringSpeedMul;
          item.mesh.rotation.z += delta * item.speed[2]! * modeCfg.ringSpeedMul;
        }
      }

      // Floating Metallic Data Cubes
      for (let i = 0; i < floatingNodes.length; i++) {
        const node = floatingNodes[i]!;
        node.mesh.position.y = node.basePos.y + Math.sin(elapsed * 1.6 + node.phase) * 0.35;
        node.mesh.rotation.x += delta * node.orbitSpeed;
        node.mesh.rotation.y += delta * node.orbitSpeed * 1.25;
      }

      // Layer visibility: Power Grid & Traffic Flow
      powerGridGroup.visible = activeLayers.powerGrid;
      slitInstanced.visible = activeLayers.powerGrid;
      pulseInstanced.visible = activeLayers.trafficFlow;

      // Traffic / Data Light Pulses along grid avenues
      if (activeLayers.trafficFlow) {
        for (let i = 0; i < pulseTracks.length; i++) {
          const track = pulseTracks[i]!;
          track.offset += track.dir * track.speed * modeCfg.trafficSpeedMul * delta;
          if (track.offset > 22) track.offset = -22;
          if (track.offset < -22) track.offset = 22;

          if (track.axis === "x") {
            _pulsePos.set(track.offset, 0.08, track.lane);
            _pulseQuat.copy(_idQuat);
          } else {
            _pulsePos.set(track.lane, 0.08, track.offset);
            _pulseQuat.copy(_rotYQuat);
          }
          _mat4.compose(_pulsePos, _pulseQuat, _pulseScale);
          pulseInstanced.setMatrixAt(i, _mat4);
        }
        pulseInstanced.instanceMatrix.needsUpdate = true;
      }

      // District hover / selection emissive highlights
      (Object.keys(districtEmissives) as DistrictId[]).forEach((id) => {
        const isSelected = selectedDistrictRef.current === id;
        const isHovered = hoveredDistrictRef.current === id;
        const mat = districtEmissives[id];
        const halo = districtHalos[id];

        mat.color.copy(_accentColor);
        mat.emissive.copy(_accentColor);
        mat.emissiveIntensity = isSelected ? 3.8 : isHovered ? 2.8 : 1.5;

        const haloMat = halo.material as THREE.MeshBasicMaterial;
        haloMat.color.copy(_accentColor);
        haloMat.opacity = isSelected ? 0.85 : isHovered ? 0.55 : 0.16;
        const targetScale = isSelected ? 1.12 : isHovered ? 1.06 : 1.0;
        halo.scale.x += (targetScale - halo.scale.x) * 0.12;
        halo.scale.y += (targetScale - halo.scale.y) * 0.12;
      });

      // Smooth camera glide when clicking district
      if (isCameraGliding) {
        camera.position.lerp(glideDestPos, 0.06);
        controls.target.lerp(glideDestTarget, 0.08);
        if (
          camera.position.distanceTo(glideDestPos) < 0.08 &&
          controls.target.distanceTo(glideDestTarget) < 0.05
        ) {
          isCameraGliding = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
      resizeObserver.disconnect();
      controls.removeEventListener("start", onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  const activeDistrictData =
    selectedDistrict && telemetry ? telemetry.districts[selectedDistrict] : null;
  const modeAccentCss = CITY_MODE_CONFIG[cityState].accentCss;

  return (
    <div className={`relative w-full overflow-hidden bg-[#000000] select-none ${className}`}>
      {/* Isolated WebGL Canvas Container */}
      <div
        ref={mountRef}
        className="h-full w-full min-h-[440px] sm:min-h-[500px]"
        aria-label="Interactive 3D Smart City Digital Twin with Rotating Titanium Gyroscope"
      />

      {/* Minimal Top-Left Live Telemetry Status Bar (No backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute left-3 top-3 right-3 sm:left-4 sm:top-4 sm:right-4 flex flex-wrap items-start justify-between gap-2 sm:gap-3">
        <div
          className="pointer-events-auto max-w-full rounded-xl border border-white/15 px-3 py-2 sm:px-3.5 sm:py-2.5 text-white"
          style={{ backgroundColor: "rgba(8, 10, 14, 0.92)" }}
        >
          <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] sm:tracking-[0.18em] uppercase text-[#9CA3AF]">
            <span
              className="inline-block size-2 rounded-full shrink-0"
              style={{ backgroundColor: modeAccentCss }}
            />
            <span className="truncate">
              SMART CITY DIGITAL TWIN · {CITY_MODE_CONFIG[cityState].label}
            </span>
          </div>
          {telemetry && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1 font-mono text-[11px] sm:text-xs tabular-nums">
              <span>
                GRID <strong className="text-white">{telemetry.globalGridLoadPct}%</strong>
              </span>
              <span>
                TRANSIT <strong className="text-white">{telemetry.activeTransitUnits}</strong>
              </span>
              <span>
                AQI <strong style={{ color: modeAccentCss }}>{telemetry.airQualityIndex}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Standalone Embed Quick Link */}
        <a
          href="/smart-city-gyro.html"
          target="_blank"
          rel="noopener noreferrer"
          className="pointer-events-auto min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 font-mono text-[11px] font-medium text-[#D1D5DB] transition hover:border-white/40 hover:text-white active:scale-95 whitespace-nowrap"
          style={{ backgroundColor: "rgba(8, 10, 14, 0.92)" }}
        >
          <span>Standalone Embed</span>
          <ExternalLink className="size-3.5" />
        </a>
      </div>

      {/* Selected District Minimalist HUD Card (Responsive mobile placement) */}
      {activeDistrictData && (
        <aside
          aria-label="Selected city district telemetry"
          className="absolute left-3 right-3 top-[106px] sm:left-auto sm:right-4 sm:top-20 z-20 sm:w-[310px] rounded-xl border border-white/15 p-3.5 sm:p-4 text-white max-h-[42%] sm:max-h-none overflow-y-auto overscroll-contain"
          style={{ backgroundColor: "rgba(8, 10, 14, 0.92)" }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p
                className="font-mono text-[10px] font-semibold tracking-[0.14em] uppercase truncate"
                style={{ color: modeAccentCss }}
              >
                {activeDistrictData.sectorCode}
              </p>
              <h3 className="mt-0.5 sm:mt-1 font-display text-sm sm:text-base font-bold text-white truncate">
                {activeDistrictData.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => handleSelectDistrict(null)}
              aria-label="Close district telemetry card"
              className="grid size-9 sm:size-7 place-items-center rounded-md border border-white/10 text-[#9CA3AF] hover:text-white active:scale-95 cursor-pointer shrink-0"
            >
              <X className="size-3.5" />
            </button>
          </div>

          <div className="mt-2.5 sm:mt-3 grid grid-cols-2 gap-2.5 border-y border-white/10 py-2.5 sm:py-3 font-mono">
            <div>
              <span className="block text-[10px] text-[#9CA3AF]">
                {activeDistrictData.primaryMetricLabel}
              </span>
              <span className="mt-0.5 block text-xs sm:text-sm font-bold text-white tabular-nums">
                {activeDistrictData.primaryMetricValue}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-[#9CA3AF]">
                {activeDistrictData.secondaryMetricLabel}
              </span>
              <span
                className="mt-0.5 block text-xs sm:text-sm font-bold tabular-nums"
                style={{ color: modeAccentCss }}
              >
                {activeDistrictData.secondaryMetricValue}
              </span>
            </div>
          </div>

          <div className="mt-2.5 sm:mt-3 flex items-center justify-between text-[11px] font-mono text-[#9CA3AF] tabular-nums">
            <span>AQI {activeDistrictData.airQualityIndex} · Good</span>
            <span className="text-[#34D399]">SLA {activeDistrictData.slaCompliance}</span>
          </div>
        </aside>
      )}

      {/* Collapsible Bottom Control Dock (Keeps center 3D viewport unobstructed) */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 sm:inset-x-4 sm:bottom-4 z-20 flex flex-col items-start sm:items-center gap-2">
        <button
          type="button"
          onClick={() => setControlsCollapsed((v) => !v)}
          className="pointer-events-auto min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 sm:py-1.5 font-mono text-[11px] font-medium text-[#D1D5DB] hover:border-white/35 hover:text-white active:scale-95 cursor-pointer"
          style={{ backgroundColor: "rgba(8, 10, 14, 0.92)" }}
        >
          <Layers className="size-3.5" style={{ color: modeAccentCss }} />
          <span>{controlsCollapsed ? "Show Controls" : "Hide Controls"}</span>
          {controlsCollapsed ? (
            <ChevronUp className="size-3.5" />
          ) : (
            <ChevronDown className="size-3.5" />
          )}
        </button>

        {!controlsCollapsed && (
          <div
            className="pointer-events-auto w-full max-w-4xl max-h-[45dvh] overflow-y-auto overscroll-contain rounded-xl border border-white/15 p-3 text-white"
            style={{ backgroundColor: "rgba(8, 10, 14, 0.92)" }}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Layer Toggles */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                  Layers
                </span>
                <button
                  type="button"
                  onClick={() => setLayers((l) => ({ ...l, trafficFlow: !l.trafficFlow }))}
                  className={`min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 sm:py-1 font-mono text-[11px] active:scale-95 transition cursor-pointer ${
                    layers.trafficFlow
                      ? "border-white/40 bg-white/10 text-white"
                      : "border-white/10 text-[#6B7280]"
                  }`}
                >
                  <Activity className="size-3" />
                  <span>Traffic Flow</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayers((l) => ({ ...l, powerGrid: !l.powerGrid }))}
                  className={`min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 sm:py-1 font-mono text-[11px] active:scale-95 transition cursor-pointer ${
                    layers.powerGrid
                      ? "border-white/40 bg-white/10 text-white"
                      : "border-white/10 text-[#6B7280]"
                  }`}
                >
                  <Zap className="size-3" />
                  <span>Power Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayers((l) => ({ ...l, kineticRings: !l.kineticRings }))}
                  className={`min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 sm:py-1 font-mono text-[11px] active:scale-95 transition cursor-pointer ${
                    layers.kineticRings
                      ? "border-white/40 bg-white/10 text-white"
                      : "border-white/10 text-[#6B7280]"
                  }`}
                >
                  <Cpu className="size-3" />
                  <span>Kinetic Rings</span>
                </button>
              </div>

              {/* City Simulation State Switcher */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                  State
                </span>
                {(["normal", "peak", "eco"] as const).map((modeKey) => {
                  const cfg = CITY_MODE_CONFIG[modeKey];
                  const active = cityState === modeKey;
                  return (
                    <button
                      key={modeKey}
                      type="button"
                      onClick={() => setCityState(modeKey)}
                      className={`min-h-[36px] sm:min-h-0 rounded-md border px-2.5 py-1.5 sm:py-1 font-mono text-[11px] font-semibold active:scale-95 transition cursor-pointer ${
                        active
                          ? "border-white bg-white text-black"
                          : "border-white/10 text-[#9CA3AF] hover:text-white"
                      }`}
                    >
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* District Quick-Focus Strip */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                  Districts
                </span>
                {(
                  [
                    { id: "energy-grid", label: "Energy Grid", icon: Zap },
                    { id: "transit-hub", label: "Transit Hub", icon: TrainFront },
                    { id: "civic-comms", label: "Civic Comms", icon: Radio },
                    { id: "water-infra", label: "Water & Infra", icon: Droplets },
                  ] as const
                ).map((d) => {
                  const Icon = d.icon;
                  const active = selectedDistrict === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => handleSelectDistrict(d.id)}
                      className={`min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 sm:py-1 font-mono text-[11px] active:scale-95 transition cursor-pointer ${
                        active
                          ? "border-[#38bdf8] bg-[#38bdf8]/15 text-white"
                          : "border-white/10 text-[#9CA3AF] hover:text-white"
                      }`}
                    >
                      <Icon className="size-3" />
                      <span>{d.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => handleSelectDistrict(null)}
                className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 sm:py-1 font-mono text-[11px] text-[#9CA3AF] hover:border-white/30 hover:text-white active:scale-95 cursor-pointer"
              >
                <RotateCcw className="size-3" />
                <span>Reset View</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
