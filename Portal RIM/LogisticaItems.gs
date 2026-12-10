// INICIO DEL ARCHIVO LOGISTICA ITEMS - COMPLETO
// Ítems vinculados al catálogo real Productos. No duplica el catálogo ni modifica existencias.
function logProductoClave_(item, marca) {
  return 'CAT-' + logHash_(JSON.stringify([String(item).trim(), String(marca || '')]));
}
function logIndiceProductos_(libro, forzar) {
  var id =
      PropertiesService.getScriptProperties().getProperty('LOGISTICA_SPREADSHEET_ID') ||
      LOG_LIBRO_PREDETERMINADO_,
    clave = 'log:productos:local-v3:' + id + ':' + Math.floor(Date.now() / 300000),
    indice = !forzar && logCache_(clave);
  if (indice) return indice;
  var h = libro.getSheetByName('Productos');
  if (!h) return { disponible: false, productos: [] };
  var mapa = Object.create(null);
  logFilas_(h, 10).forEach(function (f, i) {
    var item = String(f[0] || '').trim();
    if (!item) return;
    var marca = String(f[1] || ''),
      key = JSON.stringify([item, marca]);
    if (mapa[key]) {
      mapa[key].ambiguo = true;
      return;
    }
    var n = function (v) {
      if (typeof v === 'number') return isFinite(v) ? v : 0;
      var m = String(v || '').match(/[-+]?[0-9]+([.,][0-9]+)?/);
      return m ? Number(m[0].replace(',', '.')) : 0;
    };
    mapa[key] = {
      fila: i + 2,
      item: item,
      marca: marca,
      referencias: String(f[5] || ''),
      descripcion: String(f[6] || ''),
      stock: { maracay: n(f[7]), el_tigre: n(f[8]), barquisimeto: n(f[9]) },
    };
  });
  indice = {
    disponible: true,
    productos: Object.keys(mapa).map(function (k) {
      return mapa[k];
    }),
  };
  logCache_(clave, indice, 300);
  return indice;
}
function logCantidad_(v) {
  if (
    v == null ||
    v === '' ||
    !isFinite(Number(v)) ||
    Number(v) <= 0 ||
    Number(v) > 10000000
  )
    throw new Error(
      'LOG_CANTIDAD: Introduce una cantidad positiva de hasta tres decimales.',
    );
  var n = Math.round(Number(v) * 1000) / 1000;
  if (n <= 0) throw new Error('LOG_CANTIDAD: La cantidad es demasiado pequeña.');
  return n;
}
function logCostoUnitario_(v) {
  if (
    v == null ||
    v === '' ||
    !isFinite(Number(v)) ||
    Number(v) < 0 ||
    Number(v) > 100000000
  )
    throw new Error(
      'LOG_COSTO: Introduce un costo unitario válido, de hasta cuatro decimales.',
    );
  return Math.round(Number(v) * 10000) / 10000;
}
function logSubtotalCentavos_(cantidad, costo) {
  var n = Math.round(cantidad * 1000) * Math.round(costo * 10000);
  if (!Number.isSafeInteger(n))
    throw new Error(
      'LOG_IMPORTE: La combinación de cantidad y costo supera el rango de cálculo seguro.',
    );
  return Math.floor((n + 50000) / 100000);
}
function logValidarContenido_(d) {
  var pedido = logTexto_(d.pedido_id, 120, true),
    moneda = String(d.moneda || '').toUpperCase();
  if (['USD', 'EUR', 'CNY', 'VES'].indexOf(moneda) < 0)
    throw new Error('LOG_MONEDA: Selecciona la moneda del pedido.');
  if (!Array.isArray(d.items) || !d.items.length || d.items.length > 300)
    throw new Error('LOG_ITEMS: Registra entre 1 y 300 productos por pedido.');
  if (d.envio == null || d.envio === '')
    throw new Error(
      'LOG_ENVIO: Registra el costo del envío, o cero si ya está incluido.',
    );
  var envio = logMonto_(d.envio),
    indice = logIndiceProductos_(logLibro_(), true);
  if (!indice.disponible)
    throw new Error('LOG_CATALOGO: No se encontró Productos, el catálogo de Ventas.');
  var porClave = Object.create(null),
    vistos = {},
    centavos = 0;
  indice.productos.forEach(function (p) {
    porClave[JSON.stringify([p.item, p.marca])] = p;
  });
  var items = d.items.map(function (i) {
    var p =
      i.item !== undefined
        ? porClave[JSON.stringify([String(i.item).trim(), String(i.marca || '')])]
        : null;
    if (!p && i.item === undefined) {
      try {
        var previo = JSON.parse(
          CacheService.getScriptCache().get('log:producto-id:' + i.producto_id) || 'null',
        );
        if (previo) p = porClave[JSON.stringify([previo.item, previo.marca])];
      } catch (e) {}
      if (!p)
        p = indice.productos.find(function (x) {
          return logProductoClave_(x.item, x.marca) === i.producto_id;
        });
    }
    if (p) {
      p = Object.assign({}, p, { producto_id: logProductoClave_(p.item, p.marca) });
      if (p.producto_id !== i.producto_id) p = null;
    }
    if (!p || p.ambiguo)
      throw new Error(
        'LOG_PRODUCTO: Selecciona un producto único del catálogo actual de Ventas.',
      );
    if (vistos[p.producto_id])
      throw new Error(
        'LOG_ITEMS_DUPLICADOS: El producto ya está en esta orden. Modifica su cantidad.',
      );
    vistos[p.producto_id] = true;
    var cantidad = logCantidad_(i.cantidad),
      costo = logCostoUnitario_(i.costo_unitario),
      subtotal = logSubtotalCentavos_(cantidad, costo);
    centavos += subtotal;
    return {
      producto_id: p.producto_id,
      item: p.item,
      marca: p.marca,
      cantidad: cantidad,
      costo_unitario: costo,
      subtotal: subtotal / 100,
    };
  });
  if (centavos + Math.round(envio * 100) > 1000000000000)
    throw new Error('LOG_IMPORTE: El total supera el importe permitido.');
  return {
    pedido_id: pedido,
    moneda: moneda,
    envio: envio,
    items: items,
    monto_items: centavos / 100,
    monto_total: (centavos + Math.round(envio * 100)) / 100,
    unidades:
      Math.round(
        items.reduce(function (n, i) {
          return n + i.cantidad;
        }, 0) * 1000,
      ) / 1000,
    referencias: items.length,
  };
}
function logAplicarCostosContenido_(h, registro, operacion, secuencia, ids) {
  var filas = logFilas_(h.costos, 6),
    posiciones = Object.create(null),
    cambio = false;
  filas.forEach(function (f, i) {
    if (f[0]) posiciones[String(f[0])] = i;
  });
  registro.items
    .filter(function (i) {
      return !ids || ids.indexOf(i.producto_id) >= 0;
    })
    .forEach(function (i) {
      var id = i.producto_id,
        pos = posiciones[id],
        previo = pos !== undefined ? logEntidad_(filas[pos]) : null;
      if (
        previo &&
        (previo.ultima_operacion === operacion || Number(previo.secuencia) >= secuencia)
      )
        return;
      var r = {
        producto_id: id,
        item: i.item,
        marca: i.marca,
        costo: i.costo_unitario,
        moneda: registro.moneda,
        pedido_id: registro.pedido_id,
        fecha: registro.actualizado,
        secuencia: secuencia,
        id: id,
        version: previo ? previo.version + 1 : 1,
        actualizado: registro.actualizado,
        ultima_operacion: operacion,
        origen: 'PEDIDO_INTERNACIONAL',
      };
      if (pos === undefined) {
        pos = filas.length;
        posiciones[id] = pos;
      }
      filas[pos] = logFila_(r);
      cambio = true;
    });
  if (cambio) h.costos.getRange(2, 1, filas.length, 6).setValues(filas);
}
function logContenidoPublico_(r, p, detallado) {
  if (!r) return null;
  var x = {
    id: r.id,
    pedido_id: r.pedido_id,
    version: r.version,
    actualizado: r.actualizado,
    referencias: r.referencias,
    unidades: r.unidades,
  };
  if (p.costos)
    Object.assign(x, {
      moneda: r.moneda,
      envio: r.envio,
      monto_items: r.monto_items,
      monto_total: r.monto_total,
    });
  if (detallado)
    x.items = r.items.map(function (i) {
      var a = {
        producto_id: i.producto_id,
        item: i.item,
        marca: i.marca,
        cantidad: i.cantidad,
      };
      if (p.costos)
        Object.assign(a, { costo_unitario: i.costo_unitario, subtotal: i.subtotal });
      return a;
    });
  return x;
}
function logItemsEnCamino_(pedidos, nacionales, contenidos, libro, costos, p) {
  var activos = {},
    grupos = Object.create(null),
    indice = logIndiceProductos_(libro),
    porId = {},
    porNombre = Object.create(null),
    referencias = {};
  indice.productos.forEach(function (i) {
    porId[JSON.stringify([i.item, i.marca])] = i;
    (porNombre[i.item] || (porNombre[i.item] = [])).push(i);
  });
  costos.forEach(function (c) {
    referencias[c.producto_id] = c;
  });
  pedidos.forEach(function (o) {
    if (o.en_transito) activos[o.id] = o;
  });
  function sumar(i, m) {
    var key = i.producto_id || 'SIN-' + logHash_(JSON.stringify([i.item, i.marca]));
    if (!grupos[key]) {
      var ref = referencias[key];
      grupos[key] = {
        producto_id: i.producto_id || '',
        clave: key,
        item: i.item,
        marca: i.marca || '',
        sin_vincular: !i.producto_id,
        movimientos: [],
      };
      if (p.costos && ref)
        grupos[key].costo_referencia = {
          costo: ref.costo,
          moneda: ref.moneda,
          fecha: ref.fecha,
        };
    }
    grupos[key].movimientos.push(m);
  }
  contenidos.forEach(function (c) {
    var o = activos[c.pedido_id];
    if (!o) return;
    (c.items || []).forEach(function (i) {
      var m = {
        pedido_id: o.id,
        oc: o.oc,
        origen: 'internacional',
        cantidad: i.cantidad,
        eta: o.eta || o.eta_original || '',
        estatus: o.estatus,
      };
      if (p.costos) Object.assign(m, { moneda: c.moneda, subtotal: i.subtotal });
      sumar(i, m);
    });
  });
  nacionales
    .filter(function (o) {
      return ['RECIBIDO', 'CANCELADO', 'ANULADO'].indexOf(logEstatus_(o.estatus)) < 0;
    })
    .forEach(function (o) {
      (o.items || []).forEach(function (i) {
        var nombre = String(i.item || '').trim(),
          exacto = porId[JSON.stringify([nombre, String(i.marca || '')])],
          alternativa =
            !i.marca && porNombre[nombre] && porNombre[nombre].length === 1
              ? porNombre[nombre][0]
              : null,
          producto = exacto || alternativa;
        if (producto && producto.ambiguo) producto = null;
        if (producto)
          producto = Object.assign({}, producto, {
            producto_id: logProductoClave_(producto.item, producto.marca),
          });
        sumar(producto || { item: nombre, marca: i.marca || '' }, {
          pedido_id: o.id,
          oc: o.oc,
          origen: 'nacional',
          cantidad: Number(i.cantidad) || 0,
          eta: o.eta || '',
          estatus: o.estatus,
        });
      });
    });
  var lista = Object.keys(grupos)
    .map(function (k) {
      var g = grupos[k];
      g.cantidad =
        Math.round(
          g.movimientos.reduce(function (n, m) {
            return n + m.cantidad;
          }, 0) * 1000,
        ) / 1000;
      return g;
    })
    .sort(function (a, b) {
      return a.item.localeCompare(b.item, 'es') || a.marca.localeCompare(b.marca, 'es');
    });
  return {
    lista: lista,
    pedidos_sin_detalle: pedidos.filter(function (o) {
      return (
        o.en_transito &&
        !contenidos.some(function (c) {
          return c.pedido_id === o.id;
        })
      );
    }).length,
    catalogo_disponible: indice.disponible,
  };
}
function buscarProductosLogistica(datos, token) {
  var p = logPerfil_(token),
    libro = logLibro_(),
    indice = logIndiceProductos_(libro, datos && datos.forzar === true),
    q = logTexto_(datos && datos.texto, 150, true).toLowerCase();
  if (!indice.disponible)
    throw new Error('LOG_CATALOGO: No existe la hoja Productos del catálogo de Ventas.');
  var base = logLectura_(libro, logRevision_()),
    enCamino = logItemsEnCamino_(
      base.pedidos.map(function (r) {
        return logLlegada_(r, logHoy_());
      }),
      logNacionales_(libro, base.nacional).pedidos,
      base.contenidos,
      libro,
      base.costos,
      p,
    ),
    totales = {};
  enCamino.lista.forEach(function (g) {
    totales[g.producto_id] = g;
  });
  var costos = {};
  base.costos.forEach(function (c) {
    costos[c.producto_id] = c;
  });
  var encontrados = indice.productos.filter(function (i) {
    return (
      !i.ambiguo &&
      [i.item, i.marca, i.referencias, i.descripcion]
        .join(' ')
        .toLowerCase()
        .indexOf(q) >= 0
    );
  });
  return {
    exito: true,
    total: encontrados.length,
    productos: encontrados.slice(0, 30).map(function (i) {
      var productoId = logProductoClave_(i.item, i.marca);
      try {
        CacheService.getScriptCache().put(
          'log:producto-id:' + productoId,
          JSON.stringify({ item: i.item, marca: i.marca }),
          3600,
        );
      } catch (e) {}
      var r = Object.assign({}, i, { producto_id: productoId }),
        g = totales[productoId];
      r.en_camino = g ? g.cantidad : 0;
      r.pedidos_en_camino = g
        ? Array.from(
            new Set(
              g.movimientos.map(function (m) {
                return m.oc;
              }),
            ),
          )
        : [];
      if (p.costos && costos[productoId])
        r.costo_referencia = {
          costo: costos[productoId].costo,
          moneda: costos[productoId].moneda,
        };
      return r;
    }),
  };
}
function obtenerDetallePedidoLogistica(pedidoId, token) {
  var p = logPerfil_(token),
    libro = logLibro_(),
    base = logLectura_(libro, logRevision_()),
    o = base.pedidos.find(function (r) {
      return r.id === pedidoId;
    });
  if (!o) throw new Error('LOG_PEDIDO: No se encontró esa orden internacional.');
  var c = base.contenidos.find(function (r) {
    return r.pedido_id === pedidoId;
  });
  return {
    exito: true,
    pedido: logLlegada_(o, logHoy_()),
    detalle: logContenidoPublico_(c, p, true),
    editar: p.editar && p.costos && (base.pendientes || []).indexOf(pedidoId) < 0,
    confirmando: (base.pendientes || []).indexOf(pedidoId) >= 0,
    costos: p.costos,
  };
}

// Una sola descarga alternativa por sesión del Portal; las búsquedas son locales.
function obtenerCatalogoProductosLogistica(datos, token) {
  logPerfil_(token);
  var indice = logIndiceProductos_(logLibro_(), datos && datos.forzar === true);
  if (!indice.disponible)
    throw new Error('LOG_CATALOGO: No existe Productos, el catálogo de Ventas.');
  return {
    exito: true,
    origen: 'Productos',
    fecha: new Date().toISOString(),
    productos: indice.productos.map(function (p) {
      return {
        fila: p.fila,
        item: p.item,
        marca: p.marca,
        referencias: p.referencias,
        descripcion: p.descripcion,
        stock: p.stock,
        ambiguo: !!p.ambiguo,
      };
    }),
  };
}
// FIN DEL ARCHIVO LOGISTICA ITEMS - COMPLETO
