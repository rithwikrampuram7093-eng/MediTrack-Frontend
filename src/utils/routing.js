export const ROLE_DASHBOARD_NAMES = {
  admin: 'dashboard',
  patient: 'portal-overview',
  doctor: 'doctor-dashboard',
  receptionist: 'receptionist-dashboard',
};

export function normalizeRole(role) {
  return typeof role === 'string' ? role.trim().toLowerCase() : '';
}

export function normalizeApiBaseUrl(value, fallback = 'http://localhost:5000') {
  const configured = typeof value === 'string' ? value.trim() : '';
  return (configured || fallback)
    .replace(/\/+$/, '')
    .replace(/\/api$/i, '');
}

export function getRoleDashboardName(role) {
  return ROLE_DASHBOARD_NAMES[normalizeRole(role)] || 'login';
}

export function parseHashRoute(hash = window.location.hash) {
  const hashValue = hash
    .replace(/^#\/?/, '')
    .split('?')[0]
    .replace(/^\/+|\/+$/g, '');
  const parts = hashValue.split('/').filter(Boolean);

  if (parts[0] === 'login') return { name: 'login', entityId: null };
  if (parts[0] === 'register') return { name: 'register', entityId: null };
  if (parts[0] === 'dashboard') return { name: 'dashboard', entityId: null };
  if (parts[0] === 'admin-dashboard') return { name: 'dashboard', entityId: null };
  if (parts[0] === 'doctor-dashboard') return { name: 'doctor-dashboard', entityId: null };
  if (parts[0] === 'receptionist-dashboard') {
    return { name: 'receptionist-dashboard', entityId: null };
  }
  if (parts[0] === 'profile') return { name: 'profile', entityId: null };
  if (parts[0] === 'patients') {
    if (parts[1] === 'add') return { name: 'add-patient', entityId: null };
    if (parts[1] === 'edit' && parts[2]) {
      return { name: 'edit-patient', entityId: decodeURIComponent(parts[2]) };
    }
    return { name: 'patients', entityId: null };
  }
  if (parts[0] === 'doctors') {
    if (parts[1] === 'add') return { name: 'doctor-add', entityId: null };
    if (parts[1] === 'edit' && parts[2]) {
      return { name: 'doctor-edit', entityId: decodeURIComponent(parts[2]) };
    }
    if (parts[1]) return { name: 'doctor-detail', entityId: decodeURIComponent(parts[1]) };
    return { name: 'doctors', entityId: null };
  }
  if (parts[0] === 'departments') return { name: 'departments', entityId: null };
  if (parts[0] === 'staff') return { name: 'staff', entityId: null };
  if (parts[0] === 'appointments') return { name: 'appointments', entityId: null };
  if (parts[0] === 'records') return { name: 'records', entityId: null };
  if (parts[0] === 'portal' && parts[1]) {
    const allowed = ['overview', 'history', 'appointments', 'prescriptions', 'reports', 'profile'];
    if (allowed.includes(parts[1])) {
      return { name: `portal-${parts[1]}`, entityId: null };
    }
  }

  return { name: null, entityId: null };
}

export function buildHash(name, entityId) {
  if (name === 'login') return '#/login';
  if (name === 'register') return '#/register';
  if (name === 'dashboard') return '#/dashboard';
  if (name === 'doctor-dashboard') return '#/doctor-dashboard';
  if (name === 'receptionist-dashboard') return '#/receptionist-dashboard';
  if (name === 'profile') return '#/profile';
  if (name === 'patients') return '#/patients';
  if (name === 'add-patient') return '#/patients/add';
  if (name === 'edit-patient' && entityId) {
    return `#/patients/edit/${encodeURIComponent(entityId)}`;
  }
  if (name === 'doctors') return '#/doctors';
  if (name === 'doctor-add') return '#/doctors/add';
  if (name === 'doctor-edit' && entityId) {
    return `#/doctors/edit/${encodeURIComponent(entityId)}`;
  }
  if (name === 'doctor-detail' && entityId) {
    return `#/doctors/${encodeURIComponent(entityId)}`;
  }
  if (name === 'departments') return '#/departments';
  if (name === 'staff') return '#/staff';
  if (name === 'appointments') return '#/appointments';
  if (name === 'records') return '#/records';
  if (name.startsWith('portal-')) return `#/portal/${name.slice(7)}`;
  return '#/login';
}

const COMMON_AUTHENTICATED_ROUTES = new Set(['profile']);

const ROLE_ALLOWED_ROUTES = {
  admin: new Set([
    'dashboard',
    'profile',
    'patients',
    'add-patient',
    'edit-patient',
    'doctors',
    'doctor-detail',
    'doctor-add',
    'doctor-edit',
    'departments',
    'staff',
    'appointments',
    'records',
  ]),
  patient: new Set([
    'dashboard',
    'portal-overview',
    'portal-history',
    'portal-appointments',
    'portal-prescriptions',
    'portal-reports',
    'portal-profile',
    'appointments',
    'doctors',
    'doctor-detail',
    'profile',
  ]),
  doctor: new Set([
    'dashboard',
    'doctor-dashboard',
    'profile',
    'patients',
    'doctors',
    'doctor-detail',
    'appointments',
    'records',
  ]),
  receptionist: new Set([
    'dashboard',
    'receptionist-dashboard',
    'profile',
    'patients',
    'add-patient',
    'edit-patient',
    'doctors',
    'doctor-detail',
    'appointments',
  ]),
};

export function isRouteAllowed(role, routeName) {
  if (!role || !routeName) return false;
  if (COMMON_AUTHENTICATED_ROUTES.has(routeName)) return true;
  return ROLE_ALLOWED_ROUTES[normalizeRole(role)]?.has(routeName) || false;
}

export function resolveEffectiveRoute({ isAuthenticated, user, route }) {
  if (!isAuthenticated) {
    return route.name === 'register'
      ? { name: 'register', entityId: null }
      : { name: 'login', entityId: null };
  }

  if (!user?.role) {
    return { name: 'login', entityId: null };
  }

  const role = normalizeRole(user.role);
  const dashboardName = getRoleDashboardName(role);
  if (!route.name || route.name === 'login' || route.name === 'register') {
    return { name: dashboardName, entityId: null };
  }

  if (route.name === 'dashboard') {
    return { name: dashboardName, entityId: null };
  }

  if (!isRouteAllowed(role, route.name)) {
    return { name: dashboardName, entityId: null };
  }

  return route;
}
