const express = require('express');
const session = require('express-session');
const { randomBytes } = require('node:crypto');
const path = require('node:path');
const esbuild = require('esbuild');

async function crearPanel(api) {
  const panel = express();
  panel.disable('x-powered-by');
  const carpeta = path.join(__dirname, '../frontend');
  const bundle = await esbuild.build({
    entryPoints: [path.join(carpeta, 'app.jsx')],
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

  const clave = process.env.ADMIN_PASSWORD;
  const usuario = process.env.ADMIN_USER || 'admin';
  if (clave) {
    panel.use(
      session({
        name: 'sazon.sid',
        secret: randomBytes(32).toString('hex'),
        resave: false,
        saveUninitialized: false,
        cookie: { httpOnly: true, sameSite: 'strict', maxAge: 8 * 3600000 },
      }),
    );
    panel.post('/sesion', express.json(), (req, res) => {
      if (req.body?.usuario !== usuario || req.body?.clave !== clave) {
        return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
      }
      req.session.usuario = usuario;
      res.json({ data: usuario });
    });
    panel.delete('/sesion', (req, res) => {
      req.session.destroy(() => res.json({ data: null }));
    });
    panel.use('/api', (req, res, next) => {
      if (req.session.usuario) return next();
      res.status(401).json({ success: false, error: 'Inicia sesión para continuar' });
    });
  }
  panel.get('/sesion', (req, res) =>
    res.set('Cache-Control', 'no-store').json({
      data: {
        requiereLogin: Boolean(clave),
        usuario: req.session?.usuario,
        iva: Number.parseFloat(process.env.IVA_RATE) || 0.15,
      },
    }),
  );
  panel.use(api);
  return panel;
}

module.exports = crearPanel;
