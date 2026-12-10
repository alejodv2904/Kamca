'use client';

import { useState, useTransition } from 'react';
import { Aviso, Campo, Selector } from '@/components/Campos';
import { activarUsuarioTransportadora, crearTransportadora, crearUsuarioTransportadora, nuevaClaveTransportadora } from './acciones';

type Empresa = { id: number; nombre: string; nit: string | null; contacto: string | null; activo: number; ejemplo: number; usuarios: number };
type UsuarioExt = { id: string; correo: string; nombre: string; activo: number; transportadora: number };

/** Logística, gerencia y admin: registrar transportadoras y crear el usuario de cada una. */
export default function Empresas({ empresas, usuarios }: { empresas: Empresa[]; usuarios: UsuarioExt[] }) {
  const [e, setE] = useState({ nombre: '', nit: '', contacto: '' });
  const [rE, setRE] = useState<{ ok: boolean; texto: string } | null>(null);
  const activas = empresas.filter((x) => x.activo);
  const [u, setU] = useState({ empresa: String(activas[0]?.id ?? ''), correo: '', nombre: '' });
  const [rU, setRU] = useState<{ ok: boolean; texto: string } | null>(null);
  const [clave, setClave] = useState<{ correo: string; clave: string } | null>(null);
  const [pendiente, empezar] = useTransition();
  const empresaU = activas.some((x) => String(x.id) === u.empresa) ? u.empresa : String(activas[0]?.id ?? '');

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="panel-h" style={{ margin: 0 }}><h2>Transportadoras y usuarios</h2><p>Cada empresa entra con su propio usuario y solo ve sus viajes</p></div>
      <div className="tbl"><table>
        <thead><tr><th>Empresa</th><th>NIT</th><th>Contacto</th><th>Usuarios</th></tr></thead>
        <tbody>{empresas.map((x) => (
          <tr key={x.id}>
            <td><b>{x.nombre}</b>{x.ejemplo ? <span className="tag-ej" style={{ marginLeft: 6 }}>ejemplo</span> : null}</td>
            <td className="mono">{x.nit ?? '—'}</td><td>{x.contacto ?? '—'}</td>
            <td>{usuarios.filter((y) => y.transportadora === x.id).map((y) => (
              <div key={y.id} className="small" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ opacity: y.activo ? 1 : 0.5 }}>{y.nombre} · {y.correo}</span>
                <button className="btn ghost sm" type="button" disabled={pendiente}
                  onClick={() => empezar(async () => { await activarUsuarioTransportadora({ usuario: y.id, activo: !y.activo }); })}>
                  {y.activo ? 'Desactivar' : 'Activar'}</button>
                {y.activo ? <button className="btn ghost sm" type="button" disabled={pendiente}
                  onClick={() => empezar(async () => {
                    const x = await nuevaClaveTransportadora(y.id);
                    if (x.ok) setClave({ correo: y.correo, clave: x.clave });
                  })}>Nueva clave</button> : null}
              </div>
            ))}{usuarios.every((y) => y.transportadora !== x.id) && <span className="small muted">Sin usuarios</span>}</td>
          </tr>
        ))}</tbody>
      </table></div>
      {clave && (
        <div className="note" role="status">
          Clave de <b>{clave.correo}</b>: <b className="mono">{clave.clave}</b>.
          Entréguela a la persona por un medio seguro: no se vuelve a mostrar. Si la pierde, use «Nueva clave».
        </div>
      )}

      <form autoComplete="off" onSubmit={(ev) => ev.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h3 style={{ margin: 0 }}>Nueva transportadora</h3>
        <div className="fgrid f3">
          <Campo id="e-nom" etiqueta="Nombre de la empresa" valor={e.nombre} onChange={(v) => { setE({ ...e, nombre: v }); setRE(null); }} />
          <Campo id="e-nit" etiqueta="NIT (opcional)" valor={e.nit} onChange={(v) => { setE({ ...e, nit: v }); setRE(null); }} placeholder="900123456-7" />
          <Campo id="e-con" etiqueta="Contacto (opcional)" valor={e.contacto} onChange={(v) => { setE({ ...e, contacto: v }); setRE(null); }} placeholder="Nombre y teléfono" />
        </div>
        <div>
          <button className="btn" type="button" disabled={pendiente || e.nombre.trim().length < 3}
            onClick={() => empezar(async () => {
              const x = await crearTransportadora(e);
              setRE(x.ok ? { ok: true, texto: 'Transportadora registrada.' } : { ok: false, texto: x.error });
              if (x.ok) setE({ nombre: '', nit: '', contacto: '' });
            })}>Registrar transportadora</button>
          <Aviso r={rE} />
        </div>
      </form>

      {activas.length > 0 && (
        <form autoComplete="off" onSubmit={(ev) => ev.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 style={{ margin: 0 }}>Nuevo usuario de transportadora</h3>
          <div className="fgrid f3">
            <Selector id="u-emp" etiqueta="Transportadora" valor={empresaU} onChange={(v) => { setU({ ...u, empresa: v }); setRU(null); }}
              opciones={activas.map((x) => ({ v: String(x.id), t: x.nombre }))} />
            <Campo id="u-nom" etiqueta="Nombre de la persona" valor={u.nombre} onChange={(v) => { setU({ ...u, nombre: v }); setRU(null); }} />
            <Campo id="u-cor" etiqueta="Correo" valor={u.correo} onChange={(v) => { setU({ ...u, correo: v }); setRU(null); }} placeholder="despachos@empresa.com" />
          </div>
          <div>
            <button className="btn" type="button" disabled={pendiente || !u.correo || !u.nombre}
              onClick={() => empezar(async () => {
                const x = await crearUsuarioTransportadora({ transportadora: empresaU, correo: u.correo, nombre: u.nombre });
                if (x.ok) { setClave({ correo: u.correo.trim().toLowerCase(), clave: x.clave }); setU({ ...u, correo: '', nombre: '' }); setRU(null); }
                else { setClave(null); setRU({ ok: false, texto: x.error }); }
              })}>Crear usuario</button>
            <Aviso r={rU} />
          </div>
        </form>
      )}
    </div>
  );
}
