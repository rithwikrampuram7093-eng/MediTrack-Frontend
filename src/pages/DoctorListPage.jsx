import { startTransition, useCallback, useEffect, useState } from 'react';
import { departmentApi, doctorApi } from '../api/client';
import { Alert } from '../components/Alert';
import { EditIcon, RefreshIcon, SearchIcon, UserPlusIcon } from '../components/Icons';
import { Pagination } from '../components/Pagination';
import { Spinner } from '../components/Spinner';

export function DoctorListPage({ user, onViewDoctor, onAddDoctor, onEditDoctor }) {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [search, setSearch] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [department, setDepartment] = useState('');
  const [active, setActive] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingStatus, setPendingStatus] = useState(null);
  const [savingStatus, setSavingStatus] = useState(false);
  const [reload, setReload] = useState(0);
  const isAdmin = user?.role === 'admin';
  const canFilterStatus = isAdmin || user?.role === 'receptionist';

  const loadDoctors = useCallback(async () => {
    try {
      const filters = {
        page,
        limit: 10,
        search,
        specialization,
        department,
        ...(canFilterStatus && active ? { active } : {}),
      };
      const [doctorResult, departmentResult] = await Promise.all([
        doctorApi.getAll(filters),
        departmentApi.getAll({ limit: 100 }),
      ]);
      startTransition(() => {
        setDoctors(doctorResult.doctors || []);
        setCount(doctorResult.count || 0);
        setPages(doctorResult.pages || 0);
        setDepartments(departmentResult.departments || []);
        setError('');
      });
    } catch (requestError) {
      startTransition(() => {
        setError(requestError.message || 'Unable to load doctors.');
      });
    } finally {
      startTransition(() => setLoading(false));
    }
  }, [active, canFilterStatus, department, page, search, specialization]);

  useEffect(() => {
    loadDoctors();
  }, [loadDoctors, reload]);

  const updateFilter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
    setLoading(true);
  };

  const changeStatus = async () => {
    if (!pendingStatus) return;
    setSavingStatus(true);
    setError('');
    try {
      await doctorApi.setActive(pendingStatus._id, !pendingStatus.isActive);
      setPendingStatus(null);
      setLoading(true);
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to update doctor status.');
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Doctors</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Manage doctor profiles, departments, and availability.'
              : 'Browse doctor profiles and clinic availability.'}
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setLoading(true);
              loadDoctors();
            }}
            disabled={loading}
          >
            <RefreshIcon />
            <span>Refresh</span>
          </button>
          {isAdmin && (
            <button type="button" className="btn btn-primary" onClick={onAddDoctor}>
              <UserPlusIcon className="icon-sm" />
              <span>Add Doctor</span>
            </button>
          )}
        </div>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      <section className="card section-card">
        <div className="toolbar doctor-filters">
          <div className="search-box">
            <SearchIcon className="icon-sm search-icon" />
            <input
              type="search"
              value={search}
              onChange={updateFilter(setSearch)}
              placeholder="Search name, email, or specialty"
              aria-label="Search doctors"
            />
          </div>
          <input
            className="filter-input"
            value={specialization}
            onChange={updateFilter(setSpecialization)}
            placeholder="Specialization"
            aria-label="Filter by specialization"
          />
          <select
            className="filter-input"
            value={department}
            onChange={updateFilter(setDepartment)}
            aria-label="Filter by department"
          >
            <option value="">All departments</option>
            {departments.map((item) => (
              <option key={item._id} value={item._id}>{item.name}</option>
            ))}
          </select>
          {canFilterStatus && (
            <select
              className="filter-input"
              value={active}
              onChange={updateFilter(setActive)}
              aria-label="Filter doctor status"
            >
              <option value="">All statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          )}
          <span className="record-count tabular-nums">
            {count} {count === 1 ? 'doctor' : 'doctors'}
          </span>
        </div>

        {loading ? (
          <Spinner label="Loading doctor profiles..." />
        ) : doctors.length === 0 ? (
          <div className="empty-state">
            <p className="empty-title">No doctors found</p>
            <p className="empty-copy">Try changing the search or filters.</p>
            {isAdmin && (
              <button type="button" className="btn btn-primary" onClick={onAddDoctor}>
                <UserPlusIcon className="icon-sm" />
                <span>Add Doctor</span>
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Specialization</th>
                  <th>Department</th>
                  <th>Experience</th>
                  <th>Consultation</th>
                  <th>Status</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map((doctor) => (
                  <tr key={doctor._id}>
                    <td className="cell-primary">
                      <button
                        type="button"
                        className="table-name-button"
                        onClick={() => onViewDoctor(doctor._id)}
                      >
                        {doctor.name}
                      </button>
                      <div className="cell-sub">{doctor.email}</div>
                    </td>
                    <td>{doctor.specialization}</td>
                    <td>{doctor.department?.name || '—'}</td>
                    <td>{doctor.experience} yrs</td>
                    <td>₹{Number(doctor.consultationFee).toLocaleString('en-IN')}</td>
                    <td>
                      <span className={`status-pill ${doctor.isActive ? 'status-active' : 'status-inactive'}`}>
                        {doctor.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="col-actions">
                      {isAdmin && (
                        <div className="action-group">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => onEditDoctor(doctor._id)}
                          >
                            <EditIcon />
                            <span>Edit</span>
                          </button>
                          {pendingStatus?._id === doctor._id ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                disabled={savingStatus}
                                onClick={changeStatus}
                              >
                                {savingStatus ? 'Saving...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={savingStatus}
                                onClick={() => setPendingStatus(null)}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-ghost-danger btn-sm"
                              onClick={() => setPendingStatus(doctor)}
                            >
                              {doctor.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && (
          <Pagination page={page} pages={pages} onPageChange={setPage} />
        )}
      </section>
    </div>
  );
}
