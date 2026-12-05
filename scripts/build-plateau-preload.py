"""Extract a bounded GeoJSON building layer from the official Shibata CityGML ZIP.
Requires pyproj. Run: python3 scripts/build-plateau-preload.py
"""
import io, json, math, urllib.request, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
from pyproj import Transformer

URL='https://assets.cms.plateau.reearth.io/assets/86/07194d-cedc-407a-8d38-629be444c440/15206_shibata-shi_city_2025_citygml_1_op.zip'
BBOX=(139.322,37.943,139.335,37.951)
OUT=Path('public/data/shibata-plateau-2025-buildings.geojson')
NS={'core':'http://www.opengis.net/citygml/2.0','bldg':'http://www.opengis.net/citygml/building/2.0','gml':'http://www.opengis.net/gml'}
GML_ID='{http://www.opengis.net/gml}id'
BLOCK=1048576
class RemoteZip(io.RawIOBase):
 def __init__(self,url):
  self.url=url;self.size=int(urllib.request.urlopen(urllib.request.Request(url,method='HEAD'),timeout=30).headers['Content-Length']);self.pos=0;self.cache={}
 def readable(self):return True
 def seekable(self):return True
 def tell(self):return self.pos
 def seek(self,n,whence=0):self.pos=n if whence==0 else self.pos+n if whence==1 else self.size+n;return self.pos
 def read(self,n=-1):
  if n<0:n=self.size-self.pos
  result=bytearray()
  while n>0 and self.pos<self.size:
   block=self.pos//BLOCK
   if block not in self.cache:
    start=block*BLOCK;end=min(start+BLOCK-1,self.size-1)
    self.cache[block]=urllib.request.urlopen(urllib.request.Request(self.url,headers={'Range':f'bytes={start}-{end}'}),timeout=60).read()
   offset=self.pos%BLOCK;take=min(n,len(self.cache[block])-offset)
   result.extend(self.cache[block][offset:offset+take]);self.pos+=take;n-=take
  return bytes(result)
transform=Transformer.from_crs('EPSG:6697','EPSG:4326',always_xy=True)
def parse_coords(text):
 nums=[float(x) for x in text.split()]
 if len(nums)%3:return None
 result=[]
 for i in range(0,len(nums),3):
  lon,lat=transform.transform(nums[i+1],nums[i]);result.append([round(lon,8),round(lat,8)])
 return result if len(result)>=4 else None
def area(ring):
 lat=sum(p[1] for p in ring)/len(ring);pts=[(p[0]*111320*math.cos(math.radians(lat)),p[1]*111320) for p in ring]
 return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(pts,pts[1:]))/2)
def feature(building):
 height_el=building.find('bldg:measuredHeight',NS)
 height=None
 if height_el is not None and height_el.text:
  try:
   value=float(height_el.text)
   if math.isfinite(value) and value>0 and height_el.get('uom')=='m':height=round(value,3)
  except ValueError:pass
 surface=building.find('bldg:lod0RoofEdge',NS)
 if surface is None:surface=building.find('bldg:lod0FootPrint',NS)
 if surface is None:return None
 rings=[]
 for polygon in surface.findall('.//gml:Polygon',NS):
  pos=polygon.find('./gml:exterior/gml:LinearRing/gml:posList',NS)
  if pos is None or not pos.text:continue
  ring=parse_coords(pos.text)
  if ring is None:continue
  lon=sum(p[0] for p in ring)/len(ring);lat=sum(p[1] for p in ring)/len(ring)
  if not(BBOX[0]<=lon<=BBOX[2] and BBOX[1]<=lat<=BBOX[3]):continue
  holes=[]
  for hole in polygon.findall('./gml:interior/gml:LinearRing/gml:posList',NS):
   h=parse_coords(hole.text or '')
   if h:holes.append(h)
  rings.append([ring,*holes])
 if not rings:return None
 props={'quality':'measured' if height is not None else 'mapped','footprint_area_m2':round(sum(area(p[0]) for p in rings),2)}
 if height is not None:props['height']=height
 for tag,key in [('gml:name','name'),('bldg:usage','usage_code'),('bldg:storeysAboveGround','storeys_above_ground')]:
  el=building.find(tag,NS)
  if el is not None and el.text:props[key]=el.text
 return {'type':'Feature','id':building.get(GML_ID),'geometry':{'type':'Polygon','coordinates':rings[0]} if len(rings)==1 else {'type':'MultiPolygon','coordinates':rings},'properties':props}
def main():
 source=RemoteZip(URL);z=zipfile.ZipFile(source)
 files=[x for x in z.infolist() if x.filename.startswith('udx/bldg/') and x.filename.endswith('.gml')]
 features=[]
 for n,info in enumerate(files,1):
  with z.open(info) as stream:
   for _,elem in ET.iterparse(stream,events=('end',)):
    if elem.tag=='{http://www.opengis.net/citygml/2.0}cityObjectMember':
     building=elem.find('bldg:Building',NS)
     if building is not None:
      f=feature(building)
      if f:features.append(f)
     elem.clear()
  if n%10==0:print(n,'/',len(files),'files;',len(features),'features',flush=True)
 metadata={'layer':'buildings','source':'国土交通省 Project PLATEAU 2025年度 新発田市3D都市モデル（CityGML）を加工して作成','sourceUrl':URL,'license':'公共データ利用規約 第1.0版（PLATEAU Site Policy）','quality':'measured','crs':'EPSG:4326（EPSG:6697から変換）','coverage':'市中心部の一部。建物中心座標による範囲抽出：139.322–139.335E、37.943–37.951N。','height':'bldg:measuredHeight uom=m。航空写真測量DSM由来。欠損は補完しない。','heightUnit':'m','derived':'footprint_area_m2は輪郭から局所平面近似で算出'}
 OUT.parent.mkdir(parents=True,exist_ok=True)
 OUT.write_text(json.dumps({'type':'FeatureCollection','metadata':metadata,'features':features},ensure_ascii=False,separators=(',',':')))
 print('DONE',len(features),'buildings',sum('height' in f['properties'] for f in features),'heights',OUT,OUT.stat().st_size,flush=True)
if __name__=='__main__':main()
