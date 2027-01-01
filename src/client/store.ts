export const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* وضع خاص */ } },
  del(k: string) { try { localStorage.removeItem(k); } catch { /* */ } },
};
