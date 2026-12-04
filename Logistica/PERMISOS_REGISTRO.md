# Botones de registro y permisos de Logística

La aplicación permite registrar con cualquier correo autorizado; los botones no están reservados a la cuenta propietaria. Sin embargo, marcar solamente «Permitir acceso» deja seleccionado el rol Consulta. Este rol abre la app sin permitir registro. El rol de Compras no sustituye al rol de Logística: los permisos se asignan por aplicación.

## Habilitar a Diana, Maribel u otra persona

En **Configuraciones → Usuarios → Editar → Logística e Inventario**:

1. Activa **Permitir acceso**.
2. Elige **Operador** para registrar pedidos, proveedores y seguimiento. Administrador también permite editar y además administrar catálogos e importaciones; no es necesario dar ese rol para el trabajo diario.
3. Activa **Acceso financiero** para facturas y pagos. Con Operador + finanzas puede crear/editar facturas y registrar abonos. Consulta + finanzas solamente permite leerlos.
4. Guarda el usuario. Esta acción revoca su sesión anterior para aplicar el cambio de permisos. La persona debe volver a entrar al Portal con su correo.

Esto ya puede configurarse en la versión anterior: selecciona `operador` y marca «Ver cuentas por pagar y estado de cuenta». No necesitas esperar a instalar esta mejora para habilitar el registro.

## Mejora de la pantalla de permisos

Reemplaza solo estos dos archivos HTML en el proyecto existente del Portal:

- `Portal RIM/Configuracion.html`: roles con descripciones, casilla explícita «Registrar y editar pedidos, proveedores y seguimiento», explicación del permiso financiero y resumen por usuario. La casilla de edición y el selector de rol se mantienen sincronizados.
- `Portal RIM/Logistica.html`: muestra «Solo lectura» o «Registro y edición», y si Finanzas está habilitado.

Publica una nueva versión de la misma implementación del Portal. No cambies los archivos Script, las URLs, la hoja ni los datos importados. No vuelvas a importar el Excel.

No se amplían automáticamente los permisos de las cuentas existentes: se conserva Consulta donde fue elegido y se habilita la edición al autorizarla expresamente en el usuario. Activar Finanzas no convierte una cuenta de Consulta en editora.

## Verificación

Pruebas con servicios simulados: configuración de un usuario con acceso operativo y financiero; registro real dentro de la simulación de una orden, una factura y un abono con una cuenta distinta al propietario; exclusión de botones y datos financieros para Consulta sin finanzas; controles del servidor y permisos revocados.
