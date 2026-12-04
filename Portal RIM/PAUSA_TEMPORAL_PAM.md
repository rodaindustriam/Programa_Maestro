# Mantener el trabajo con PAM pausado temporalmente

## Aplicar en el Portal RIM

1. Sustituye **Script Código** y **Script ConexionModulos** con `Código.gs` y `ConexionModulos.gs` del paquete. Conserva los demás archivos del Portal.
2. Guarda y ejecuta **pausarPAMTemporalmente** desde el editor con la cuenta propietaria. No hace peticiones externas ni consulta Kommo.
3. Publica una **nueva versión de la implementación existente del Portal**, manteniendo la URL y sus ajustes de ejecución/acceso.
4. Pide a las vendedoras y Compras que **recarguen la página del Portal**. Cierra las pestañas antiguas de PAM que sigan reintentando.

No hace falta publicar Ventas, Compras, PAM ni modificar sus datos para aplicar esta pausa. Las versiones de Ventas y Compras sí deben contener los permisos que ya se corrigieron y autorizaron previamente.

## Resultado

La propiedad `PORTAL_PAM_PAUSADO=SI` deshabilita PAM en el catálogo y lo excluye de la precarga. Mientras esa propiedad esté activa, las otras aplicaciones tampoco participan en una precarga obligatoria: el Portal muestra el inicio directamente y cada aplicación se abre al seleccionarla. Esto evita quedar detenido en la pantalla del engranaje.

Ventas, Compras y las aplicaciones nativas mantienen sus permisos actuales. Los usuarios no reciben accesos adicionales. El icono de PAM aparece como **Pausado temporalmente**, sin permitir abrirlo. El servidor rechaza nuevas aperturas, canjes y validaciones de sesión PAM aunque se intente reutilizar un pase anterior.

No se borran datos, históricos, usuarios, permisos, URLs ni secretos. Las sesiones de Ventas y Compras no se revocan por esta pausa. Si la sesión de un usuario ya había vencido, deberá identificarse normalmente.

La pausa no elimina cuotas de Google ni garantiza disponibilidad de otros servicios. No detiene por sí sola los activadores internos del proyecto PAM: esos se administran en su propio proyecto. Mantén retirada la tarea de cinco minutos y aplicada la corrección de sincronización cada dos horas; si necesitas detener también cualquier sincronización programada durante la espera, desactiva temporalmente ese activador en PAM.

## Reactivar

Cuando la cuota esté disponible, ejecuta **reactivarPAM** desde el editor del Portal con la cuenta propietaria. Esa función elimina únicamente la propiedad de pausa. **No requiere otra publicación si ya publicaste este código**. Recarga el Portal para aplicar el cambio; pide al equipo que lo recargue también.

PAM recuperará los permisos y las conexiones que ya tenía. La pausa no restablece ni reinstala sus activadores internos: se conserva el horario configurado en el proyecto PAM.

## Verificación

Pruebas con servicios simulados: pausa restringida al propietario; acceso directo al inicio sin abrir marcos por precarga; PAM deshabilitado; conexión SSO de Ventas y Compras conservada; pases y sesiones PAM bloqueados; reactivación sin cambiar permisos, URLs ni secretos. El cambio en producción ocurre al seguir los pasos anteriores, no desde este entorno.
