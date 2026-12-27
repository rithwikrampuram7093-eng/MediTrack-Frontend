import { useCallback, useEffect, useState } from 'react';
import { patientApi } from '../api/client';
import { Alert } from '../components/Alert';
import { PatientForm } from '../components/PatientForm';
import { Spinner } from '../components/Spinner';

export function EditPatientPage({ patientId, onUpdated, onCancel }) {
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const loadPatient = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await patientApi.getById(patientId);
      if (!data?.patient) {
        setLoadError('Patient record could not be found.');
      } else {
        setPatient(data.patient);
      }
    } catch (err) {
      setLoadError(err.message || 'Unable to load patient details.');
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    let active = true;

    patientApi
      .getById(patientId)
      .then((data) => {
        if (!active) return;
        if (!data?.patient) {
          setLoadError('Patient record could not be found.');
        } else {
          setPatient(data.patient);
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err.message || 'Unable to load patient details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [patientId]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setSubmitError('');
    try {
      const data = await patientApi.update(patientId, payload);
      onUpdated(
        data?.patient
          ? `Patient "${data.patient.patientName}" was updated successfully.`
          : 'Patient updated successfully.'
      );
    } catch (err) {
      setSubmitError(err.message || 'Failed to update patient.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Edit Patient</h1>
          <p className="page-subtitle">
            {patient
              ? `Updating record for ${patient.patientName}.`
              : 'Update patient details and medical history.'}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="card">
          <Spinner label="Loading patient record..." />
        </div>
      ) : loadError ? (
        <div className="card form-card">
          <Alert type="error" message={loadError} />
          <div className="form-actions form-actions-start">
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Back to Patients
            </button>
            <button type="button" className="btn btn-primary" onClick={loadPatient}>
              Try Again
            </button>
          </div>
        </div>
      ) : (
        <PatientForm
          key={patient._id}
          initialValues={patient}
          submitLabel="Update Patient"
          submittingLabel="Updating..."
          submitting={submitting}
          error={submitError}
          onClearError={() => setSubmitError('')}
          onSubmit={handleSubmit}
          onCancel={onCancel}
        />
      )}
    </div>
  );
}
