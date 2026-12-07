import json, math, argparse
from shapely.geometry import shape,mapping
from shapely.ops import unary_union
from shapely import make_valid
from pathlib import Path
parser=argparse.ArgumentParser(description='Simplificar la geometría pública de Natural Earth para el mapa. Requiere shapely; no se ejecuta en Apps Script.')
parser.add_argument('--entrada', required=True, help='GeoJSON ne_10m_admin_1_states_provinces de Natural Earth')
parser.add_argument('--salida', required=True, help='JSON de regiones proyectadas para incrustar en MapaLogisticaVista.html')
args=parser.parse_args()
features=json.loads(Path(args.entrada).read_text())['features']
def merc(lat):return math.degrees(math.log(math.tan(math.pi/4+math.radians(lat)/2)))
def proj(c,pais=None):
 if pais=='China' or c[0]>70:return [round(810+(c[0]-73)*2.45,2),round(65+(merc(54)-merc(c[1]))*2.45,2)]
 return [round(35+(c[0]+82.2)*34,2),round(55+(merc(13.5)-merc(c[1]))*34,2)]
def convertir(nombre,geom,centro,pais):
 g=shape(geom).simplify(.025 if pais!='China' else .15,preserve_topology=True)
 polys=list(g.geoms) if g.geom_type=='MultiPolygon' else [g]
 paths=[];pts=[]
 for poly in polys:
  for ring in [poly.exterior]+list(poly.interiors):
   points=[proj(c,pais) for c in ring.coords];pts+=points
   paths.append('M'+'L'.join(','.join(map(str,p)) for p in points)+'Z')
 xs=[c[0] for c in pts];ys=[c[1] for c in pts]
 return {'nombre':nombre,'pais':pais,'path':''.join(paths),'label':proj(centro,pais),'box':[min(xs),min(ys),max(xs),max(ys)]}
out=[]
for f in features:
 p=f['properties']
 if p.get('admin')=='Venezuela' and p.get('name'):out.append(convertir('La Guaira' if p['name']=='Vargas' else p['name'],f['geometry'],[p['longitude'],p['latitude']],'Venezuela'))
for pais,centro in [('Colombia',[-74,4.5]),('China',[104.2,35.86])]:
 fs=[make_valid(shape(f['geometry'])) for f in features if f['properties'].get('admin')==pais]
 country=unary_union(fs)
 out.append(convertir(pais,mapping(country),centro,pais))
Path(args.salida).write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
print([(x['nombre'],x['box']) for x in out[-2:]])
print('Entidades',len(out),'Bytes',Path(args.salida).stat().st_size)
