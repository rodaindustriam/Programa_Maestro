# Ítems en tránsito y costos por orden de compra

## Actualizar el Portal existente

Todos los archivos se instalan en el proyecto **Portal RIM**:

| Tipo | Nombre del archivo en Apps Script | Archivo del paquete |
| --- | --- | --- |
| Script existente | LogisticaServidor | LogisticaServidor.gs |
| **Script nuevo** | **LogisticaItems** | LogisticaItems.gs |
| HTML existente | Logistica | Logistica.html |
| Script existente | ConfiguracionPortal | ConfiguracionPortal.gs |
| HTML existente | Configuracion | Configuracion.html |

Guarda los cinco archivos y publica una **nueva versión de la implementación existente del Portal**, conservando su URL. Recarga el Portal. No necesitas actualizar Ventas, Compras ni PAM, ejecutar funciones de pausa, cambiar sus activadores o importar de nuevo el Excel. La sincronización de PAM cada dos horas y su sondeo por actividad permanecen independientes de esta mejora.

La cuenta propietaria del Portal debe seguir teniendo acceso al mismo libro central que utiliza Ventas. La propiedad `LOGISTICA_SPREADSHEET_ID` determina ese libro si se configuró. Si falta la hoja `Productos`, la app lo indica y no permite inventar un catálogo alternativo.

## Registrar el contenido de una orden internacional

1. Abre **Logística → Pedidos → Internacional** y pulsa **Detalles del pedido** en la orden.
2. Pulsa **Registrar ítems y envío**. Si ya tiene contenido, usa **Editar ítems y envío**.
3. Selecciona la moneda (USD, EUR, CNY o VES), busca y selecciona los productos del catálogo. Puedes buscar por código, marca, otras referencias o descripción.
4. Registra cantidad y **costo unitario de compra** de cada producto, más el **costo de envío**. Si el envío ya está incluido, introduce cero expresamente.
5. Revisa el total y guarda. El formulario se cierra después de conservar el envío local y el registro se confirma en segundo plano; puedes seguir trabajando. Un envío con error queda identificado para reintentar con la misma operación.

**Subtotal del producto = cantidad × costo unitario.**

**Total del pedido = suma de subtotales de piezas + envío.**

Las cantidades admiten hasta tres decimales y los costos unitarios hasta cuatro. Los subtotales se redondean a centavos por renglón y luego se suman. Se admiten hasta 300 referencias diferentes por orden, sujetas al límite seguro de tamaño del registro; los registros grandes se comprimen sin alterar sus valores. No se incluyen impuestos, aranceles, seguros ni otros gastos que no se hayan registrado como parte del costo o envío; no se realiza conversión monetaria automática.

La tabla de órdenes muestra únicamente el **monto final del pedido** como resumen económico. El botón Detalles muestra cada referencia, marca, cantidad, costo unitario, subtotal, envío y total. Los pedidos anteriores que aún no tienen contenido muestran **Sin registrar**, no un total ficticio de cero.

## Catálogo único y campo Costo

La selección utiliza el catálogo de **Productos** ya cargado por Ventas, con las mismas columnas de código, marca, referencias, descripción y existencias. Si no está disponible, se descarga una copia compacta una sola vez. Las búsquedas son locales: no se crea otro catálogo ni se inventan productos desde Logística. **Actualizar catálogo** permite refrescar esa copia cuando acabas de registrar un producto en Ventas/PAM. Instalación: [catálogo local compartido](CATALOGO_LOCAL_COMPARTIDO.md).

La vinculación utiliza el código/nombre exacto de Ventas y su marca, no la posición de la fila. Insertar o mover filas no desplaza la relación. Dos marcas distintas no se mezclan; si el mismo código y marca aparecen duplicados en Productos, hay que corregir esa ambigüedad antes de seleccionarlos. Si se cambia el código o la marca, se considera otra referencia: el histórico original no se reescribe ni se enlaza por aproximación.

El nuevo **Costo** se conserva como dato relacionado con el producto en `Log_Costos_Productos`. Es el último costo unitario ingresado en una compra, acompañado de su moneda y origen. La búsqueda y el panel lo muestran como **Último costo unitario / Costo de referencia**. No se sustituye ningún precio de venta, fórmula, columna ni existencia de Productos, ni se expone automáticamente el costo en la interfaz de Ventas. Es un dato complementario enlazado al catálogo compartido, no una segunda lista de productos.

Cada orden conserva su propio costo histórico. Si otra compra del mismo producto tiene un costo distinto, cambia la referencia actual sin modificar la primera orden. Editar solo el envío o la cantidad de una compra anterior no revierte el último costo del producto. Un reintento antiguo tampoco puede sobreescribir un costo registrado después por otra orden.

