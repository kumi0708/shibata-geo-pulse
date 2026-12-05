import { describe, expect, it } from 'vitest';
import { loadTilesFolder, validateTileset } from '../src/loaders/tiles';

describe('3D Tiles loading', () => {
  it('requires a valid tileset root', () => {
    expect(() => validateTileset({ asset: { version: '1.0' }, root: {} })).not.toThrow();
    expect(() => validateTileset({ asset: { version: '1.0' } })).toThrow();
  });
  it('maps files relative to the folder containing tileset.json', async () => {
    const root = new File(['{"asset":{"version":"1.0"},"root":{}}'], 'tileset.json');
    Object.defineProperty(root, 'webkitRelativePath', { value: 'city/tileset.json' });
    const tile = new File(['test'], 'tile.glb');
    Object.defineProperty(tile, 'webkitRelativePath', { value: 'city/sub/tile.glb' });
    const dataset = await loadTilesFolder([root, tile]);
    expect(dataset.files?.map(f => f.path)).toEqual(['tileset.json', 'sub/tile.glb']);
  });
});
