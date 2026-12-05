import type { TerrainData } from '../scene/TerrainScene';

export function sampleTerrain(data: TerrainData, longitude: number, latitude: number): number | null {
  const [west, south, east, north] = data.bounds;
  if (longitude < west || longitude > east || latitude < south || latitude > north) return null;
  const x = (longitude - west) / (east - west) * (data.width - 1);
  const y = (north - latitude) / (north - south) * (data.height - 1);
  const col = Math.min(data.width - 2, Math.floor(x));
  const row = Math.min(data.height - 2, Math.floor(y));
  const tx = x - col, ty = y - row;
  const a = data.elevation[row * data.width + col];
  const b = data.elevation[row * data.width + col + 1];
  const c = data.elevation[(row + 1) * data.width + col];
  const d = data.elevation[(row + 1) * data.width + col + 1];
  if ([a, b, c, d].some(v => v === null)) return null;
  return (a as number) * (1 - tx) * (1 - ty) + (b as number) * tx * (1 - ty) + (c as number) * (1 - tx) * ty + (d as number) * tx * ty;
}
