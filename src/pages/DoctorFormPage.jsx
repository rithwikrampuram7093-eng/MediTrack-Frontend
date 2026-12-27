import { startTransition, useCallback, useEffect, useState } from 'react';
import { departmentApi, doctorApi, userApi } from '../api/client';
import { Alert } from '../components/Alert';
import { Spinner } from '../components/Spinner';

const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const EMPTY_DOCTOR = {
  name: '',
  email: '',
  specialization: '',
  qualifications: [],
  experience: '',
  department: '',
  consultationFee: '',
  phone: '',
  userId: '',
  availability: [],
};

function toDoctorForm(doctor) {
  if (!doctor) return EMPTY_DOCTOR;
  return {
    ...doctor,
    department: doctor.department?._id || doctor.department || '',
    userId: doctor.userId || '',
    experience: String(doctor.experience ?? ''),
    consultationFee: String(doctor.consultationFee ?? ''),
  };
}

export function DoctorFormPage({ doctorId, onSaved, onCancel }) {
  const isEditing = Boolean(doctorId);
  const [form, setForm] = useState(EMPTY_DOCTOR);
  const [qualifications, setQualifications] = useState('');
  const [departments, setDepartments] = useState([]);
  const [doctorUsers, setDoctorUsers] = useState([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const loadForm = useCallback(async () => {
    try {
      const [departmentResult, userResult, doctorResult] = await Promise.all([
        departmentApi.getAll({ limit: 100 }),
        userApi.getAll({ role: 'doctor', limit: 100 }),
        isEditing ? doctorApi.getById(doctorId) : Promise.resolve(null),
      ]);
      startTransition(() => {
        setDepartments(departmentResult.departments || []);
        setDoctorUsers(userResult.users || []);
        if (doctorResult?.doctor) {
          setForm(toDoctorForm(doctorResult.doctor));
          setQualifications((doctorResult.doctor.qualifications || []).join('\n'));
        }
        setLoadFailed(false);
        setError('');
      });
    } catch (requestError) {
      startTransition(() => {
        if (isEditing) setLoadFailed(true);
        setError(requestError.message || 'Unable to load doctor form data.');
      });
    } finally {
      startTransition(() => setLoading(false));
    }
  }, [doctorId, isEditing]);

  useEffect(() => {
    loadForm();
  }, [loadForm]);

  const setField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: '' }));
  };

  const setAvailabilityField = (index, field, value) => {
    setForm((current) => ({
      ...current,
      availability: current.availability.map((slot, slotIndex) =>
        slotIndex === index ? { ...slot, [field]: value } : slot
      ),
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    const nextErrors = {};
    for (const field of ['name', 'email', 'specialization', 'experience', 'department', 'consultationFee', 'phone']) {
      if (!String(form[field] ?? '').trim()) nextErrors[field] = 'This field is required.';
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (form.experience && (!Number.isInteger(Number(form.experience)) || Number(form.experience) < 0 || Number(form.experience) > 80)) {
      nextErrors.experience = 'Enter a whole number between 0 and 80.';
    }
    if (form.consultationFee && (!Number.isFinite(Number(form.consultationFee)) || Number(form.consultationFee) < 0 || Number(form.consultationFee) > 1000000)) {
      nextErrors.consultationFee = 'Enter a fee between 0 and 1,000,000.';
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      specialization: form.specialization.trim(),
      qualifications: qualifications.split('\n').map((item) => item.trim()).filter(Boolean),
      experience: Number(form.experience),
      department: form.department,
      consultationFee: Number(form.consultationFee),
      phone: form.phone.trim(),
      availability: form.availability,
      ...(form.userId ? { userId: form.userId } : isEditing ? { userId: null } : {}),
    };

    setSaving(true);
    try {
      const result = isEditing
        ? await doctorApi.update(doctorId, payload)
        : await doctorApi.create(payload);
      onSaved(result.doctor);
    } catch (requestError) {
      setError(requestError.message || 'Unable to save doctor profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="card"><Spinner label="Loading doctor form..." /></div>;

  if (isEditing && loadFailed) {
    return (
      <div className="page">
        <Alert type="error" message={error || 'Doctor profile could not be loaded.'} />
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Back to doctors
        </button>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{isEditing ? 'Edit Doctor' : 'Add Doctor'}</h1>
          <p className="page-subtitle">Maintain profile, department, and weekly availability.</p>
        </div>
      </div>
      <Alert type="error" message={error} />

      <form className="card form-card doctor-form" onSubmit={submit} noValidate>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="doctor-name">Full name <span className="required">*</span></label>
            <input id="doctor-name" name="name" value={form.name} onChange={setField} maxLength={100} disabled={saving} />
            {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
          </div>
          <div className="field">
            <label htmlFor="doctor-email">Contact email <span className="required">*</span></label>
            <input id="doctor-email" name="email" type="email" value={form.email} onChange={setField} maxLength={254} disabled={saving} />
            {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
          </div>
          <div className="field">
            <label htmlFor="doctor-specialization">Specialization <span className="required">*</span></label>
            <input id="doctor-specialization" name="specialization" value={form.specialization} onChange={setField} maxLength={100} disabled={saving} />
            {fieldErrors.specialization && <span className="field-error">{fieldErrors.specialization}</span>}
          </div>
          <div className="field">
            <label htmlFor="doctor-department">Department <span className="required">*</span></label>
            <select id="doctor-department" name="department" value={form.department} onChange={setField} disabled={saving}>
              <option value="">Select department</option>
              {departments.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
            </select>
            {fieldErrors.department && <span className="field-error">{fieldErrors.department}</span>}
          </div>
          <div className="field">
            <label htmlFor="doctor-experience">Experience (years) <span className="required">*</span></label>
            <input id="doctor-experience" name="experience" type="number" min="0" max="80" step="1" value={form.experience} onChange={setField} disabled={saving} />
            {fieldErrors.experience && <span className="field-error">{fieldErrors.experience}</span>}
          </div>
          <div className="field">
            <label htmlFor="doctor-fee">Consultation fee (₹) <span className="required">*</span></label>
            <input id="doctor-fee" name="consultationFee" type="number" min="0" max="1000000" step="0.01" value={form.consultationFee} onChange={setField} disabled={saving} />
            {fieldErrors.consultationFee && <span className="field-error">{fieldErrors.consultationFee}</span>}
          </div>
          <div className="field">
            <label htmlFor="doctor-phone">Contact phone <span className="required">*</span></label>
            <input id="doctor-phone" name="phone" type="tel" value={form.phone} onChange={setField} maxLength={24} disabled={saving} />
            {fieldErrors.phone && <span className="field-error">{fieldErrors.phone}</span>}
          </div>
          <div className="field">
            <label htmlFor="doctor-user">Linked doctor login account</label>
            <select id="doctor-user" name="userId" value={form.userId} onChange={setField} disabled={saving}>
              <option value="">Not linked</option>
              {doctorUsers.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name} ({account.email})
                </option>
              ))}
            </select>
          </div>
          <div className="field field-full">
            <label htmlFor="doctor-qualifications">Qualifications</label>
            <textarea
              id="doctor-qualifications"
              rows="3"
              value={qualifications}
              onChange={(event) => setQualifications(event.target.value)}
              placeholder={'One qualification per line, e.g.\nMBBS\nMD'}
              disabled={saving}
            />
          </div>
          <div className="field field-full">
            <div className="section-header">
              <div>
                <label>Weekly availability</label>
                <p className="section-subtitle">Use 24-hour local clinic time. Overlapping ranges are rejected.</p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setForm((current) => ({
                  ...current,
                  availability: [...current.availability, { day: 'Monday', startTime: '09:00', endTime: '17:00' }],
                }))}
                disabled={saving}
              >
                Add time range
              </button>
            </div>
            {form.availability.length === 0 ? (
              <p className="empty-copy">No availability provided.</p>
            ) : (
              <div className="availability-editor">
                {form.availability.map((slot, index) => (
                  <div className="availability-row" key={`slot-${index}`}>
                    <select
                      aria-label={`Availability day ${index + 1}`}
                      value={slot.day}
                      onChange={(event) => setAvailabilityField(index, 'day', event.target.value)}
                      disabled={saving}
                    >
                      {DAYS.map((day) => <option key={day} value={day}>{day}</option>)}
                    </select>
                    <input
                      aria-label={`Start time ${index + 1}`}
                      type="time"
                      value={slot.startTime}
                      onChange={(event) => setAvailabilityField(index, 'startTime', event.target.value)}
                      disabled={saving}
                    />
                    <input
                      aria-label={`End time ${index + 1}`}
                      type="time"
                      value={slot.endTime}
                      onChange={(event) => setAvailabilityField(index, 'endTime', event.target.value)}
                      disabled={saving}
                    />
                    <button
                      type="button"
                      className="btn btn-ghost-danger btn-sm"
                      onClick={() => setForm((current) => ({
                        ...current,
                        availability: current.availability.filter((_, slotIndex) => slotIndex !== index),
                      }))}
                      disabled={saving}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <p className="section-subtitle doctor-account-note">
          Doctor login accounts are provisioned separately by an Admin and must be explicitly linked here using their account. Changing a linked doctor&apos;s email clears the link unless explicitly re-linked.
        </p>
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving || departments.length === 0}>
            {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Create doctor'}
          </button>
        </div>
        {departments.length === 0 && (
          <Alert type="warning" message="Create a department before adding a doctor profile." />
        )}
      </form>
    </div>
  );
}
