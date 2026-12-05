import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { TilesRenderer } from '3d-tiles-renderer/three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { TilesDataset } from '../types/dataset';

interface Props { data: TilesDataset; resetSignal: number; quality?: 'low' | 'medium' | 'high'; onError: (message: string) => void; }

export function TilesScene({ data, resetSignal, quality = 'high', onError }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const focus = useRef<(() => void) | null>(null);
  const errorRef = useRef(onError);
  errorRef.current = onError;
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#080b12');
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100000000);
    camera.position.set(25, 25, 25);
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, quality === 'low' ? 1 : quality === 'medium' ? 1.5 : 2));
    el.appendChild(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    scene.add(new THREE.AmbientLight('#d5e6ff', 2));
    const light = new THREE.DirectionalLight('#ffffff', 2);
    light.position.set(1, 2, 3);
    scene.add(light);
    const tiles = new TilesRenderer(data.url);
    const fileMap = new Map(data.files?.map(entry => [entry.path.replace(/^\/+/, ''), entry.file]) ?? []);
    const objectUrls = new Map<string, string>();
    if (data.files) {
      const resolve = (url: string) => decodeURIComponent(new URL(url, data.url).pathname).replace(/^\/+/, '');
      tiles.registerPlugin({ name: 'LocalTilesFiles', fetchData: async (url: string) => {
        const file = fileMap.get(resolve(url));
        return file ? new Response(file) : new Response('Missing tile file', { status: 404 });
      } });
      tiles.manager.setURLModifier(url => {
        const path = resolve(url);
        const file = fileMap.get(path);
        if (!file) return url;
        if (!objectUrls.has(path)) objectUrls.set(path, URL.createObjectURL(file));
        return objectUrls.get(path)!;
      });
    }
    scene.add(tiles.group);
    tiles.setCamera(camera);
    let frame = 0;
    const resize = () => {
      camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
      tiles.setResolutionFromRenderer(camera, renderer);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    const focusTiles = () => {
      const sphere = new THREE.Sphere();
      if (!tiles.getBoundingSphere(sphere)) return;
      const center = sphere.center;
      const radius = Math.max(sphere.radius, 1);
      const up = center.length() > 100000 ? center.clone().normalize() : new THREE.Vector3(0, 1, 0);
      const east = new THREE.Vector3(0, 0, 1).cross(up).normalize();
      if (east.lengthSq() < 0.01) east.set(1, 0, 0);
      camera.up.copy(up);
      controls.target.copy(center);
      camera.position.copy(center).addScaledVector(up, radius * 2.6).addScaledVector(east, radius * 2.2);
      camera.near = Math.max(0.1, radius / 10000);
      camera.far = Math.max(radius * 1000, center.length() * 3, 10000);
      camera.updateProjectionMatrix();
      controls.update();
    };
    focus.current = focusTiles;
    tiles.addEventListener('load-root-tileset', focusTiles);
    tiles.addEventListener('load-error', event => errorRef.current(`3D Tiles: ${event.error.message}`));
    const animate = () => {
      frame = requestAnimationFrame(animate);
      controls.update();
      camera.updateMatrixWorld();
      tiles.setResolutionFromRenderer(camera, renderer);
      tiles.update();
      renderer.render(scene, camera);
    };
    animate();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      tiles.dispose();
      renderer.dispose();
      for (const url of objectUrls.values()) URL.revokeObjectURL(url);
      el.removeChild(renderer.domElement);
      focus.current = null;
    };
  }, [data]);
  useEffect(() => { focus.current?.(); }, [resetSignal]);
  return <div className="scene" ref={host} aria-label="3D Tilesモデル表示" />;
}
