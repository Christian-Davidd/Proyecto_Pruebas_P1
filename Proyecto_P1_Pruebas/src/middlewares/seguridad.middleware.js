// Cabeceras de seguridad y límite de intentos de inicio de sesión.
// Corrigen las alertas de OWASP ZAP sobre el panel y la API.

const POLITICA_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

function cabecerasSeguridad(req, res, next) {
  res.set({
    'Content-Security-Policy': POLITICA_CSP,
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Cache-Control': 'no-store',
  });
  if (req.secure) {
    res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

function limitarIntentos({ maximo = 5, ventanaMs = 15 * 60 * 1000 } = {}) {
  const intentos = new Map();
  const middleware = (req, res, next) => {
    const clave = req.ip;
    const ahora = Date.now();
    const registro = intentos.get(clave);
    if (registro && ahora - registro.inicio > ventanaMs) intentos.delete(clave);
    const actual = intentos.get(clave);
    if (actual && actual.fallos >= maximo) {
      const espera = Math.ceil((actual.inicio + ventanaMs - ahora) / 1000);
      res.set('Retry-After', String(espera));
      return res.status(429).json({ error: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.' });
    }
    res.on('finish', () => {
      if (res.statusCode === 401) {
        const previo = intentos.get(clave);
        if (previo) previo.fallos += 1;
        else intentos.set(clave, { fallos: 1, inicio: Date.now() });
      } else if (res.statusCode < 400) {
        intentos.delete(clave);
      }
    });
    next();
  };
  middleware.reiniciar = () => intentos.clear();
  return middleware;
}

module.exports = { cabecerasSeguridad, limitarIntentos, POLITICA_CSP };
