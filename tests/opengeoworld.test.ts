import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { loadFileBundle } from '../src/loaders/opengeoworld';
import { lineKilometres } from '../src/processing/spatial';

describe('OpenGeoWorld official export', () => {
  it('ships clipped Shibata layers with explicit quality', () => {
    const buildings=JSON.parse(readFileSync('public/data/shibata-ogw-buildings.geojson','utf8'));
    const roads=JSON.parse(readFileSync('public/data/shibata-ogw-roads.geojson','utf8'));
    const trees=JSON.parse(readFileSync('public/data/shibata-ogw-trees.geojson','utf8'));
    expect(buildings.features).toHaveLength(216);
    expect(roads.features).toHaveLength(312);
    expect(buildings.features.every((f:{properties:{quality:string}})=>f.properties.quality==='estimated')).toBe(true);
    expect(trees.features.filter((f:{properties:{quality:string}})=>f.properties.quality==='generated')).toHaveLength(372);
    expect(buildings.metadata.source).toContain('OpenGeoWorld 1.0.1');
  });
  it('separates mixed layers, clips roads, and retains estimated height provenance', async () => {
    const raw=readFileSync('public/data/shibata-opengeoworld-original.geojson');
    const datasets=await loadFileBundle(new File([raw],'shibata-opengeoworld.geojson',{type:'application/geo+json'}));
    const buildings=datasets.find(d=>d.kind==='geojson'&&d.source.layer==='buildings');
    const roads=datasets.find(d=>d.kind==='geojson'&&d.source.layer==='roads');
    expect(buildings?.kind).toBe('geojson');
    expect(roads?.kind).toBe('geojson');
    if (buildings?.kind!=='geojson'||roads?.kind!=='geojson') return;
    expect(buildings.features.length).toBeGreaterThan(200);
    expect(buildings.features.every(f=>f.properties?.quality==='estimated')).toBe(true);
    expect(roads.features.length).toBeLessThan(500);
    expect(lineKilometres(roads.features)).toBeLessThan(50);
    expect(roads.source.source).toContain('OpenGeoWorld');
  });
});

