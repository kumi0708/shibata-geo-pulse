import { describe, expect, it } from 'vitest';
import { sampleTerrain } from '../src/processing/terrainSample';
import type { TerrainData } from '../src/scene/TerrainScene';

const terrain: TerrainData = {
  width: 2, height: 2, bounds: [0, 0, 1, 1], elevation: [10, 20, 30, 40],
  statistics: { count: 4, missing: 0, min: 10, max: 40, mean: 25, slopeCount: 0, meanSlope: 0, maxSlope: 0 },
  metadata: { source: '', sourceUrl: '', license: '', coverage: '', sampledAt: '' },
};

describe('terrain sampling', () => {
  it('interpolates geographic positions with north on the first grid row', () => {
    expect(sampleTerrain(terrain, 0.5, 0.5)).toBe(25);
    expect(sampleTerrain(terrain, 0, 1)).toBe(10);
    expect(sampleTerrain(terrain, 1, 0)).toBe(40);
  });
  it('rejects locations outside the grid or touching missing samples', () => {
    expect(sampleTerrain(terrain, 2, 0.5)).toBeNull();
    expect(sampleTerrain({ ...terrain, elevation: [10, null, 30, 40] }, 0.5, 0.5)).toBeNull();
  });
});
