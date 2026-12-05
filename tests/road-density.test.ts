import { describe, expect, it } from 'vitest';
import { roadDensityLayer } from '../src/processing/roadDensity';
import type { GeoDataset } from '../src/types/dataset';
const line = { type: 'Feature' as const, properties: { highway: 'residential' }, geometry: { type: 'LineString' as const, coordinates: [[0, 0], [0.004, 0]] } };
const data: GeoDataset = { kind: 'geojson', collection: { type: 'FeatureCollection', features: [line] }, features: [line], source: { name: 'test', format: 'GeoJSON', layer: 'roads', loadedAt: '', fields: [], quality: 'mapped' }, numericFields: [], bounds: [0, 0, 0.005, 0.005] };
describe('road density grid', () => {
  it('splits a road at grid boundaries without losing its length', () => {
    const result = roadDensityLayer(data, 100);
    expect(result.gridCount).toBeGreaterThan(3);
    const total = result.layer.features.reduce((sum, f) => sum + Number(f.properties?.road_length_km), 0);
    expect(total).toBeGreaterThan(0.44);
    expect(total).toBeLessThan(0.45);
    expect(result.max).toBeGreaterThan(0);
  });
});
