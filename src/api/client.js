import { authStorage } from '../utils/storage';
import { normalizeApiBaseUrl } from '../utils/routing';
import { normalizeAuthResponse } from '../utils/auth';
import { paginateStaffAccounts } from '../utils/staff';

export const API_BASE_URL = normalizeApiBaseUrl(
  import.meta.env.VITE_API_URL,
  import.meta.env.PROD
    ? 'https://meditrack1-1.onrender.com'
    : 'http://localhost:5000'
);

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function queryString(params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  }
  const encoded = query.toString();
  return encoded ? `?${encoded}` : '';
}

async function request(path, { method = 'GET', body, auth = false } = {}) {
  const headers = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = authStorage.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      `Unable to reach the MediTrack server (${API_BASE_URL}). Please make sure the backend is running.`,
      0
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data && data.message) || `Request failed with status ${response.status}.`;

    if (auth && response.status === 401 && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler(message);
    }

    throw new ApiError(message, response.status);
  }

  return data;
}

export const authApi = {
  register(payload) {
    return request('/api/auth/register', {
      method: 'POST',
      body: payload,
    }).then(normalizeAuthResponse);
  },

  login(payload) {
    return request('/api/auth/login', {
      method: 'POST',
      body: payload,
    }).then(normalizeAuthResponse);
  },

  getCurrentUser() {
    return request('/api/auth/me', { auth: true });
  },

  updateProfile(payload) {
    return request('/api/auth/me', {
      method: 'PATCH',
      body: payload,
      auth: true,
    });
  },

  changePassword(payload) {
    return request('/api/auth/password', {
      method: 'PATCH',
      body: payload,
      auth: true,
    });
  },
};

export const patientApi = {
  getAll() {
    return request('/api/patients', { auth: true });
  },

  getById(id) {
    return request(`/api/patients/${encodeURIComponent(id)}`, { auth: true });
  },

  create(payload) {
    return request('/api/patients', {
      method: 'POST',
      body: payload,
      auth: true,
    });
  },

  update(id, payload) {
    return request(`/api/patients/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
      auth: true,
    });
  },

  remove(id) {
    return request(`/api/patients/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};

export const doctorApi = {
  getAll(params = {}) {
    return request(`/api/doctors${queryString(params)}`, { auth: true });
  },

  getById(id) {
    return request(`/api/doctors/${encodeURIComponent(id)}`, { auth: true });
  },

  create(payload) {
    return request('/api/doctors', { method: 'POST', body: payload, auth: true });
  },

  update(id, payload) {
    return request(`/api/doctors/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
      auth: true,
    });
  },

  setActive(id, isActive) {
    return request(`/api/doctors/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { isActive },
      auth: true,
    });
  },
};

export const departmentApi = {
  getAll(params = {}) {
    return request(`/api/departments${queryString(params)}`, { auth: true });
  },

  getById(id, params = {}) {
    return request(
      `/api/departments/${encodeURIComponent(id)}${queryString(params)}`,
      { auth: true }
    );
  },

  create(payload) {
    return request('/api/departments', {
      method: 'POST',
      body: payload,
      auth: true,
    });
  },

  update(id, payload) {
    return request(`/api/departments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
      auth: true,
    });
  },

  remove(id) {
    return request(`/api/departments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};

export const userApi = {
  async getAll(params = {}) {
    const response = await request('/api/staff', { auth: true });
    const accounts = response?.success === true ? response.data : response;
    return paginateStaffAccounts(accounts, params);
  },

  createStaff(payload) {
    const role = String(payload.role || '');
    return request('/api/staff', {
      method: 'POST',
      body: {
        ...payload,
        role: role ? `${role[0].toUpperCase()}${role.slice(1).toLowerCase()}` : role,
      },
      auth: true,
    });
  },
};

export const appointmentApi = {
  getAll(params = {}) {
    return request(`/api/appointments${queryString(params)}`, { auth: true });
  },

  getById(id) {
    return request(`/api/appointments/${encodeURIComponent(id)}`, { auth: true });
  },

  create(payload) {
    return request('/api/appointments', {
      method: 'POST',
      body: payload,
      auth: true,
    });
  },

  update(id, payload) {
    return request(`/api/appointments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
      auth: true,
    });
  },

  remove(id) {
    return request(`/api/appointments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};

export const recordApi = {
  getAll(params = {}) {
    return request(`/api/records${queryString(params)}`, { auth: true });
  },

  getById(id) {
    return request(`/api/records/${encodeURIComponent(id)}`, { auth: true });
  },

  create(payload) {
    return request('/api/records', {
      method: 'POST',
      body: payload,
      auth: true,
    });
  },

  update(id, payload) {
    return request(`/api/records/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
      auth: true,
    });
  },

  remove(id) {
    return request(`/api/records/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};

export const patientPortalApi = {
  getOverview() {
    return request('/api/patient-portal/overview', { auth: true });
  },

  getProfile() {
    return request('/api/patient-portal/profile', { auth: true });
  },

  updateProfile(payload) {
    return request('/api/patient-portal/profile', {
      method: 'PATCH',
      body: payload,
      auth: true,
    });
  },

  getHistory(params = {}) {
    return request(`/api/patient-portal/history${queryString(params)}`, { auth: true });
  },

  getVisitDetail(recordId) {
    return request(`/api/patient-portal/history/${encodeURIComponent(recordId)}`, {
      auth: true,
    });
  },

  getPrescriptions(params = {}) {
    return request(`/api/patient-portal/prescriptions${queryString(params)}`, {
      auth: true,
    });
  },

  getReports(params = {}) {
    return request(`/api/patient-portal/reports${queryString(params)}`, { auth: true });
  },

  getAppointments(params = {}) {
    return request(`/api/patient-portal/appointments${queryString(params)}`, {
      auth: true,
    });
  },
};

export const analyticsApi = {
  getOverview(params = {}) {
    return request(`/api/analytics/overview${queryString(params)}`, { auth: true });
  },

  getTrends(params = {}) {
    return request(`/api/analytics/trends${queryString(params)}`, { auth: true });
  },

  getPatients(params = {}) {
    return request(`/api/analytics/patients${queryString(params)}`, { auth: true });
  },

  getDepartments(params = {}) {
    return request(`/api/analytics/departments${queryString(params)}`, { auth: true });
  },

  getDoctors(params = {}) {
    return request(`/api/analytics/doctors${queryString(params)}`, { auth: true });
  },

  getActivity(params = {}) {
    return request(`/api/analytics/activity${queryString(params)}`, { auth: true });
  },

  getAuditLogs(params = {}) {
    return request(`/api/analytics/audit-logs${queryString(params)}`, { auth: true });
  },
};
