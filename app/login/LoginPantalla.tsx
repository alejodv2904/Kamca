'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ingresar, ingresarDirecto } from './acciones';

type Cuenta = { id: string; nombre: string; rol: string };

type Fase = 'espera' | 'cargando' | 'ok';

// Etapas del proceso que rotan bajo el título (el recorrido real del combustible).
const ETAPAS = ['Compras', 'Transporte', 'Recepción', 'Laboratorio', 'Inventario', 'Producción', 'Despacho', 'Facturación'];

const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

function saludo(h: number) {
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export default function LoginPantalla({ cuentas = [] }: { cuentas?: Cuenta[] }) {
  const router = useRouter();
  const [fase, setFase] = useState<Fase>('espera');
  const [error, setError] = useState('');
  const [sacudir, setSacudir] = useState(false);
  const [ver, setVer] = useState(false);
  const [mayus, setMayus] = useState(false);
  const [nombre, setNombre] = useState('');
  const [etapa, setEtapa] = useState(0);
  const [ahora, setAhora] = useState<Date | null>(null);
  const correo = useRef<HTMLInputElement>(null);

  // Reloj de Cartagena (se fija tras montar para no desajustar la hidratación).
  useEffect(() => {
    setAhora(new Date());
    const t = setInterval(() => setAhora(new Date()), 15000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const t = setInterval(() => setEtapa((e) => (e + 1) % ETAPAS.length), 1900);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { correo.current?.focus({ preventScroll: true }); }, []);
  // El tablero se descarga mientras la persona escribe, para abrirlo sin espera al ingresar.
  useEffect(() => { router.prefetch('/tablero'); }, [router]);

  const hora = ahora?.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Bogota' });
  const h = ahora ? Number(ahora.toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/Bogota' })) % 24 : 12;

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (fase !== 'espera') return;
    setError('');
    setFase('cargando');
    const datos = new FormData(e.currentTarget);
    let r: Awaited<ReturnType<typeof ingresar>>;
    try {
      r = await ingresar({}, datos);
    } catch {
      r = { error: 'No se pudo conectar. Intente de nuevo.' };
    }
    if (!r.ok) {
      setFase('espera');
      setError(r.error ?? 'No se pudo ingresar.');
      setSacudir(true);
      return;
    }
    setNombre((r.nombre ?? '').split(' ')[0]);
    setFase('ok');
    await dormir(650); // saludo breve (la animación de salida dura ~0,65 s)
    router.replace('/tablero');
  }

  async function entrarCon(id: string) {
    if (fase !== 'espera') return;
    setError('');
    setFase('cargando');
    let r: Awaited<ReturnType<typeof ingresarDirecto>>;
    try {
      r = await ingresarDirecto(id);
    } catch {
      r = { error: 'No se pudo conectar. Intente de nuevo.' };
    }
    if (!r.ok) {
      setFase('espera');
      setError(r.error ?? 'No se pudo ingresar.');
      setSacudir(true);
      return;
    }
    setNombre((r.nombre ?? '').split(' ')[0]);
    setFase('ok');
    await dormir(650);
    router.replace('/tablero');
  }

  const tecla = (e: KeyboardEvent<HTMLInputElement>) => setMayus(e.getModifierState?.('CapsLock') ?? false);

  return (
    <main className={`lg lg-${fase}`}>
      {/* Fondo vivo: red de flujo, resplandores a la deriva y rejilla */}
      <div className="lg-fondo" aria-hidden="true">
        <i className="orbe o1" /><i className="orbe o2" /><i className="orbe o3" />
        <svg className="lg-flujo" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
          <g fill="none" strokeWidth="1.4">
            <path className="fl f1" d="M-20 610 H260 Q300 610 300 570 V330 Q300 290 340 290 H640 Q680 290 680 250 V120 Q680 80 720 80 H1220" />
            <path className="fl f2" d="M-20 700 H430 Q470 700 470 660 V500 Q470 460 510 460 H900 Q940 460 940 420 V230 Q940 190 980 190 H1220" />
            <path className="fl f3" d="M-20 170 H190 Q230 170 230 210 V420 Q230 460 270 460 H520 Q560 460 560 500 V720 Q560 760 600 760 H1220" />
          </g>
          <g className="nodos">
            <circle cx="300" cy="330" r="4" /><circle cx="680" cy="120" r="4" /><circle cx="470" cy="500" r="4" />
            <circle cx="940" cy="230" r="4" /><circle cx="230" cy="420" r="4" /><circle cx="560" cy="720" r="4" />
          </g>
        </svg>
        <div className="lg-rejilla" />
      </div>

      <div className="lg-escena">
        <div className="lg-logo">
          <Image src="/kamca-emblema.png" alt="KAMCA Energy" width={1200} height={1185} priority sizes="(max-width:600px) 62vw, 300px" />
          <span className="brillo" aria-hidden="true" />
        </div>

        <div className={`lg-tarjeta${sacudir ? ' sacude' : ''}`} onAnimationEnd={(e) => { if (e.animationName === 'lg-sacude') setSacudir(false); }}>
          <div className="lg-cab">
            <div className="lg-eyebrow">
              <span>Planta Mamonal · Cartagena</span>
              <span className="lg-reloj" aria-label="Hora en Cartagena">{hora ? <><i />{hora}</> : ''}</span>
            </div>
            <h1>{ahora ? `${saludo(h)}.` : 'Bienvenido.'}</h1>
            <p className="lg-rota" aria-live="off">
              Del pozo a la factura ·{' '}
              <span className="rota" key={etapa}>{ETAPAS[etapa]}</span>
            </p>
          </div>

          <form className="lg-form" onSubmit={enviar} noValidate={false}>
            <label className="lg-campo">
              <span>Correo</span>
              <input ref={correo} name="correo" type="email" autoComplete="username" required placeholder="nombre@empresa.com" disabled={fase !== 'espera'} />
            </label>
            <label className="lg-campo">
              <span>Clave</span>
              <span className="lg-pw">
                <input name="clave" type={ver ? 'text' : 'password'} autoComplete="current-password" required disabled={fase !== 'espera'} onKeyUp={tecla} onKeyDown={tecla} onBlur={() => setMayus(false)} />
                <button type="button" onClick={() => setVer(!ver)} aria-pressed={ver} tabIndex={-1}>{ver ? 'Ocultar' : 'Mostrar'}</button>
              </span>
              {mayus && <small className="lg-aviso">Las mayúsculas están activadas.</small>}
            </label>

            <div className="lg-err" role="alert" data-on={error ? 'si' : 'no'}>{error}</div>

            <button className="lg-btn" type="submit" disabled={fase !== 'espera'} data-fase={fase}>
              <span className="t t-esp">Ingresar</span>
              <span className="t t-car"><i className="spin" />Verificando…</span>
              <span className="t t-ok"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path className="chulo" d="M5 12.5l4.5 4.5L19 7.5" /></svg>Acceso concedido</span>
              <span className="barra" aria-hidden="true" />
            </button>
          </form>
          {cuentas.length > 0 && (
            <div className="lg-cuentas">
              <p className="lg-cuentas-t">Ingreso directo · un clic</p>
              <div className="lg-cuentas-g">
                {cuentas.map((c) => (
                  <button key={c.id} type="button" className="lg-cuenta" disabled={fase !== 'espera'} onClick={() => entrarCon(c.id)}>
                    <b>{c.nombre}</b>
                    <small>{c.rol}</small>
                  </button>
                ))}
              </div>
            </div>
          )}
          <p className="lg-pie">Acceso solo para personal autorizado de KAMCA.</p>
        </div>
      </div>

      {/* Bienvenida tras ingresar */}
      <div className="lg-bienvenida" aria-live="polite" aria-hidden={fase !== 'ok'}>
        <div className="anillo"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" /><path d="M31 51l13 13 25-27" /></svg></div>
        <b>{fase === 'ok' ? `Bienvenido${nombre ? ', ' + nombre : ''}` : ''}</b>
        <span>Abriendo el tablero de operaciones…</span>
      </div>
    </main>
  );
}
