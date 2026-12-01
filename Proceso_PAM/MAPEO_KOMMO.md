# Kommo · Mapa real de Proceso PAM

Cuenta: `33576515` · `https://rodaindustriam.kommo.com`.
Fuente: diagnóstico completado y compartido por el propietario de RIM el 1 de diciembre de 2026.

| Asesora / vendedor | Embudo | Usuario | PAM | PAM VIP | Procesando | Ya disponible |
| --- | --- | --- | --- | --- | --- | --- |
| ELIESKA | 12197512 | 14215348 | 94234904 | 108836579 | 108836583 | 94235284 |
| YULIANA | 12050627 | 14134652 | 92976143 | 108836551 | 108836555 | 105628531 |
| JASON | 11748535 | 14215364 | 90370559 | 108836455 | 108836459 | 105628647 |
| NEIGER | 12050623 | 13599331 | 92976123 | 108836447 | 108836451 | 105628851 |

Los cuatro usuarios figuran activos y sus embudos no están archivados. El diagnóstico no contiene un usuario ni un embudo identificado como Keicson: no se asigna a otro embudo ni se inventa un ID para completar la demo.

## Instalar y validar

1. Conserva los archivos y propiedades de la conexión que ya funcionó.
2. En Apps Script, crea un archivo de script llamado **ConfiguracionKommo** y copia `ConfiguracionKommo.gs`.
3. Guarda y ejecuta **validarMapeoKommoPAM** desde el editor con la cuenta que despliega PAM.
4. El registro debe terminar con **Mapa de los cuatro embudos validado**. No necesitas modificar el HTML ni volver a implementar la web para esta validación desde el editor.

Esta función vuelve a consultar la cuenta, etapas y usuarios, comprueba los IDs dentro de su embudo, confirma que los usuarios estén activos y rechaza mapas con cierres, etapas duplicadas, embudos archivados o IDs que ya no existan. Un cambio de nombre del embudo genera un aviso y no cambia su ID automáticamente.

## Alcance

Este archivo fija la configuración real; no cambia el comportamiento de la interfaz ni sustituye la autorización de la demo. No crea solicitudes, sincronizaciones programadas, webhooks ni movimientos de leads. Ventas y Compras no se modifican.

Los IDs de usuario de Kommo identifican a las asesoras en el CRM. No son correos ni autorizaciones de acceso a PAM: esa vinculación se implementará con identidad real y permisos de servidor antes de abrir el sistema al equipo.

Se deja fuera del mapa el embudo general de ventas, Instagram Potenciales y Prueba, porque no corresponden a los cuatro circuitos PAM identificados.

## Siguiente paso

Comprobar un lead real en PAM o PAM VIP: ID de lead, embudo, responsable, contacto y nota con el producto. Con ese ejemplo se definirá la captura de productos y cantidades sin deducir datos ambiguos. Después se preparará la importación con deduplicación y, por separado, las condiciones para publicar en el catálogo real y mover a Ya disponible.
