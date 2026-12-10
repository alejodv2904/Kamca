'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from 'react';
import { reiniciarDemo } from '@/app/(app)/demo-acciones';
import { salir } from '@/app/login/acciones';
import type { GrupoMenu } from '@/lib/roles';
import { aplicarTema, guardarPlegado, type Tema } from '@/lib/tema';
import { ICONO_MODULO, Icono } from './Iconos';
import { Paleta, type Comando } from './Paleta';
import { Tooltips } from './Tooltips';
import AbrirAncla from './AbrirAncla';

const Supuestos = createContext<() => void>(() => {});
/** Botón que abre el panel «Supuestos a confirmar». */
export function BotonSupuestos({ children, className = 'btn ghost sm' }: { children: ReactNode; className?: string }) {
  const abrir = useContext(Supuestos);
  return <button className={className} type="button" onClick={abrir}>{children}</button>;
}

export type ItemMenu = { ruta: string; nombre: string };

// Último tramo de la ruta, para la miga de pan de las subpáginas.
function subpagina(ruta: string) {
  if (ruta.endsWith('/nuevo')) return 'Nuevo registro';
  if (ruta.endsWith('/editar')) return 'Corregir';
  return null;
}

const iniciales = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('') || '·';

/** Reloj de la barra de estado, en hora de Colombia. Se pinta solo en el navegador (evita desajuste con el servidor). */
function Reloj() {
  const [ahora, setAhora] = useState<Date | null>(null);
  useEffect(() => {
    setAhora(new Date());
    const t = setInterval(() => setAhora(new Date()), 20_000);
    return () => clearInterval(t);
  }, []);
  if (!ahora) return <span className="mono">--:--</span>;
  const f = new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
  return <span className="mono" title="Hora de Colombia">{f.format(ahora)}</span>;
}

