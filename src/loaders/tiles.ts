import type { TilesDataset } from '../types/dataset';

export function validateTileset(value: unknown): void {
  if (!value || typeof value !== 'object') throw new Error('tileset.jsonがJSONオブジェクトではありません。');
  const root = value as { asset?: { version?: unknown }; root?: unknown };
  if (!root.asset || typeof root.asset.version !== 'string' || !root.root || typeof root.root !== 'object') {
    throw new Error('3D Tilesのasset.versionとrootが必要です。');
  }
}

export async function loadTilesUrl(raw: string): Promise<TilesDataset> {
  const url = new URL(raw);
  if (!['http:', 'https:'].includes(url.protocol) || !url.pathname.toLowerCase().endsWith('.json')) {
    throw new Error('http(s)のtileset.json URLを入力してください。');
  }
  const response = await fetch(url.href);
  if (!response.ok) throw new Error(`tileset.jsonを取得できません（HTTP ${response.status}）。`);
  validateTileset(await response.json());
  return { kind: 'tiles', url: url.href, source: { name: url.pathname.split('/').pop() || 'tileset.json', format: '3D Tiles', layer: 'unknown', source: url.origin, sourceUrl: url.href, loadedAt: new Date().toISOString(), fields: [], quality: 'unknown' } };
}

export async function loadTilesFolder(files: FileList | File[]): Promise<TilesDataset> {
  const list = Array.from(files);
  const root = list.find(file => file.name.toLowerCase() === 'tileset.json');
  if (!root) throw new Error('フォルダ内にtileset.jsonがありません。');
  let value: unknown;
  try { value = JSON.parse(await root.text()); } catch { throw new Error('tileset.jsonを解析できません。'); }
  validateTileset(value);
  const rootPath = root.webkitRelativePath || root.name;
  const prefix = rootPath.slice(0, rootPath.length - root.name.length);
  const entries = list.map(file => ({ path: (file.webkitRelativePath || file.name).replace(prefix, ''), file }));
  return { kind: 'tiles', url: 'https://local.tiles.invalid/tileset.json', files: entries, source: { name: `${prefix || '選択フォルダ'}tileset.json`, format: '3D Tiles', layer: 'unknown', source: 'ローカルフォルダ', loadedAt: new Date().toISOString(), fields: [], quality: 'unknown' } };
}
