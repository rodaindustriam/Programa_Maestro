import json,math,unicodedata,hashlib,collections,argparse
from shapely.geometry import shape,mapping,Polygon,MultiPolygon
from shapely.ops import unary_union
from shapely import transform as transformar
from shapely import make_valid
from pyproj import Transformer
from pathlib import Path
parser=argparse.ArgumentParser(description='Generar la capa embebida de municipios y ciudades. Dependencias de preparación: shapely y pyproj.')
parser.add_argument('--mapa-base',required=True)
parser.add_argument('--municipios',required=True)
parser.add_argument('--ciudades-ne',required=True)
parser.add_argument('--ciudades-catalogo',required=True)
parser.add_argument('--salida',required=True)
args=parser.parse_args()
states=json.loads(Path(args.mapa_base).read_text().split(' const estados=',1)[1].split(",NS='",1)[0]);nombres={}
def normal(s):return ''.join(c for c in unicodedata.normalize('NFD',s.replace('\xad','')) if unicodedata.category(c)!='Mn').lower().strip()
for st in states:
 if st.get('pais')=='Venezuela':nombres[normal(st['nombre'])]=st['nombre']
nombres['vargas']='La Guaira'
def estado(s):return nombres.get(normal(s).replace('estado bolivariano ','').replace('estado ',''))
def merc(lat):return math.degrees(math.log(math.tan(math.pi/4+math.radians(lat)/2)))
def proj(c):return [round(35+(c[0]+82.2)*34,2),round(55+(merc(13.5)-merc(c[1]))*34,2)]
def clean(s):return (s or '').replace('\xad','').strip()
t=Transformer.from_crs('EPSG:4189','EPSG:4326',always_xy=True)
grupos=collections.defaultdict(list);info={}
for f in json.load(open(args.municipios))['features']:
 p=f['properties'];st=estado(p.get('ent_fdral') or '')
 if not st or not p.get('municipio'):continue
 nombre=clean(p['municipio']).removeprefix('Municipio Autónomo ').removeprefix('Municipio ')
 key=(st,normal(nombre));grupos[key].append(make_valid(transformar(shape(f['geometry']),t.transform,interleaved=False)));info[key]=(nombre,clean(p.get('cap_mun')))
mun=[]
for key,gs in grupos.items():
 g=make_valid(unary_union(gs));simple=g.simplify(.0035,preserve_topology=True)
 polys=list(simple.geoms) if simple.geom_type=='MultiPolygon' else [simple]
 paths=[];pts=[]
 for poly in polys:
  if poly.geom_type!='Polygon':continue
  for ring in [poly.exterior]+list(poly.interiors):
   ps=[proj(c) for c in ring.coords];pts+=ps;paths.append('M'+'L'.join(','.join(map(str,c)) for c in ps)+'Z')
 if not pts:continue
 ref=g.representative_point();label=proj([ref.x,ref.y]);xs=[c[0] for c in pts];ys=[c[1] for c in pts]
 mun.append({'id':hashlib.sha1('|'.join(key).encode()).hexdigest()[:12],'nombre':info[key][0],'estado':key[0],'capital':info[key][1],'path':''.join(paths),'label':label,'box':[min(xs),min(ys),max(xs),max(ys)]})
# Ciudades: conservar las referencias existentes y enriquecer su prioridad con Natural Earth.
cities={}
for c in json.load(open(args.ciudades_catalogo)):
 if c[1] in nombres.values():cities[(c[1],normal(c[0]))]={'ciudad':c[0],'estado':c[1],'coords':[c[2],c[3]],'principal':False,'poblacion':0}
for f in json.load(open(args.ciudades_ne))['features']:
 p=f['properties'];st=estado(p.get('adm1name') or '')
 if p.get('adm0name')!='Venezuela' or not st:continue
 name=clean(p['name']);key=(st,normal(name));viejo=cities.get(key)
 cities[key]={'ciudad':viejo['ciudad'] if viejo else name,'estado':st,'coords':viejo['coords'] if viejo else f['geometry']['coordinates'],'principal':bool(p.get('adm0cap') or p.get('featurecla')=='Admin-1 capital' or p.get('pop_max',0)>=200000),'poblacion':p.get('pop_max',0)}
out={'municipios':mun,'ciudades':sorted(cities.values(),key=lambda c:(not c['principal'],-c['poblacion'],c['ciudad'])),'referencia':'Divisiones municipales de referencia · base 2015; ciudades Natural Earth y catálogo local'}
Path(args.salida).write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
print('Divisiones',len(mun),'Ciudades',len(cities),'Bytes',Path(args.salida).stat().st_size)
print(collections.Counter(m['estado'] for m in mun))
