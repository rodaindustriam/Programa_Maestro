# Comprobar Ventas y PAM antes de volver a la precarga

La conexión de Compras ya devolvió HTTP 200 y FIRMA_VALIDADA en la prueba del usuario. Ese resultado no prueba las otras dos implementaciones. Este paquete permite comprobarlas desde sus editores sin necesitar entrar al Portal.

## 1. Revisar los permisos en cada proyecto

En **MAESTRO PRODUCTOS / Ventas** y **RIM - Proceso PAM**, abre `appsscript.json`. Conserva los permisos, dependencias y demás ajustes actuales. Dentro de `oauthScopes`, deben figurar:

```json
"https://www.googleapis.com/auth/script.external_request",
"https://www.googleapis.com/auth/spreadsheets",
"https://www.googleapis.com/auth/userinfo.email"
```

El manifiesto adjunto de Ventas incluye estos tres permisos. El de PAM conserva además `script.scriptapp` y el servicio avanzado Sheets v4, necesarios para sus funciones actuales. Si hay otros permisos en tu proyecto, no los borres al actualizar.

En el bloque `webapp`, conserva `executeAs: USER_DEPLOYING` y usa `access: ANYONE_ANONYMOUS` para el acceso integrado que ya utiliza el equipo. Esto corresponde a Ejecutar como propietario y acceso Cualquier usuario. La identidad y las operaciones de negocio siguen verificándose en el servidor.

Los respaldos anteriores de Ventas y Compras no declaraban `userinfo.email`, necesario para verificar la cuenta al ejecutar el diagnóstico. El respaldo de PAM sí lo tenía, pero aún declaraba acceso MYSELF. Estos ajustes se corrigieron en los manifiestos del paquete; los valores reales en tus implementaciones deben verificarse al publicar.

## 2. Ejecutar la prueba en los dos proyectos

1. En **Ventas**, crea un archivo de tipo **Script** llamado `DiagnosticoPortal`, o reemplaza el existente, con el contenido del archivo incluido. Guarda y ejecuta **`diagnosticarModuloRIM`** con la cuenta propietaria. Acepta la autorización si Google la solicita.
2. Repite los mismos pasos en **PAM** con el mismo archivo.
3. Copia el último JSON del registro de cada proyecto.

Resultados esperados:

- `modulo`: `ventas` o `pam`, según el proyecto.
- `conexion`: `ENDPOINT_ACCESIBLE_Y_PROTEGIDO` y HTTP 200.
- `firma`: empieza con `FIRMA_VALIDADA`. La prueba utiliza una sesión inexistente: su rechazo confirma que la firma y el secreto del módulo fueron aceptados.
- `lectura.estado`: `HOJAS_ACCESIBLES_DESDE_EDITOR`. Se verifica presencia y número de filas, sin volcar nombres, productos, clientes ni importes.

Si falta una hoja, el resultado señala cuál; no la crea ni borra nada. En Ventas puede existir el catálogo y faltar la hoja de pedidos: el resultado lo distingue en `lectura.tablas`. Un inventario con cero filas también aparece como tal, sin confundirse con un error de acceso.

En PAM se muestran tres comprobaciones adicionales: `modo_real`, `equipo_activo` y `sheets_api_disponible`. Esta última verifica que el servicio avanzado está disponible en el proyecto; no ejecuta una publicación de producto ni verifica una escritura real en Sheets. La prueba tampoco llama a Kommo, mueve leads, inserta productos ni altera usuarios.

Si la conexión falla, se conserva `detalle_google` cuando Google lanza una excepción, ocultando URLs, correos e identificadores largos. No cambies secretos ni URLs para intentar resolver un error sin identificarlo.

## 3. Publicar cuando los permisos estén autorizados

Publica una **nueva versión de la implementación existente** de Ventas y otra de PAM, conservando sus URL `/exec`. En cada una revisa Ejecutar como propietario y acceso Cualquier usuario. Si aún falta publicar Compras después de corregir sus permisos, publícala también con la misma URL.

Los editores ejecutan el código guardado, mientras el equipo utiliza la versión publicada: guardar y autorizar no actualiza por sí solo esa versión.

Esta comprobación identifica problemas de conexión, firma y acceso al libro **desde el editor**. No garantiza todavía el ciclo completo en la aplicación web, la lectura de Kommo, ni las cuotas futuras. Tras publicar, se confirma el funcionamiento desde el Portal. El paquete de desbloqueo de precarga entregado anteriormente permite navegar si alguna aplicación sigue pendiente.
