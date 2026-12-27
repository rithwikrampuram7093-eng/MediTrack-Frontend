import { startTransition, useCallback, useEffect, useState } from 'react';
import { appointmentApi, doctorApi, patientApi } from '../api/client';
import { Alert } from '../components/Alert';
import { Pagination } from '../components/Pagination';
import { Spinner } from '../components/Spinner';

const EMPTY_FORM = {
  patient: '',
  doctor: '',
  date: '',
  startTime: '09:00',
  endTime: '09:30',
  reason: '',
};

export function AppointmentsPage({ user }) {
  const role = user?.role || 'patient';
  const canCreate = role === 'admin' || role === 'receptionist' || role === 'patient';
  const canDelete = role === 'admin' || role === 'receptionist';
  const canComplete = role === 'admin' || role === 'receptionist' || role === 'doctor';

  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [reload, setReload] = useState(0);

  const loadAppointments = useCallback(async () => {
    try {
      const result = await appointmentApi.getAll({
        page,
        limit: 10,
        status: statusFilter,
        date: dateFilter,
      });
      startTransition(() => {
        setAppointments(result.appointments || []);
        setCount(result.count || 0);
        setPages(result.pages || 0);
        setError('');
      });
    } catch (requestError) {
      startTransition(() => {
        setError(requestError.message || 'Unable to load appointments.');
      });
    } finally {
      startTransition(() => setLoading(false));
    }
  }, [dateFilter, page, statusFilter]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments, reload]);

  useEffect(() => {
    if (!canCreate) return;
    let active = true;
    Promise.all([
      patientApi.getAll(),
      doctorApi.getAll({ active: 'true', limit: 100 }),
    ])
      .then(([patientResult, doctorResult]) => {
        if (!active) return;
        setPatients(patientResult.patients || []);
        setDoctors(doctorResult.doctors || []);
      })
      .catch(() => {
        // Errors are surfaced on submit or main list load
      });
    return () => {
      active = false;
    };
  }, [canCreate]);

  const handleCreate = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!form.patient || !form.doctor || !form.date || !form.startTime || !form.endTime) {
      setError('Patient, doctor, date, start time, and end time are required.');
      return;
    }

    setSaving(true);
    try {
      const result = await appointmentApi.create({
        patient: form.patient,
        doctor: form.doctor,
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime,
        reason: form.reason.trim(),
      });
      setSuccess(result.message || 'Appointment scheduled.');
      setForm(EMPTY_FORM);
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to schedule appointment.');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (appointmentId, status) => {
    setError('');
    setSuccess('');
    try {
      const result = await appointmentApi.update(appointmentId, { status });
      setSuccess(result.message || 'Appointment updated.');
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to update appointment.');
    }
  };

  const handleDelete = async (appointmentId) => {
    setError('');
    setSuccess('');
    try {
      const result = await appointmentApi.remove(appointmentId);
      setSuccess(result.message || 'Appointment deleted.');
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete appointment.');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Appointments</h1>
          <p className="page-subtitle">Schedule and manage clinic appointments within your role scope.</p>
        </div>
      </div>

      <Alert type="success" message={success} onClose={() => setSuccess('')} />
      <Alert type="error" message={error} onClose={() => setError('')} />

      {canCreate && (
        <form className="card section-card" onSubmit={handleCreate} noValidate>
          <div className="section-header">
            <div>
              <h2 className="section-title">Book appointment</h2>
              <p className="section-subtitle">Past dates, inactive doctors, and overlapping slots are rejected.</p>
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="appt-patient">Patient <span className="required">*</span></label>
              <select
                id="appt-patient"
                value={form.patient}
                onChange={(event) => setForm((current) => ({ ...current, patient: event.target.value }))}
                disabled={saving}
              >
                <option value="">Select patient</option>
                {patients.map((patient) => (
                  <option key={patient._id} value={patient._id}>{patient.patientName}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="appt-doctor">Doctor <span className="required">*</span></label>
              <select
                id="appt-doctor"
                value={form.doctor}
                onChange={(event) => setForm((current) => ({ ...current, doctor: event.target.value }))}
                disabled={saving}
              >
                <option value="">Select active doctor</option>
                {doctors.map((doctor) => (
                  <option key={doctor._id} value={doctor._id}>
                    {doctor.name} ({doctor.specialization})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="appt-date">Date <span className="required">*</span></label>
              <input
                id="appt-date"
                type="date"
                value={form.date}
                onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
                disabled={saving}
              />
            </div>
            <div className="field">
              <label htmlFor="appt-reason">Reason</label>
              <input
                id="appt-reason"
                value={form.reason}
                onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}
                maxLength={500}
                placeholder="Brief visit reason"
                disabled={saving}
              />
            </div>
            <div className="field">
              <label htmlFor="appt-start">Start time <span className="required">*</span></label>
              <input
                id="appt-start"
                type="time"
                value={form.startTime}
                onChange={(event) => setForm((current) => ({ ...current, startTime: event.target.value }))}
                disabled={saving}
              />
            </div>
            <div className="field">
              <label htmlFor="appt-end">End time <span className="required">*</span></label>
              <input
                id="appt-end"
                type="time"
                value={form.endTime}
                onChange={(event) => setForm((current) => ({ ...current, endTime: event.target.value }))}
                disabled={saving}
              />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Scheduling...' : 'Schedule appointment'}
            </button>
          </div>
        </form>
      )}

      <section className="card section-card">
        <div className="toolbar">
          <select
            className="filter-input"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
              setLoading(true);
            }}
            aria-label="Filter appointment status"
          >
            <option value="">All statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no-show">No-show</option>
          </select>
          <input
            type="date"
            className="filter-input"
            value={dateFilter}
            onChange={(event) => {
              setDateFilter(event.target.value);
              setPage(1);
              setLoading(true);
            }}
            aria-label="Filter appointment date"
          />
          <span className="record-count tabular-nums">
            {count} {count === 1 ? 'appointment' : 'appointments'}
          </span>
        </div>

        {loading ? (
          <Spinner label="Loading appointments..." />
        ) : appointments.length === 0 ? (
          <div className="empty-state">
            <p className="empty-title">No appointments found</p>
            <p className="empty-copy">Adjust filters or schedule a new appointment.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Status</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((item) => (
                  <tr key={item._id}>
                    <td className="tabular-nums">
                      <div className="cell-primary">{item.date}</div>
                      <div className="cell-sub">{item.startTime}–{item.endTime}</div>
                    </td>
                    <td>{item.patient?.patientName || '—'}</td>
                    <td>
                      <div>{item.doctor?.name || '—'}</div>
                      {item.reason && <div className="cell-sub">{item.reason}</div>}
                    </td>
                    <td>
                      <span className={`status-pill ${item.status === 'scheduled' || item.status === 'completed' ? 'status-active' : 'status-inactive'}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="col-actions">
                      <div className="action-group">
                        {canComplete && item.status === 'scheduled' && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => updateStatus(item._id, 'completed')}
                          >
                            Complete
                          </button>
                        )}
                        {item.status === 'scheduled' && (
                          <button
                            type="button"
                            className="btn btn-ghost-danger btn-sm"
                            onClick={() => updateStatus(item._id, 'cancelled')}
                          >
                            Cancel
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            className="btn btn-ghost-danger btn-sm"
                            onClick={() => handleDelete(item._id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && (
          <Pagination
            page={page}
            pages={pages}
            onPageChange={(nextPage) => {
              setLoading(true);
              setPage(nextPage);
            }}
          />
        )}
      </section>
    </div>
  );
}
