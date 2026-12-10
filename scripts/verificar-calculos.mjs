// Contrasta lib/calculos.ts con las cifras que dio el prototipo original.
import { calc, PARAMETROS_EJEMPLO, DR, conciliar, fmt } from '../lib/calculos.ts';
const ok = (n, c) => { console.log((c ? 'OK   ' : 'FALLA') + ' ' + n); if (!c) process.exitCode = 1; };
ok('margen ≈ 7,8892', Math.abs(calc(PARAMETROS_EJEMPLO).margen - 7.889220425) < 1e-6);
ok('DR(17,3) ≈ 0,9509', Math.abs(DR(17.3) - 0.9509) < 1e-4);
const c = conciliar(33150, 11260, 50, 0.5);
ok('despacho 30/09 ≈ −0,24 %', fmt(c.dif, 2) === '−0,24');
ok('merma 0,1 % ≈ US$ 22,80', fmt(calc(PARAMETROS_EJEMPLO).merma, 2) === '22,80' || console.log(fmt(calc(PARAMETROS_EJEMPLO).merma, 2)));

// ---------- permisos por rol (KAM-14) ----------
import { puedeVer, puedeEscribir, ROLES, MODULOS } from '../lib/roles.ts';
ok('roles operador y porteria existen', ROLES.includes('operador') && ROLES.includes('porteria'));
ok('operador mide tanques, no guarda análisis ni balances', puedeEscribir('operador', 'medicion') && !puedeEscribir('operador', 'laboratorio') && !puedeEscribir('operador', 'balance'));
ok('operador ve inventario y laboratorio, no compras ni despacho', puedeVer('operador', 'inventario') && puedeVer('operador', 'laboratorio') && !puedeVer('operador', 'compras') && !puedeVer('operador', 'despacho'));
ok('porteria registra vehículos, no genera documentos de despacho', puedeEscribir('porteria', 'porteria') && !puedeEscribir('porteria', 'despacho') && !puedeEscribir('porteria', 'recepcion'));
ok('porteria ve recepción y despacho, no inventario ni laboratorio', puedeVer('porteria', 'recepcion') && puedeVer('porteria', 'despacho') && !puedeVer('porteria', 'inventario') && !puedeVer('porteria', 'laboratorio'));
ok('todos ven tablero y flujograma', ROLES.every((r) => puedeVer(r, 'tablero') && puedeVer(r, 'flujograma')));
ok('solo gerencia/admin aprueban OC y reinician la demo', ROLES.filter((r) => puedeEscribir(r, 'oc_aprobar') || puedeEscribir(r, 'demo_reiniciar')).join() === 'admin,gerencia');
ok('cada módulo lo ve algún rol', MODULOS.every((m) => ROLES.some((r) => puedeVer(r, m[0]))));
