'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useState, useTransition, type ReactNode } from 'react';
import { reiniciarDemo } from '@/app/(app)/demo-acciones';
import { salir } from '@/app/login/acciones';
import { aplicarTema, type Tema } from '@/lib/tema';
import { Tooltips } from './Tooltips';

const Persona = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></svg>
);

const Sol = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
);
const Luna = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>
);

const Supuestos = createContext<() => void>(() => {});
/** Botón que abre el panel «Supuestos a confirmar». */
export function BotonSupuestos({ children, className = 'btn ghost sm' }: { children: ReactNode; className?: string }) {
  const abrir = useContext(Supuestos);
  return <button className={className} type="button" onClick={abrir}>{children}</button>;
}

export type ItemMenu = { ruta: string; nombre: string; ap: string };

export default function Shell(
  { modulos, nombre, rol, reiniciar = false, tema: temaInicial = 'oscuro', children }:
  { modulos: ItemMenu[]; nombre: string; rol: string; reiniciar?: boolean; tema?: Tema; children: ReactNode }
) {
  const ruta = usePathname();
  const router = useRouter();
  const [reiniciando, empezar] = useTransition();
  const [aviso, setAviso] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [usr, setUsr] = useState(false);
  const [tema, setTema] = useState<Tema>(temaInicial);
  const otroTema: Tema = tema === 'claro' ? 'oscuro' : 'claro';
  const dentro = (m: ItemMenu) => ruta === '/' + m.ruta || ruta.startsWith('/' + m.ruta + '/');
  const actual = modulos.find(dentro);

  // Al cambiar de módulo: cerrar el menú móvil y volver arriba.
  useEffect(() => { setMenu(false); window.scrollTo(0, 0); }, [ruta]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setDrawer(false); setMenu(false); setUsr(false); } };
    const fuera = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('.um')) setUsr(false); };
    document.addEventListener('keydown', esc);
    document.addEventListener('mousedown', fuera);
    return () => { document.removeEventListener('keydown', esc); document.removeEventListener('mousedown', fuera); };
  }, []);
  useEffect(() => { document.body.classList.toggle('menu-open', menu); }, [menu]);

  return (
    <Supuestos.Provider value={() => setDrawer(true)}>
      <header className="top">
        <button className="burger" type="button" aria-label="Abrir menú de módulos" aria-expanded={menu} aria-controls="menu-lat" onClick={() => setMenu(true)}><span /></button>
        <Link href="/tablero" className="marca-top" aria-label="KAMCA, ir al tablero"><Image src="/kamca-nombre.png" alt="KAMCA" width={2524} height={964} priority style={{ height: 30, width: 'auto' }} /></Link>
        <div className="crumb">Planta Mamonal · <b>{actual?.nombre ?? 'Tablero'}</b></div>
        <div className="sp" />
        <button className="avatar tema" type="button" aria-label={'Cambiar a tema ' + otroTema} title={'Tema ' + otroTema}
          onClick={() => { aplicarTema(otroTema); setTema(otroTema); }}>{tema === 'claro' ? Luna : Sol}</button>
        <div className="um">
          <button className="avatar" type="button" aria-haspopup="menu" aria-expanded={usr} aria-label={'Usuario: ' + nombre} title={nombre} onClick={() => setUsr(!usr)}>{Persona}</button>
          {usr && (
            <div className="um-menu" role="menu">
              <div className="um-h"><span className="avatar">{Persona}</span><div><b>{nombre}</b><span>{rol}</span></div></div>
              <button className="um-i" type="button" role="menuitem" onClick={() => { setUsr(false); setDrawer(true); }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M9 11l2 2 4-4" /><rect x="4" y="4" width="16" height="16" rx="2" /></svg>Supuestos a confirmar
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
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" /></svg>{reiniciando ? 'Reiniciando…' : 'Reiniciar demo'}
                </button>
              )}
              <div className="um-sep" />
              <form action={salir}>
                <button className="um-i" type="submit" role="menuitem">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" /></svg>Cerrar sesión
                </button>
              </form>
            </div>
          )}
        </div>
      </header>

      <div className="scrim" onClick={() => setMenu(false)} />
      <aside className="menu-lat" id="menu-lat" aria-label="Módulos" aria-hidden={!menu} inert={!menu}>
        <header>
          <button className="burger" type="button" aria-label="Cerrar menú" onClick={() => setMenu(false)}><span /></button>
          <Image src="/kamca-nombre.png" alt="KAMCA" width={2524} height={964} style={{ height: 30, width: 'auto' }} />
        </header>
        <div className="sub">Módulos</div>
        <nav className="nav" aria-label="Módulos">
          {modulos.map((m, i) => (
            <Link key={m.ruta} href={'/' + m.ruta} aria-current={dentro(m) ? 'page' : undefined}>
              <span className="n">{String(i + 1).padStart(2, '0')}</span>
              <span>{m.nombre}</span>
              <span className="ap" style={{ fontSize: 10, padding: '2px 4px' }}>{m.ap}</span>
            </Link>
          ))}
        </nav>
        <footer>
          <span>Planta Mamonal, Km 12 Cra. 56 No. 02-100 · Cartagena</span>
          <span><span className="ap">AP</span>&nbsp; punto de automatización</span>
        </footer>
      </aside>

      <div className="app">
        <main id="main"><div className="wrap">{children}</div></main>
      </div>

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
