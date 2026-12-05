import type { GeoDataset, GeoFeature } from '../types/dataset';

export function greenDensityLayer(dataset: GeoDataset, cellMeters: number) {
  const [west, south, east, north] = dataset.bounds;
  const centreLat = (south + north) / 2;
  const metresLon = 111320 * Math.cos(centreLat * Math.PI / 180);
  const counts = new Map<string, number>();
  for (const feature of dataset.features) {
    const g = feature.geometry;
    if (g?.type !== 'Point' && g?.type !== 'MultiPoint') continue;
    const points = g.type === 'Point' ? [g.coordinates] : g.coordinates;
    for (const [longitude, latitude] of points) {
      const col = Math.floor((longitude - west) * metresLon / cellMeters);
      const row = Math.floor((latitude - south) * 111320 / cellMeters);
      const key = `${col}:${row}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const cellAreaKm2 = cellMeters ** 2 / 1e6;
  const features: GeoFeature[] = [...counts.entries()].map(([key, count]) => {
    const [col, row] = key.split(':').map(Number);
    const w = west + col * cellMeters / metresLon, e = west + (col + 1) * cellMeters / metresLon;
    const s = south + row * cellMeters / 111320, n = south + (row + 1) * cellMeters / 111320;
    return { type: 'Feature', id: key, geometry: { type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] }, properties: { tree_count: count, tree_density_per_km2: count / cellAreaKm2, quality: 'mapped' } };
  });
  const densities = [...counts.values()].map(v => v / cellAreaKm2);
  const max = densities.length ? Math.max(...densities) : 0;
  const mean = densities.length ? densities.reduce((a, b) => a + b, 0) / densities.length : 0;
  const sorted = [...densities].sort((a, b) => a - b);
  const layer: GeoDataset = { ...dataset, features, source: { ...dataset.source, name: `${dataset.source.name} / 樹木ポイント密度`, derived: `${cellMeters}mグリッド内の樹木ポイント件数 / セル面積` }, numericFields: [{ key: 'tree_density_per_km2', count: features.length, missing: 0, min: 0, max, mean, median: sorted[Math.floor(sorted.length / 2)] ?? 0 }] };
  return { layer, max, mean, gridCount: features.length, cellAreaKm2 };
}
