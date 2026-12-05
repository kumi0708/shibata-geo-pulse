import type { Feature, FeatureCollection, Geometry, GeoJsonProperties } from 'geojson';
import type { Group } from 'three';
export type Layer = 'buildings' | 'terrain' | 'roads' | 'railways' | 'trees' | 'water' | 'unknown';
export type Quality = 'measured' | 'mapped' | 'estimated' | 'generated' | 'unknown';
export type GeoFeature = Feature<Geometry, GeoJsonProperties>;
export interface NumericField { key: string; count: number; missing: number; min: number; max: number; mean: number; median: number; }
export interface SourceInfo { name: string; format: 'GeoJSON' | 'GLB' | '3D Tiles'; layer: Layer; source?: string; sourceUrl?: string; license?: string; crs?: string; coverage?: string; heightDefinition?: string; heightUnit?: string; derived?: string; attribution?: string[]; provenance?: string[]; loadedAt: string; fields: string[]; quality: Quality; }
export interface GeoDataset { kind: 'geojson'; collection: FeatureCollection; features: GeoFeature[]; source: SourceInfo; numericFields: NumericField[]; bounds: [number, number, number, number]; }
export interface ModelDataset { kind: 'glb'; group: Group; source: SourceInfo; }
export interface TilesDataset { kind: 'tiles'; url: string; files?: { path: string; file: File }[]; source: SourceInfo; }
export type Dataset = GeoDataset | ModelDataset | TilesDataset;
