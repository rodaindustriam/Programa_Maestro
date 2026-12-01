# Proceso PAM · Acceso del equipo

**Publicación en el catálogo real:** consulta [PUBLICACION_PRODUCTOS.md](PUBLICACION_PRODUCTOS.md). Data puede insertar el producto en Productos con un selector de ubicación; las descripciones de fichas separadas o pruebas de este documento corresponden a versiones anteriores.

Esta actualización incorpora identidad Google y permisos del lado del servidor. El D.R.D. muestra **PAM**, **PAM VIP** y **Ya disponible**. Los clientes en procesamiento se consultan en una sección de **Procura y Data**, disponible para Procura y Administración. La pieza y cantidad siguen registrándose manualmente; Kommo aporta los datos del cliente y su embudo.

## Archivos que debes actualizar

En el proyecto **RIM - Proceso PAM**, reemplaza completamente:

- `Código.gs`
- `PerfilesDemo.gs`
- `KommoReal.gs`
- `PAM.html` (archivo HTML llamado **PAM**)

Crea un archivo de script **SeguridadPAM.gs** con el contenido del respaldo. Conserva `Kommo.gs`, `ConfiguracionKommo.gs` y el manifiesto actual. No copies estos archivos en Ventas ni Compras. No se requieren nuevas columnas o pestañas para esta actualización.

## Perfiles configurados

| Persona | Correo | Acceso |
| --- | --- | --- |
| Kelvin | alzurokelvin17@gmail.com | Administración: ambas vistas, Procura y Data |
| Maribel | rodaindustriamaracay.compras03@gmail.com | Administración: ambas vistas, Procura y Data |
| Monica | rodaindustriamaracayprocura@gmail.com | Procura: ambas vistas, toma y cotización |
| Paola | logisticadeprocurarodaindustri@gmail.com | Procura: ambas vistas, toma y cotización |
| Paul | analistadecostosrodaindustriam@gmail.com | Data: ambas vistas, preparación de fichas y pase a Ya disponible |
| Melisa | rodaindustriamaracay.ventas01@gmail.com | Supervisión: ambas vistas, consulta |
| Diana | dianaherrera0206@gmail.com | Supervisión: ambas vistas, consulta |
| Neiger | komo.rodaindustria01@gmail.com | Ventas: D.R.D. de su embudo 12050623 |
| Yuliana | komo.rodaindustria03@gmail.com | Ventas: D.R.D. de su embudo 12050627 |
| Elieska | komo.rodaindustria05@gmail.com | Ventas: D.R.D. de su embudo 12197512 |
| Jason | komo.rodaindustria06@gmail.com | Ventas: D.R.D. de su embudo 11748535 |
| Keicson | komo.rodaindustria04@gmail.com | Ventas: pendiente de identificar su embudo real |

Keicson puede identificarse, pero no recibe leads ni puede registrar piezas hasta configurar su ID real. No se reutiliza el embudo de otra asesora. El directorio de PAM está en `SeguridadPAM.gs`; los archivos de usuarios de las otras interfaces permanecen intactos.

Ventas no recibe costos, proveedores o notas internas. El embudo procede del directorio del servidor y no puede cambiarse desde el navegador. Procura no puede preparar fichas de Data ni mover leads. Supervisión tiene consulta. Administración conserva las acciones de ambos equipos.

## Configurar Google antes de compartir

La sesión nativa de Apps Script no identifica siempre a usuarios Gmail cuando la app se ejecuta como propietario. Por eso PAM utiliza acceso Google verificado mediante OAuth y PKCE, sin dar al equipo acceso directo a la hoja central.

1. Mantén temporalmente la implementación en **Solo yo** mientras copias los archivos.
2. En **Configuración del proyecto → Propiedades del script**, agrega:

   | Propiedad | Valor |
   | --- | --- |
   | `PAM_GOOGLE_CLIENT_ID` | ID de un cliente OAuth de Google de tipo Aplicación web |
   | `PAM_GOOGLE_CLIENT_SECRET` | Secreto de ese cliente OAuth |
   | `PAM_OAUTH_REDIRECT_URI` | URL actual de implementación de PAM, terminada en `/exec` |

   Puedes utilizar el cliente Google que ya funciona en Compras o Ventas, copiando sus valores desde las propiedades de ese proyecto. Son credenciales de **Google**, distintas del token de **Kommo**. No las agregues a archivos del repositorio.

