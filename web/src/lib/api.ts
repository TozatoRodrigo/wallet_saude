import { getAccessToken, getRefreshToken, setTokens, clearTokens } from '@/lib/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export function getApiUrl(path: string): string {
  const base = API_URL.replace(/\/$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}

/**
 * Fetch com renovação automática de token: em 401 tenta refresh e repete a requisição uma vez.
 * Se o refresh falhar, limpa os tokens e lança erro (sessão expirada).
 */
export async function fetchWithAuth(path: string, init?: RequestInit): Promise<Response> {
  const url = getApiUrl(path);
  const token = getAccessToken();
  const headers = new Headers(init?.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let res = await fetch(url, { ...init, headers });

  if (res.status === 401) {
    const refresh = getRefreshToken();
    if (!refresh) {
      clearTokens();
      throw new Error('Sessão expirada. Faça login novamente.');
    }
    const refreshRes = await fetch(getApiUrl('/v1/auth/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh }),
    });
    if (!refreshRes.ok) {
      clearTokens();
      throw new Error('Sessão expirada. Faça login novamente.');
    }
    const data = (await refreshRes.json()) as { accessToken?: string; refreshToken?: string };
    if (data.accessToken) {
      setTokens(data.accessToken, data.refreshToken);
    }
    headers.set('Authorization', `Bearer ${data.accessToken}`);
    res = await fetch(url, { ...init, headers });
  }

  return res;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, ...init } = options;
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  headers.set('Content-Type', 'application/json');
  const res = await fetch(getApiUrl(path), { ...init, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error((err as { message?: string }).message || res.statusText);
  }
  return res.json() as Promise<T>;
}
