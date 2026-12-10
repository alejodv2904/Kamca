// Se muestra al instante al cambiar de módulo mientras llegan los datos.
export default function Cargando() {
  return (
    <section className="mod cargando" aria-busy="true" aria-label="Cargando módulo">
      <div className="esq esq-t" />
      <div className="esq esq-l" />
      <div className="esq-fila"><div className="esq esq-c" /><div className="esq esq-c" /><div className="esq esq-c" /></div>
      <div className="esq esq-p" />
    </section>
  );
}
