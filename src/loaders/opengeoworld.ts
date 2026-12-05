import bbox from '@turf/bbox';
import bboxClip from '@turf/bbox-clip';
import type { Feature, FeatureCollection, Geometry, LineString, MultiLineString, Polygon, MultiPolygon } from 'geojson';
import type { Dataset, Layer, Quality } from '../types/dataset';
import { loadFile } from './files';

type ExportFeature = Feature<Geometry, Record<string, unknown>>;
type OpenGeoWorldExport = FeatureCollection<Geometry, Record<string, unknown>> & {
  opengeoworld?: { generator?: string; origin?: {lat?:number;lon?:number}; radius_m?:number; attribution?:string[]; provenance?:string[] };
};
const layerMap:Record<string,Layer>={building:'buildings',road:'roads',railway:'railways',tree:'trees',vegetation:'trees',water:'water'};
const validQuality=(value:unknown):Quality=>value==='measured'||value==='mapped'||value==='estimated'||value==='generated'?value:'unknown';

export async function loadFileBundle(file:File):Promise<Dataset[]> {
  if (!/\.geojson$|\.json$/i.test(file.name)) return [await loadFile(file)];
  let value:unknown;
  try { value=JSON.parse(await file.text()); } catch { return [await loadFile(file)]; }
  const collection=value as OpenGeoWorldExport;
  if (collection?.type!=='FeatureCollection'||!collection.opengeoworld?.generator?.startsWith('OpenGeoWorld ')) return [await loadFile(file)];
  const area=collection.features.find(feature=>feature.properties?.layer==='area');
  if (!area?.geometry) throw new Error('OpenGeoWorld出力の対象範囲がありません。');
  const extent=bbox(area) as [number,number,number,number];
  const groups=new Map<Layer,ExportFeature[]>();
  for (const feature of collection.features as ExportFeature[]) {
    const layer=layerMap[String(feature.properties?.layer??'')];
    if (!layer||!feature.geometry) continue;
    let geometry:Geometry=feature.geometry;
    if (geometry.type==='Point') {
      const [x,y]=geometry.coordinates;if(x<extent[0]||x>extent[2]||y<extent[1]||y>extent[3])continue;
    } else if (geometry.type==='MultiPoint') {
      const coordinates=geometry.coordinates.filter(([x,y])=>x>=extent[0]&&x<=extent[2]&&y>=extent[1]&&y<=extent[3]);
      if (!coordinates.length) continue; geometry={...geometry,coordinates};
    } else if (geometry.type==='LineString'||geometry.type==='MultiLineString'||geometry.type==='Polygon'||geometry.type==='MultiPolygon') {
      const clipped=bboxClip(feature as Feature<LineString|MultiLineString|Polygon|MultiPolygon>,extent);
      geometry=clipped.geometry;
      if (geometry.type==='LineString'&&geometry.coordinates.length<2||geometry.type==='MultiLineString'&&!geometry.coordinates.some(line=>line.length>=2)||geometry.type==='Polygon'&&!geometry.coordinates[0]?.length||geometry.type==='MultiPolygon'&&!geometry.coordinates[0]?.length) continue;
    } else continue;
    const props=feature.properties??{};
    const quality=layer==='buildings'?validQuality(props.height_from):layer==='trees'?validQuality(props.position_from??props.outline_from):validQuality(props.outline_from??'mapped');
    const properties={...props,quality,...(layer==='buildings'?{height:props.total_height_m??props.height_m}:{})};
    groups.set(layer,[...(groups.get(layer)??[]),{...feature,geometry,properties}]);
  }
  const results:Dataset[]=[];
  for (const [layer,features] of groups) {
    if (!features.length) continue;
    const info=collection.opengeoworld;
    const meta={layer,source:`${info.generator} export / ${String(features[0].properties?.source??'source in feature properties')}`,sourceUrl:'https://urbangeoanalytics.com/opengeoworld/',license:'OpenGeoWorld MIT; underlying data licenses in attribution',quality:features.every(f=>f.properties?.quality===features[0].properties?.quality)?features[0].properties?.quality:'unknown',crs:'EPSG:4326',coverage:`Origin ${info.origin?.lat}, ${info.origin?.lon}; radius ${info.radius_m} m`,height:layer==='buildings'?'total_height_m; see height_from per feature':undefined,heightUnit:layer==='buildings'?'m':undefined,attribution:info.attribution,provenance:info.provenance};
    const name=`${file.name.replace(/\.(geojson|json)$/i,'')}-${layer}.geojson`;
    results.push(await loadFile(new File([JSON.stringify({type:'FeatureCollection',metadata:meta,opengeoworld:info,features})],name,{type:'application/geo+json'})));
  }
  if (!results.length) throw new Error('OpenGeoWorld出力に描画可能な地物がありません。');
  return results;
}

