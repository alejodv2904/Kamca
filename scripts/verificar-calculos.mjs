// Contrasta lib/calculos.ts con las cifras que dio el prototipo original.
import { calc, PARAMETROS_EJEMPLO, DR, conciliar, fmt } from '../lib/calculos.ts';
const ok = (n, c) => { console.log((c ? 'OK   ' : 'FALLA') + ' ' + n); if (!c) process.exitCode = 1; };
ok('margen ≈ 7,8892', Math.abs(calc(PARAMETROS_EJEMPLO).margen - 7.889220425) < 1e-6);
ok('DR(17,3) ≈ 0,9509', Math.abs(DR(17.3) - 0.9509) < 1e-4);
const c = conciliar(33150, 11260, 50, 0.5);
ok('despacho 30/09 ≈ −0,24 %', fmt(c.dif, 2) === '−0,24');
ok('merma 0,1 % ≈ US$ 22,80', fmt(calc(PARAMETROS_EJEMPLO).merma, 2) === '22,80' || console.log(fmt(calc(PARAMETROS_EJEMPLO).merma, 2)));
