import { useState } from 'react';
import { Alert } from './Alert';

const EMPTY_FORM = {
  patientName: '',
  age: '',
  gender: '',
  phone: '',
  email: '',
  address: '',
  medicalHistory: '',
};

function toFormValues(patient) {
  if (!patient) return EMPTY_FORM;
  return {
    patientName: patient.patientName ?? '',
    age: patient.age !== undefined && patient.age !== null ? String(patient.age) : '',
    gender: patient.gender ?? '',
    phone: patient.phone ?? '',
    email: patient.email ?? '',
    address: patient.address ?? '',
    medicalHistory: patient.medicalHistory ?? '',
  };
}

export function PatientForm({
  initialValues,
  submitLabel,
  submittingLabel,
  submitting,
  error,
  onClearError,
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState(() => toFormValues(initialValues));
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (error && onClearError) {
      onClearError();
    }
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.patientName.trim()) {
      nextErrors.patientName = 'Patient name is required.';
    }

    if (form.age === '') {
      nextErrors.age = 'Age is required.';
    } else {
      const numericAge = Number(form.age);
      if (!Number.isFinite(numericAge) || numericAge < 0 || numericAge > 150) {
        nextErrors.age = 'Please enter a valid age between 0 and 150.';
      }
    }

    if (form.email.trim()) {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(form.email.trim())) {
        nextErrors.email = 'Please enter a valid email address.';
      }
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;

    const payload = {
      patientName: form.patientName.trim(),
      age: Number(form.age),
      gender: form.gender.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      medicalHistory: form.medicalHistory.trim(),
    };

    onSubmit(payload);
  };

  return (
    <form className="card form-card" onSubmit={handleSubmit} noValidate>
      <Alert type="error" message={error} onClose={onClearError} />

      <div className="form-grid">
        <div className="field">
          <label htmlFor="patientName">
            Patient Name <span className="required">*</span>
          </label>
          <input
            id="patientName"
            name="patientName"
            type="text"
            value={form.patientName}
            onChange={handleChange}
            placeholder="e.g., Priya Sharma"
            disabled={submitting}
            autoComplete="name"
            className={fieldErrors.patientName ? 'input-error' : ''}
          />
          {fieldErrors.patientName && (
            <span className="field-error">{fieldErrors.patientName}</span>
          )}
        </div>

        <div className="field">
          <label htmlFor="age">
            Age <span className="required">*</span>
          </label>
          <input
            id="age"
            name="age"
            type="number"
            min="0"
            max="150"
            step="1"
            value={form.age}
            onChange={handleChange}
            placeholder="e.g., 34"
            disabled={submitting}
            className={fieldErrors.age ? 'input-error' : ''}
          />
          {fieldErrors.age && (
            <span className="field-error">{fieldErrors.age}</span>
          )}
        </div>

        <div className="field">
          <label htmlFor="gender">Gender</label>
          <select
            id="gender"
            name="gender"
            value={form.gender}
            onChange={handleChange}
            disabled={submitting}
          >
            <option value="">Select gender</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
            <option value="Other">Other</option>
            <option value="Prefer not to say">Prefer not to say</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="phone">Phone Number</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            placeholder="e.g., +91 98765 43210"
            disabled={submitting}
            autoComplete="tel"
          />
        </div>

        <div className="field field-full">
          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="e.g., patient@example.com"
            disabled={submitting}
            autoComplete="email"
            className={fieldErrors.email ? 'input-error' : ''}
          />
          {fieldErrors.email && (
            <span className="field-error">{fieldErrors.email}</span>
          )}
        </div>

        <div className="field field-full">
          <label htmlFor="address">Address</label>
          <input
            id="address"
            name="address"
            type="text"
            value={form.address}
            onChange={handleChange}
            placeholder="Street, city, postal code"
            disabled={submitting}
            autoComplete="street-address"
          />
        </div>

        <div className="field field-full">
          <label htmlFor="medicalHistory">Medical History</label>
          <textarea
            id="medicalHistory"
            name="medicalHistory"
            rows="4"
            value={form.medicalHistory}
            onChange={handleChange}
            placeholder="Allergies, chronic conditions, past surgeries, or current medications"
            disabled={submitting}
          />
        </div>
      </div>

      <div className="form-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting && <span className="spinner spinner-light" aria-hidden="true" />}
          <span>{submitting ? submittingLabel : submitLabel}</span>
        </button>
      </div>
    </form>
  );
}
