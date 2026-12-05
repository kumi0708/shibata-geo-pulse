import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type { FeatureCollection, Geometry } from 'geojson';
const read = (name: string) => JSON.parse(readFileSync(new URL(`../public/data/${name}`, import.meta.url), 'utf8'));
const coordinates = (geometry: Geometry): number[][] => {
  if (geometry.type === 'Point') return [geometry.coordinates];
  if (geometry.type === 'LineString' || geometry.type === 'MultiPoint') return geometry.coordinates;
  if (geometry.type === 'Polygon' || geometry.type === 'MultiLineString') return geometry.coordinates.flat();
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.flat(2);
  return [];
};
describe('bundled geographic layers', () => {
  it('keeps sampled DEM values and missing cells distinct', () => {
    const terrain = read('shibata-gsi-terrain.json');
    expect(terrain.elevation).toHaveLength(terrain.width * terrain.height);
    expect(terrain.elevation.filter((v: number | null) => v === null)).toHaveLength(terrain.statistics.missing);
    expect(terrain.statistics.min).toBeLessThan(terrain.statistics.max);
    expect(terrain.metadata.source).toContain('国土地理院');
  });
  it('clips OSM features to the stated extraction box', () => {
    for (const layer of ['roads', 'railways', 'trees', 'water']) {
      const data = read(`shibata-osm-${layer}.geojson`) as FeatureCollection & { metadata: Record<string, string> };
      expect(data.metadata.license).toContain('ODbL');
      expect(data.features.length).toBeGreaterThan(0);
      for (const feature of data.features) for (const [lon, lat] of coordinates(feature.geometry!)) {
        expect(lon).toBeGreaterThanOrEqual(139.315 - 1e-8);
        expect(lon).toBeLessThanOrEqual(139.341 + 1e-8);
        expect(lat).toBeGreaterThanOrEqual(37.938 - 1e-8);
        expect(lat).toBeLessThanOrEqual(37.956 + 1e-8);
      }
    }
  });
});
