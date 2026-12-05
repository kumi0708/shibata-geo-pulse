import { describe, expect, it } from 'vitest';
import type { GeoFeature } from '../src/types/dataset';
import { roadJunctions, roadLengthsByType } from '../src/processing/spatial';
const line = (points: number[][], highway: string): GeoFeature => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: points }, properties: { highway } });
describe('road network metrics', () => {
  it('counts only connected nodes with at least three distinct branches', () => {
    const roads = [line([[0, 0], [1, 0], [2, 0]], 'residential'), line([[1, 0], [1, 1]], 'footway'), line([[2, 0], [3, 0]], 'residential')];
    expect(roadJunctions(roads).map(f => f.geometry)).toEqual([{ type: 'Point', coordinates: [1, 0] }]);
  });
  it('groups measured line length by OSM highway type', () => {
    const groups = roadLengthsByType([line([[0, 0], [0, 0.01]], 'footway'), line([[0, 0], [0.01, 0]], 'residential')]);
    expect(groups).toHaveLength(2);
    expect(groups.every(group => group.kilometres > 1)).toBe(true);
  });
});
