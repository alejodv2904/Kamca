# Usuarios de demostración: KAMCA prototipo

Son cuentas solo para probar `index.html`. No son cuentas reales. Las claves están escritas dentro del HTML, así que este ingreso **no protege nada**: sirve para mostrar el flujo y los permisos por rol.

Clave para todos: `Kamca2026`

| Correo | Rol | Qué ve |
|---|---|---|
| admin@kamca.test | Administrador | Todos los módulos, incluida Configuración |
| compras@kamca.test | Compras | Inicio, Compras, Proveedores |
| bascula@kamca.test | Recepción | Inicio, Transporte y recepción, Tanques (solo lectura) |
| laboratorio@kamca.test | Laboratorio | Inicio, Transporte y recepción, Despacho (solo lectura) |
| facturacion@kamca.test | Facturación | Inicio, Proveedores y Transporte (solo lectura), Despacho y facturación |

- Los permisos salen de la matriz de Configuración › Usuarios y permisos.
- **Solo lectura:** en los módulos marcados así, el usuario ve un aviso y no aparecen los botones de editar.
- **Mi perfil:** cualquier usuario lo puede abrir desde el icono de arriba a la derecha.
- **Recordarme:** si se marca, la sesión queda guardada en ese navegador. Si no, se cierra al cerrar la pestaña.

## En la app real (Next.js)

El ingreso lo valida el servidor contra la base de usuarios, con las claves cifradas. Este archivo y la lista `DEMO_USERS` del HTML no se pasan a producción.
