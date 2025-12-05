/**
 * Small auth utilities used by the frontend.
 * - isAuthenticated() checks whether both token and userId are present in localStorage
 * - clearAuth() removes common auth keys from localStorage and notifies the app
 */

export function isAuthenticated(): boolean {
  try {
    const token = localStorage.getItem('token');
    const userId = localStorage.getItem('userId');
    return Boolean(token && userId);
  } catch (e) {
    return false;
  }
}

export function clearAuth(): void {
  try {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('role');
    localStorage.removeItem('user');
  } catch (e) {
    // ignore
  }

  // notify same-tab listeners (some browsers don't trigger 'storage' for same window)
  try { window.dispatchEvent(new Event('user:changed')); } catch (e) {}
}

export default { isAuthenticated, clearAuth };
