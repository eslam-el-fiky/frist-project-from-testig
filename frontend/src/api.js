const API_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

export function imageUrl(url) {
  if (!url || !API_URL) return '';
  const imagePath = /^https?:\/\//i.test(url) ? new URL(url).pathname : url;
  return `${API_URL}${imagePath.startsWith('/') ? imagePath : `/${imagePath}`}`;
}

export async function request(path, { token, ...options } = {}) {
  if (!API_URL) {
    throw new Error('Set VITE_API_URL to the base URL of the Express API.');
  }
  const headers = new Headers(options.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const details = Array.isArray(data.data)
      ? data.data.map(item => item.msg).filter(Boolean).join(' ')
      : '';
    throw new Error(details || data.message || `Request failed (${response.status}).`);
  }
  return data;
}