3. En **Google Cloud → APIs y servicios → Credenciales → ese cliente OAuth**, agrega la misma URL de PAM `/exec` a las **URI de redireccionamiento autorizadas**. Conserva las URI de Ventas y Compras. Si el consentimiento OAuth está en pruebas, incluye las cuentas del equipo como usuarios de prueba o configura la publicación del consentimiento según corresponda.
4. Conserva `PAM_KOMMO_REAL=SI`, `PAM_KOMMO_URL` y `PAM_KOMMO_TOKEN`, ya utilizados en tu conexión real.
5. Ejecuta **activarAccesoEquipoPAM** desde el editor con la cuenta propietaria. La función comprueba que el modo real y las propiedades Google estén presentes y guarda `PAM_EQUIPO_ACTIVO=SI`. No comprueba las credenciales contra Google ni mueve leads.
6. En **Implementar → Administrar implementaciones → Editar**, elige **Nueva versión**, ejecutar como **tú / propietario** y acceso **Cualquier usuario** (permite cargar el formulario de acceso y recibir el callback OAuth). Actualiza la implementación existente para conservar su URL. En un manifiesto equivalente: `executeAs: USER_DEPLOYING`, `access: ANYONE_ANONYMOUS`. El manifiesto del respaldo sigue en `MYSELF` para que copiar archivos no abra el acceso antes de configurar Google.
7. Abre `/exec` y verifica un acceso con una cuenta de Ventas, una de Procura y la de Paul. El equipo debe elegir en Google el mismo correo que ingresó. Comparte el enlace después de esa comprobación.

Cada integrante usa su cuenta Google. La sesión de PAM dura hasta seis días; «Cerrar sesión» revoca su token y limpia los datos mostrados. Los permisos se vuelven a derivar del directorio en cada consulta. La cuenta que ejecuta el despliegue conserva acceso administrativo cuando Apps Script confirma su identidad nativa. Este acceso aún es propio de PAM; la sesión unificada del Portal RIM es una integración posterior.

## Comprobaciones de uso

- D.R.D. tiene tres columnas: PAM / PAM VIP / Ya disponible. «Registrar pieza» utiliza azul grisáceo suave.
- Procura y Administración ven «Clientes en procesamiento» en el panel interno. Data mantiene sus tareas de cálculo y preparación de fichas.
- El indicador Kommo se pone verde cuando termina correctamente la consulta completa del tablero. Ante un error pasa a gris y conserva la vista anterior; no prueba que el servidor esté caído. La página consulta periódicamente mientras está visible, sin formularios abiertos ni envíos en curso. No hay webhooks en esta versión.
- No aparece el aviso de piloto en modo real.
- Ventas solo ve su embudo; no tiene selector de rol real o acceso al directorio de proveedores. Cambiar el HTML no concede permisos.
- Paul y Administración pueden ejecutar el pase a Ya disponible. Sigue exigiendo todos los artículos preparados, sus códigos existentes en `Productos` y confirmación explícita. Preparar una ficha PAM no publica automáticamente en el catálogo de Ventas.

Las pruebas automatizadas usan Google, Kommo y Sheets simulados: `node Proceso_PAM/tests/kommo-real.test.js`. Incluyen identidad Google, PKCE, cuenta esperada, vencimiento y revocación, permisos por rol, aislamiento de embudos, protección de costos y el flujo completo hasta el pase. La autenticación Google y el despliegue de tu proyecto se deben comprobar después de configurar sus propiedades reales.

Para volver a una demo, primero restringe la implementación a **Solo yo**, desactiva `PAM_EQUIPO_ACTIVO` y luego desactiva el modo real. No desactives el modo real en una implementación compartida.
