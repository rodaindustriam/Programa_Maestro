# Recuperar la conexión compartida del Portal

Las capturas indican que Ventas carga su interfaz pero falla su lectura, mientras Compras y PAM fallan al abrir con el pase del Portal. No permiten distinguir por sí solas entre acceso de la implementación, autorización pendiente, cuotas, secretos o una excepción del servidor. No prueban que las hojas hayan perdido datos.

Se encontró una inconsistencia en el respaldo: el manifiesto del Portal tenía `webapp.access: MYSELF`, aunque la instalación exige un endpoint accesible para las peticiones firmadas entre servidores. Si ese manifiesto se aplicó al actualizar, Google puede bloquear las peticiones de los módulos aunque el propietario siga viendo la página del Portal.

## Comprobación y recuperación inmediata

1. En el proyecto **Portal RIM**, abre **Implementar → Administrar implementaciones → aplicación web vigente → Editar**.
2. Mantén **Ejecutar como: tú (propietario)** y selecciona **Quién tiene acceso: Cualquier usuario**, incluyendo acceso sin sesión de Google. No elijas Solo yo ni solo usuarios con cuenta Google para el endpoint entre servidores.
3. Publica una nueva versión de **esa misma implementación**. Conserva la URL `/exec`. Si Google pide autorizar el permiso de Sheets añadido para Logística, completa la autorización con la cuenta propietaria.
4. En el manifiesto existente, el bloque debe ser:

```json
"webapp": {
  "executeAs": "USER_DEPLOYING",
  "access": "ANYONE_ANONYMOUS"
}
```

Conserva los otros campos, dependencias y permisos OAuth de tu proyecto. El `appsscript.json` del paquete es una referencia completa actualizada; no necesitas reemplazar todo el manifiesto para corregir este bloque.

5. Vuelve a abrir el Portal y prueba las aplicaciones. Los pases anteriores de un solo uso pueden haber vencido: usa **Reabrir** para generar nuevos. No cambies las URLs ni regeneres los secretos.

Esto hace accesible la puerta de entrada del servidor. Los datos siguen requiriendo sesión válida y permisos; el endpoint entre módulos verifica firma, audiencia, tiempo y repetición. Una petición sin firma debe responder JSON con `ENLACE_INVALIDO`, sin entregar datos.

## Si todavía falla: diagnóstico verificable

Copia `DiagnosticoPortal.gs` como un archivo **Script** nuevo en **Compras o PAM**, y ejecuta `diagnosticarConexionPortalRIM` **desde el editor con la cuenta propietaria**. No hace falta publicar el módulo para ejecutar este diagnóstico. Copia solamente el JSON del registro de ejecución; no contiene URLs, claves, correos ni datos de las hojas.

- `ACCESO_GOOGLE_BLOQUEADO` o `RESPUESTA_NO_JSON`: Google impide que el servidor reciba el JSON esperado; revisar acceso, autorización y URL vigente.
- `ENDPOINT_ACCESIBLE_Y_PROTEGIDO` y `FIRMA_VALIDADA`: la ruta y el secreto funcionan. Hace falta el error de la lectura concreta en **Ejecuciones** para continuar investigando inventario o datos.
- `FIRMA_NO_VALIDADA`: el endpoint responde, pero la firma/configuración o versión no coinciden. Comparar las propiedades correspondientes sin regenerar secretos a ciegas.
- HTTP 429, `CUOTA_GOOGLE`, `LIMITE_FRECUENCIA`, `CONCURRENCIA_GOOGLE`, `TIEMPO_AGOTADO` o `FALLO_PETICION_EXTERNA`: revisar cuotas/autorizaciones y el error real de Ejecuciones.

El diagnóstico usa una sesión de prueba inexistente. No carga información de clientes ni modifica datos; la petición firmada solo registra el nonce antirrepetición habitual del Portal.

No se ejecutó este diagnóstico contra tu implementación real desde este entorno. La causa en producción debe confirmarse con el resultado o los registros de Apps Script.

El diagnóstico actualizado conserva `detalle_google` con la excepción original de la petición externa, ocultando URLs, correos e identificadores largos. Los registros aportados apuntan al `catch` de UrlFetch de `rimPortalPeticion_`, anterior a la lectura de datos: el adaptador reemplazó esa excepción por `PORTAL_NO_DISPONIBLE`. Esto localiza el tramo del fallo, pero no demuestra por sí solo una cuota diaria agotada.
