# Dirección completa del proveedor

En el proyecto **Maestro de Compras**, reemplaza completos estos dos archivos desde GitHub:

- `Código.gs` (Script).
- `Compras.html` (HTML).

Guarda y publica una nueva versión de la implementación existente, conservando su URL. Cierra la pestaña anterior y vuelve a entrar.

El formulario de alta y edición incluye **Dirección completa**, opcional, de hasta 1.000 caracteres y con varias líneas. La tarjeta del proveedor muestra el dato cuando está registrado; la búsqueda del directorio también lo incluye.

**Ciudad / Origen / País** conserva su función y su columna. La nueva dirección se guarda en `DIRECCION COMPLETA`, una columna independiente añadida al final de `Leyenda_Proveedores` (o `Leyenda de proveedores`) al guardar por primera vez. Si ya existe un encabezado equivalente, se reutiliza. No se sobrescriben ACTIVO ni otras columnas adicionales.

Los registros anteriores aparecen con dirección completa vacía. Se puede completar al editarlos. Un envío de una versión anterior que omita el campo conserva la dirección ya guardada; vaciarlo explícitamente en el nuevo formulario permite quitar ese dato.

No requiere ejecutar funciones de configuración, crear activadores ni cambiar permisos. Utiliza las operaciones existentes de lectura y guardado de proveedores.

Verificado con datos simulados: altas, edición, lectura, conservación de ciudad y columnas adicionales, compatibilidad con clientes anteriores y formulario en navegador. La publicación en GitHub no actualiza Apps Script automáticamente.
