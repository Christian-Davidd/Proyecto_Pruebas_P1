import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

const vacio = () => ({ id_plato: '', cantidad: 1 });

export default function Factura({ fila, ver, iva, pedir, dinero, fecha }) {
  const [listas, setListas] = useState(null);
  const [error, setError] = useState('');
  const [lineas, setLineas] = useState(fila?.detalles || [vacio()]);
  const [cliente, setCliente] = useState(fila?.id_cliente || '');
  const [pago, setPago] = useState(fila?.id_metodo_pago || '');

  useEffect(() => {
    if (!ver)
      Promise.all(['clientes', 'metodos-pago', 'platos'].map((ruta) => pedir('/api/' + ruta)))
        .then(setListas)
        .catch((e) => setError(e.message));
  }, [ver]);

  function totales(subtotal, impuesto, total) {
    return (
      <div className="totales">
        Subtotal {dinero(subtotal)} · IVA {dinero(impuesto)} <strong>Total {dinero(total)}</strong>
      </div>
    );
  }

  if (ver)
    return (
      <>
        <p>
          {fila.numero_factura} · {fecha(fila.fecha_emision)} · {fila.estado}
        </p>
        <p>
          {fila.cliente_nombre} {fila.cliente_apellido} · {fila.cliente_cedula} ·{' '}
          {fila.metodo_pago_nombre}
        </p>
        {lineas.map((l, i) => (
          <div className="fila" key={i}>
            {l.cantidad} × {l.nombre} ({dinero(l.precio_unitario)})
            <b>{dinero(l.cantidad * l.precio_unitario)}</b>
          </div>
        ))}
        {totales(fila.subtotal, fila.iva, fila.total)}
      </>
    );
  if (!listas) return <p className="pendiente">{error || 'Cargando…'}</p>;

  const [clientes, metodos, platos] = listas;
  const disponibles = platos.filter((p) => p.disponibilidad);
  const cambios =
    !fila ||
    lineas.length !== fila.detalles.length ||
    lineas.some(
      (l, i) =>
        l.id_plato !== fila.detalles[i].id_plato ||
        Number(l.cantidad) !== fila.detalles[i].cantidad,
    );
  function modificar(i, datos) {
    setLineas(lineas.map((l, j) => (i === j ? { ...l, ...datos } : l)));
  }
  const subtotal =
    Math.round(
      lineas.reduce(
        (s, l) =>
          s + Number(disponibles.find((p) => p.id_plato === l.id_plato)?.precio || 0) * l.cantidad,
        0,
      ) * 100,
    ) / 100;
  const impuesto = Math.round(subtotal * iva * 100) / 100;
  return (
    <>
      <label>
        Cliente
        <select
          required
          name={cliente === fila?.id_cliente ? undefined : 'id_cliente'}
          value={cliente}
          onChange={(e) => setCliente(Number(e.target.value) || '')}
        >
          <option value="">Selecciona un cliente</option>
          {fila && !clientes.some((c) => c.id_cliente === fila.id_cliente) && (
            <option value={fila.id_cliente}>
              {fila.cliente_nombre} {fila.cliente_apellido} (inactivo)
            </option>
          )}
          {clientes.map((c) => (
            <option key={c.id_cliente} value={c.id_cliente}>
              {c.nombre} {c.apellido} · {c.cedula}
            </option>
          ))}
        </select>
      </label>
      <label>
        Método de pago
        <select
          required
          name={pago === fila?.id_metodo_pago ? undefined : 'id_metodo_pago'}
          value={pago}
          onChange={(e) => setPago(Number(e.target.value) || '')}
        >
          <option value="">Selecciona un método</option>
          {fila && !metodos.some((m) => m.id_metodo_pago === fila.id_metodo_pago) && (
            <option value={fila.id_metodo_pago}>{fila.metodo_pago_nombre} (inactivo)</option>
          )}
          {metodos.map((m) => (
            <option key={m.id_metodo_pago} value={m.id_metodo_pago}>
              {m.nombre}
            </option>
          ))}
        </select>
      </label>
      {lineas.map((l, i) => (
        <div className="linea" key={i}>
          <label>
            Plato
            <select
              required
              value={l.id_plato}
              onChange={(e) => modificar(i, { id_plato: Number(e.target.value) || '' })}
            >
              <option value="">Selecciona un plato</option>
              {l.id_plato && !disponibles.some((p) => p.id_plato === l.id_plato) ? (
                <option value={l.id_plato}>{l.nombre} (retirado)</option>
              ) : null}
              {disponibles.map((p) => (
                <option key={p.id_plato} value={p.id_plato}>
                  {p.nombre} ·{' '}
                  {dinero(!cambios && p.id_plato === l.id_plato ? l.precio_unitario : p.precio)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Cantidad
            <input
              type="number"
              required
              min="1"
              value={l.cantidad}
              onChange={(e) => modificar(i, { cantidad: e.target.value })}
            />
          </label>
          <button
            type="button"
            aria-label="Quitar plato"
            disabled={lineas.length === 1}
            onClick={() => setLineas(lineas.filter((_, j) => i !== j))}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => setLineas([...lineas, vacio()])}>
        <Plus />
        Añadir plato
      </button>
      {(!clientes.length || !metodos.length || !disponibles.length) && (
        <p>
          Para emitir una factura necesitas un cliente, un método de pago y un plato disponible.
        </p>
      )}
      {cambios && (
        <input
          type="hidden"
          name="detalles"
          value={JSON.stringify(
            lineas.map((l) => ({ id_plato: l.id_plato, cantidad: Number(l.cantidad) })),
          )}
        />
      )}
      {fila && cambios && <p>Al cambiar los platos se aplican los precios y el IVA actuales.</p>}
      {cambios
        ? totales(subtotal, impuesto, subtotal + impuesto)
        : totales(fila.subtotal, fila.iva, fila.total)}
    </>
  );
}
