"""Extrae datos del Excel de Logística; la salida contiene datos privados.

Uso: python preparar_importacion.py archivo.xlsx /ruta/privada/datos.json
No ejecuta macros, fórmulas ni instrucciones del libro.
"""
import datetime as dt
import hashlib
import json
import re
from pathlib import Path
import sys
import openpyxl

def extraer(path):
    path = Path(path)
    book = openpyxl.load_workbook(path, data_only=False)
    def valor(v):
        if isinstance(v, (dt.datetime, dt.date)):
            return v.isoformat()
        return v
    def texto(v):
        return '' if v is None else str(v)
    def fecha(v):
        if isinstance(v, dt.datetime): return v.date().isoformat()
        if isinstance(v, dt.date): return v.isoformat()
        s = texto(v)
        m = re.fullmatch(r'(\d{1,2})/(0?\d{1,2})/(\d{4})', s.strip())
        return dt.date(int(m[3]), int(m[2]), int(m[1])).isoformat() if m else s
    data = {'formato': 'RIM_LOGISTICA_V1', 'origen': {'nombre': path.name, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}, 'pedidos': [], 'proveedores': [], 'facturas': [], 'catalogos': [], 'archivo': []}
    for row in book['Pedidos en Transito'].iter_rows(min_row=6):
        f = [c.value for c in row]
        if not f[1]:
            continue
        pedido = dict(fila=row[0].row, estatus=texto(f[0]), oc=texto(f[1]), proveedor=texto(f[2]), marca=texto(f[3]), emision=fecha(f[4]), eta=fecha(f[5]), observaciones=texto(f[8]))
        for campo in ['emision', 'eta']:
            if pedido[campo] and not re.fullmatch(r'\d{4}-\d{2}-\d{2}', pedido[campo]):
                pedido[campo + '_original'] = pedido[campo]
                pedido[campo] = ''
        data['pedidos'].append(pedido)
    for row in book['Proveedores'].iter_rows(min_row=6):
        f = [c.value for c in row]
        if f[0]:
            data['proveedores'].append(dict(fila=row[0].row, **dict(zip(['nombre','rif','contacto','telefono','email','condicion_pago','observaciones'], map(texto, f[:7])))))
    for row in book['Cuentas por Pagar'].iter_rows(min_row=6):
        f = [c.value for c in row]
        if not f[0] or not f[1]:
            continue
        data['facturas'].append(dict(fila=row[0].row, proveedor=texto(f[0]), factura=texto(f[1]), fecha=fecha(f[2]), vencimiento=fecha(f[3]), monto=f[4] or 0, abonado=f[5] or 0, fecha_pago=fecha(f[9]), observaciones=texto(f[10])))
    cat = book['Catálogos']
    for col, tipo in [(1,'estatus'),(2,'marca'),(3,'condicion_pago')]:
        for row in range(5, cat.max_row + 1):
            v = cat.cell(row,col).value
            if v is not None:
                data['catalogos'].append(dict(fila=row, columna=col, tipo=tipo, valor=texto(v)))
    for sheet in book:
        for row in sheet:
            for cell in row:
                if cell.value is not None:
                    data['archivo'].append(dict(hoja=sheet.title, celda=cell.coordinate, valor=valor(cell.value), formula=cell.data_type=='f'))
    return data

if __name__ == '__main__':
    data = extraer(sys.argv[1])
    salida = Path(sys.argv[2])
    salida.parent.mkdir(parents=True, exist_ok=True)
    salida.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({k: len(data[k]) for k in ['pedidos','proveedores','facturas','catalogos','archivo']}))
