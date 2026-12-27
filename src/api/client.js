import { authStorage } from '../utils/storage';
import { normalizeApiBaseUrl } from '../utils/routing';
import { normalizeAuthResponse, normalizeUser } from '../utils/auth';
import { paginateStaffAccounts } from '../utils/staff';
import {
  adaptAppointment,
  adaptDepartment,
  adaptDoctor,
  adaptPage,
  adaptPatient,
  adaptPrescriptionRows,
  adaptReport,
  adaptVisit,
  paginateItems,
  unwrapApiResponse,
} from '../utils/apiAdapters';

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
    return request('/api/auth/me', { auth: true }).then((response) =>
      normalizeAuthResponse(unwrapApiResponse(response))
    );
  },

  async updateProfile(payload) {
    const response = await request('/api/auth/me', {
      method: 'PATCH',
      body: payload,
      auth: true,
    });
    const result = unwrapApiResponse(response);
    return { ...result, user: normalizeUser(result.user), message: response.message };
  },

  async changePassword(payload) {
    const response = await request('/api/auth/password', {
      method: 'PATCH',
      body: payload,
      auth: true,
    });
    return { message: response.message };
  },
};

export const patientApi = {
  async getAll() {
    const response = await request('/api/patients?limit=100', { auth: true });
    return adaptPage(response, 'patients', adaptPatient, 1);
  },

  async getById(id) {
    const response = await request(`/api/patients/${encodeURIComponent(id)}`, { auth: true });
    return { patient: adaptPatient(unwrapApiResponse(response)) };
  },

  create(payload) {
    return request('/api/patients', {
      method: 'POST',
      body: payload,
      auth: true,
    });
  },

  async update(id, payload) {
    const response = await request(`/api/patients/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
      auth: true,
    });
    const result = unwrapApiResponse(response);
    return { message: response.message, patient: adaptPatient(result) };
  },

  remove(id) {
    return request(`/api/patients/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};

export const doctorApi = {
  async getAll(params = {}) {
    const response = await request('/api/doctors?limit=100', { auth: true });
    const result = adaptPage(response, 'doctors', adaptDoctor, 1);
    let doctors = result.doctors;
    if (params.search) {
      const search = String(params.search).trim().toLowerCase();
      doctors = doctors.filter((doctor) =>
        `${doctor.name} ${doctor.email} ${doctor.specialization}`.toLowerCase().includes(search)
      );
    }
    if (params.specialization) {
      const specialization = String(params.specialization).trim().toLowerCase();
      doctors = doctors.filter((doctor) => doctor.specialization?.toLowerCase().includes(specialization));
    }
    if (params.department) {
      doctors = doctors.filter((doctor) => doctor.department?._id === params.department);
    }
    if (params.active !== undefined && params.active !== '') {
      const active = String(params.active) === 'true';
      doctors = doctors.filter((doctor) => doctor.isActive === active);
    }
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Number(params.limit) || 10);
    const paginated = paginateItems(doctors, page, limit);
    return { doctors: paginated.items, count: paginated.count, pages: paginated.pages };
  },

  async getById(id) {
    const response = await request(`/api/doctors/${encodeURIComponent(id)}`, { auth: true });
    return { doctor: adaptDoctor(unwrapApiResponse(response)) };
  },

  create(payload) {
    return request('/api/doctors', { method: 'POST', body: payload, auth: true });
  },

  update(id, payload) {
    return request(`/api/doctors/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
      auth: true,
    });
  },

  setActive(id, isActive) {
    return this.getById(id).then((result) =>
      request(`/api/staff/${encodeURIComponent(result.doctor.user?._id || result.doctor.user?.id)}/status`, {
        method: 'PATCH',
        body: { isActive },
        auth: true,
      })
    );
  },
};

export const departmentApi = {
  async getAll(params = {}) {
    const response = await request(`/api/departments${queryString({ ...params, limit: params.limit || 100 })}`, { auth: true });
    return adaptPage(response, 'departments', adaptDepartment, Number(params.page) || 1);
  },

  async getById(id) {
    const response = await request(`/api/departments/${encodeURIComponent(id)}`, { auth: true });
    const department = adaptDepartment(unwrapApiResponse(response));
    const paginated = paginateItems(department?.doctors || [], 1, 100);
    return { doctors: paginated.items, count: paginated.count, page: 1, pages: paginated.pages };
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
      method: 'PUT',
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
  async getAll(params = {}) {
    const status = params.status
      ? String(params.status).replace(/^\w/, (letter) => letter.toUpperCase())
      : '';
    const response = await request(`/api/appointments${queryString({ ...params, status, page: 1, limit: 100 })}`, { auth: true });
    const result = adaptPage(response, 'appointments', adaptAppointment, Number(params.page) || 1);
    let appointments = result.appointments;
    if (params.date) appointments = appointments.filter((item) => item.date === params.date);
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Number(params.limit) || 10);
    const paginated = paginateItems(appointments, page, limit);
    return { appointments: paginated.items, count: paginated.count, pages: paginated.pages };
  },

  getById(id) {
    return request(`/api/appointments/${encodeURIComponent(id)}`, { auth: true });
  },

  create(payload) {
    const body = { ...payload, time: payload.time || payload.startTime };
    delete body.startTime;
    delete body.endTime;
    return request('/api/appointments', {
      method: 'POST',
      body,
      auth: true,
    });
  },

  update(id, payload) {
    if (payload.status) {
      const status = {
        scheduled: 'Confirmed',
        pending: 'Pending',
        confirmed: 'Confirmed',
        completed: 'Completed',
        cancelled: 'Cancelled',
        rejected: 'Rejected',
      }[String(payload.status).toLowerCase()] || payload.status;
      return request(`/api/appointments/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: { ...payload, status },
        auth: true,
      });
    }
    return request(`/api/appointments/${encodeURIComponent(id)}`, {
      method: 'PUT',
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
  async getAll(params = {}) {
    const response = await request(`/api/medical-records${queryString({ ...params, limit: params.limit || 100 })}`, { auth: true });
    return adaptPage(response, 'records', (record) => ({
      ...adaptVisit(record),
      patient: adaptPatient(record.patient),
      doctor: adaptDoctor(record.doctor),
    }), Number(params.page) || 1);
  },

  async getById(id) {
    const response = await request(`/api/medical-records/${encodeURIComponent(id)}`, { auth: true });
    return unwrapApiResponse(response);
  },

  create(payload) {
    return request('/api/medical-records', {
      method: 'POST',
      body: payload,
      auth: true,
    });
  },

  update(id, payload) {
    return request(`/api/medical-records/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
      auth: true,
    });
  },

  remove(id) {
    return request(`/api/medical-records/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};

export const patientPortalApi = {
  async getOverview() {
    return unwrapApiResponse(await request('/api/patient-portal/overview', { auth: true }));
  },

  async getProfile() {
    const response = await request('/api/patient-portal/profile', { auth: true });
    return adaptPatient(unwrapApiResponse(response));
  },

  async updateProfile(payload) {
    const response = await request('/api/patient-portal/profile', {
      method: 'PATCH',
      body: payload,
      auth: true,
    });
    return { ...unwrapApiResponse(response), message: response.message };
  },

  async getHistory(params = {}) {
    const response = await request('/api/patient-portal/history', { auth: true });
    const records = unwrapApiResponse(response);
    let visits = (Array.isArray(records) ? records : []).map(adaptVisit);
    if (params.startDate) visits = visits.filter((visit) => visit.visitDate >= params.startDate);
    if (params.endDate) visits = visits.filter((visit) => visit.visitDate <= params.endDate);
    if (params.diagnosis) {
      const diagnosis = String(params.diagnosis).trim().toLowerCase();
      visits = visits.filter((visit) => visit.diagnosis?.toLowerCase().includes(diagnosis));
    }
    if (params.doctor) visits = visits.filter((visit) => String(visit.doctor?._id) === String(params.doctor));
    if (params.department) visits = visits.filter((visit) => String(visit.department?._id) === String(params.department));
    if (params.status && params.status !== 'completed') visits = [];
    return {
      visits: paginateItems(visits, params.page, params.limit).items,
      count: visits.length,
      page: Math.max(1, Number(params.page) || 1),
      pages: Math.ceil(visits.length / Math.max(1, Number(params.limit) || 10)),
    };
  },

  async getVisitDetail(recordId) {
    const response = await request(`/api/patient-portal/history/${encodeURIComponent(recordId)}`, {
      auth: true,
    });
    const visit = unwrapApiResponse(response);
    return {
      visit: {
        ...adaptVisit(visit),
        prescriptions: visit.prescriptions || [],
        reports: visit.reports || [],
      },
    };
  },

  async getPrescriptions(params = {}) {
    const response = await request('/api/patient-portal/prescriptions', { auth: true });
    let prescriptions = adaptPrescriptionRows(unwrapApiResponse(response));
    if (params.active !== undefined && params.active !== '') {
      prescriptions = prescriptions.filter((item) => item.active === (String(params.active) === 'true'));
    }
    const page = paginateItems(prescriptions, params.page, params.limit);
    return { prescriptions: page.items, count: page.count, page: page.page, pages: page.pages };
  },

  async getReports(params = {}) {
    const response = await request('/api/patient-portal/reports', { auth: true });
    let reports = (Array.isArray(unwrapApiResponse(response)) ? unwrapApiResponse(response) : []).map(adaptReport);
    if (params.type) {
      reports = reports.filter((report) => String(report.reportType).toLowerCase().includes(String(params.type).replace('-', ' ').toLowerCase()));
    }
    const page = paginateItems(reports, params.page, params.limit);
    return { reports: page.items, count: page.count, page: page.page, pages: page.pages };
  },

  async getAppointments(params = {}) {
    const response = await request('/api/patient-portal/appointments', { auth: true });
    let appointments = (Array.isArray(unwrapApiResponse(response)) ? unwrapApiResponse(response) : []).map(adaptAppointment);
    if (params.bucket === 'upcoming') {
      appointments = appointments.filter((item) => item.date >= new Date().toISOString().slice(0, 10) && item.status === 'scheduled');
    } else if (params.bucket === 'past') {
      appointments = appointments.filter((item) => item.date < new Date().toISOString().slice(0, 10) || item.status !== 'scheduled');
    }
    const page = paginateItems(appointments, params.page, params.limit);
    return { appointments: page.items, count: page.count, page: page.page, pages: page.pages };
  },
};

export const analyticsApi = {
  async getDashboard(params = {}) {
    const response = await request(`/api/analytics/dashboard${queryString(params)}`, { auth: true });
    return unwrapApiResponse(response);
  },
};
