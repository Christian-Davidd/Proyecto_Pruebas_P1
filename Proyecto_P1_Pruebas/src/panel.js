const express = require('express');
const session = require('express-session');
const { randomBytes } = require('node:crypto');
const path = require('node:path');
const esbuild = require('esbuild');

const USUARIO = 'admin';
const CLAVE = 'prueba123';
const COOKIE_SESION = 'sazon.sid';

async function crearPanel(api) {
  const panel = express();
  panel.disable('x-powered-by');
  const carpeta = path.join(__dirname, '../frontend');
  const bundle = await esbuild.build({
    entryPoints: [path.join(carpeta, 'app.js')],
    loader: { '.js': 'jsx' },
    bundle: true,
    minify: true,
    write: false,
    jsx: 'automatic',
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
      cookie: { httpOnly: true, sameSite: 'strict', maxAge: 8 * 3600000 },
    }),
  );
  panel.post('/sesion', express.json(), (req, res, next) => {
    const { usuario, clave } = req.body || {};
    if (typeof usuario !== 'string' || !usuario.trim() || typeof clave !== 'string' || !clave.trim()) {
      return res.status(400).json({ error: 'Completa el usuario y la contraseña.' });
    }
    if (usuario.trim() !== USUARIO || clave !== CLAVE) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
    }
    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.usuario = USUARIO;
      req.session.save((errorGuardado) => {
        if (errorGuardado) return next(errorGuardado);
        res.json({ data: USUARIO });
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
