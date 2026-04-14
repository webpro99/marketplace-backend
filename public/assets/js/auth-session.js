(function(global) {
  const SESSION_KEY = 'authSession';
  const LEGACY_KEYS = ['token', 'username', 'role', 'user'];
  const DEFAULT_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

  function decodeTokenPayload(token) {
    try {
      const payload = token.split('.')[1];
      if (!payload) return null;
      const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
      return JSON.parse(atob(padded));
    } catch (error) {
      return null;
    }
  }

  function getExpiryIso(token) {
    const payload = decodeTokenPayload(token);
    if (!payload || !payload.exp) return null;
    return new Date(payload.exp * 1000).toISOString();
  }

  function isExpired(session) {
    if (!session || !session.expiresAt) return false;
    const expiresAt = new Date(session.expiresAt).getTime();
    if (Number.isNaN(expiresAt)) return false;
    return Date.now() >= expiresAt;
  }

  function syncLegacyKeys(session) {
    if (!session || !session.token) {
      LEGACY_KEYS.forEach(function(key) {
        localStorage.removeItem(key);
      });
      return;
    }

    localStorage.setItem('token', session.token);
    localStorage.setItem('username', session.username || '');
    localStorage.setItem('role', session.role || '');
    localStorage.setItem('user', JSON.stringify(session.user || {}));
  }

  function normalizeSession(payload, options) {
    const opts = options || {};
    const user = payload.user || {};
    return {
      token: payload.token,
      user: user,
      username: user.username || payload.username || '',
      role: user.role || payload.role || '',
      rememberMe: Boolean(opts.rememberMe),
      issuedAt: opts.issuedAt || new Date().toISOString(),
      expiresAt: opts.expiresAt || getExpiryIso(payload.token) || new Date(Date.now() + DEFAULT_DURATION_MS).toISOString()
    };
  }

  function saveAuthSession(payload, options) {
    if (!payload || !payload.token) return null;
    const session = normalizeSession(payload, options);
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    syncLegacyKeys(session);
    return session;
  }

  function restoreLegacySession() {
    const token = localStorage.getItem('token');
    if (!token) return null;

    let user = null;
    try {
      user = JSON.parse(localStorage.getItem('user') || 'null');
    } catch (error) {
      user = null;
    }

    const session = normalizeSession({
      token: token,
      user: user || {
        username: localStorage.getItem('username') || '',
        role: localStorage.getItem('role') || ''
      }
    });

    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    syncLegacyKeys(session);
    return session;
  }

  function getAuthSession() {
    let session = null;

    try {
      session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    } catch (error) {
      session = null;
    }

    if (!session || !session.token) {
      session = restoreLegacySession();
    }

    if (isExpired(session)) {
      clearAuthSession();
      return null;
    }

    if (session) {
      syncLegacyKeys(session);
    }

    return session;
  }

  function clearAuthSession() {
    localStorage.removeItem(SESSION_KEY);
    LEGACY_KEYS.forEach(function(key) {
      localStorage.removeItem(key);
    });
  }

  function getRedirectForRole(role) {
    switch ((role || '').toLowerCase()) {
      case 'supplier':
        return 'supplier.html';
      case 'importer':
        return 'importer.html';
      case 'admin':
        return 'admin.html';
      default:
        return 'shop.html';
    }
  }

  global.AuthSession = {
    clearAuthSession: clearAuthSession,
    getAuthSession: getAuthSession,
    getRedirectForRole: getRedirectForRole,
    isExpired: isExpired,
    saveAuthSession: saveAuthSession
  };
})(window);
