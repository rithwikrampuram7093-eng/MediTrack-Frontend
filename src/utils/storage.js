import { normalizeUser } from './auth';

const TOKEN_KEY = 'meditrack_token';
const USER_KEY = 'meditrack_user';

// Uses sessionStorage so tokens clear automatically when the browser tab closes,
// reducing persistent exposure compared to localStorage while keeping refreshes logged in.
export const authStorage = {
  getToken() {
    try {
      return window.sessionStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },

  getUser() {
    try {
      const raw = window.sessionStorage.getItem(USER_KEY);
      return raw ? normalizeUser(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  },

  saveSession(token, user) {
    try {
      window.sessionStorage.setItem(TOKEN_KEY, token);
      window.sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      // Ignore storage quota/access errors gracefully
    }
  },

  clearSession() {
    try {
      window.sessionStorage.removeItem(TOKEN_KEY);
      window.sessionStorage.removeItem(USER_KEY);
    } catch {
      // Ignore storage access errors gracefully
    }
  },
};
