-- Un usuario por rol para el acceso directo de la pantalla de ingreso (demostración).
-- clave_hash '!' no coincide con ninguna clave: estas cuentas solo entran con el clic
-- (KAMCA_ACCESO_DIRECTO=1), nunca escribiendo una contraseña.
INSERT OR IGNORE INTO usuarios (id, correo, nombre, rol, clave_hash) VALUES
 ('demo-admin',       'admin@kamca.test',       'Administrador',      'admin',       '!'),
 ('demo-gerencia',    'gerencia@kamca.test',    'Gerencia',           'gerencia',    '!'),
 ('demo-comercial',   'comercial@kamca.test',   'Comercial',          'comercial',   '!'),
 ('demo-logistica',   'logistica@kamca.test',   'Logística',          'logistica',   '!'),
 ('demo-recepcion',   'recepcion@kamca.test',   'Recepción',          'recepcion',   '!'),
 ('demo-laboratorio', 'laboratorio@kamca.test', 'Laboratorio',        'laboratorio', '!'),
 ('demo-produccion',  'produccion@kamca.test',  'Producción',         'produccion',  '!'),
 ('demo-despacho',    'despacho@kamca.test',    'Despacho',           'despacho',    '!');
