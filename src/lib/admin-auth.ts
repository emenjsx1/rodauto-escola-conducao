const ADMIN_CREDENTIALS = {
  username: 'admin',
  password: '1234'
};

export function authenticateAdmin(username: string, password: string): boolean {
  return username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password;
}

export function setAdminAuthenticated(value: boolean) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('rodauto_admin_auth', value ? 'true' : 'false');
  }
}

export function isAdminAuthenticated(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem('rodauto_admin_auth') === 'true';
}

export function logoutAdmin() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('rodauto_admin_auth');
  }
}