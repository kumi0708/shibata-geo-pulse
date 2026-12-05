import area from '@turf/area';
import length from '@turf/length';
import type { Feature, LineString, MultiLineString, Polygon, MultiPolygon } from 'geojson';
import type { GeoDataset, GeoFeature } from '../types/dataset';
export function lineKilometres(features:GeoFeature[]){return features.reduce((sum,f)=>f.geometry?.type==='LineString'||f.geometry?.type==='MultiLineString'?sum+length(f as Feature<LineString|MultiLineString>,{units:'kilometers'}):sum,0)}
export function polygonSquareKilometres(features:GeoFeature[]){return features.reduce((sum,f)=>f.geometry?.type==='Polygon'||f.geometry?.type==='MultiPolygon'?sum+area(f as Feature<Polygon|MultiPolygon>)/1e6:sum,0)}
export function bboxSquareKilometres(bounds:[number,number,number,number]){const [w,s,e,n]=bounds;return area({type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[[[w,s],[e,s],[e,n],[w,n],[w,s]]]}})/1e6}
export function densityLayer(dataset:GeoDataset,cellMeters:number){const [west,south,east,north]=dataset.bounds;const cellAreaKm2=cellMeters*cellMeters/1e6;const originLat=(south+north)/2;const counts=new Map<string,number>();const centers=dataset.features.map(f=>{const g=f.geometry;if(g?.type!=='Polygon'&&g?.type!=='MultiPolygon')return null;const ring=g.type==='Polygon'?g.coordinates[0]:g.coordinates[0][0];const longitude=ring.reduce((s,p)=>s+p[0],0)/ring.length;const latitude=ring.reduce((s,p)=>s+p[1],0)/ring.length;const x=(longitude-west)*111320*Math.cos(originLat*Math.PI/180),z=(latitude-south)*111320;const key=`${Math.floor(x/cellMeters)}:${Math.floor(z/cellMeters)}`;counts.set(key,(counts.get(key)??0)+1);return{longitude,latitude,key}});const features=dataset.features.flatMap((f,i)=>{const c=centers[i];if(!c)return[];return[{...f,geometry:{type:'Point' as const,coordinates:[c.longitude,c.latitude]},properties:{...f.properties,density_per_km2:(counts.get(c.key)??0)/cellAreaKm2}}]});const densities=[...counts.values()].map(c=>c/cellAreaKm2);const layer:GeoDataset={...dataset,features,source:{...dataset.source,name:`${dataset.source.name} / 密度`},numericFields:[{key:'density_per_km2',count:features.length,missing:0,min:Math.min(...densities),max:Math.max(...densities),mean:densities.reduce((a,b)=>a+b,0)/densities.length,median:[...densities].sort((a,b)=>a-b)[Math.floor(densities.length/2)]}]};return {layer,gridCount:counts.size,cellAreaKm2,densityMax:Math.max(...densities),densityMean:densities.reduce((a,b)=>a+b,0)/densities.length,areaKm2:counts.size*cellAreaKm2,footprintAreaKm2:polygonSquareKilometres(dataset.features),footprintRate:polygonSquareKilometres(dataset.features)/(counts.size*cellAreaKm2),buildingCount:features.length,extentKm2:bboxSquareKilometres([west,south,east,north])}}

export function roadLengthsByType(features: GeoFeature[]): { type: string; count: number; kilometres: number }[] {
  const groups = new Map<string, { count: number; kilometres: number }>();
  for (const feature of features) {
    const type = String(feature.properties?.highway ?? feature.properties?.kind ?? 'unknown');
    const current = groups.get(type) ?? { count: 0, kilometres: 0 };
    current.count += 1;
    current.kilometres += lineKilometres([feature]);
    groups.set(type, current);
  }
  return [...groups].map(([type, value]) => ({ type, ...value })).sort((a, b) => b.kilometres - a.kilometres);
}

export function roadJunctions(features: GeoFeature[]): GeoFeature[] {
  const nodes = new Map<string, { coordinate: number[]; neighbours: Set<string> }>();
  const key = (p: number[]) => `${p[0].toFixed(7)},${p[1].toFixed(7)}`;
  for (const feature of features) {
    const geometry = feature.geometry;
    if (geometry?.type !== 'LineString' && geometry?.type !== 'MultiLineString') continue;
    const lines = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates;
    for (const line of lines) for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], ka = key(a), kb = key(b);
      if (ka === kb) continue;
      if (!nodes.has(ka)) nodes.set(ka, { coordinate: a, neighbours: new Set() });
      if (!nodes.has(kb)) nodes.set(kb, { coordinate: b, neighbours: new Set() });
      nodes.get(ka)!.neighbours.add(kb);
      nodes.get(kb)!.neighbours.add(ka);
    }
  }
  return [...nodes.entries()].filter(([, value]) => value.neighbours.size >= 3).map(([id, value]) => ({
    type: 'Feature', id, geometry: { type: 'Point', coordinates: value.coordinate },
    properties: { quality: 'mapped', degree: value.neighbours.size, derived: '共有座標で接続する道路枝の数' },
  }));
}
