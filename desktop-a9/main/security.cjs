"use strict";
const { session } = require('electron');

/** Content-Security-Policy. Dev mode needs inline scripts for Vite's React refresh. */
function buildCsp(isProd) {
  const script = isProd ? "'self'" : "'self' 'unsafe-inline'";
  const connect = isProd ? "'self'" : "'self' ws://127.0.0.1:5174 http://127.0.0.1:5174";
  return `default-src 'self'; script-src ${script}; style-src 'self' 'unsafe-inline'; ` +
    `img-src 'self' data:; connect-src ${connect}; object-src 'none'; base-uri 'none'; form-action 'none'`;
}

/** Denies every permission request and attaches a CSP to all responses. */
function configureSecurity({ isProd }) {
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  ses.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: { ...details.responseHeaders, 'Content-Security-Policy': [buildCsp(isProd)] }
    });
  });
}

module.exports = { buildCsp, configureSecurity };
