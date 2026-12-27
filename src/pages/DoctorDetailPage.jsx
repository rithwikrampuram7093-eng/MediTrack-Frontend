import { startTransition, useCallback, useEffect, useState } from 'react';
import { doctorApi } from '../api/client';
import { Alert } from '../components/Alert';
import { EditIcon } from '../components/Icons';
import { Spinner } from '../components/Spinner';

export function DoctorDetailPage({ doctorId, isAdmin, onBack, onEdit }) {
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDoctor = useCallback(async () => {
    try {
      const result = await doctorApi.getById(doctorId);
      startTransition(() => {
        setDoctor(result.doctor);
        setError('');
      });
    } catch (requestError) {
      startTransition(() => {
        setError(requestError.message || 'Unable to load doctor profile.');
      });
    } finally {
      startTransition(() => setLoading(false));
    }
  }, [doctorId]);

  useEffect(() => {
    loadDoctor();
  }, [loadDoctor]);

  if (loading) {
    return <div className="card"><Spinner label="Loading doctor profile..." /></div>;
  }

  if (!doctor) {
    return (
      <div className="page">
        <Alert type="error" message={error || 'Doctor profile not found.'} />
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          Back to doctors
        </button>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{doctor.name}</h1>
          <p className="page-subtitle">{doctor.specialization} · {doctor.department?.name || 'Department not assigned'}</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={onBack}>Back to doctors</button>
          {isAdmin && (
            <button type="button" className="btn btn-primary" onClick={onEdit}>
              <EditIcon />
              <span>Edit profile</span>
            </button>
          )}
        </div>
      </div>

      <Alert type="error" message={error} />

      <section className="card section-card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Doctor profile</h2>
            <p className="section-subtitle">
              <span className={`status-pill ${doctor.isActive ? 'status-active' : 'status-inactive'}`}>
                {doctor.isActive ? 'Active' : 'Inactive'}
              </span>
            </p>
          </div>
        </div>
        <dl className="detail-grid">
          <div><dt>Email</dt><dd>{doctor.email}</dd></div>
          <div><dt>Phone</dt><dd>{doctor.phone}</dd></div>
          <div><dt>Specialization</dt><dd>{doctor.specialization}</dd></div>
          <div><dt>Department</dt><dd>{doctor.department?.name || '—'}</dd></div>
          <div><dt>Experience</dt><dd>{doctor.experience} years</dd></div>
          <div><dt>Consultation fee</dt><dd>₹{Number(doctor.consultationFee).toLocaleString('en-IN')}</dd></div>
          <div className="detail-full">
            <dt>Qualifications</dt>
            <dd>{doctor.qualifications?.length ? doctor.qualifications.join(', ') : 'Not specified'}</dd>
          </div>
          <div className="detail-full">
            <dt>Availability</dt>
            <dd>
              {doctor.availability?.length ? (
                <ul className="availability-list">
                  {doctor.availability.map((slot, index) => (
                    <li key={`${slot.day}-${slot.startTime}-${index}`}>
                      <strong>{slot.day}</strong>
                      <span>{slot.startTime}–{slot.endTime}</span>
                    </li>
                  ))}
                </ul>
              ) : 'Schedule not provided'}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
