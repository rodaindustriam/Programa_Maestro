# Proceso PAM · Integración con Kommo

**Actualización para el equipo:** consulta [ACCESO_EQUIPO.md](ACCESO_EQUIPO.md) para el D.R.D. PAM/PAM VIP/Ya disponible, el acceso Google y los permisos reales. Las instrucciones de prueba privada de este documento describen la fase anterior.

Cuenta indicada: **https://rodaindustriam.kommo.com**.

El piloto de interfaz con leads y pase reales se instala con [PILOTO_REAL_KOMMO.md](PILOTO_REAL_KOMMO.md). Las instrucciones siguientes corresponden al diagnóstico inicial y siguen disponibles para comprobar la conexión.

## Paso 1: diagnóstico de conexión y mapa real

`Kommo.gs` prepara la primera conexión con la API. El diagnóstico consulta la cuenta, los embudos con sus etapas y los usuarios. No importa leads, no interpreta notas, no crea webhooks, no mueve clientes ni publica productos. Tampoco escribe en Google Sheets ni cambia el modo de la interfaz.

La interfaz actual conserva sus perfiles de demostración. No debe compartirse con el equipo ni convertirse en un receptor público de webhooks hasta sustituir esa autorización por identidad real del lado del servidor.

## Configuración en Kommo

1. Entra en la cuenta como administrador.
2. Abre **Configuración → Integraciones → Crear integración** y crea una integración privada llamada **RIM - Proceso PAM**.
3. Para esta conexión privada utiliza un **token de larga duración**, generado en la sección de claves y permisos de la integración. Elige una vigencia acorde con la administración de la cuenta.
4. Guarda el token directamente en las propiedades de Apps Script. No lo pegues en archivos, capturas, mensajes, HTML ni GitHub. Para este método no hace falta configurar un Redirect URL.

Si ya existe una integración privada destinada a PAM, utiliza esa configuración en lugar de duplicarla.

Documentación oficial: [integración privada](https://developers.kommo.com/docs/private-integration) y [token de larga duración](https://developers.kommo.com/docs/long-lived-token).

## Archivos en Apps Script

En el proyecto independiente **RIM - Proceso PAM**:

1. Crea un archivo de script llamado **Kommo** y copia todo el contenido de `Kommo.gs`.
2. Sustituye el manifiesto `appsscript.json` por esta versión. Conserva la zona horaria, el acceso «Solo yo» y la ejecución como quien despliega. Añade permisos para solicitudes externas y para comprobar la identidad de quien ejecuta el diagnóstico.
3. En **Configuración del proyecto → Propiedades del script** agrega:

| Propiedad | Valor |
| --- | --- |
| `PAM_KOMMO_URL` | `https://rodaindustriam.kommo.com` |
| `PAM_KOMMO_TOKEN` | El token de la integración privada, sin la palabra `Bearer` |

No reemplaces las propiedades existentes. Para este paso no cambies `PAM.html`, `Código.gs` ni `PerfilesDemo.gs`.

## Ejecutar el diagnóstico

1. Guarda el proyecto.
2. Desde el editor, con la cuenta que despliega PAM, selecciona **diagnosticarConexionKommoPAM** y pulsa **Ejecutar**.
3. Autoriza los nuevos permisos si Google los solicita.
4. Revisa el **Registro de ejecución**. Debe indicar la cuenta, cada embudo, sus etapas y los usuarios, con sus IDs.
5. Comparte únicamente ese resultado para preparar el mapeo de las etapas PAM, PAM VIP, Procesando y Ya disponible de cada embudo. El diagnóstico no imprime el token ni los correos de usuarios.

No hace falta actualizar la implementación web para ejecutar esta función desde el editor. Mantén su acceso actual «Solo yo».

## Qué sigue después del diagnóstico

- Asociar los IDs reales de las etapas y las asesoras/embudos, sin depender de los nombres de la demo.
- Definir la captura de productos de las notas o mediante un registro estructurado. No se deben inventar cantidades o referencias a partir de texto ambiguo.
- Incorporar identidad real, permisos de servidor e importación de leads con deduplicación y recuperación de fallos.
- Preparar la recepción de eventos o sincronización, con autenticación y comprobación de la cuenta de origen.
- Sustituir la publicación de prueba por una publicación validada en el catálogo real, conservando fórmulas, columnas y datos de Ventas y Compras.
- Habilitar el pase real a Ya disponible cuando se hayan resuelto y validado todos los productos del lead, preservando su embudo.

El diagnóstico **no activa** ninguna de esas operaciones. Sus resultados son la configuración necesaria para implementarlas con los IDs correctos.

## Errores habituales

- `KOMMO_CONFIG`: revisar las dos propiedades. La dirección debe ser la base de la cuenta, sin `/home/`, rutas, parámetros ni credenciales.
- `KOMMO_ACCESO`: ejecutar desde el editor con la cuenta que despliega. El selector de roles de la demo no autoriza el diagnóstico.
- `KOMMO_401`: token inválido, vencido, revocado o perteneciente a otra cuenta.
- `KOMMO_403`: revisar permisos de administrador o restricciones de API. La consulta de usuarios requiere administrador.
- `KOMMO_429`: esperar antes de reintentar; no ejecutar repetidamente en paralelo.
- `KOMMO_CUENTA`: la cuenta devuelta no coincide con el dominio configurado.

El conector solo permite tres rutas de lectura, no sigue redirecciones ni URLs de paginación recibidas, limita la paginación y presenta errores sin incluir las respuestas privadas del servidor.

Referencia de la API: [cuenta](https://developers.kommo.com/reference/account-parameters), [embudos y etapas](https://developers.kommo.com/reference/pipelines-list), [usuarios](https://developers.kommo.com/reference/users-list).

## Verificación realizada

Se verificó el diagnóstico con respuestas simuladas: identidad, dominio, lectura GET, paginación, cuenta incorrecta, respuesta inválida, errores HTTP e informe sin token ni correos. La conexión con la cuenta real queda pendiente de instalar el archivo y configurar el token en Apps Script.
