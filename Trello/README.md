# Trello dentro del Portal RIM

Primera conexión: **Data, Costo e Inventario**, tablero `C8ejQU6Q`.

Acceso exclusivo:

- Kelvin: `alzurokelvin17@gmail.com`.
- Paul: `analistadecostosrodaindustriam@gmail.com`.

La app aparece en el catálogo del Portal. Tiene su propia vista de listas y tarjetas dentro de RIM, búsqueda, creación de tarjetas y movimiento entre listas. Conserva la sesión central de Google y su estado al cambiar de aplicación. Incluye enlaces a Trello original para las funciones que esta primera versión no implementa.

Trello documenta únicamente un tablero incrustado compacto y no interactivo. Por eso esta integración usa su API, con presentación propia; no pretende reproducir toda la página original. Fuentes: [incrustación de tableros](https://developer.atlassian.com/cloud/trello/guides/embedding/embedding-boards/) y [autorización de API](https://developer.atlassian.com/cloud/trello/guides/rest-api/authorization/).

## Instalar en Apps Script

Todos los archivos se instalan en el proyecto **Portal RIM**, con su URL actual. No necesitas crear una implementación de Trello aparte ni cambiar Ventas, Compras o PAM.

Actualiza desde la carpeta `Portal RIM`:

1. `Código.gs`.
2. `SeguridadPortal.gs`.
3. HTML **Portal**, usando `Portal.html`.

Crea estos dos archivos nuevos en ese mismo proyecto:

4. Script **TrelloConexion**, usando [`TrelloConexion.gs`](../Portal%20RIM/TrelloConexion.gs).
5. HTML **Trello**, usando [`Trello.html`](../Portal%20RIM/Trello.html).

El HTML se incluye desde `doGet`; no se abre como otro sitio ni como una página de Trello incrustada. Las demás aplicaciones conservan su mecanismo de sesión y precarga. Si falta el adaptador, las otras aplicaciones siguen disponibles y Trello muestra que falta completar su instalación.

## Autorizar la conexión una vez

Usa una cuenta de Trello que tenga permiso para consultar y modificar el tablero de Data.

1. Abre [Administración de aplicaciones de Trello](https://trello.com/apps/admin). Crea o selecciona la aplicación de esta integración y genera su **API key** en la sección de autenticación de Trello, siguiendo su [guía oficial](https://developer.atlassian.com/cloud/trello/guides/rest-api/authorization/).
2. Autoriza un token con permisos **read y write**. Puedes usar la ruta oficial siguiente sustituyendo `TU_API_KEY` por tu clave. `expiration=never` conserva la conexión hasta que la revoques; puedes elegir una duración menor si prefieres renovarla periódicamente.

   ```text
   https://trello.com/1/authorize?expiration=never&name=Portal%20RIM&scope=read,write&response_type=token&key=TU_API_KEY
   ```

3. En Apps Script abre **Configuración del proyecto → Propiedades del script** y guarda:

   | Propiedad | Valor |
   | --- | --- |
   | `PORTAL_TRELLO_API_KEY` | La API key de la aplicación |
   | `PORTAL_TRELLO_TOKEN` | El token de usuario autorizado para lectura y escritura |

   Guarda estas credenciales allí. No las pegues en HTML, el repositorio ni el chat. El API secret no sustituye al token de usuario.

4. Con la cuenta propietaria, ejecuta **diagnosticarConexionTrelloPortal** desde el editor. El diagnóstico consulta el tablero e imprime solamente su nombre y cantidades. No crea ni mueve tarjetas, ni imprime credenciales.
5. Publica una **Nueva versión de la implementación existente del Portal**, conservando la URL y la configuración de acceso que ya funciona. Recarga el Portal; Kelvin y Paul verán la app Trello.

Las peticiones a Trello se hacen desde el servidor, con autorización en la cabecera. La clave y el token no se entregan al navegador. No hacen falta scopes nuevos de Google, webhooks ni activadores programados para esta primera conexión.

**Identidad de las acciones:** Trello registra las creaciones y movimientos bajo la cuenta que autorizó el token. RIM verifica por separado el acceso de Kelvin y Paul en cada llamada. No se inicia una sesión de Trello individual para cada cuenta de Google. La conexión sigue vigente hasta que expire o se revoque su token; después de autorizarla, ambos utilizan su login habitual del Portal.

## Uso y recuperación

- Al abrir Trello se cargan las listas, tarjetas, etiquetas, responsables y fechas del tablero de Data.
- La búsqueda funciona sobre la información recibida. La vista se actualiza cada 30 segundos mientras permanece visible y no estás trabajando en un diálogo; también puedes pulsar **Actualizar**.
- **Nueva tarjeta** permite ingresar un título de hasta 200 caracteres, una descripción de hasta 4000 y una lista de destino.
- Abre una tarjeta y selecciona **Mover a → Mover tarjeta** para cambiarla de lista. Se comprueba que la tarjeta y la lista pertenezcan al tablero permitido. Si otra persona ya la movió, se solicita actualizar.
- **Abrir Trello original** permite utilizar comentarios, adjuntos, listas, automatizaciones y otras funciones del producto original. Esa página conserva su propia autenticación de Trello.

La creación conserva un identificador de operación en el servidor antes de enviar a Trello. Si la respuesta se pierde, el mismo envío no vuelve a crear otra tarjeta. Actualiza el tablero y utiliza **Confirmar tarjeta existente** sobre la creación pendiente: se comprueba que su título y descripción coincidan. Las creaciones pendientes se muestran sólo a su autor en RIM. Un rechazo explícito de permisos o campos permite corregir el problema y reintentar; una respuesta ambigua se conserva pendiente para revisar antes de crear de nuevo.

Los movimientos verifican el estado real de la tarjeta después de una respuesta perdida. No se reenvían creaciones automáticamente ni se presenta una operación pendiente como completada.

Trello no participa en la precarga obligatoria de los tres módulos de Apps Script. Una caída de Trello no bloquea el acceso a Ventas, Compras o PAM. Los demás usuarios no reciben su icono y tampoco pueden llamar a sus endpoints con otra cuenta. El tablero de Data no se vuelve público.

Esta primera versión no muestra tableros cerrados ni vistas de 1000 tarjetas o más. En ese caso informa el límite y permite abrir Trello original; no presenta un tablero parcial como completo.

## Validación y siguiente paso

Pruebas con Trello y sesiones simuladas:

```bash
node 'Portal RIM/tests/trello.test.js'
node 'Portal RIM/tests/trello-browser.test.js'
node 'Portal RIM/tests/preload-recovery.test.js'
```

Cubren los dos accesos autorizados, rechazo a Ventas y tableros desconocidos, credenciales privadas, creación idempotente, respuesta perdida y reconciliación, movimiento verificado, cambio concurrente, revocación de sesión, texto seguro, búsqueda y tamaños móviles. La conexión con los datos reales se valida mediante el diagnóstico una vez guardadas las credenciales.

Los tableros de otros departamentos se incorporarán con su alias y sus correos autorizados en el servidor; no heredan el acceso al tablero de Data por tener un perfil administrativo de otro departamento.

Nota de validación: la prueba heredada `preload-motion.test.js` conserva un fallo en el muestreo de los tres colores del fondo. Se reprodujo también en el respaldo anterior `69af3e1`, sin la integración Trello. Las pruebas de Trello, sesión central y recuperación de precarga descritas arriba sí pasan.
