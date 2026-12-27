import { useMemo, useState } from 'react';
import { patientApi } from '../api/client';
import { Alert } from '../components/Alert';
import {
  CloseIcon,
  EditIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
  UserPlusIcon,
} from '../components/Icons';
import { Spinner } from '../components/Spinner';
import { formatDate } from '../utils/formatDate';
import { usePatients } from '../hooks/usePatients';

export function PatientListPage({
  flashMessage,
  onClearFlash,
  onAddPatient,
  onEditPatient,
}) {
  const { patients, setPatients, loading, error, setError, loadPatients } =
    usePatients();
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const filteredPatients = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return patients;

    return patients.filter((patient) => {
      return [
        patient.patientName,
        patient.email,
        patient.phone,
        patient.gender,
        patient.address,
        patient.medicalHistory,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [patients, search]);

  const handleDelete = async (patient) => {
    setError('');
    setSuccess('');
    if (onClearFlash) onClearFlash();
    setDeletingId(patient._id);

    try {
      await patientApi.remove(patient._id);
      setPatients((prev) => prev.filter((item) => item._id !== patient._id));
      if (selectedPatient?._id === patient._id) {
        setSelectedPatient(null);
      }
      setConfirmDeleteId(null);
      setSuccess(`Deleted record for ${patient.patientName}.`);
    } catch (err) {
      setError(err.message || 'Failed to delete patient.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Patients</h1>
          <p className="page-subtitle">
            Browse, search, update, or remove patient records.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadPatients}
            disabled={loading}
          >
            <RefreshIcon />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onAddPatient}
          >
            <UserPlusIcon className="icon-sm" />
            <span>Add Patient</span>
          </button>
        </div>
      </div>

      <Alert type="success" message={flashMessage} onClose={onClearFlash} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />
      <Alert type="error" message={error} onClose={() => setError('')} />

      <div className="card section-card">
        <div className="toolbar">
          <div className="search-box">
            <SearchIcon className="icon-sm search-icon" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, phone, or medical history..."
              aria-label="Search patients"
            />
          </div>
          <span className="record-count tabular-nums">
            {filteredPatients.length} of {patients.length}{' '}
            {patients.length === 1 ? 'patient' : 'patients'}
          </span>
        </div>

        {loading ? (
          <Spinner label="Loading patient records..." />
        ) : patients.length === 0 ? (
          <div className="empty-state">
            <p className="empty-title">No patients found</p>
            <p className="empty-copy">
              Your database currently has no patient records. Click below to add
              your first patient.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onAddPatient}
            >
              <UserPlusIcon className="icon-sm" />
              <span>Add Patient</span>
            </button>
          </div>
        ) : filteredPatients.length === 0 ? (
          <div className="empty-state">
            <p className="empty-title">No matching patients</p>
            <p className="empty-copy">
              No records match &ldquo;{search}&rdquo;. Try a different keyword.
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSearch('')}
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Age</th>
                  <th>Gender</th>
                  <th>Phone</th>
                  <th>Medical History</th>
                  <th>Updated</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPatients.map((patient) => {
                  const isConfirming = confirmDeleteId === patient._id;
                  const isDeleting = deletingId === patient._id;

                  return (
                    <tr key={patient._id}>
                      <td className="cell-primary">
                        <button
                          type="button"
                          className="table-name-button"
                          onClick={() => setSelectedPatient(patient)}
                        >
                          {patient.patientName}
                        </button>
                        {patient.email && (
                          <div className="cell-sub">{patient.email}</div>
                        )}
                      </td>
                      <td className="tabular-nums">{patient.age}</td>
                      <td>{patient.gender || '—'}</td>
                      <td>{patient.phone || '—'}</td>
                      <td className="cell-truncate">
                        {patient.medicalHistory || '—'}
                      </td>
                      <td className="tabular-nums">
                        {formatDate(patient.updatedAt || patient.createdAt)}
                      </td>
                      <td className="col-actions">
                        {isConfirming ? (
                          <div className="action-group">
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              disabled={isDeleting}
                              onClick={() => handleDelete(patient)}
                            >
                              {isDeleting ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="action-group">
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => onEditPatient(patient._id)}
                              aria-label={`Edit ${patient.patientName}`}
                            >
                              <EditIcon />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost-danger btn-sm"
                              onClick={() => setConfirmDeleteId(patient._id)}
                              aria-label={`Delete ${patient.patientName}`}
                            >
                              <TrashIcon />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedPatient && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedPatient(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="patient-detail-title"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 id="patient-detail-title">{selectedPatient.patientName}</h2>
                <p className="section-subtitle">Patient Record Details</p>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setSelectedPatient(null)}
                aria-label="Close details"
              >
                <CloseIcon />
              </button>
            </div>

            <dl className="detail-grid">
              <div>
                <dt>Age</dt>
                <dd>{selectedPatient.age} years</dd>
              </div>
              <div>
                <dt>Gender</dt>
                <dd>{selectedPatient.gender || 'Not specified'}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{selectedPatient.phone || 'Not provided'}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{selectedPatient.email || 'Not provided'}</dd>
              </div>
              <div className="detail-full">
                <dt>Address</dt>
                <dd>{selectedPatient.address || 'Not provided'}</dd>
              </div>
              <div className="detail-full">
                <dt>Medical History</dt>
                <dd className="detail-multiline">
                  {selectedPatient.medicalHistory || 'No medical history recorded.'}
                </dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{formatDate(selectedPatient.createdAt)}</dd>
              </div>
              <div>
                <dt>Last Updated</dt>
                <dd>{formatDate(selectedPatient.updatedAt)}</dd>
              </div>
            </dl>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelectedPatient(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const id = selectedPatient._id;
                  setSelectedPatient(null);
                  onEditPatient(id);
                }}
              >
                <EditIcon />
                <span>Edit Patient</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
