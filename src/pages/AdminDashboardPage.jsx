import { startTransition, useCallback, useEffect, useState } from 'react';
import { analyticsApi } from '../api/client';
import { Alert } from '../components/Alert';
import { BarTrendChart, DonutChart, HorizontalBarChart } from '../components/Charts';
import { RefreshIcon } from '../components/Icons';
import { Pagination } from '../components/Pagination';
import { Spinner } from '../components/Spinner';

const PRESETS = [
  { id: 'all', label: 'All Time' },
  { id: 'month', label: 'This Month' },
  { id: 'week', label: 'Last 7 Days' },
  { id: 'today', label: 'Today' },
];

export function AdminDashboardPage({ user, onNavigate }) {
  const [preset, setPreset] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  const [overview, setOverview] = useState(null);
  const [trends, setTrends] = useState(null);
  const [patientAnalytics, setPatientAnalytics] = useState(null);
  const [deptAnalytics, setDeptAnalytics] = useState([]);
  const [doctorAnalytics, setDoctorAnalytics] = useState([]);
  const [activity, setActivity] = useState({ activities: [], page: 1, pages: 0, count: 0 });
  const [auditLogs, setAuditLogs] = useState({ logs: [], page: 1, pages: 0, count: 0 });

  const [activityPage, setActivityPage] = useState(1);
  const [auditPage, setAuditPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    const rangeParams =
      startDate || endDate
        ? { startDate, endDate }
        : { preset };

    if (startDate && endDate && startDate > endDate) {
      setLoading(false);
      setError('Start date cannot be after end date.');
      return;
    }

    try {
      const [ovRes, trRes, patRes, deptRes, docRes, actRes, audRes] =
        await Promise.all([
          analyticsApi.getOverview(rangeParams),
          analyticsApi.getTrends(rangeParams),
          analyticsApi.getPatients({ ...rangeParams, page: 1, limit: 10 }),
          analyticsApi.getDepartments(rangeParams),
          analyticsApi.getDoctors(rangeParams),
          analyticsApi.getActivity({ ...rangeParams, page: activityPage, limit: 10 }),
          analyticsApi.getAuditLogs({ page: auditPage, limit: 10 }),
        ]);

      startTransition(() => {
        setOverview(ovRes.overview);
        setTrends(trRes.trends);
        setPatientAnalytics(patRes);
        setDeptAnalytics(deptRes.departments || []);
        setDoctorAnalytics(docRes.doctors || []);
        setActivity(actRes);
        setAuditLogs(audRes);
        setError('');
      });
    } catch (requestError) {
      startTransition(() => {
        setError(requestError.message || 'Unable to load hospital analytics.');
      });
    } finally {
      startTransition(() => setLoading(false));
    }
  }, [activityPage, auditPage, endDate, preset, startDate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const applyPreset = (nextPreset) => {
    setStartDate('');
    setEndDate('');
    setPreset(nextPreset);
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Hospital Operations Dashboard</h1>
          <p className="page-subtitle">
            Welcome, {user?.name || 'Admin'} · Live analytics aggregated from MongoDB.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshIcon />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="toolbar dashboard-controls">
        <div className="preset-group">
          {PRESETS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`btn btn-sm ${!startDate && !endDate && preset === item.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => applyPreset(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="date-range-inputs">
          <input
            type="date"
            className="filter-input"
            aria-label="Custom start date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <span className="cell-sub">to</span>
          <input
            type="date"
            className="filter-input"
            aria-label="Custom end date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      </div>

      <div className="tab-bar" role="tablist" aria-label="Admin analytics sections">
        {[
          { id: 'overview', label: 'Overview & Charts' },
          { id: 'patients', label: 'Patient Analytics' },
          { id: 'departments', label: 'Departments' },
          { id: 'doctors', label: 'Doctors' },
          { id: 'activity', label: 'Recent Activity' },
          { id: 'audit', label: 'Audit Logs' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            className={`tab-button ${activeTab === t.id ? 'active' : ''}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      {loading ? (
        <div className="card">
          <Spinner label="Aggregating hospital analytics..." />
        </div>
      ) : activeTab === 'overview' && overview && trends ? (
        <>
          <div className="stats-grid">
            <div className="card stat-card"><div><div className="stat-label">Registered Patients</div><div className="stat-value tabular-nums">{overview.totalPatients}</div></div></div>
            <div className="card stat-card"><div><div className="stat-label">Active Doctors</div><div className="stat-value tabular-nums">{overview.activeDoctors}</div></div></div>
            <div className="card stat-card"><div><div className="stat-label">Departments</div><div className="stat-value tabular-nums">{overview.totalDepartments}</div></div></div>
            <div className="card stat-card"><div><div className="stat-label">Total Visits (Range)</div><div className="stat-value tabular-nums">{overview.totalVisits}</div></div></div>
            <div className="card stat-card"><div><div className="stat-label">Visits Today</div><div className="stat-value tabular-nums">{overview.visitsToday}</div></div></div>
            <div className="card stat-card"><div><div className="stat-label">Visits This Month</div><div className="stat-value tabular-nums">{overview.visitsThisMonth}</div></div></div>
            <div className="card stat-card"><div><div className="stat-label">Upcoming Appointments</div><div className="stat-value tabular-nums">{overview.upcomingAppointments}</div></div></div>
            <div className="card stat-card"><div><div className="stat-label">Completed Appointments</div><div className="stat-value tabular-nums">{overview.completedAppointments}</div></div></div>
            <div className="card stat-card"><div><div className="stat-label">Cancelled Appointments</div><div className="stat-value tabular-nums">{overview.cancelledAppointments}</div></div></div>
            <div className="card stat-card"><div><div className="stat-label">Medical Records</div><div className="stat-value tabular-nums">{overview.totalMedicalRecords}</div></div></div>
            <div className="card stat-card"><div><div className="stat-label">Follow-ups Due</div><div className="stat-value tabular-nums">{overview.followUpsDue}</div></div></div>
            <div className="card stat-card"><div><div className="stat-label">Pending Appointments</div><div className="stat-value tabular-nums">{overview.pendingAppointments}</div></div></div>
          </div>

          <div className="charts-grid">
            <BarTrendChart
              title="Daily Visit Trends"
              subtitle="Historical visits grouped by date"
              data={trends.dailyVisits}
              color="#0f766e"
            />
            <BarTrendChart
              title="Monthly Visit Trends"
              subtitle="Visits aggregated per month"
              data={trends.monthlyVisits}
              color="#1d4ed8"
            />
            <HorizontalBarChart
              title="Department Distribution"
              subtitle="Visits and unique patients by department"
              data={trends.departmentDistribution}
            />
            <DonutChart
              title="Appointment Status Distribution"
              subtitle="Breakdown across all appointments in range"
              data={trends.appointmentStatusDistribution}
            />
            <BarTrendChart
              title="Patient Registration Trends"
              subtitle="New patients registered per month"
              data={trends.registrationTrends}
              color="#15803d"
            />
          </div>
        </>
      ) : activeTab === 'patients' && patientAnalytics ? (
        <div className="portal-two-col">
          <section className="card section-card">
            <h2 className="section-title">Highest Visit Frequency</h2>
            {patientAnalytics.topVisitors?.length ? (
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Patient</th><th>MRN</th><th>Visits</th><th>Last Visit</th></tr></thead>
                  <tbody>
                    {patientAnalytics.topVisitors.map((p) => (
                      <tr key={p.patientId}>
                        <td className="cell-primary">
                          {p.patientName}
                          {p.isDemo && <span className="demo-badge demo-badge-sm">DEMO</span>}
                        </td>
                        <td className="tabular-nums">{p.medicalRecordNumber || '—'}</td>
                        <td className="tabular-nums">{p.visitCount}</td>
                        <td className="tabular-nums">{p.lastVisitDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="empty-copy">No visit frequency data yet.</p>}
          </section>

          <section className="card section-card">
            <h2 className="section-title">Patients Requiring Follow-up</h2>
            {patientAnalytics.followUpsDue?.length ? (
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Patient</th><th>Follow-up</th><th>Diagnosis</th><th>Doctor</th></tr></thead>
                  <tbody>
                    {patientAnalytics.followUpsDue.map((f) => (
                      <tr key={f._id}>
                        <td className="cell-primary">{f.patient?.patientName || '—'}</td>
                        <td className="tabular-nums">{f.followUpDate}</td>
                        <td>{f.diagnosis}</td>
                        <td>{f.doctor?.name || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="empty-copy">No upcoming follow-ups recorded.</p>}
          </section>
        </div>
      ) : activeTab === 'departments' ? (
        <section className="card section-card">
          <h2 className="section-title">Department Analytics</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Doctors (Active)</th>
                  <th>Unique Patients</th>
                  <th>Total Visits</th>
                  <th>Appointments</th>
                </tr>
              </thead>
              <tbody>
                {deptAnalytics.map((d) => (
                  <tr key={d.departmentId}>
                    <td className="cell-primary">{d.name}</td>
                    <td className="tabular-nums">{d.doctorCount} ({d.activeDoctorCount})</td>
                    <td className="tabular-nums">{d.patientCount}</td>
                    <td className="tabular-nums">{d.totalVisits}</td>
                    <td className="tabular-nums">{d.appointmentCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : activeTab === 'doctors' ? (
        <section className="card section-card">
          <h2 className="section-title">Doctor Analytics</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Department</th>
                  <th>Total Visits</th>
                  <th>Upcoming Appts</th>
                  <th>Completed</th>
                  <th>Last Active</th>
                </tr>
              </thead>
              <tbody>
                {doctorAnalytics.map((d) => (
                  <tr key={d.doctorId}>
                    <td className="cell-primary">
                      {d.name}
                      <div className="cell-sub">{d.specialization}</div>
                    </td>
                    <td>{d.departmentName}</td>
                    <td className="tabular-nums">{d.totalVisits}</td>
                    <td className="tabular-nums">{d.upcomingAppointments}</td>
                    <td className="tabular-nums">{d.completedConsultations}</td>
                    <td className="tabular-nums">{d.lastVisitDate || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : activeTab === 'activity' ? (
        <section className="card section-card">
          <h2 className="section-title">Recent Hospital Activity</h2>
          {activity.activities?.length ? (
            <div className="timeline-list">
              {activity.activities.map((item, idx) => (
                <button
                  key={`${item.type}-${item.entityId}-${idx}`}
                  type="button"
                  className="timeline-item"
                  onClick={() => onNavigate(item.targetRoute)}
                >
                  <div className="timeline-body">
                    <div className="cell-primary">
                      {item.title}
                      {item.isDemo && <span className="demo-badge demo-badge-sm">DEMO</span>}
                    </div>
                    <div className="cell-sub">{item.subtitle}</div>
                  </div>
                  <span className="status-pill status-inactive">{item.targetRoute}</span>
                </button>
              ))}
            </div>
          ) : <p className="empty-copy">No hospital activity recorded yet.</p>}
          <Pagination
            page={activity.page}
            pages={activity.pages}
            onPageChange={setActivityPage}
          />
        </section>
      ) : activeTab === 'audit' ? (
        <section className="card section-card">
          <h2 className="section-title">Clinical Audit Log (Append-Only)</h2>
          <p className="section-subtitle">Records who created, updated, or deleted clinical records without exposing sensitive clinical content.</p>
          {auditLogs.logs?.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Performed By</th>
                    <th>Changed Fields</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.logs.map((log) => (
                    <tr key={log._id}>
                      <td className="tabular-nums">{new Date(log.createdAt).toLocaleString()}</td>
                      <td><span className="status-pill status-active">{log.action}</span></td>
                      <td>{log.entityType} {log.metadata?.visitId ? `(${log.metadata.visitId})` : ''}</td>
                      <td>{log.performedBy?.name || 'User'} ({log.performedByRole})</td>
                      <td className="cell-sub">{log.changedFields?.length ? log.changedFields.join(', ') : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="empty-copy">No audit events recorded yet.</p>}
          <Pagination
            page={auditLogs.page}
            pages={auditLogs.pages}
            onPageChange={setAuditPage}
          />
        </section>
      ) : null}
    </div>
  );
}
