# Portal RIM · Una sesión para las aplicaciones

**Actualización visual y precarga:** consulta [ACTUALIZACION_INTEGRADA.md](ACTUALIZACION_INTEGRADA.md) si el Portal ya está funcionando.

Esta versión convierte el Portal en la entrada funcional de los proyectos existentes. Cada persona se identifica una vez; desde sus iconos abre Ventas, Compras y PAM con sus permisos actuales. No fusiona archivos `.gs` de diferentes proyectos ni mueve datos de las hojas. No agrega columnas ni pestañas.

## 1. Crear el proyecto del Portal

Crea un proyecto independiente **RIM - Portal RIM**. Copia, de esta carpeta:

- **Código.gs**
- **SeguridadPortal.gs**
- **ConexionModulos.gs**
- **Portal.html**, como archivo HTML **Portal**
- **appsscript.json**

No agregues `index.html` ni los archivos de pruebas en Apps Script. No copies archivos de negocio de Ventas, Compras o PAM en este nuevo proyecto.

Ejecuta **prepararPortalRIM** con `alzurokelvin17@gmail.com`. Guarda en las propiedades del Portal las tres URL de implementación que ya indicaste y crea un secreto diferente para cada módulo:

| Propiedad del Portal | Destino |
| --- | --- |
| `PORTAL_URL_VENTAS` | Implementación actual de Ventas |
| `PORTAL_URL_COMPRAS` | Implementación actual de Compras |
| `PORTAL_URL_PAM` | Implementación actual de Proceso PAM |
| `PORTAL_SECRETO_VENTAS` | Conexión exclusiva con Ventas |
| `PORTAL_SECRETO_COMPRAS` | Conexión exclusiva con Compras |
| `PORTAL_SECRETO_PAM` | Conexión exclusiva con PAM |

La función no muestra secretos en el registro, no rota los ya existentes y conserva las URL que hayas personalizado. Revisa los valores en **Configuración del proyecto → Propiedades del script**.

## 2. Implementar el Portal

Implementa como **Aplicación web**, ejecutar como **tú / Kelvin**, acceso **Cualquier usuario**. Esto permite cargar la pantalla de acceso y que los servidores de los módulos consulten la sesión central. Los datos privados del Portal requieren una sesión válida; el endpoint de conexión entre módulos exige además la firma del servidor correspondiente.

El equivalente del manifiesto es:

```json
"webapp": {
  "executeAs": "USER_DEPLOYING",
  "access": "ANYONE_ANONYMOUS"
}
```

El manifiesto del respaldo utiliza `ANYONE_ANONYMOUS`, necesario para las consultas firmadas entre servidores. No lo cambies a `MYSELF`: el navegador del propietario podría entrar mientras los módulos dejarían de validar sus sesiones. Conserva la nueva URL del Portal terminada en `/exec`. No utilices la URL `/dev`.

Para tus primeras pruebas, el Portal puede reconocer tu cuenta propietaria si Apps Script confirma que la cuenta activa es `alzurokelvin17@gmail.com` y coincide con quien ejecuta el despliegue. Si Google no entrega esa identidad, utiliza el acceso OAuth del paso siguiente. El navegador no decide quién es propietario.

## 3. Un solo acceso Google para el equipo

En las propiedades del **Portal**, configura:

| Propiedad | Valor |
| --- | --- |
| `PORTAL_GOOGLE_CLIENT_ID` | ID del cliente OAuth de Google de tipo Aplicación web |
| `PORTAL_GOOGLE_CLIENT_SECRET` | Secreto del mismo cliente |
| `PORTAL_OAUTH_REDIRECT_URI` | Nueva URL `/exec` del Portal |

Puedes reutilizar el cliente Google que ya funciona en Ventas o Compras: copia los valores desde sus propiedades. En Google Cloud, agrega la nueva URL `/exec` del Portal a las **URI de redireccionamiento autorizadas** del cliente, conservando las de los otros módulos. Si el consentimiento está en pruebas, incluye a las cuentas del equipo como usuarios de prueba.

Estas son credenciales de Google, distintas de las de Kommo y de los secretos de conexión entre módulos. Se guardan en propiedades, fuera de HTML y GitHub. Los accesos OAuth anteriores de cada módulo pueden conservarse para entrar directamente; el Portal no los solicita al cambiar de aplicación.

## 4. Conectar los tres proyectos existentes

En **cada módulo**, crea el archivo **PortalSesion.gs** usando el archivo de **su propia carpeta**. Tiene un identificador diferente en cada módulo; no intercambies estas tres copias.

Agrega dos propiedades a cada proyecto:

| Proyecto | `RIM_PORTAL_URL` | `RIM_PORTAL_SECRETO` |
| --- | --- | --- |
| Ventas | Nueva URL `/exec` del Portal | Valor de `PORTAL_SECRETO_VENTAS` del Portal |
| Compras | Nueva URL `/exec` del Portal | Valor de `PORTAL_SECRETO_COMPRAS` del Portal |
| Proceso PAM | Nueva URL `/exec` del Portal | Valor de `PORTAL_SECRETO_PAM` del Portal |

Crea también el HTML **PortalIntegrado** en cada proyecto con el archivo de su propia carpeta; es necesario para la presentación integrada y la confirmación de precarga.

