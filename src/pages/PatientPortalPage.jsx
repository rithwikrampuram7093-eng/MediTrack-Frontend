import { startTransition, useCallback, useEffect, useState } from 'react';
import {
  appointmentApi,
  departmentApi,
  doctorApi,
  patientPortalApi,
} from '../api/client';
import { Alert } from '../components/Alert';
import { CloseIcon, RefreshIcon } from '../components/Icons';
import { Pagination } from '../components/Pagination';
import { Spinner } from '../components/Spinner';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'history', label: 'Medical History' },
  { id: 'appointments', label: 'Appointments' },
  { id: 'prescriptions', label: 'Prescriptions' },
  { id: 'reports', label: 'Lab & Reports' },
  { id: 'profile', label: 'Health Profile' },
];

export function PatientPortalPage({ user, initialTab = 'overview', onTabChange }) {
  const [tab, setTab] = useState(initialTab);
  const [overview, setOverview] = useState(null);
  const [history, setHistory] = useState({ visits: [], count: 0, page: 1, pages: 0 });
  const [prescriptions, setPrescriptions] = useState({ prescriptions: [], count: 0, page: 1, pages: 0 });
  const [reports, setReports] = useState({ reports: [], count: 0, page: 1, pages: 0 });
  const [appointments, setAppointments] = useState({ appointments: [], count: 0, page: 1, pages: 0 });
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedVisit, setSelectedVisit] = useState(null);

  const [historyFilters, setHistoryFilters] = useState({
    page: 1,
    startDate: '',
    endDate: '',
    department: '',
    doctor: '',
    diagnosis: '',
    status: '',
  });
  const [rxFilter, setRxFilter] = useState({ page: 1, active: '' });
  const [reportFilter, setReportFilter] = useState({ page: 1, type: '' });
  const [apptFilter, setApptFilter] = useState({ page: 1, bucket: '' });
  const [booking, setBooking] = useState({
    doctor: '',
    date: '',
    startTime: '10:00',
    endTime: '10:30',
    reason: '',
  });
  const [contactForm, setContactForm] = useState({
    phone: '',
    email: '',
    address: '',
    emergencyName: '',
    emergencyRelationship: '',
    emergencyPhone: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const switchTab = (nextTab) => {
    setError('');
    setSuccess('');
    setTab(nextTab);
    if (onTabChange) onTabChange(nextTab);
  };

  const loadDirectory = useCallback(async () => {
    try {
      const [deptRes, docRes] = await Promise.all([
        departmentApi.getAll({ limit: 100 }),
        doctorApi.getAll({ limit: 100 }),
      ]);
      startTransition(() => {
        setDepartments(deptRes.departments || []);
        setDoctors(docRes.doctors || []);
      });
    } catch {
      // Directory dropdowns remain optional if offline
    }
  }, []);

  const loadCurrentTab = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'overview' || tab === 'profile') {
        const result = await patientPortalApi.getOverview();
        startTransition(() => {
          setOverview(result);
          const p = result.patient || {};
          setContactForm({
            phone: p.phone || '',
            email: p.email || '',
            address: p.address || '',
            emergencyName: p.emergencyContact?.name || '',
            emergencyRelationship: p.emergencyContact?.relationship || '',
            emergencyPhone: p.emergencyContact?.phone || '',
          });
          setError('');
        });
      } else if (tab === 'history') {
        const result = await patientPortalApi.getHistory({
          ...historyFilters,
          limit: 10,
        });
        startTransition(() => {
          setHistory(result);
          setError('');
        });
      } else if (tab === 'prescriptions') {
        const result = await patientPortalApi.getPrescriptions({
          ...rxFilter,
          limit: 10,
        });
        startTransition(() => {
          setPrescriptions(result);
          setError('');
        });
      } else if (tab === 'reports') {
        const result = await patientPortalApi.getReports({
          ...reportFilter,
          limit: 10,
        });
        startTransition(() => {
          setReports(result);
          setError('');
        });
      } else if (tab === 'appointments') {
        const [apptRes, ovRes] = await Promise.all([
          patientPortalApi.getAppointments({ ...apptFilter, limit: 10 }),
          overview ? Promise.resolve(overview) : patientPortalApi.getOverview(),
        ]);
        startTransition(() => {
          setAppointments(apptRes);
          if (!overview) setOverview(ovRes);
          setError('');
        });
      }
    } catch (requestError) {
      startTransition(() => {
        setError(requestError.message || 'Unable to load portal data.');
      });
    } finally {
      startTransition(() => setLoading(false));
    }
  }, [apptFilter, historyFilters, overview, reportFilter, rxFilter, tab]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  useEffect(() => {
    loadCurrentTab();
  }, [tab, historyFilters, rxFilter, reportFilter, apptFilter, reload]);

  const openVisitDetail = async (recordId) => {
    setError('');
    try {
      const result = await patientPortalApi.getVisitDetail(recordId);
      setSelectedVisit(result.visit);
    } catch (requestError) {
      setError(requestError.message || 'Unable to open visit details.');
    }
  };

  const handleBookAppointment = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    const patientId = overview?.patient?._id;
    if (!patientId || !booking.doctor || !booking.date || !booking.startTime || !booking.endTime) {
      setError('Please select a doctor, date, start time, and end time.');
      return;
    }

    setSaving(true);
    try {
      const result = await appointmentApi.create({
        patient: patientId,
        doctor: booking.doctor,
        date: booking.date,
        startTime: booking.startTime,
        endTime: booking.endTime,
        reason: booking.reason.trim(),
      });
      setSuccess(result.message || 'Appointment scheduled.');
      setBooking({ doctor: '', date: '', startTime: '10:00', endTime: '10:30', reason: '' });
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to book appointment.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelAppointment = async (id) => {
    setError('');
    setSuccess('');
    try {
      const result = await appointmentApi.update(id, { status: 'cancelled' });
      setSuccess(result.message || 'Appointment cancelled.');
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to cancel appointment.');
    }
  };

  const handleSaveContact = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const result = await patientPortalApi.updateProfile({
        phone: contactForm.phone.trim(),
        email: contactForm.email.trim(),
        address: contactForm.address.trim(),
        emergencyContact: {
          name: contactForm.emergencyName.trim(),
          relationship: contactForm.emergencyRelationship.trim(),
          phone: contactForm.emergencyPhone.trim(),
        },
      });
      setSuccess(result.message || 'Contact details updated.');
      setOverview((prev) => (prev ? { ...prev, patient: result.patient } : prev));
    } catch (requestError) {
      setError(requestError.message || 'Unable to update contact details.');
    } finally {
      setSaving(false);
    }
  };

  const patient = overview?.patient;
  const summary = overview?.summary;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Welcome, {patient?.patientName || user?.name || 'Patient'}
          </h1>
          <p className="page-subtitle">
            Personal Health Portal
            {summary?.medicalRecordNumber ? ` · MRN: ${summary.medicalRecordNumber}` : ''}
            {patient?.isDemo && <span className="demo-badge">DEMO DATA</span>}
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setReload((v) => v + 1)}
            disabled={loading}
          >
            <RefreshIcon />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="tab-bar" role="tablist" aria-label="Patient portal sections">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`tab-button ${tab === item.id ? 'active' : ''}`}
            onClick={() => switchTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <Alert type="success" message={success} onClose={() => setSuccess('')} />
      <Alert type="error" message={error} onClose={() => setError('')} />

      {loading ? (
        <div className="card">
          <Spinner label="Loading your health information..." />
        </div>
      ) : tab === 'overview' && summary ? (
        <>
          <div className="stats-grid">
            <div className="card stat-card">
              <div>
                <div className="stat-label">Total Visits</div>
                <div className="stat-value tabular-nums">{summary.totalVisits}</div>
              </div>
            </div>
            <div className="card stat-card">
              <div>
                <div className="stat-label">Last Visit</div>
                <div className="stat-value stat-value-sm tabular-nums">
                  {summary.lastVisitDate || 'No visits yet'}
                </div>
              </div>
            </div>
            <div className="card stat-card">
              <div>
                <div className="stat-label">Next Appointment</div>
                <div className="stat-value stat-value-sm tabular-nums">
                  {summary.nextAppointment
                    ? `${summary.nextAppointment.date} ${summary.nextAppointment.startTime}`
                    : 'None scheduled'}
                </div>
              </div>
            </div>
            <div className="card stat-card">
              <div>
                <div className="stat-label">Pending Follow-ups</div>
                <div className="stat-value tabular-nums">{summary.pendingFollowUpsCount}</div>
              </div>
            </div>
          </div>

          <div className="portal-two-col">
            <section className="card section-card">
              <h2 className="section-title">Active Medical Conditions</h2>
              {summary.activeConditions?.length ? (
                <ul className="pill-list">
                  {summary.activeConditions.map((cond, idx) => (
                    <li className="info-pill" key={`${cond}-${idx}`}>{cond}</li>
                  ))}
                </ul>
              ) : (
                <p className="empty-copy">No active conditions recorded.</p>
              )}

              <h3 className="subsection-title">Allergies</h3>
              {summary.allergies?.length ? (
                <ul className="pill-list">
                  {summary.allergies.map((item, idx) => (
                    <li className="info-pill pill-warning" key={`${item}-${idx}`}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="empty-copy">No known allergies recorded.</p>
              )}
            </section>

            <section className="card section-card">
              <div className="section-header">
                <h2 className="section-title">Current Medications</h2>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => switchTab('prescriptions')}>
                  View all
                </button>
              </div>
              {summary.currentMedications?.length ? (
                <ul className="compact-list">
                  {summary.currentMedications.map((med, idx) => (
                    <li key={`${med.name}-${idx}`}>
                      <strong>{med.name}</strong>
                      <span className="cell-sub">
                        {[med.dosage, med.frequency].filter(Boolean).join(' · ') || 'As directed'}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="empty-copy">No active medications recorded.</p>
              )}
            </section>
          </div>

          <section className="card section-card">
            <div className="section-header">
              <div>
                <h2 className="section-title">Recent Visits</h2>
                <p className="section-subtitle">Latest clinical visits from your timeline.</p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => switchTab('history')}>
                Full timeline
              </button>
            </div>
            {overview.recentVisits?.length ? (
              <div className="timeline-list">
                {overview.recentVisits.map((visit) => (
                  <button
                    key={visit._id}
                    type="button"
                    className="timeline-item"
                    onClick={() => openVisitDetail(visit._id)}
                  >
                    <div className="timeline-date tabular-nums">{visit.visitDate}</div>
                    <div className="timeline-body">
                      <div className="cell-primary">
                        {visit.diagnosis}
                        {visit.isDemo && <span className="demo-badge demo-badge-sm">DEMO</span>}
                      </div>
                      <div className="cell-sub">
                        {visit.doctor?.name || visit.doctorSnapshot?.name || 'Doctor'} ·{' '}
                        {visit.department?.name || visit.doctorSnapshot?.departmentName || 'General'}
                      </div>
                    </div>
                    <span className="status-pill status-active">{visit.visitStatus}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="empty-copy">No hospital visits recorded yet.</p>
            )}
          </section>
        </>
      ) : tab === 'history' ? (
        <section className="card section-card">
          <div className="toolbar doctor-filters">
            <input
              type="date"
              className="filter-input"
              aria-label="From date"
              value={historyFilters.startDate}
              onChange={(e) => setHistoryFilters((f) => ({ ...f, page: 1, startDate: e.target.value }))}
            />
            <input
              type="date"
              className="filter-input"
              aria-label="To date"
              value={historyFilters.endDate}
              onChange={(e) => setHistoryFilters((f) => ({ ...f, page: 1, endDate: e.target.value }))}
            />
            <select
              className="filter-input"
              aria-label="Filter by department"
              value={historyFilters.department}
              onChange={(e) => setHistoryFilters((f) => ({ ...f, page: 1, department: e.target.value }))}
            >
              <option value="">All departments</option>
              {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
            <select
              className="filter-input"
              aria-label="Filter by doctor"
              value={historyFilters.doctor}
              onChange={(e) => setHistoryFilters((f) => ({ ...f, page: 1, doctor: e.target.value }))}
            >
              <option value="">All doctors</option>
              {doctors.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
            <input
              className="filter-input"
              placeholder="Diagnosis keyword"
              aria-label="Filter by diagnosis"
              value={historyFilters.diagnosis}
              onChange={(e) => setHistoryFilters((f) => ({ ...f, page: 1, diagnosis: e.target.value }))}
            />
            <select
              className="filter-input"
              aria-label="Filter by status"
              value={historyFilters.status}
              onChange={(e) => setHistoryFilters((f) => ({ ...f, page: 1, status: e.target.value }))}
            >
              <option value="">All statuses</option>
              <option value="completed">Completed</option>
              <option value="follow-up-required">Follow-up required</option>
              <option value="open">Open</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {history.visits?.length ? (
            <div className="timeline-list">
              {history.visits.map((visit) => (
                <button
                  key={visit._id}
                  type="button"
                  className="timeline-item"
                  onClick={() => openVisitDetail(visit._id)}
                >
                  <div className="timeline-date tabular-nums">
                    <div>{visit.visitDate}</div>
                    {visit.visitId && <div className="cell-sub">{visit.visitId}</div>}
                  </div>
                  <div className="timeline-body">
                    <div className="cell-primary">
                      {visit.diagnosis}
                      {visit.isDemo && <span className="demo-badge demo-badge-sm">DEMO</span>}
                    </div>
                    <div className="cell-sub">
                      {visit.doctor?.name || visit.doctorSnapshot?.name || 'Doctor'} ·{' '}
                      {visit.department?.name || visit.doctorSnapshot?.departmentName || 'General'}
                      {visit.illnessCategory ? ` · ${visit.illnessCategory}` : ''}
                    </div>
                    {visit.chiefComplaint && (
                      <div className="timeline-summary">{visit.chiefComplaint}</div>
                    )}
                  </div>
                  <div className="timeline-meta">
                    {visit.severity && (
                      <span className={`severity-pill severity-${visit.severity}`}>{visit.severity}</span>
                    )}
                    <span className="status-pill status-active">{visit.visitStatus}</span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p className="empty-title">No visits found</p>
              <p className="empty-copy">Try adjusting your filters.</p>
            </div>
          )}

          <Pagination
            page={history.page}
            pages={history.pages}
            onPageChange={(page) => setHistoryFilters((f) => ({ ...f, page }))}
          />
        </section>
      ) : tab === 'appointments' ? (
        <>
          <form className="card section-card" onSubmit={handleBookAppointment} noValidate>
            <h2 className="section-title">Book an Appointment</h2>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="portal-doctor">Doctor</label>
                <select
                  id="portal-doctor"
                  value={booking.doctor}
                  onChange={(e) => setBooking((b) => ({ ...b, doctor: e.target.value }))}
                >
                  <option value="">Select active doctor</option>
                  {doctors.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({d.specialization})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="portal-date">Date</label>
                <input
                  id="portal-date"
                  type="date"
                  value={booking.date}
                  onChange={(e) => setBooking((b) => ({ ...b, date: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="portal-start">Start Time</label>
                <input
                  id="portal-start"
                  type="time"
                  value={booking.startTime}
                  onChange={(e) => setBooking((b) => ({ ...b, startTime: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="portal-end">End Time</label>
                <input
                  id="portal-end"
                  type="time"
                  value={booking.endTime}
                  onChange={(e) => setBooking((b) => ({ ...b, endTime: e.target.value }))}
                />
              </div>
              <div className="field field-full">
                <label htmlFor="portal-reason">Reason for visit</label>
                <input
                  id="portal-reason"
                  value={booking.reason}
                  maxLength={500}
                  onChange={(e) => setBooking((b) => ({ ...b, reason: e.target.value }))}
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Booking...' : 'Book Appointment'}
              </button>
            </div>
          </form>

          <section className="card section-card">
            <div className="toolbar">
              <select
                className="filter-input"
                aria-label="Filter appointments"
                value={apptFilter.bucket}
                onChange={(e) => setApptFilter({ page: 1, bucket: e.target.value })}
              >
                <option value="">All appointments</option>
                <option value="upcoming">Upcoming</option>
                <option value="past">Past / Completed</option>
              </select>
              <span className="record-count tabular-nums">{appointments.count} total</span>
            </div>
            {appointments.appointments?.length ? (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date & Time</th>
                      <th>Doctor</th>
                      <th>Department</th>
                      <th>Status</th>
                      <th className="col-actions">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.appointments.map((item) => (
                      <tr key={item._id}>
                        <td className="tabular-nums">
                          <div className="cell-primary">{item.date}</div>
                          <div className="cell-sub">{item.startTime}–{item.endTime}</div>
                        </td>
                        <td>{item.doctor?.name || '—'}</td>
                        <td>{item.department?.name || '—'}</td>
                        <td>
                          <span className={`status-pill ${item.status === 'scheduled' || item.status === 'completed' ? 'status-active' : 'status-inactive'}`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="col-actions">
                          {item.status === 'scheduled' && (
                            <button
                              type="button"
                              className="btn btn-ghost-danger btn-sm"
                              onClick={() => handleCancelAppointment(item._id)}
                            >
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="empty-copy">No appointments found.</p>
            )}
            <Pagination
              page={appointments.page}
              pages={appointments.pages}
              onPageChange={(page) => setApptFilter((f) => ({ ...f, page }))}
            />
          </section>
        </>
      ) : tab === 'prescriptions' ? (
        <section className="card section-card">
          <div className="toolbar">
            <select
              className="filter-input"
              aria-label="Filter prescriptions"
              value={rxFilter.active}
              onChange={(e) => setRxFilter({ page: 1, active: e.target.value })}
            >
              <option value="">All prescriptions</option>
              <option value="true">Current / Active</option>
              <option value="false">Previous / Completed</option>
            </select>
            <span className="record-count tabular-nums">{prescriptions.count} items</span>
          </div>
          {prescriptions.prescriptions?.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Medication</th>
                    <th>Dosage & Frequency</th>
                    <th>Dates</th>
                    <th>Prescribed By</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {prescriptions.prescriptions.map((rx, idx) => (
                    <tr key={`${rx.recordId}-${rx.medicationName}-${idx}`}>
                      <td>
                        <div className="cell-primary">
                          {rx.medicationName}
                          {rx.isDemo && <span className="demo-badge demo-badge-sm">DEMO</span>}
                        </div>
                        <div className="cell-sub">{rx.diagnosis}</div>
                      </td>
                      <td>
                        <div>{rx.dosage || '—'}</div>
                        <div className="cell-sub">{rx.frequency || rx.duration || ''}</div>
                      </td>
                      <td className="tabular-nums">
                        {rx.startDate}
                        {rx.endDate ? ` to ${rx.endDate}` : ' (ongoing)'}
                      </td>
                      <td>{rx.doctor?.name || '—'}</td>
                      <td>
                        <span className={`status-pill ${rx.active ? 'status-active' : 'status-inactive'}`}>
                          {rx.active ? 'Active' : 'Previous'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-copy">No prescriptions recorded.</p>
          )}
          <Pagination
            page={prescriptions.page}
            pages={prescriptions.pages}
            onPageChange={(page) => setRxFilter((f) => ({ ...f, page }))}
          />
        </section>
      ) : tab === 'reports' ? (
        <section className="card section-card">
          <div className="toolbar">
            <select
              className="filter-input"
              aria-label="Filter report type"
              value={reportFilter.type}
              onChange={(e) => setReportFilter({ page: 1, type: e.target.value })}
            >
              <option value="">All tests & reports</option>
              <option value="lab-test">Lab tests</option>
              <option value="diagnostic-report">Diagnostic reports</option>
            </select>
            <span className="record-count tabular-nums">{reports.count} items</span>
          </div>
          {reports.reports?.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Report / Test</th>
                    <th>Type</th>
                    <th>Referring Doctor</th>
                    <th>Summary</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.reports.map((rep, idx) => (
                    <tr key={`${rep.recordId}-${rep.title}-${idx}`}>
                      <td className="tabular-nums">{rep.reportDate}</td>
                      <td>
                        <div className="cell-primary">
                          {rep.title}
                          {rep.isDemo && <span className="demo-badge demo-badge-sm">DEMO</span>}
                        </div>
                        <div className="cell-sub">{rep.visitId || rep.diagnosis}</div>
                      </td>
                      <td>{rep.reportType}</td>
                      <td>{rep.referringDoctor || '—'}</td>
                      <td>
                        <div>{rep.summary || '—'}</div>
                        {rep.fileUrl && (
                          <a href={rep.fileUrl} target="_blank" rel="noreferrer" className="link-button">
                            Open report
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-copy">No lab tests or diagnostic reports available.</p>
          )}
          <Pagination
            page={reports.page}
            pages={reports.pages}
            onPageChange={(page) => setReportFilter((f) => ({ ...f, page }))}
          />
        </section>
      ) : tab === 'profile' && patient ? (
        <div className="portal-two-col">
          <section className="card section-card">
            <h2 className="section-title">Clinical Profile (Read-Only)</h2>
            <p className="section-subtitle">
              Clinical details can only be updated by authorized healthcare staff.
            </p>
            <dl className="detail-grid">
              <div><dt>Medical Record Number</dt><dd>{patient.medicalRecordNumber || '—'}</dd></div>
              <div><dt>Blood Group</dt><dd>{patient.bloodGroup || 'Unknown'}</dd></div>
              <div><dt>Date of Birth</dt><dd>{patient.dateOfBirth || '—'}</dd></div>
              <div><dt>Age / Gender</dt><dd>{patient.age} yrs · {patient.gender || '—'}</dd></div>
              <div className="detail-full">
                <dt>Allergies</dt>
                <dd>{patient.allergies?.length ? patient.allergies.join(', ') : 'None recorded'}</dd>
              </div>
              <div className="detail-full">
                <dt>Medical Conditions</dt>
                <dd>{patient.medicalConditions?.length ? patient.medicalConditions.join(', ') : 'None recorded'}</dd>
              </div>
              <div className="detail-full">
                <dt>Past Surgeries</dt>
                <dd>
                  {patient.pastSurgeries?.length
                    ? patient.pastSurgeries.map((s) => `${s.procedure} (${s.date || 'date unknown'})`).join('; ')
                    : 'None recorded'}
                </dd>
              </div>
            </dl>
          </section>

          <form className="card section-card" onSubmit={handleSaveContact}>
            <h2 className="section-title">Update Contact Details</h2>
            <p className="section-subtitle">You may update your phone, email, address, and emergency contact.</p>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="p-phone">Phone</label>
                <input id="p-phone" value={contactForm.phone} onChange={(e) => setContactForm((c) => ({ ...c, phone: e.target.value }))} maxLength={24} />
              </div>
              <div className="field">
                <label htmlFor="p-email">Contact Email</label>
                <input id="p-email" type="email" value={contactForm.email} onChange={(e) => setContactForm((c) => ({ ...c, email: e.target.value }))} maxLength={254} />
              </div>
              <div className="field field-full">
                <label htmlFor="p-address">Address</label>
                <input id="p-address" value={contactForm.address} onChange={(e) => setContactForm((c) => ({ ...c, address: e.target.value }))} maxLength={300} />
              </div>
              <div className="field">
                <label htmlFor="ec-name">Emergency Contact Name</label>
                <input id="ec-name" value={contactForm.emergencyName} onChange={(e) => setContactForm((c) => ({ ...c, emergencyName: e.target.value }))} maxLength={100} />
              </div>
              <div className="field">
                <label htmlFor="ec-rel">Relationship</label>
                <input id="ec-rel" value={contactForm.emergencyRelationship} onChange={(e) => setContactForm((c) => ({ ...c, emergencyRelationship: e.target.value }))} maxLength={60} />
              </div>
              <div className="field field-full">
                <label htmlFor="ec-phone">Emergency Contact Phone</label>
                <input id="ec-phone" value={contactForm.emergencyPhone} onChange={(e) => setContactForm((c) => ({ ...c, emergencyPhone: e.target.value }))} maxLength={24} />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Contact Details'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {selectedVisit && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedVisit(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="visit-detail-title"
        >
          <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 id="visit-detail-title">
                  {selectedVisit.diagnosis}
                  {selectedVisit.isDemo && <span className="demo-badge demo-badge-sm">DEMO</span>}
                </h2>
                <p className="section-subtitle">
                  {selectedVisit.visitId ? `${selectedVisit.visitId} · ` : ''}
                  {selectedVisit.visitDate} ·{' '}
                  {selectedVisit.doctor?.name || selectedVisit.doctorSnapshot?.name || 'Doctor'} ·{' '}
                  {selectedVisit.department?.name || selectedVisit.doctorSnapshot?.departmentName || 'General'}
                </p>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setSelectedVisit(null)}
                aria-label="Close visit details"
              >
                <CloseIcon />
              </button>
            </div>

            <dl className="detail-grid">
              <div><dt>Status</dt><dd>{selectedVisit.visitStatus}</dd></div>
              <div><dt>Severity</dt><dd>{selectedVisit.severity || 'Not specified'}</dd></div>
              <div><dt>Category</dt><dd>{selectedVisit.illnessCategory || '—'}</dd></div>
              <div><dt>Follow-up Date</dt><dd>{selectedVisit.followUpDate || 'None scheduled'}</dd></div>
              <div className="detail-full"><dt>Chief Complaint</dt><dd>{selectedVisit.chiefComplaint || '—'}</dd></div>
              <div className="detail-full"><dt>Symptoms</dt><dd>{selectedVisit.symptoms || '—'}</dd></div>
              <div className="detail-full"><dt>Treatment Provided</dt><dd>{selectedVisit.treatment || '—'}</dd></div>
              <div className="detail-full"><dt>Doctor Notes</dt><dd className="detail-multiline">{selectedVisit.notes || '—'}</dd></div>
            </dl>

            {selectedVisit.prescriptions?.length > 0 && (
              <div className="visit-subpanel">
                <h3>Prescribed Medications</h3>
                <ul className="compact-list">
                  {selectedVisit.prescriptions.map((rx, idx) => (
                    <li key={`${rx.medicationName}-${idx}`}>
                      <strong>{rx.medicationName}</strong>
                      <span className="cell-sub">
                        {[rx.dosage, rx.frequency, rx.duration, rx.instructions].filter(Boolean).join(' · ')}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selectedVisit.labTests?.length > 0 && (
              <div className="visit-subpanel">
                <h3>Lab Tests</h3>
                <ul className="compact-list">
                  {selectedVisit.labTests.map((lab, idx) => (
                    <li key={`${lab.testName}-${idx}`}>
                      <strong>{lab.testName}</strong> ({lab.status})
                      <span className="cell-sub">{lab.summary || 'Pending'}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selectedVisit.reports?.length > 0 && (
              <div className="visit-subpanel">
                <h3>Diagnostic Reports</h3>
                <ul className="compact-list">
                  {selectedVisit.reports.map((rep, idx) => (
                    <li key={`${rep.title}-${idx}`}>
                      <strong>{rep.title}</strong> ({rep.reportDate || 'date N/A'})
                      <span className="cell-sub">{rep.summary || '—'}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setSelectedVisit(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
