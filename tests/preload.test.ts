import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type { FeatureCollection } from 'geojson';
const data = JSON.parse(readFileSync(new URL('../public/data/shibata-plateau-2025-buildings.geojson', import.meta.url), 'utf8')) as FeatureCollection & { metadata: Record<string, string> };
describe('bundled PLATEAU extract', () => {
  it('keeps provenance, metres, and the declared extraction bounds', () => {
    expect(data.metadata.source).toContain('PLATEAU 2025');
    expect(data.metadata.heightUnit).toBe('m');
    expect(data.features).toHaveLength(3523);
    const ids = data.features.map(feature => feature.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const feature of data.features) {
      expect(feature.geometry?.type === 'Polygon' || feature.geometry?.type === 'MultiPolygon').toBe(true);
      const height = feature.properties?.height;
      expect(typeof height).toBe('number');
      expect(Number.isFinite(height) && height > 0).toBe(true);
      expect(feature.properties?.quality).toBe('measured');
    }
  });
});
