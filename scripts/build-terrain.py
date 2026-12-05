"""Sample GSI DEM5A elevation tiles around Shibata city hall."""
import json,math,urllib.request
from pathlib import Path
BBOX=(139.322,37.943,139.335,37.951)
WIDTH,HEIGHT=128,96
ZOOM=15
cache={}
def get_tile(x,y):
 key=(x,y)
 if key not in cache:
  url=f'https://cyberjapandata.gsi.go.jp/xyz/dem5a/{ZOOM}/{x}/{y}.txt'
  rows=urllib.request.urlopen(url,timeout=30).read().decode().strip().splitlines()
  cache[key]=[[None if v=='e' else float(v) for v in row.split(',')] for row in rows]
 return cache[key]
def sample(lon,lat):
 n=2**ZOOM;xt=(lon+180)/360*n;yt=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
 x,y=int(xt),int(yt);px=min(255,int((xt-x)*256));py=min(255,int((yt-y)*256))
 return get_tile(x,y)[py][px]
values=[]
for row in range(HEIGHT):
 lat=BBOX[3]-(BBOX[3]-BBOX[1])*row/(HEIGHT-1)
 for col in range(WIDTH):
  lon=BBOX[0]+(BBOX[2]-BBOX[0])*col/(WIDTH-1)
  values.append(sample(lon,lat))
valid=[x for x in values if x is not None]
step_x=(BBOX[2]-BBOX[0])*111320*math.cos(math.radians((BBOX[1]+BBOX[3])/2))/(WIDTH-1)
step_z=(BBOX[3]-BBOX[1])*111320/(HEIGHT-1)
slopes=[]
for row in range(1,HEIGHT-1):
 for col in range(1,WIDTH-1):
  n=row*WIDTH+col;neighbors=[values[n-1],values[n+1],values[n-WIDTH],values[n+WIDTH]]
  if any(v is None for v in neighbors):continue
  dx=(neighbors[1]-neighbors[0])/(2*step_x);dz=(neighbors[3]-neighbors[2])/(2*step_z)
  slopes.append(math.degrees(math.atan(math.hypot(dx,dz))))
metadata={'name':'GSI DEM5A 標高タイル','source':'国土地理院 標高タイル（基盤地図情報数値標高モデル DEM5A）','sourceUrl':'https://maps.gsi.go.jp/development/ichiran.html','specUrl':'https://maps.gsi.go.jp/development/demtile.html','license':'国土地理院コンテンツ利用規約','crs':'WGS84経緯度 / Web Mercatorタイル','quality':'measured','coverage':'139.322–139.335E、37.943–37.951N。標高タイルを約9m間隔で抽出。','verticalUnit':'m','sampledAt':'2026-12-04'}
output={'width':WIDTH,'height':HEIGHT,'bounds':BBOX,'elevation':values,'statistics':{'count':len(valid),'missing':len(values)-len(valid),'min':min(valid),'max':max(valid),'mean':sum(valid)/len(valid),'slopeCount':len(slopes),'meanSlope':sum(slopes)/len(slopes),'maxSlope':max(slopes)},'metadata':metadata}
Path('public/data/shibata-gsi-terrain.json').write_text(json.dumps(output,ensure_ascii=False,separators=(',',':')))
print(len(valid),len(values)-len(valid),min(valid),max(valid),len(slopes))
