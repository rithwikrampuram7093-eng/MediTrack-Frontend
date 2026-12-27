import { useState } from 'react';
import { patientApi } from '../api/client';
import { PatientForm } from '../components/PatientForm';

export function AddPatientPage({ onCreated, onCancel }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setError('');
    try {
      const data = await patientApi.create(payload);
      onCreated(
        data?.patient
          ? `Patient "${data.patient.patientName}" was added successfully.`
          : 'Patient added successfully.'
      );
    } catch (err) {
      setError(err.message || 'Failed to add patient. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Add Patient</h1>
          <p className="page-subtitle">
            Create a new patient profile in MongoDB. Fields marked * are required.
          </p>
        </div>
      </div>

      <PatientForm
        submitLabel="Save Patient"
        submittingLabel="Saving..."
        submitting={submitting}
        error={error}
        onClearError={() => setError('')}
        onSubmit={handleSubmit}
        onCancel={onCancel}
      />
    </div>
  );
}