Copia los valores directamente entre las propiedades de los proyectos. No los pegues en el código, capturas o mensajes.

Actualiza estos archivos con sus versiones del respaldo:

| Módulo | Seguridad | HTML |
| --- | --- | --- |
| Ventas | `Seguridad.gs` | `Index.html` |
| Compras | `SeguridadCompras.gs` | `Compras.html` |
| PAM | `SeguridadPAM.gs` | `PAM.html` |

Los cambios en estos archivos permiten recibir la sesión del Portal y validarla en cada petición privada. Compras utiliza los correos reales de Maribel, Monica, Paola y Kelvin que proporcionaste. Sus roles y permisos de proveedores se mantienen.

En **Código.gs** de cada proyecto basta con agregar **una línea al principio de su `doGet(e)`**, conservando lo que ya tienes después:

Ventas:
```javascript
if(e && e.parameter && e.parameter.rim_ticket)return rimPortalRender_('Index',e);
```
Compras:
```javascript
if(e && e.parameter && e.parameter.rim_ticket)return rimPortalRender_('Compras',e);
```
PAM:
```javascript
if(e && e.parameter && e.parameter.rim_ticket)return rimPortalRender_('PAM',e);
```

Las líneas también están incorporadas en los `Código.gs` del respaldo. **Conserva la configuración de la hoja central que ya utiliza cada proyecto**; no hace falta sustituirla para conectar el Portal. Esta modificación no cambia `obtenerLibroCentral_()` ni el ID de la base PAM.

En PAM conserva `PAM_KOMMO_REAL=SI` y establece `PAM_EQUIPO_ACTIVO=SI`. El selector de perfiles de demo no debe autorizar una implementación compartida. Si aún no instalaste los archivos del acceso de equipo de la versión anterior, actualiza también `PerfilesDemo.gs` y `KommoReal.gs` desde la carpeta PAM actual. Conserva sus credenciales y mapa de Kommo. La entrada desde Portal no requiere configurar de nuevo el cliente Google de PAM.

Publica una **Nueva versión** de cada implementación existente, ejecutando como su propietario y con acceso **Cualquier usuario**, conservando las tres URL originales. Copiar archivos al editor no actualiza una versión ya implementada. Los scopes existentes de solicitudes externas ya cubren la validación de la sesión con el Portal.

## 5. Probar desde el Portal

1. Abre la nueva URL `/exec` del Portal e identifícate una vez. Tu cuenta ve los tres módulos y la reserva de Logística.
2. Abre Ventas, vuelve a Aplicaciones y abre Compras. Deben mostrar tu perfil sin otro acceso Google.
3. Abre PAM y vuelve a Ventas. Debe conservar el panel o edición que dejaste abierto. El Portal mantiene cada iframe mientras la sesión siga activa.
4. Comprueba otra cuenta del equipo: recibe únicamente sus aplicaciones autorizadas y sus permisos internos.
5. Cierra sesión desde el perfil del **Portal**. Se eliminan las vistas abiertas y los tokens de acceso de los módulos dejan de autorizar peticiones privadas en su siguiente llamada al servidor.

«Reabrir» solicita un pase nuevo y recarga la aplicación activa; úsalo si falló una apertura o después de publicar una versión. Recargar esa aplicación puede perder cambios que todavía no hayas guardado. «Abrir en pestaña» solicita otro pase válido de un uso para la misma sesión, sin pedir otro login.

La sesión central dura seis días desde su inicio. Cambiar de aplicación no exige identificarse otra vez. El Portal conserva su token en el navegador si este permite almacenamiento; los módulos también pueden usar su sesión en memoria cuando el almacenamiento en iframes está bloqueado. Borrar los datos del navegador o usar otro navegador requiere restablecer el acceso.

## Permisos y límites de esta entrega

- Kelvin: Ventas, Compras y PAM. Logística permanece en preparación.
- Maribel: Compras y PAM con sus permisos administrativos existentes.
- Monica y Paola: Compras y PAM como Procura.
- Paul: PAM como Data.
- Melisa y Diana: Ventas y PAM con sus permisos de supervisión.
- Asesoras y Keicson: Ventas y PAM; en PAM cada una conserva su embudo. Keicson sigue pendiente de identificar su embudo real.

El Portal no publica productos ni mueve leads por abrir una aplicación. Se conservan las validaciones del proceso PAM y la protección de costos. El cierre central invalida las sesiones emitidas por el Portal; no revoca sesiones independientes iniciadas antes con el login propio de un módulo. Una llamada que ya estaba ejecutándose puede terminar.

El Portal guarda las sesiones y pases en propiedades de su propio proyecto. Los tokens de sesión no viajan en las URL: el enlace lleva un código opaco de un uso, válido por 90 segundos y ligado al módulo. El servidor lo canjea con firma y consulta la sesión central en las siguientes llamadas privadas. Una caída del Portal impide verificar nuevas peticiones sin conceder acceso por omisión.

Las pruebas del repositorio simulan Google y Apps Script. La implementación real, sus permisos de Google, el cliente OAuth y el comportamiento de iframes de los despliegues deben comprobarse con las URL reales después de publicar. Si un módulo muestra un error de conexión, revisa la URL del Portal, su acceso, el secreto correspondiente y que todas las implementaciones usen la última versión.
