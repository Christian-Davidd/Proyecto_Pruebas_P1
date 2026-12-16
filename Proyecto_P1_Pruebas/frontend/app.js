import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ChefHat,
  Users,
  Utensils,
  ReceiptText,
  CreditCard,
  Plus,
  Search,
  Pencil,
  Trash2,
  LogOut,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowDownUp,
  Eye,
  CalendarDays,
} from 'lucide-react';
import Factura from './factura.js';

const secciones = [
  {
    ruta: 'clientes',
    titulo: 'Clientes',
    nombre: 'cliente',
    id: 'id_cliente',
    icono: Users,
    columnas: ['Cliente', 'Cédula', 'Teléfono', 'Correo electrónico'],
    campos: [
      ['nombre', 'Nombre', 100],
      ['apellido', 'Apellido', 100],
      ['cedula', 'Cédula', 10],
      ['telefono', 'Teléfono', 15, true],
      ['correo', 'Correo electrónico', 120, true],
      ['direccion', 'Dirección', 200, true],
    ],
  },
  {
    ruta: 'platos',
    titulo: 'Platos',
    nombre: 'plato',
    id: 'id_plato',
    icono: Utensils,
    columnas: ['Plato', 'Categoría', 'Precio', 'Estado'],
    campos: [
      ['nombre', 'Nombre', 100],
      ['categoria', 'Categoría', 50],
      ['precio', 'Precio ($)'],
      ['descripcion', 'Descripción', undefined, true],
    ],
  },
  {
    ruta: 'facturas',
    titulo: 'Facturas',
    nombre: 'factura',
    id: 'id_factura',
    icono: ReceiptText,
    columnas: ['Factura', 'Cliente', 'Pago', 'Total', 'Estado'],
  },
  {
    ruta: 'metodos-pago',
    titulo: 'Métodos de pago',
    nombre: 'método de pago',
    id: 'id_metodo_pago',
    icono: CreditCard,
    columnas: ['Método de pago', 'Descripción'],
    campos: [
      ['nombre', 'Nombre', 50],
      ['descripcion', 'Descripción', 200, true],
    ],
  },
];
const dinero = (valor) => '$' + Number(valor).toFixed(2);
const fecha = (valor) => new Date(valor).toLocaleDateString('es-EC');
const normalizar = (texto) =>
  texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

async function pedir(url, method = 'GET', data) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (res.status === 401 && url.startsWith('/api/')) location.reload();
  const resultado = await res.json();
  if (!res.ok) throw new Error(resultado.error || 'No se pudo completar la operación');
  return resultado.data;
}

function Marca() {
  return (
    <div className="marca">
      <span>
        <ChefHat size={25} />
      </span>
      Sazón
    </div>
  );
}

