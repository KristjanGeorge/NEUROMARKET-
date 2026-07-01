'use client';

const JWT_KEY = 'neuromarket_jwt';
const DID_KEY = 'neuromarket_did';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(JWT_KEY);
}

export function getDid(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(DID_KEY);
}

export function setSession(jwt: string, did: string) {
  localStorage.setItem(JWT_KEY, jwt);
  localStorage.setItem(DID_KEY, did);
}

export function clearSession() {
  localStorage.removeItem(JWT_KEY);
  localStorage.removeItem(DID_KEY);
}

export function isLoggedIn(): boolean {
  return !!getToken();
}
