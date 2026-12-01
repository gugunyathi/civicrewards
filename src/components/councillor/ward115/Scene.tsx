import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  center as defaultCenter,
  outerRing as defaultOuterRing,
  extent as defaultExtent,
  type Coordinate,
  type ServiceId,
} from "@/lib/ward115Data";
import { BoundaryArt } from "./BoundaryArt";

function readTokenColor(name: string, el: HTMLElement): THREE.Color {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Color();
  const value = getComputedStyle(el).getPropertyValue(name).trim();
  ctx.fillStyle = value || "#051438";
  ctx.fillRect(0, 0, 1, 1);
  const pixel = ctx.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(
    (pixel[0] ?? 0) / 255,
    (pixel[1] ?? 0) / 255,
    (pixel[2] ?? 0) / 255,
    THREE.SRGBColorSpace,
  );
}

export default function Scene({
  mode = "geography",
  layer = "water",
  centerCoord = defaultCenter,
  ring = defaultOuterRing,
  wardExtent = defaultExtent,
  boundarySvgPath,
  ariaLabel,
  themeKey = "default",
}: {
  mode?: "geography" | "infrastructure";
  layer?: ServiceId;
  centerCoord?: Coordinate | undefined;
  ring?: Coordinate[] | undefined;
  wardExtent?: { west: number; east: number; south: number; north: number } | undefined;
  boundarySvgPath?: string | undefined;
  ariaLabel?: string | undefined;
  themeKey?: string | undefined;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      setUnavailable(true);
      return;
    }

    const color = (name: string) => readTokenColor(name, el);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setClearColor(color("--ward-navy"), 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    renderer.domElement.setAttribute(
      "aria-label",
      ariaLabel ??
        (mode === "geography"
          ? "Three-dimensional study of the ward boundary"
          : "Illustrative neighbourhood infrastructure cutaway"),
    );
    renderer.domElement.setAttribute("role", "img");

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    const group = new THREE.Group();
    scene.add(group);

    scene.add(new THREE.AmbientLight(color("--ward-ivory"), 2));
    const light = new THREE.DirectionalLight(color("--ward-sky"), 4);
    light.position.set(5, 10, 6);
    scene.add(light);

    const fill = new THREE.DirectionalLight(color("--ward-mist"), 2.2);
    fill.position.set(-8, 5, -4);
    scene.add(fill);

    const skyAccent = color("--ward-sky");
    const landBlue = color("--ward-scene-land");
    const ivory = color("--ward-ivory");

    const particles: {
      mesh: THREE.Mesh;
      start: THREE.Vector3;
      end: THREE.Vector3;
      offset: number;
    }[] = [];
    const lines: THREE.BufferGeometry[] = [];

    if (mode === "geography") {
      const span = Math.max(wardExtent.north - wardExtent.south, 0.0005);
      const scale = 8 / span;
      const points = ring.map(
        ([lon, lat]) =>
          new THREE.Vector2((lon - centerCoord[0]) * scale * 0.9, (lat - centerCoord[1]) * scale),
      );
      const shape = new THREE.Shape(points);
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: 0.22,
        bevelEnabled: false,
      });
      geometry.rotateX(-Math.PI / 2);

      for (let i = 0; i < 9; i++) {
        const factor = 1 + i * 0.045;
        const mesh = new THREE.Mesh(
          geometry,
          new THREE.MeshStandardMaterial({
            color: landBlue,
            roughness: 0.85,
            metalness: 0.2,
            transparent: true,
            opacity: 1 - i * 0.035,
          }),
        );
        mesh.scale.set(factor, 1, factor);
        mesh.position.y = -0.28 * i;
        group.add(mesh);

        const vectors = points.map(
          (p) => new THREE.Vector3(p.x * factor, 0.24 - i * 0.28, -p.y * factor),
        );
        const lineGeo = new THREE.BufferGeometry().setFromPoints(vectors);
        lines.push(lineGeo);
        group.add(
          new THREE.Line(
            lineGeo,
            new THREE.LineBasicMaterial({
              color: skyAccent,
              transparent: true,
              opacity: i === 0 ? 0.95 : 0.2 + (8 - i) * 0.025,
            }),
          ),
        );
      }

      const grid = new THREE.GridHelper(32, 40, skyAccent, skyAccent);
      grid.position.y = -2.6;
      (grid.material as THREE.Material).transparent = true;
      (grid.material as THREE.Material).opacity = 0.085;
      scene.add(grid);

      group.position.x = window.innerWidth > 760 ? 3.9 : 0;
      group.rotation.y = -0.4;
      camera.position.set(0, 10, 17);
      camera.lookAt(0, -1, 0);
    } else {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(9, 0.42, 7),
        new THREE.MeshStandardMaterial({
          color: landBlue,
          roughness: 1,
          transparent: true,
          opacity: 0.52,
          depthWrite: false,
        }),
      );
      base.position.y = 0.5;
      group.add(base);

      const underground = new THREE.Mesh(
        new THREE.BoxGeometry(9, 1.6, 7),
        new THREE.MeshStandardMaterial({
          color: color("--ward-scene-earth"),
          transparent: true,
          opacity: 0.2,
          depthWrite: false,
        }),
      );
      underground.position.y = -0.6;
      group.add(underground);

      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(underground.geometry),
        new THREE.LineBasicMaterial({
          color: skyAccent,
          transparent: true,
          opacity: 0.4,
        }),
      );
      edges.position.copy(underground.position);
      group.add(edges);

      const roadMaterial = new THREE.MeshStandardMaterial({
        color: color("--ward-charcoal"),
      });
      for (const x of [-2, 2]) {
        const road = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.03, 7), roadMaterial);
        road.position.set(x, 0.73, 0);
        group.add(road);
      }
      const road = new THREE.Mesh(new THREE.BoxGeometry(9, 0.03, 0.6), roadMaterial);
      road.position.set(0, 0.73, 0);
      group.add(road);

      for (let i = 0; i < 12; i++) {
        const x = (i % 4) * 2.3 - 3.4;
        const z = Math.floor(i / 4) * 2.2 - 2.2;
        if (z === 0) continue;
        const height = 0.6 + (i % 3) * 0.25;
        const house = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, height, 0.9),
          new THREE.MeshStandardMaterial({ color: ivory, roughness: 0.7 }),
        );
        house.position.set(x, 0.73 + height / 2, z);
        group.add(house);

        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(0.76, 0.38, 4),
          new THREE.MeshStandardMaterial({ color: color("--ward-mist") }),
        );
        roof.rotation.y = Math.PI / 4;
        roof.position.set(x, 0.73 + height + 0.17, z);
        group.add(roof);

        const marker = new THREE.Mesh(
          new THREE.ConeGeometry(0.3, 0.9, 8),
          new THREE.MeshStandardMaterial({ color: color("--ward-scene-tree") }),
        );
        marker.position.set(x + 0.65, 1.18, z - 0.5);
        group.add(marker);
      }

      const activeColor = color(
        layer === "water"
          ? "--ward-water"
          : layer === "electricity"
            ? "--ward-power"
            : layer === "roads"
              ? "--ward-sky"
              : "--ward-mist",
      );

      for (const x of [-2, 2]) {
        const y = layer === "roads" || layer === "waste" ? 0.79 : layer === "water" ? -0.85 : -0.25;
        const start = new THREE.Vector3(x, y, -3.3);
        const end = new THREE.Vector3(x, y, 3.3);
        const pipe = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 6.6, 12),
          new THREE.MeshBasicMaterial({ color: activeColor }),
        );
        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(x, y, 0);
        group.add(pipe);

        for (let j = 0; j < 6; j++) {
          const particle = new THREE.Mesh(
            new THREE.SphereGeometry(0.09, 8, 8),
            new THREE.MeshBasicMaterial({ color: ivory }),
          );
          group.add(particle);
          particles.push({ mesh: particle, start, end, offset: j / 6 });
        }

        for (const z of [-2.2, 2.2]) {
          const branch = new THREE.Mesh(
            new THREE.CylinderGeometry(0.035, 0.035, 3.7, 8),
            new THREE.MeshBasicMaterial({ color: activeColor }),
          );
          branch.rotation.z = Math.PI / 2;
          branch.position.set(x > 0 ? 2.45 : -2.45, y, z);
          group.add(branch);
        }
      }

      group.rotation.y = -0.5;
      camera.position.set(11, 10, 13);
      camera.lookAt(0, 0, 0);
    }

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      if (mode === "geography") {
        const mobile = window.innerWidth <= 760;
        group.position.x = mobile ? 0 : 3.9;
        group.scale.setScalar(mobile ? 0.65 : 1);
      }
      camera.updateProjectionMatrix();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = true;
    const visibility = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? false;
    });
    visibility.observe(el);

    let frame = 0;
    let disposed = false;
    const startTime = performance.now();

    const animate = (time: number) => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      if (!visible) return;
      const t = (time - startTime) / 1000;
      if (!reduced) {
        group.rotation.y = -0.4 + Math.sin(t * 0.12) * 0.09;
        const progress = Math.max(
          0,
          Math.min(1, -el.getBoundingClientRect().top / Math.max(el.clientHeight, 1)),
        );
        if (mode === "geography") {
          group.rotation.x = progress * 0.1;
          group.position.y = progress * 0.45;
        }
        particles.forEach((p) =>
          p.mesh.position.lerpVectors(p.start, p.end, (t * 0.16 + p.offset) % 1),
        );
        for (const line of lines) {
          line.setDrawRange(0, Math.min(ring.length, Math.floor(t * 110)));
        }
      }
      renderer.render(scene, camera);
    };

    frame = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      visibility.disconnect();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry.dispose();
          const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
          materials.forEach((mat) => mat.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [mode, layer, centerCoord, ring, wardExtent, ariaLabel, themeKey]);

  return (
    <div ref={host} className={`scene scene-${mode}`}>
      {unavailable && <BoundaryArt path={boundarySvgPath} />}
    </div>
  );
}
