import { useMemo } from 'react';
import { Alert } from '../components/Alert';
import {
  ClipboardIcon,
  ClockIcon,
  EditIcon,
  RefreshIcon,
  UserPlusIcon,
  UsersIcon,
} from '../components/Icons';
import { Spinner } from '../components/Spinner';
import { formatDate } from '../utils/formatDate';
import { usePatients } from '../hooks/usePatients';

export function DashboardPage({ user, onNavigate, onEditPatient }) {
  const { patients, loadedAt, loading, error, setError, loadPatients } =
    usePatients();

  const stats = useMemo(() => {
    const sevenDaysAgo = loadedAt - 7 * 24 * 60 * 60 * 1000;
    const recentCount = loadedAt
      ? patients.filter((p) => {
          if (!p.createdAt) return false;
          const created = new Date(p.createdAt).getTime();
          return !Number.isNaN(created) && created >= sevenDaysAgo;
        }).length
      : 0;

    const withHistory = patients.filter(
      (p) => typeof p.medicalHistory === 'string' && p.medicalHistory.trim() !== ''
    ).length;

    const averageAge =
      patients.length > 0
        ? Math.round(
            patients.reduce((sum, p) => sum + (Number(p.age) || 0), 0) /
              patients.length
          )
        : 0;

    return {
      total: patients.length,
      recentCount,
      withHistory,
      averageAge,
    };
  }, [patients, loadedAt]);

  const recentPatients = patients.slice(0, 5);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome, {user?.name || 'there'}</h1>
          <p className="page-subtitle">
            Overview of live patient records in MediTrack.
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
            onClick={() => onNavigate('add-patient')}
          >
            <UserPlusIcon className="icon-sm" />
            <span>Add Patient</span>
          </button>
        </div>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      {loading ? (
        <div className="card">
          <Spinner label="Loading patient overview..." />
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="card stat-card">
              <div className="stat-icon stat-icon-teal">
                <UsersIcon />
              </div>
              <div>
                <div className="stat-label">Total Patients</div>
                <div className="stat-value">{stats.total}</div>
              </div>
            </div>

            <div className="card stat-card">
              <div className="stat-icon stat-icon-blue">
                <ClockIcon />
              </div>
              <div>
                <div className="stat-label">Added (Last 7 Days)</div>
                <div className="stat-value">{stats.recentCount}</div>
              </div>
            </div>

            <div className="card stat-card">
              <div className="stat-icon stat-icon-green">
                <ClipboardIcon />
              </div>
              <div>
                <div className="stat-label">With Medical History</div>
                <div className="stat-value">{stats.withHistory}</div>
              </div>
            </div>

            <div className="card stat-card">
              <div className="stat-icon stat-icon-slate">
                <span className="stat-icon-text">AVG</span>
              </div>
              <div>
                <div className="stat-label">Average Age</div>
                <div className="stat-value">
                  {stats.total > 0 ? `${stats.averageAge} yrs` : '—'}
                </div>
              </div>
            </div>
          </div>

          <section className="card section-card">
            <div className="section-header">
              <div>
                <h2 className="section-title">Recent Patients</h2>
                <p className="section-subtitle">
                  Latest records saved in MongoDB.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('patients')}
              >
                View all
              </button>
            </div>

            {recentPatients.length === 0 ? (
              <div className="empty-state">
                <p className="empty-title">No patients recorded yet</p>
                <p className="empty-copy">
                  Add your first patient record to start tracking profiles and
                  medical history.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onNavigate('add-patient')}
                >
                  <UserPlusIcon className="icon-sm" />
                  <span>Add First Patient</span>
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
                      <th>Added</th>
                      <th className="col-actions">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentPatients.map((patient) => (
                      <tr key={patient._id}>
                        <td className="cell-primary">
                          <div>{patient.patientName}</div>
                          {patient.email && (
                            <div className="cell-sub">{patient.email}</div>
                          )}
                        </td>
                        <td className="tabular-nums">{patient.age}</td>
                        <td>{patient.gender || '—'}</td>
                        <td>{patient.phone || '—'}</td>
                        <td className="tabular-nums">
                          {formatDate(patient.createdAt)}
                        </td>
                        <td className="col-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => onEditPatient(patient._id)}
                          >
                            <EditIcon />
                            <span>Edit</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
