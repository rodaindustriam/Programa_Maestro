# Desbloquear la precarga cuando PAM está listo

Esta corrección se instala únicamente en el proyecto **Portal RIM**. Reemplaza el contenido de `Portal.html` con el archivo actualizado y publica **una nueva versión de la implementación existente**, conservando la misma URL. No hace falta cambiar los proyectos Ventas, Compras ni PAM para esta corrección.

## Comportamiento

- Las aplicaciones continúan iniciándose en paralelo. El orden visual de sus nombres no indica que una espere a la anterior.
- Cuando PAM y las demás aplicaciones requeridas, excepto Compras, confirman **LISTO**, el Portal retira la pantalla de precarga y permite navegar aunque falte la confirmación de Compras.
- El marco de Compras se conserva: no se reinicia ni se pierde la información o trabajo que ya contenga. Su estado aparece como **Confirmación pendiente**; no se inventa un estado LISTO ni un porcentaje de datos descargados.
- Se realizan hasta doce comprobaciones adicionales, separadas por cinco segundos, sin reabrir Compras. Si llega su confirmación, se actualiza el indicador. Si no llega, se conserva el acceso al Portal. Una comprobación puede tardar hasta el límite normal de conexión.
- Si el usuario no tiene acceso a PAM, se mantiene la recuperación normal de los módulos que sí tiene autorizados. Los errores de identidad o sesión siguen exigiendo un acceso válido.
- El engranaje gira mediante una sola animación sobre su centro. Se conserva el fondo luminoso y la forma del piñón.

Esta salida alternativa evita que una confirmación pendiente bloquee el Portal; no acredita que los datos de Compras estén completos. Si faltan realmente, puede usarse **Reabrir** en Compras.

## Validación

Pruebas de navegador con servicios simulados:

```bash
node 'Portal RIM/tests/preload-pam-fallback.test.js'
node 'Portal RIM/tests/preload-recovery.test.js'
node 'Portal RIM/tests/preload-motion.test.js'
node 'Portal RIM/tests/configuracion-browser.test.js'
node 'Portal RIM/tests/restore-ventas.test.js'
```

Se comprueba la salida con Compras en ERROR o DATOS, la espera de una confirmación real de PAM, la conservación del marco y su contenido, una confirmación tardía, los usuarios sin PAM y el centro fijo del engranaje mientras gira.
