import length from '@turf/length';
import type { Feature, LineString } from 'geojson';
import type { GeoDataset, GeoFeature } from '../types/dataset';

export function roadDensityLayer(dataset: GeoDataset, cellMeters: number) {
  const [west, south, east, north] = dataset.bounds;
  const centreLat = (south + north) / 2;
  const metresLon = 111320 * Math.cos(centreLat * Math.PI / 180);
  const toXY = (p: number[]) => [(p[0] - west) * metresLon, (p[1] - south) * 111320];
  const distances = new Map<string, number>();
  const addSegment = (a: number[], b: number[]) => {
    const [ax, ay] = toXY(a), [bx, by] = toXY(b);
    const dx = bx - ax, dy = by - ay;
    if (dx === 0 && dy === 0) return;
    const ts = [0, 1];
    const split = (start: number, delta: number) => {
      if (delta === 0) return;
      const min = Math.min(start, start + delta), max = Math.max(start, start + delta);
      for (let grid = Math.floor(min / cellMeters) + 1; grid * cellMeters < max; grid++) {
        const t = (grid * cellMeters - start) / delta;
        if (t > 0 && t < 1) ts.push(t);
      }
    };
    split(ax, dx); split(ay, dy);
    ts.sort((a, b) => a - b);
    const km = length({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [a, b] } } as Feature<LineString>, { units: 'kilometers' });
    for (let i = 1; i < ts.length; i++) {
      const lo = ts[i - 1], hi = ts[i], mid = (lo + hi) / 2;
      const col = Math.floor((ax + dx * mid) / cellMeters), row = Math.floor((ay + dy * mid) / cellMeters);
      const key = `${col}:${row}`;
      distances.set(key, (distances.get(key) ?? 0) + km * (hi - lo));
    }
  };
  for (const feature of dataset.features) {
    const g = feature.geometry;
    if (g?.type !== 'LineString' && g?.type !== 'MultiLineString') continue;
    const lines = g.type === 'LineString' ? [g.coordinates] : g.coordinates;
    for (const line of lines) for (let i = 1; i < line.length; i++) addSegment(line[i - 1], line[i]);
  }
  const cellAreaKm2 = cellMeters ** 2 / 1e6;
  const features: GeoFeature[] = [...distances.entries()].map(([key, km]) => {
    const [col, row] = key.split(':').map(Number);
    const w = west + col * cellMeters / metresLon, e = west + (col + 1) * cellMeters / metresLon;
    const s = south + row * cellMeters / 111320, n = south + (row + 1) * cellMeters / 111320;
    return { type: 'Feature', id: key, geometry: { type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] }, properties: { road_length_km: km, road_density_km_per_km2: km / cellAreaKm2, quality: 'mapped' } };
  });
  const densities = [...distances.values()].map(km => km / cellAreaKm2);
  const max = densities.length ? Math.max(...densities) : 0;
  const sorted = [...densities].sort((a, b) => a - b);
  const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
  const mean = densities.length ? densities.reduce((a, b) => a + b, 0) / densities.length : 0;
  const layer: GeoDataset = { ...dataset, features, source: { ...dataset.source, name: `${dataset.source.name} / 道路密度`, derived: `${cellMeters}mグリッド内の道路延長 / セル面積` }, numericFields: [{ key: 'road_density_km_per_km2', count: features.length, missing: 0, min: 0, max, mean, median }] };
  return { layer, max, mean, gridCount: features.length, cellAreaKm2 };
}
