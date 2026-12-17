const express = require('express');
const session = require('express-session');
const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const path = require('node:path');
const esbuild = require('esbuild');
const { pool } = require('./config/database');
const { cabecerasSeguridad, limitarIntentos } = require('./middlewares/seguridad.middleware');

const COOKIE_SESION = 'sazon.sid';
const derivarHash = promisify(scrypt);
const OPCIONES_SCRYPT = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const SAL_SIN_USUARIO = randomBytes(16);

async function crearPanel(api) {
  const panel = express();
  panel.disable('x-powered-by');
  panel.use(cabecerasSeguridad);
  const carpeta = path.join(__dirname, '../frontend');
  const bundle = await esbuild.build({
    entryPoints: [path.join(carpeta, 'app.js')],
    loader: { '.js': 'jsx' },
    bundle: true,
    minify: true,
    write: false,
    jsx: 'automatic',
    legalComments: 'none',
    lineLimit: 100,
  });
  panel.get('/app.js', (req, res) => res.type('js').send(bundle.outputFiles[0].text));
  panel.get('/', (req, res, next) => {
    if (!req.accepts('html') || !req.headers.accept?.includes('text/html')) return next();
    res.sendFile(path.join(carpeta, 'index.html'));
  });
  panel.get('/estilos.css', (req, res) => res.sendFile(path.join(carpeta, 'estilos.css')));

  panel.use(
    session({
      name: COOKIE_SESION,
      secret: randomBytes(32).toString('hex'),
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 8 * 3600000,
      },
    }),
  );
  panel.post('/sesion', limitarIntentos(), express.json(), async (req, res, next) => {
    const { usuario, clave } = req.body || {};
    if (typeof usuario !== 'string' || !usuario.trim() || typeof clave !== 'string' || !clave.trim()) {
      return res.status(400).json({ error: 'Completa el usuario y la contraseña.' });
    }
    const { rows: [cuenta] } = await pool.query(
      'SELECT usuario, sal, contrasena_hash FROM usuario WHERE usuario = $1',
      [usuario.trim()]
    );
    const hash = await derivarHash(clave, cuenta?.sal ?? SAL_SIN_USUARIO, 32, OPCIONES_SCRYPT);
    if (!cuenta || !timingSafeEqual(hash, cuenta.contrasena_hash)) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
    }
    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.usuario = cuenta.usuario;
      req.session.save((errorGuardado) => {
        if (errorGuardado) {
          // Evita que express-session intente guardar la sesión al enviar el error.
          return req.session.destroy(() => next(errorGuardado));
        }
        res.json({ data: cuenta.usuario });
      });
    });
  });
  panel.delete('/sesion', (req, res, next) => {
    req.session.destroy((error) => {
      if (error) return next(error);
      res.clearCookie(COOKIE_SESION).json({ data: null });
    });
  });
  panel.use('/api', (req, res, next) => {
    if (req.session.usuario) return next();
    res.status(401).json({ success: false, error: 'Inicia sesión para continuar' });
  });
  panel.get('/sesion', (req, res) =>
    res.set('Cache-Control', 'no-store').json({
      data: {
        usuario: req.session.usuario,
        iva: Number.parseFloat(process.env.IVA_RATE) || 0.15,
      },
    }),
  );
  panel.use(api);
  panel.use((err, req, res, next) => {
    const estado = err.status || 500;
    res.status(estado).json({ error: estado === 400 ? 'La solicitud no es válida.' : 'No se pudo completar la operación.' });
  });
  return panel;
}

module.exports = crearPanel;
