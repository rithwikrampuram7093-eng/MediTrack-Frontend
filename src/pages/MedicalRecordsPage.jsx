import { startTransition, useCallback, useEffect, useState } from 'react';
import { doctorApi, patientApi, recordApi } from '../api/client';
import { Alert } from '../components/Alert';
import { Pagination } from '../components/Pagination';
import { Spinner } from '../components/Spinner';

const EMPTY_FORM = {
  patient: '',
  doctor: '',
  visitDate: '',
  chiefComplaint: '',
  diagnosis: '',
  illnessCategory: '',
  severity: '',
  symptoms: '',
  treatment: '',
  notes: '',
  followUpDate: '',
  visitStatus: 'completed',
  medicationName: '',
  medicationDosage: '',
  medicationFrequency: '',
  medicationDuration: '',
};

export function MedicalRecordsPage({ user }) {
  const role = user?.role || 'patient';
  const canWrite = role === 'admin' || role === 'doctor';
  const canDelete = role === 'admin';

  const [records, setRecords] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [reload, setReload] = useState(0);

  const loadRecords = useCallback(async () => {
    try {
      const result = await recordApi.getAll({ page, limit: 10 });
      startTransition(() => {
        setRecords(result.records || []);
        setCount(result.count || 0);
        setPages(result.pages || 0);
        setError('');
      });
    } catch (requestError) {
      startTransition(() => {
        setError(requestError.message || 'Unable to load medical records.');
      });
    } finally {
      startTransition(() => setLoading(false));
    }
  }, [page]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords, reload]);

  useEffect(() => {
    if (!canWrite) return;
    let active = true;
    Promise.all([
      patientApi.getAll(),
      doctorApi.getAll({ limit: 100 }),
    ])
      .then(([patientResult, doctorResult]) => {
        if (!active) return;
        setPatients(patientResult.patients || []);
        setDoctors(doctorResult.doctors || []);
      })
      .catch(() => {
        // Surfaced if user submits
      });
    return () => {
      active = false;
    };
  }, [canWrite]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const beginEdit = (record) => {
    setEditingId(record._id);
    setForm({
      patient: record.patient?._id || record.patient || '',
      doctor: record.doctor?._id || record.doctor || '',
      visitDate: record.visitDate || '',
      chiefComplaint: record.chiefComplaint || '',
      diagnosis: record.diagnosis || '',
      illnessCategory: record.illnessCategory || '',
      severity: record.severity || '',
      symptoms: record.symptoms || '',
      treatment: record.treatment || '',
      notes: record.notes || '',
      followUpDate: record.followUpDate || '',
      visitStatus: record.visitStatus || 'completed',
      medicationName: '',
      medicationDosage: '',
      medicationFrequency: '',
      medicationDuration: '',
    });
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!form.visitDate || !form.diagnosis.trim()) {
      setError('Visit date and diagnosis are required.');
      return;
    }

    const payload = {
      visitDate: form.visitDate,
      chiefComplaint: form.chiefComplaint.trim(),
      diagnosis: form.diagnosis.trim(),
      illnessCategory: form.illnessCategory.trim(),
      severity: form.severity,
      symptoms: form.symptoms.trim(),
      treatment: form.treatment.trim(),
      notes: form.notes.trim(),
      followUpDate: form.followUpDate,
      visitStatus: form.visitStatus,
    };

    if (!editingId && form.medicationName.trim()) {
      payload.prescriptions = [
        {
          medicationName: form.medicationName.trim(),
          dosage: form.medicationDosage.trim(),
          frequency: form.medicationFrequency.trim(),
          duration: form.medicationDuration.trim(),
          startDate: form.visitDate,
          active: true,
        },
      ];
    }

    if (!editingId) {
      if (!form.patient) {
        setError('Please select a patient.');
        return;
      }
      payload.patient = form.patient;
      if (role === 'admin') {
        if (!form.doctor) {
          setError('Please select a doctor.');
          return;
        }
        payload.doctor = form.doctor;
      }
    }

    setSaving(true);
    try {
      const result = editingId
        ? await recordApi.update(editingId, payload)
        : await recordApi.create(payload);
      setSuccess(result.message || 'Medical record saved.');
      resetForm();
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to save medical record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (recordId) => {
    setError('');
    setSuccess('');
    try {
      const result = await recordApi.remove(recordId);
      setSuccess(result.message || 'Medical record deleted.');
      if (editingId === recordId) resetForm();
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete medical record.');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Medical Records</h1>
          <p className="page-subtitle">
            {canWrite
              ? 'Create and maintain clinical visit records.'
              : 'Read-only view of your medical records.'}
          </p>
        </div>
      </div>

      <Alert type="success" message={success} onClose={() => setSuccess('')} />
      <Alert type="error" message={error} onClose={() => setError('')} />

      {canWrite && (
        <form className="card section-card" onSubmit={handleSubmit} noValidate>
          <div className="section-header">
            <div>
              <h2 className="section-title">{editingId ? 'Edit record' : 'Add medical record'}</h2>
            </div>
          </div>
          <div className="form-grid">
            {!editingId && (
              <>
                <div className="field">
                  <label htmlFor="record-patient">Patient <span className="required">*</span></label>
                  <select
                    id="record-patient"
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
                {role === 'admin' && (
                  <div className="field">
                    <label htmlFor="record-doctor">Doctor <span className="required">*</span></label>
                    <select
                      id="record-doctor"
                      value={form.doctor}
                      onChange={(event) => setForm((current) => ({ ...current, doctor: event.target.value }))}
                      disabled={saving}
                    >
                      <option value="">Select doctor</option>
                      {doctors.map((doctor) => (
                        <option key={doctor._id} value={doctor._id}>{doctor.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}
            <div className="field">
              <label htmlFor="record-date">Visit date <span className="required">*</span></label>
              <input
                id="record-date"
                type="date"
                value={form.visitDate}
                onChange={(event) => setForm((current) => ({ ...current, visitDate: event.target.value }))}
                disabled={saving}
              />
            </div>
            <div className="field">
              <label htmlFor="record-followup">Follow-up date</label>
              <input
                id="record-followup"
                type="date"
                value={form.followUpDate}
                onChange={(event) => setForm((current) => ({ ...current, followUpDate: event.target.value }))}
                disabled={saving}
              />
            </div>
            <div className="field field-full">
              <label htmlFor="record-diagnosis">Diagnosis <span className="required">*</span></label>
              <input
                id="record-diagnosis"
                value={form.diagnosis}
                onChange={(event) => setForm((current) => ({ ...current, diagnosis: event.target.value }))}
                maxLength={500}
                disabled={saving}
              />
            </div>
            <div className="field field-full">
              <label htmlFor="record-symptoms">Symptoms</label>
              <textarea
                id="record-symptoms"
                rows="2"
                value={form.symptoms}
                onChange={(event) => setForm((current) => ({ ...current, symptoms: event.target.value }))}
                maxLength={1000}
                disabled={saving}
              />
            </div>
            <div className="field field-full">
              <label htmlFor="record-complaint">Chief complaint</label>
              <input
                id="record-complaint"
                value={form.chiefComplaint}
                onChange={(event) => setForm((current) => ({ ...current, chiefComplaint: event.target.value }))}
                maxLength={500}
                disabled={saving}
              />
            </div>
            <div className="field">
              <label htmlFor="record-category">Illness category</label>
              <input
                id="record-category"
                value={form.illnessCategory}
                onChange={(event) => setForm((current) => ({ ...current, illnessCategory: event.target.value }))}
                maxLength={100}
                placeholder="e.g., Cardiovascular"
                disabled={saving}
              />
            </div>
            <div className="field">
              <label htmlFor="record-severity">Severity</label>
              <select
                id="record-severity"
                value={form.severity}
                onChange={(event) => setForm((current) => ({ ...current, severity: event.target.value }))}
                disabled={saving}
              >
                <option value="">Not specified</option>
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="record-status">Visit status</label>
              <select
                id="record-status"
                value={form.visitStatus}
                onChange={(event) => setForm((current) => ({ ...current, visitStatus: event.target.value }))}
                disabled={saving}
              >
                <option value="completed">Completed</option>
                <option value="follow-up-required">Follow-up required</option>
                <option value="open">Open</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="field field-full">
              <label htmlFor="record-treatment">Treatment provided</label>
              <textarea
                id="record-treatment"
                rows="2"
                value={form.treatment}
                onChange={(event) => setForm((current) => ({ ...current, treatment: event.target.value }))}
                maxLength={2000}
                disabled={saving}
              />
            </div>
            {!editingId && (
              <>
                <div className="field">
                  <label htmlFor="record-med-name">Prescription (optional medication)</label>
                  <input
                    id="record-med-name"
                    value={form.medicationName}
                    onChange={(event) => setForm((current) => ({ ...current, medicationName: event.target.value }))}
                    maxLength={160}
                    disabled={saving}
                  />
                </div>
                <div className="field">
                  <label htmlFor="record-med-dose">Dosage / frequency / duration</label>
                  <div className="inline-triple">
                    <input
                      id="record-med-dose"
                      placeholder="Dosage"
                      value={form.medicationDosage}
                      onChange={(event) => setForm((current) => ({ ...current, medicationDosage: event.target.value }))}
                      disabled={saving}
                    />
                    <input
                      placeholder="Frequency"
                      value={form.medicationFrequency}
                      onChange={(event) => setForm((current) => ({ ...current, medicationFrequency: event.target.value }))}
                      disabled={saving}
                    />
                    <input
                      placeholder="Duration"
                      value={form.medicationDuration}
                      onChange={(event) => setForm((current) => ({ ...current, medicationDuration: event.target.value }))}
                      disabled={saving}
                    />
                  </div>
                </div>
              </>
            )}
            <div className="field field-full">
              <label htmlFor="record-notes">Clinical notes</label>
              <textarea
                id="record-notes"
                rows="3"
                value={form.notes}
                onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
                maxLength={2000}
                disabled={saving}
              />
            </div>
          </div>
          <div className="form-actions">
            {editingId && (
              <button type="button" className="btn btn-secondary" onClick={resetForm} disabled={saving}>
                Cancel edit
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create record'}
            </button>
          </div>
        </form>
      )}

      <section className="card section-card">
        <div className="toolbar">
          <span className="record-count tabular-nums">
            {count} {count === 1 ? 'record' : 'records'}
          </span>
        </div>

        {loading ? (
          <Spinner label="Loading medical records..." />
        ) : records.length === 0 ? (
          <div className="empty-state">
            <p className="empty-title">No medical records found</p>
            <p className="empty-copy">Records within your access scope will appear here.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Visit Date</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Diagnosis</th>
                  <th>Follow-up</th>
                  {(canWrite || canDelete) && <th className="col-actions">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record._id}>
                    <td className="tabular-nums">{record.visitDate}</td>
                    <td className="cell-primary">{record.patient?.patientName || '—'}</td>
                    <td>{record.doctor?.name || '—'}</td>
                    <td>
                      <div>{record.diagnosis}</div>
                      {record.symptoms && <div className="cell-sub">{record.symptoms}</div>}
                    </td>
                    <td className="tabular-nums">{record.followUpDate || '—'}</td>
                    {(canWrite || canDelete) && (
                      <td className="col-actions">
                        <div className="action-group">
                          {canWrite && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => beginEdit(record)}
                            >
                              Edit
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              className="btn btn-ghost-danger btn-sm"
                              onClick={() => handleDelete(record._id)}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    )}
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