function Login({ entrar }) {
  const [error, setError] = useState('');
  const [faltan, setFaltan] = useState({});
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const { usuario, clave } = Object.fromEntries(new FormData(formulario));
    const camposVacios = { usuario: !usuario.trim(), clave: !clave.trim() };
    setFaltan(camposVacios);
    setError('');
    if (camposVacios.usuario || camposVacios.clave) {
      formulario.elements.namedItem(camposVacios.usuario ? 'usuario' : 'clave').focus();
      return;
    }
    setEnviando(true);
    try {
      entrar(await pedir('/sesion', 'POST', { usuario, clave }));
    } catch (e) {
      setError(e.message);
      setEnviando(false);
    }
  }

  function limpiarError(evento) {
    setFaltan({ ...faltan, [evento.target.name]: false });
    setError('');
  }

  return (
    <main className="acceso">
      <form className="login tarjeta" aria-labelledby="titulo-login" noValidate onSubmit={enviar}>
        <Marca />
        <h1 id="titulo-login">Iniciar sesión</h1>
        <label>
          Usuario
          <input
            name="usuario"
            autoComplete="username"
            required
            aria-invalid={faltan.usuario || undefined}
            aria-describedby={faltan.usuario ? 'error-usuario' : undefined}
            onChange={limpiarError}
          />
          {faltan.usuario && <span id="error-usuario" role="alert">Ingresa el usuario.</span>}
        </label>
        <label>
          Contraseña
          <input
            name="clave"
            type="password"
            autoComplete="current-password"
            required
            aria-invalid={faltan.clave || undefined}
            aria-describedby={faltan.clave ? 'error-clave' : undefined}
            onChange={limpiarError}
          />
          {faltan.clave && <span id="error-clave" role="alert">Ingresa la contraseña.</span>}
        </label>
        {error && <p className="login-error" role="alert">{error}</p>}
        <button className="principal" disabled={enviando}>
          {enviando ? 'Ingresando…' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}

function columnas(ruta, fila) {
  switch (ruta) {
    case 'clientes':
      return [fila.nombre + ' ' + fila.apellido, fila.cedula, fila.telefono, fila.correo];
    case 'platos':
      return [
        fila.nombre,
        fila.categoria,
        dinero(fila.precio),
        fila.disponibilidad ? 'Disponible' : 'Fuera de carta',
      ];
    case 'facturas':
      return [
        fila.numero_factura,
        fila.cliente_nombre + ' ' + fila.cliente_apellido,
        fila.metodo_pago_nombre,
        dinero(fila.total),
        fila.estado,
      ];
    default:
      return [fila.nombre, fila.descripcion];
  }
}

function Ventana({ config, accion, fila, cerrar, actualizar, iva }) {
  const ref = useRef(null);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const { ruta, nombre, id, campos } = config;
  const borrar = accion === 'borrar';
  const ver = accion === 'ver';
  const verbo = ruta === 'facturas' ? 'Anular' : ruta === 'platos' ? 'Retirar' : 'Eliminar';
  const titulo = borrar ? verbo : ver ? 'Detalle de' : fila ? 'Editar' : 'Nuevo';
  useEffect(() => {
    ref.current.showModal();
  }, []);

  async function guardar(evento) {
    evento.preventDefault();
    if (ver) return cerrar();
    const datos = Object.fromEntries(new FormData(evento.target));
    for (const key in datos) datos[key] = datos[key].trim();
    if (datos.detalles) datos.detalles = JSON.parse(datos.detalles);
    if (datos.disponibilidad) datos.disponibilidad = datos.disponibilidad === 'true';
    setOcupado(true);
    try {
      await pedir(
        '/api/' + ruta + (fila ? '/' + fila[id] : ''),
        borrar ? 'DELETE' : fila ? 'PUT' : 'POST',
        borrar ? undefined : datos,
      );
      actualizar();
    } catch (e) {
      setError(e.message);
      setOcupado(false);
    }
  }
  return (
    <dialog
      ref={ref}
      onCancel={(e) => (ocupado ? e.preventDefault() : cerrar())}
      aria-labelledby="titulo"
    >
      <form onSubmit={guardar}>
        <div className="fila">
          <h2 id="titulo">
            {!fila && !campos ? 'Nueva' : titulo} {nombre}
          </h2>
          <button type="button" disabled={ocupado} aria-label="Cerrar" onClick={cerrar}>
            <X />
          </button>
        </div>
        {borrar ? (
          <p>
            ¿{verbo} <strong>{columnas(ruta, fila)[0]}</strong>
            {ruta === 'platos' ? ' de la carta' : ''}?
          </p>
        ) : !campos ? (
          <Factura {...{ fila, ver, iva, pedir, dinero, fecha }} />
        ) : (
          <div className="campos">
            {campos.map(([key, texto, max, opcional]) => (
              <label key={key}>
                {texto}
                {!opcional && !ver && ' *'}
                <input
                  name={key}
                  defaultValue={fila?.[key] ?? ''}
                  readOnly={ver}
                  required={!opcional}
                  maxLength={max}
                  type={key === 'precio' ? 'number' : key === 'correo' ? 'email' : 'text'}
                  {...(key === 'precio' && { min: 0.01, step: 0.01, max: 99999999.99 })}
                  {...(key === 'cedula' && {
                    pattern: '[0-9]{10}',
                    inputMode: 'numeric',
                    title: 'Ingresa 10 dígitos',
                  })}
                />
              </label>
            ))}
            {fila && ruta === 'platos' && (
              <label>
                Estado
                <select
                  name="disponibilidad"
                  disabled={ver}
                  defaultValue={String(fila.disponibilidad)}
                >
                  <option value="true">Disponible</option>
                  <option value="false">Fuera de carta</option>
                </select>
              </label>
            )}
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        <footer>
          {!ver && (
            <button type="button" disabled={ocupado} onClick={cerrar}>
              Cancelar
            </button>
          )}
          <button className="principal" disabled={ocupado}>
            {ver ? 'Cerrar' : borrar ? verbo : 'Guardar'}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

function Listado({ config, iva }) {
  const { ruta, titulo, nombre, id } = config;
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [buscar, setBuscar] = useState('');
  const [orden, setOrden] = useState('recientes');
  const [pagina, setPagina] = useState(1);
  const [modal, setModal] = useState(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let activo = true;
    setError('');
    pedir('/api/' + ruta)
      .then((rows) => {
        if (activo) setDatos(rows);
      })
      .catch((e) => {
        if (activo) setError(e.message);
      });
    return () => {
      activo = false;
    };
  }, [ruta, version]);
  const filas = (datos || [])
    .filter((f) =>
      normalizar(
        columnas(ruta, f).join(' ') +
          ' ' +
          (f.descripcion || f.direccion || f.cliente_cedula || ''),
      ).includes(normalizar(buscar.trim())),
    )
    .sort((a, b) =>
      orden === 'az'
        ? columnas(ruta, a)[0].localeCompare(columnas(ruta, b)[0], 'es')
        : orden === 'recientes'
          ? b[id] - a[id]
          : a[id] - b[id],
    );
  const paginas = Math.max(1, Math.ceil(filas.length / 8));
  const actual = Math.min(pagina, paginas);
  const inicio = (actual - 1) * 8;
  function recargar() {
    setModal(null);
    setDatos(null);
    setVersion((v) => v + 1);
    if (modal && !modal.fila) {
      setBuscar('');
      setPagina(1);
      setOrden('recientes');
    }
  }
  return (
    <main>
      <div className="fila cabecera">
        <h1>
          {titulo} <small>{datos?.length}</small>
        </h1>
        <button className="principal" onClick={() => setModal({ accion: 'crear' })}>
          <Plus />
          {ruta === 'facturas' ? 'Nueva' : 'Nuevo'} {nombre}
        </button>
      </div>
      <section className="tarjeta">
        <div className="fila filtros">
          <div className="control">
            <Search />
            <input
              type="search"
              placeholder={
                ruta === 'clientes'
                  ? 'Buscar por nombre, cédula o correo'
                  : 'Buscar en ' + titulo.toLowerCase()
              }
              aria-label="Buscar"
              value={buscar}
              onChange={(e) => {
                setBuscar(e.target.value);
                setPagina(1);
              }}
            />
          </div>
          <div className="control">
            <ArrowDownUp />
            <select
              aria-label="Ordenar"
              value={orden}
              onChange={(e) => {
                setOrden(e.target.value);
                setPagina(1);
              }}
            >
              <option value="recientes">Más recientes</option>
              <option value="antiguos">Más antiguos</option>
              <option value="az">A a Z</option>
            </select>
          </div>
        </div>
        <div className="tabla">
          <table>
            <thead>
              <tr>
                {config.columnas.map((c) => (
                  <th key={c}>{c}</th>
                ))}
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filas.slice(inicio, inicio + 8).map((f) => {
                const editable = f.estado !== 'ANULADA';
                const Icono = config.icono;
                return (
                  <tr key={f[id]}>
                    {columnas(ruta, f).map((valor, i) => (
                      <td key={i} data-label={config.columnas[i]}>
                        {i === 0 ? (
                          <div className="identidad">
                            <span className={'avatar color' + (f[id] % 5)}>
                              {ruta === 'clientes' ? (
                                (f.nombre[0] + f.apellido[0]).toUpperCase()
                              ) : (
                                <Icono />
                              )}
                            </span>
                            <div>
                              {valor}
                              {f.fecha_emision && <time>{fecha(f.fecha_emision)}</time>}
                            </div>
                          </div>
                        ) : config.columnas[i] === 'Estado' ? (
                          <span
                            className={
                              editable && f.disponibilidad !== false ? 'activo' : 'inactivo'
                            }
                          >
                            {valor}
                          </span>
                        ) : (
                          valor || '—'
                        )}
                      </td>
                    ))}
                    <td>
                      <div className="acciones">
                        {[
                          ['ver', 'Ver', Eye],
                          ['editar', 'Editar', Pencil],
                          [
                            'borrar',
                            ruta === 'facturas'
                              ? 'Anular'
                              : ruta === 'platos'
                                ? 'Retirar'
                                : 'Eliminar',
                            Trash2,
                          ],
                        ].map(
                          ([accion, label, Icon]) =>
                            (accion === 'ver' ||
                              (editable &&
                                (accion !== 'borrar' || f.disponibilidad !== false))) && (
                              <button
                                key={accion}
                                title={label}
                                aria-label={label}
                                className={accion}
                                onClick={() => setModal({ accion, fila: f })}
                              >
                                <Icon />
                              </button>
                            ),
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {error ? (
          <p role="alert">
            {error} <button onClick={recargar}>Reintentar</button>
          </p>
        ) : (
          !filas.length && (
            <p>
              {!datos ? 'Cargando…' : buscar ? 'Sin coincidencias' : 'Todavía no hay registros'}
            </p>
          )
        )}
        <div className="fila pie">
          <span>
            {filas.length ? inicio + 1 : 0}–{Math.min(inicio + 8, filas.length)} de {filas.length}{' '}
            registros
          </span>
          <div className="acciones">
            <button
              aria-label="Anterior"
              disabled={actual === 1}
              onClick={() => setPagina(actual - 1)}
            >
              <ChevronLeft />
            </button>
            <b>{actual}</b>
            <button
              aria-label="Siguiente"
              disabled={actual === paginas}
              onClick={() => setPagina(actual + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      </section>
      {modal && (
        <Ventana
          {...modal}
          config={config}
          iva={iva}
          cerrar={() => setModal(null)}
          actualizar={recargar}
        />
      )}
    </main>
  );
}

function App() {
  const [sesion, setSesion] = useState(null);
  const [config, seleccionar] = useState(secciones[0]);
  useEffect(() => {
    pedir('/sesion')
      .then(setSesion)
      .catch(() => setSesion({ error: true }));
  }, []);
  if (!sesion) return null;
  if (sesion.error)
    return (
      <p>
        No se pudo conectar. <button onClick={() => location.reload()}>Reintentar</button>
      </p>
    );
  if (!sesion.usuario)
    return <Login entrar={(usuario) => setSesion({ ...sesion, usuario })} />;
  return (
    <>
      <header>
        <div className="barra">
          <Marca />
          <nav>
            {secciones.map((s) => (
              <button
                key={s.ruta}
                aria-current={s === config ? 'page' : undefined}
                onClick={() => seleccionar(s)}
              >
                <s.icono />
                {s.titulo}
              </button>
            ))}
          </nav>
          <div className="acciones">
            <time>
              <CalendarDays />
              {new Date().toLocaleDateString('es-EC', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </time>
            <button
              className="salir"
              onClick={async () => {
                await pedir('/sesion', 'DELETE');
                location.reload();
              }}
            >
              <LogOut />
              Salir
            </button>
          </div>
        </div>
      </header>
      <Listado config={config} key={config.ruta} iva={sesion.iva} />
    </>
  );
}
createRoot(document.getElementById('root')).render(<App />);