## Panel Ítems en tránsito

Abre por defecto en **Todos**, con selección Internacional / Nacional y búsqueda por producto, marca u orden. Suma las unidades del mismo producto entre todas las órdenes pendientes de recepción y muestra los pedidos involucrados con **Ver órdenes**. Puedes abrir cada detalle desde esa relación. El panel tiene paginación y exportación CSV.

- **Internacional:** incluye las cantidades registradas manualmente en las órdenes abiertas. También incluye pedidos confirmados en preparación, fabricación o pendientes de envío: son compras ya realizadas que conviene tener presentes antes de volver a pedir.
- **Nacional:** reutiliza los productos y cantidades de los pedidos EN_TRANSITO de Compras. Se relacionan al catálogo por coincidencia exacta de código y marca; si falta marca, solo se acepta un producto inequívoco con ese código. Lo que no coincide se muestra como **Sin coincidencia exacta en catálogo**, sin asignarlo a un producto distinto por parecido.
- **Recibidos, cancelados o anulados:** dejan de sumar al consolidado. Los recibidos anteriores permanecen en Pedidos hasta confirmar su check verde; los confirmados, cancelados y anulados se consultan en Historial con sus detalles y costos. Consulta la [guía de estatus e historial](ESTATUS_E_HISTORIAL.md). Marcar recibido no aumenta automáticamente las existencias del catálogo: esa recepción de inventario no forma parte de esta actualización.
- **Órdenes sin detalle:** se indican expresamente para que el consolidado no parezca completo antes de registrar los productos.

El sugeridor avisa cuántas unidades ya están en camino y en qué órdenes. No bloquea otra compra: puede ser necesaria. El aviso sirve para decidir con información y evitar duplicar pedidos por desconocimiento.

Las cantidades se suman aunque haya varias monedas; los importes de monedas distintas no se convierten ni se suman entre sí. El costo de referencia no incluye reparto del envío. Los pedidos nacionales no reciben un costo supuesto por copiar el de otra importación.

## Compras, supervisión y permisos

No hay restricciones por correo propietario para esta función. Se utilizan los perfiles centrales de **Configuraciones → Usuarios → Logística**:

- **Operador** o **Administrador** con **Acceso a costos de importación**: registran/actualizan ítems, cantidades, costos y envío; consultan los detalles y el consolidado.
- **Consulta** con ese permiso: puede observar cantidades y costos, sin editar. Es una opción para supervisores que solo revisan.
- **Consulta** sin permiso de costos: ve referencias, cantidades y órdenes, pero el servidor omite los costos, subtotales y envío.

Los perfiles Operador/Administrador que ya existían sin una configuración explícita de costos conservan acceso operativo a esta nueva función. Se puede quitar o conceder expresamente mediante la nueva casilla. Para perfiles Consulta, habilita esa casilla si deben ver los importes. Asigna Operador a los supervisores que también deban registrar.

El permiso de costos es independiente de **Acceso financiero** a cuentas por pagar: Compras puede registrar costos de importación sin recibir acceso a facturas y abonos. Esta mejora no crea facturas ni pagos automáticamente.

## Persistencia y recuperación

Se añaden automáticamente `Log_Detalles_Pedidos` y `Log_Costos_Productos`, conservando los datos que ya existen. El detalle tiene control de versión, autor y operación en `Log_Operaciones`. Si falla una confirmación tras escribir, se puede completar la misma operación sin duplicar cantidades o costos. Los costos se actualizan en un lote, evitando una escritura por producto.

El catálogo se comparte en memoria del navegador durante la sesión; buscar no hace llamadas al servidor. La carga alternativa y las validaciones de guardado usan un índice de servidor con caché de cinco minutos; el guardado revalida contra Productos actual. Estas operaciones no llaman por HTTP a Ventas ni utilizan UrlFetch para leer el catálogo. Las cargas y los guardados siguen consumiendo servicios internos de Apps Script/Sheets; no eliminan los límites del alojamiento.

## Verificación

Se probaron con datos y servicios simulados: catálogo único, marca y referencia exactas, filas insertadas, consolidación nacional/internacional, aviso de compras existentes, cantidades, redondeo, envío, totales, permisos de Compras y supervisión, costos ocultos por servidor, edición histórica, recepción, envíos no bloqueantes, cuatro fallos de escritura con reintentos, 300 referencias con costo por lote y compresión, escritorio y móvil. También se repitieron las pruebas existentes de importación y finanzas.

Este paquete prepara la función; los cambios en producción se aplican al publicar e iniciar Logística. No contiene los datos privados del Excel ni modifica directamente tu implementación desde este entorno.
