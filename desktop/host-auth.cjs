const CREDENTIAL_ENV = 'VRMPET3D_DESKTOP_CREDENTIAL';
const COOKIE_NAME = 'dsh-desktop-session';
const credentialPattern = /^[A-Za-z0-9_-]{43}$/;
const loopback = new Set(['127.0.0.1', '[::1]']);

function credentialFor(request, pageUrl) {
  const url = new URL(pageUrl);
  if (!loopback.has(url.hostname) || request.headers.host !== url.host) return undefined;
  const cookie = request.headers.cookie;
  if (typeof cookie !== 'string') return undefined;
  const values = cookie.split(';').map((part) => part.trim())
    .filter((part) => part.startsWith(COOKIE_NAME + '='))
    .map((part) => part.slice(COOKIE_NAME.length + 1));
  return values.length === 1 && credentialPattern.test(values[0]) ? values[0] : undefined;
}

function installHostAuth(session, pageUrl, credential) {
  if (!credentialPattern.test(credential || '')) return;
  const { origin, hostname } = new URL(pageUrl);
  if (!loopback.has(hostname)) return;
  // Keep Desktop's private session out of the renderer and Chromium's cookie jar.
  session.webRequest.onBeforeSendHeaders((details, done) => {
    const { requestHeaders } = details;
    const request = new URL(details.url);
    if (request.origin === origin && request.pathname.startsWith('/vrmpet3d/')) {
      const header = Object.keys(requestHeaders).find((name) => name.toLowerCase() === 'cookie') || 'Cookie';
      const cookies = (requestHeaders[header] || '').split(';').map((part) => part.trim())
        .filter((part) => part && !part.startsWith(COOKIE_NAME + '='));
      requestHeaders[header] = [...cookies, COOKIE_NAME + '=' + credential].join('; ');
    }
    done({ requestHeaders });
  });
}

module.exports = { CREDENTIAL_ENV, credentialFor, installHostAuth };