export default function Shell(
  { grupos, nombre, rol, reiniciar = false, tema: temaInicial = 'oscuro', plegado: plegadoInicial = false, children }:
  { grupos: GrupoMenu[]; nombre: string; rol: string; reiniciar?: boolean; tema?: Tema; plegado?: boolean; children: ReactNode }
) {
  const ruta = usePathname();
  const router = useRouter();
  const [reiniciando, empezar] = useTransition();
  const [aviso, setAviso] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);          // menú lateral en pantallas pequeñas
  const [plegado, setPlegado] = useState(plegadoInicial); // menú lateral solo con iconos (escritorio)
  const [drawer, setDrawer] = useState(false);
  const [usr, setUsr] = useState(false);
  const [paleta, setPaleta] = useState(false);
  const [mac, setMac] = useState(false);
  const [tema, setTema] = useState<Tema>(temaInicial);
  const main = useRef<HTMLElement>(null);
  const otroTema: Tema = tema === 'claro' ? 'oscuro' : 'claro';
  const dentro = (m: ItemMenu) => ruta === '/' + m.ruta || ruta.startsWith('/' + m.ruta + '/');
  const modulos: ItemMenu[] = grupos.flatMap((g) => g.pestanas);
  const actual = modulos.find(dentro);
  const grupo = grupos.find((g) => g.pestanas.some(dentro));
  const conPestanas = !!grupo && grupo.pestanas.length > 1;
  const sub = subpagina(ruta);

  const cambiarTema = () => { aplicarTema(otroTema); setTema(otroTema); };
  const plegar = () => { setPlegado(!plegado); guardarPlegado(!plegado); };

  // Al cambiar de módulo: cerrar el menú móvil y volver arriba.
  useEffect(() => { setMenu(false); main.current?.scrollTo(0, 0); window.scrollTo(0, 0); }, [ruta]);
  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform));
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setDrawer(false); setMenu(false); setUsr(false); setPaleta(false); }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPaleta((p) => !p); }
      if ((e.metaKey || e.ctrlKey) && e.key === 'b') { e.preventDefault(); document.querySelector<HTMLButtonElement>('.lat-plegar')?.click(); }
    };
    const fuera = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('.um')) setUsr(false); };
    document.addEventListener('keydown', tecla);
    document.addEventListener('mousedown', fuera);
    return () => { document.removeEventListener('keydown', tecla); document.removeEventListener('mousedown', fuera); };
  }, []);
  useEffect(() => { document.body.classList.toggle('menu-open', menu); }, [menu]);

  const mod = mac ? '⌘' : 'Ctrl';
  const comandos = useMemo<Comando[]>(() => [
    ...grupos.flatMap((g) => g.pestanas.map((m) => ({ id: m.ruta, grupo: 'Ir a · ' + g.nombre, nombre: m.nombre, icono: ICONO_MODULO[m.ruta], ir: '/' + m.ruta }))),
    { id: 'tema', grupo: 'Acciones', nombre: 'Cambiar a tema ' + otroTema, icono: tema === 'claro' ? Icono.luna : Icono.sol, hacer: cambiarTema },
    { id: 'plegar', grupo: 'Acciones', nombre: plegado ? 'Mostrar el menú lateral completo' : 'Plegar el menú lateral', icono: plegado ? Icono.desplegar : Icono.plegar, atajo: mod + ' B', hacer: plegar },
    { id: 'supuestos', grupo: 'Acciones', nombre: 'Supuestos a confirmar', icono: Icono.supuestos, hacer: () => setDrawer(true) },
  ], // eslint-disable-next-line react-hooks/exhaustive-deps
  [grupos, tema, plegado, mod]);

  return (
    <Supuestos.Provider value={() => setDrawer(true)}>
      <div className={'sw' + (plegado ? ' plegado' : '')}>
        <div className="scrim" onClick={() => setMenu(false)} />
        <aside className="lat" id="menu-lat" aria-label="Módulos">
          <div className="lat-marca">
            <Link href="/tablero" className="lat-logo" aria-label="KAMCA, ir al tablero">
              <span className="emb" aria-hidden="true">K</span>
              <Image src="/kamca-nombre.png" alt="KAMCA" width={2524} height={964} priority className="nom" />
            </Link>
            <button className="ib lat-cerrar" type="button" aria-label="Cerrar menú" onClick={() => setMenu(false)}>{Icono.cerrar}</button>
          </div>
          <div className="lat-planta">
            <span className="pt-dot" />
            <div><b>Planta Mamonal</b><span>Cartagena · Operaciones</span></div>
          </div>
          <nav className="lat-nav" aria-label="Módulos">
            <div className="lat-g">
              <div className="lat-gt">Módulos</div>
              {grupos.map((g) => {
                const activo = g.id === grupo?.id;
                return (
                  <div key={g.id} className={'lat-mod' + (activo ? ' on' : '')}>
                    <Link href={'/' + g.pestanas[0].ruta} aria-current={activo ? 'page' : undefined} data-nombre={g.nombre} title={plegado ? g.nombre : undefined}>
                      <span className="ic">{ICONO_MODULO[g.pestanas[0].ruta]}</span>
                      <span className="tx">{g.nombre}</span>
                      {g.pestanas.length > 1 && <span className="cnt tx">{g.pestanas.length}</span>}
                    </Link>
                    {activo && g.pestanas.length > 1 && (
                      <div className="lat-sub">
                        {g.pestanas.map((p) => (
                          <Link key={p.ruta} href={'/' + p.ruta} aria-current={dentro(p) ? 'page' : undefined}>{p.nombre}</Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </nav>
          <div className="lat-pie">
            <button className="lat-plegar" type="button" onClick={plegar} title={(plegado ? 'Expandir menú' : 'Plegar menú') + ` (${mod} B)`} aria-label={plegado ? 'Expandir menú lateral' : 'Plegar menú lateral'}>
              {plegado ? Icono.desplegar : Icono.plegar}<span className="tx">Plegar menú</span>
            </button>
          </div>
        </aside>

        <div className="area">
          <header className="top">
            <button className="ib burger" type="button" aria-label="Abrir menú de módulos" aria-expanded={menu} aria-controls="menu-lat" onClick={() => setMenu(true)}>{Icono.menu}</button>
            <nav className="migas" aria-label="Ubicación">
              <span className="m-1">Planta Mamonal</span>
              <span className="sep">{Icono.chevron}</span>
              {conPestanas && <><span className="m-2">{grupo.nombre}</span><span className="sep">{Icono.chevron}</span></>}
              {sub && actual
                ? <><Link href={'/' + actual.ruta}>{actual.nombre}</Link><span className="sep">{Icono.chevron}</span><b>{sub}</b></>
                : <b>{actual?.nombre ?? 'Tablero'}</b>}
            </nav>
            <div className="sp" />
            <button className="buscar" type="button" onClick={() => setPaleta(true)} aria-label="Buscar módulo o acción">
              {Icono.buscar}<span>Buscar módulo o acción…</span><kbd>{mod} K</kbd>
            </button>
            <button className="ib" type="button" aria-label={'Cambiar a tema ' + otroTema} title={'Tema ' + otroTema} onClick={cambiarTema}>
              {tema === 'claro' ? Icono.luna : Icono.sol}
            </button>
            <div className="um">
              <button className="usr" type="button" aria-haspopup="menu" aria-expanded={usr} aria-label={'Usuario: ' + nombre} onClick={() => setUsr(!usr)}>
                <span className="ini">{iniciales(nombre)}</span>
                <span className="usr-tx"><b>{nombre}</b><span>{rol}</span></span>
              </button>
              {usr && (
                <div className="um-menu" role="menu">
                  <div className="um-h"><span className="ini">{iniciales(nombre)}</span><div><b>{nombre}</b><span>{rol}</span></div></div>
                  <button className="um-i" type="button" role="menuitem" onClick={() => { setUsr(false); setDrawer(true); }}>
                    {Icono.supuestos}Supuestos a confirmar
                  </button>
                  {reiniciar && (
                    <button className="um-i" type="button" role="menuitem" disabled={reiniciando} onClick={() => {
                      if (!confirm('¿Reiniciar la demo? Se borran las recepciones, análisis, balances y cambios guardados, y vuelven los datos de ejemplo. Los usuarios se conservan.')) return;
                      setUsr(false);
                      empezar(async () => {
                        const r = await reiniciarDemo();
                        setAviso(r.ok ? 'Demo reiniciada: datos de ejemplo restaurados.' : r.error ?? 'No se pudo reiniciar.');
                        if (r.ok) { router.push('/tablero'); router.refresh(); }
                      });
                    }}>
                      {Icono.reiniciar}{reiniciando ? 'Reiniciando…' : 'Reiniciar demo'}
                    </button>
                  )}
                  <div className="um-sep" />
                  <form action={salir}>
                    <button className="um-i" type="submit" role="menuitem">{Icono.salir}Cerrar sesión</button>
                  </form>
                </div>
              )}
            </div>
          </header>

          <main id="main" ref={main}><div className="wrap">
            {conPestanas && (
              <nav className="tabs" aria-label={'Pestañas de ' + grupo.nombre}>
                {grupo.pestanas.map((p) => (
                  <Link key={p.ruta} href={'/' + p.ruta} aria-current={dentro(p) ? 'page' : undefined}>
                    <span className="ic">{ICONO_MODULO[p.ruta]}</span>{p.nombre}
                  </Link>
                ))}
              </nav>
            )}
            {children}
            <AbrirAncla />
          </div></main>

          <footer className="estado" aria-label="Barra de estado">
            <span className="est-ok"><i />En línea</span>
            <span className="est-sep" />
            <span>Planta Mamonal</span>
            <span className="est-sep" />
            <span>{rol}</span>
            <span className="sp" />
            <span className="est-ap"><span className="ap">AP</span> punto de automatización</span>
            <span className="est-sep" />
            <Reloj />
            <span className="est-sep" />
            <span className="mono">KAMCA v0.1</span>
          </footer>
        </div>
      </div>

      {paleta && <Paleta comandos={comandos} cerrar={() => setPaleta(false)} />}

      {drawer && (
        <>
          <div className="drawer-bg" onClick={() => setDrawer(false)} />
          <aside className="drawer" role="dialog" aria-labelledby="drawerT">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <h2 id="drawerT">Supuestos a confirmar</h2>
              <button className="btn ghost sm" type="button" autoFocus onClick={() => setDrawer(false)}>Cerrar</button>
            </div>
            <p className="small muted">Con la empresa, antes de usar cualquier cifra de este borrador.</p>
            <ul>
              <li>&quot;lifo380&quot; = <b>IFO 380</b> (RMG 380, ISO 8217).</li>
              <li>La temperatura de la hoja de la barcaza (86) está en <b>°F</b>.</li>
              <li>Una mula carga ≈ <b>11.000 gal</b> (no 11). La carga real del 30/09 fue 11.260 gal.</li>
              <li>Si los <b>11.260 gal</b> de la remisión están corregidos a 60 °F. Si fueran brutos a 89 °F, la conciliación pasa de −0,24 % a ≈ +1,4 %.</li>
              <li>Valores por tanque de la barcaza, crudo en tanques y mulas en ruta: <b>datos pendientes</b>; se muestran como [por conectar] o ejemplo.</li>
              <li>Todos los tiempos son <b>estimados</b>, salvo 17 min, 45 min, 11:40 y el despacho de 137 min (10:43 → ≈13:00, salida de la guía por confirmar).</li>
              <li>Calculadora: descuentos, fletes, rendimientos, diferenciales y margen mínimo son <b>ejemplo</b>.</li>
            </ul>
            <h3>Notas de este borrador</h3>
            <ul className="small">
              <li>Nombre único de producto propuesto para documentos: &quot;Diluyente liviano&quot;, como ya figura en guía y remisión.</li>
              <li>Límites de API del laboratorio y umbrales de aprobación de OC: por definir.</li>
              <li>Pozos, mulas, OC y tanques de planta: filas de ejemplo.</li>
            </ul>
          </aside>
        </>
      )}
      {aviso && <div className="aviso-flot" role="status" onAnimationEnd={() => setAviso(null)}>{aviso}</div>}
      <Tooltips />
    </Supuestos.Provider>
  );
}
