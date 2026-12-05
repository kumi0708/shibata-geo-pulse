"""Download a bounded OSM extract and convert mapped layers to GeoJSON."""
import json,urllib.request,xml.etree.ElementTree as ET
from pathlib import Path
from shapely.geometry import LineString,Polygon,Point,box,mapping
BBOX=(139.315,37.938,139.341,37.956)
URL=f'https://api.openstreetmap.org/api/0.6/map?bbox={BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]}'
root=ET.fromstring(urllib.request.urlopen(URL,timeout=60).read())
nodes={n.get('id'):[float(n.get('lon')),float(n.get('lat'))] for n in root.findall('node')}
outputs={key:[] for key in ['roads','railways','trees','water']}
clip_box=box(*BBOX)
def add(layer,id,geometry,properties):
 shape=(LineString(geometry['coordinates']) if geometry['type']=='LineString' else Polygon(geometry['coordinates'][0]) if geometry['type']=='Polygon' else Point(geometry['coordinates']) if geometry['type']=='Point' else None)
 if shape is None:return
 clipped=shape.intersection(clip_box)
 if clipped.is_empty or clipped.geom_type not in ['Point','LineString','MultiLineString','Polygon','MultiPolygon']:return
 outputs[layer].append({'type':'Feature','id':id,'geometry':mapping(clipped),'properties':{'quality':'mapped',**properties}})
for node in root.findall('node'):
 tags={t.get('k'):t.get('v') for t in node.findall('tag')}
 if tags.get('natural')=='tree' and clip_box.covers(__import__('shapely').geometry.Point(nodes[node.get('id')])):add('trees',node.get('id'),{'type':'Point','coordinates':nodes[node.get('id')]},{'feature_type':'tree',**{k:v for k,v in tags.items() if k in ['species','name','genus']}})
for way in root.findall('way'):
 tags={t.get('k'):t.get('v') for t in way.findall('tag')}
 coords=[nodes.get(n.get('ref')) for n in way.findall('nd')]
 if len(coords)<2 or any(c is None for c in coords):continue
 props={k:v for k,v in tags.items() if k in ['name','highway','railway','waterway','natural','landuse','leisure']}
 closed=len(coords)>=4 and coords[0]==coords[-1]
 if 'highway' in tags:add('roads',way.get('id'),{'type':'LineString','coordinates':coords},props)
 if 'railway' in tags:add('railways',way.get('id'),{'type':'LineString','coordinates':coords},props)
 if 'waterway' in tags:add('water',way.get('id'),{'type':'LineString','coordinates':coords},props)
 elif closed and (tags.get('natural')=='water' or tags.get('landuse')=='reservoir'):
  add('water',way.get('id'),{'type':'Polygon','coordinates':[coords]},props)
 if closed and (tags.get('leisure')=='park' or tags.get('landuse') in ['forest','grass','meadow','recreation_ground','village_green'] or tags.get('natural') in ['wood','grassland','scrub']):
  add('trees',way.get('id'),{'type':'Polygon','coordinates':[coords]},props)
for layer,features in outputs.items():
 metadata={'layer':layer,'source':'© OpenStreetMap contributors / OSM API 0.6','sourceUrl':URL,'license':'Open Database License (ODbL) 1.0','quality':'mapped','crs':'EPSG:4326','coverage':'新発田市中心部の一部。取得bbox: 139.315–139.341E、37.938–37.956N。地図登録済みの地物で、網羅性は保証されません。'}
 path=Path(f'public/data/shibata-osm-{layer}.geojson')
 path.write_text(json.dumps({'type':'FeatureCollection','metadata':metadata,'features':features},ensure_ascii=False,separators=(',',':')))
 print(layer,len(features),path.stat().st_size)
