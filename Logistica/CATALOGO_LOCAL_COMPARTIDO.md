# Búsquedas locales con el catálogo que ya cargó Ventas

## Instalación en Apps Script

Reemplaza estos archivos conservando sus nombres y tipos:

| Proyecto | Archivo | Tipo |
| --- | --- | --- |
| Portal RIM | Portal | HTML |
| Portal RIM | Logistica | HTML |
| Portal RIM | LogisticaItems | Script |
| Portal RIM | LogisticaServidor | Script |
| Maestro de Ventas / Maestro Productos | PortalIntegrado | HTML |

Publica una nueva versión de las **implementaciones existentes** del Portal y de Ventas. Mantén sus URLs y opciones de acceso actuales. Después cierra las pestañas anteriores del Portal y vuelve a entrar para cargar ambas versiones nuevas.

No hay que importar datos, ejecutar funciones de preparación, agregar activadores ni cambiar permisos OAuth. PAM conserva su sincronización de dos horas y su sondeo por actividad. Este paquete no incluye cambios de configuración para pausar PAM.

## Funcionamiento

- Ventas comparte con el Portal su catálogo ya cargado. Se conserva en memoria de esa sesión, con código, marca, referencias, descripción y existencias; el puente no comparte precios de venta, clientes ni credenciales.
- Logística filtra ese catálogo en el navegador. Escribir, cambiar de búsqueda o seleccionar productos no ejecuta búsquedas en Apps Script ni vuelve a leer las 11.000 filas.
- Para perfiles sin acceso a Ventas, o si Ventas todavía no ha publicado el catálogo, se hace una sola descarga alternativa del catálogo compacto. Las siguientes búsquedas y órdenes reutilizan esa copia.
- **Actualizar catálogo** solicita una actualización explícita. Si falla, conserva la copia anterior y los productos, cantidades, costos y envío que se están editando. Una falla inicial tampoco dispara reintentos por cada tecla: se reintenta con el botón.
- Al guardar, el servidor comprueba los permisos y valida los productos seleccionados contra Productos actual. Los identificadores se calculan para los productos seleccionados, sin calcular 11.000 identificadores por búsqueda.

El stock mostrado corresponde a la copia cargada; la relación de unidades en camino y los costos utilizan la información cargada por Logística, respetando sus permisos. No se modifica el catálogo ni el precio de venta al buscar. El catálogo compartido se descarta al cerrar sesión o cambiar de cuenta. Los guardados y las cargas normales del sistema siguen usando el servidor; esta mejora elimina las llamadas **por búsqueda**, no todas las llamadas del Portal.

## Verificación

Prueba de navegador con 11.000 productos: reutilización del catálogo de Ventas a través de los marcos de Apps Script, búsquedas sin RPC ni lecturas de Productos, una sola descarga para un perfil exclusivo de Logística y actualización fallida conservando un pedido de USD 952,00. Validación de servidor: cero hashes en la carga masiva y un hash al validar un producto seleccionado; se rechazan identificadores manipulados y accesos sin permiso.

Las pruebas usan datos simulados. Los archivos quedan preparados para instalar; no actualizan por sí solos las implementaciones publicadas.
