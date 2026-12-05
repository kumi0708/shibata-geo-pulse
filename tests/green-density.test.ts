import { describe, expect, it } from 'vitest';
import { greenDensityLayer } from '../src/processing/greenDensity';
import type { GeoDataset } from '../src/types/dataset';
const points = [[0, 0], [0.0001, 0], [0.003, 0]].map(coordinates => ({ type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates }, properties: { quality: 'mapped' } }));
const data: GeoDataset = { kind: 'geojson', collection: { type: 'FeatureCollection', features: points }, features: points, source: { name: 'trees', format: 'GeoJSON', layer: 'trees', loadedAt: '', fields: [], quality: 'mapped' }, numericFields: [], bounds: [0, 0, 0.005, 0.005] };
describe('green point density', () => {
  it('counts registered points by cell area', () => {
    const result = greenDensityLayer(data, 100);
    expect(result.gridCount).toBe(2);
    expect(result.max).toBe(200);
    expect(result.layer.features.map(f => f.properties?.tree_count).sort()).toEqual([1, 2]);
  });
});
