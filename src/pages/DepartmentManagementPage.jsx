import { startTransition, useCallback, useEffect, useState } from 'react';
import { departmentApi } from '../api/client';
import { Alert } from '../components/Alert';
import { Pagination } from '../components/Pagination';
import { SearchIcon, TrashIcon } from '../components/Icons';
import { Spinner } from '../components/Spinner';

const EMPTY_FORM = { name: '', description: '' };

export function DepartmentManagementPage({ onViewDoctor }) {
  const [departments, setDepartments] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [reload, setReload] = useState(0);

  const loadDepartments = useCallback(async () => {
    try {
      const result = await departmentApi.getAll({ page, limit: 10, search });
      startTransition(() => {
        setDepartments(result.departments || []);
        setCount(result.count || 0);
        setPages(result.pages || 0);
        setError('');
      });
    } catch (requestError) {
      startTransition(() => {
        setError(requestError.message || 'Unable to load departments.');
      });
    } finally {
      startTransition(() => setLoading(false));
    }
  }, [page, search]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments, reload]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const beginEdit = (department) => {
    setForm({ name: department.name, description: department.description || '' });
    setEditingId(department._id);
    setError('');
    setSuccess('');
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    const name = form.name.trim();
    if (!name) {
      setError('Department name is required.');
      return;
    }

    setSaving(true);
    try {
      const result = editingId
        ? await departmentApi.update(editingId, { name, description: form.description.trim() })
        : await departmentApi.create({ name, description: form.description.trim() });
      setSuccess(result.message);
      resetForm();
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to save department.');
    } finally {
      setSaving(false);
    }
  };

  const showDoctors = async (departmentId, detailPage = 1) => {
    if (expanded?.id === departmentId && detailPage === expanded.page) {
      setExpanded(null);
      return;
    }
    setExpanded({ id: departmentId, page: detailPage, loading: true, doctors: [], count: 0, pages: 0, error: '' });
    try {
      const result = await departmentApi.getById(departmentId, { page: detailPage, limit: 10 });
      setExpanded({
        id: departmentId,
        page: result.page,
        loading: false,
        doctors: result.doctors || [],
        count: result.count || 0,
        pages: result.pages || 0,
        error: '',
      });
    } catch (requestError) {
      setExpanded({
        id: departmentId,
        page: detailPage,
        loading: false,
        doctors: [],
        count: 0,
        pages: 0,
        error: requestError.message || 'Unable to load department doctors.',
      });
    }
  };

  const deleteDepartment = async (department) => {
    setError('');
    setSuccess('');
    try {
      const result = await departmentApi.remove(department._id);
      setSuccess(result.message);
      setConfirmDeleteId(null);
      if (expanded?.id === department._id) setExpanded(null);
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete department.');
      setConfirmDeleteId(null);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Departments</h1>
          <p className="page-subtitle">Create departments and manage doctor assignments.</p>
        </div>
      </div>

      <Alert type="success" message={success} onClose={() => setSuccess('')} />
      <Alert type="error" message={error} onClose={() => setError('')} />

      <form className="card section-card department-form" onSubmit={submitForm}>
        <div className="section-header">
          <div>
            <h2 className="section-title">{editingId ? 'Edit department' : 'Add department'}</h2>
            <p className="section-subtitle">Doctor profiles are assigned to a department from the doctor editor.</p>
          </div>
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="department-name">Name</label>
            <input
              id="department-name"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              maxLength={100}
              required
              disabled={saving}
            />
          </div>
          <div className="field">
            <label htmlFor="department-description">Description</label>
            <input
              id="department-description"
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              maxLength={500}
              disabled={saving}
            />
          </div>
        </div>
        <div className="form-actions">
          {editingId && (
            <button type="button" className="btn btn-secondary" onClick={resetForm} disabled={saving}>Cancel edit</button>
          )}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create department'}
          </button>
        </div>
      </form>

      <section className="card section-card">
        <div className="toolbar">
          <div className="search-box">
            <SearchIcon className="icon-sm search-icon" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
                setLoading(true);
              }}
              placeholder="Search department names"
              aria-label="Search departments"
            />
          </div>
          <span className="record-count">{count} {count === 1 ? 'department' : 'departments'}</span>
        </div>

        {loading ? (
          <Spinner label="Loading departments..." />
        ) : departments.length === 0 ? (
          <div className="empty-state">
            <p className="empty-title">No departments found</p>
            <p className="empty-copy">Add a department to assign doctors to a team.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Description</th>
                  <th>Doctors</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((department) => (
                  <tr key={department._id}>
                    <td className="cell-primary">{department.name}</td>
                    <td>{department.description || '—'}</td>
                    <td className="tabular-nums">{department.doctorCount}</td>
                    <td className="col-actions">
                      <div className="action-group">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => showDoctors(department._id)}
                        >
                          {expanded?.id === department._id ? 'Hide doctors' : 'View doctors'}
                        </button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => beginEdit(department)}>Edit</button>
                        {confirmDeleteId === department._id ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => deleteDepartment(department)}
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-ghost-danger btn-sm"
                            onClick={() => setConfirmDeleteId(department._id)}
                            aria-label={`Delete ${department.name}`}
                          >
                            <TrashIcon />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {expanded && (
          <div className="department-doctors">
            <div className="section-header">
              <div>
                <h3 className="section-title">
                  Doctors in {departments.find((item) => item._id === expanded.id)?.name}
                </h3>
                <p className="section-subtitle">{expanded.count} doctors</p>
              </div>
            </div>
            {expanded.loading ? (
              <Spinner label="Loading assigned doctors..." />
            ) : expanded.error ? (
              <Alert type="error" message={expanded.error} />
            ) : expanded.doctors.length === 0 ? (
              <p className="empty-copy">No doctors are assigned to this department.</p>
            ) : (
              <div className="assigned-doctor-list">
                {expanded.doctors.map((doctor) => (
                  <button
                    type="button"
                    className="assigned-doctor"
                    key={doctor._id}
                    onClick={() => onViewDoctor(doctor._id)}
                  >
                    <span className="cell-primary">{doctor.name}</span>
                    <span className="cell-sub">{doctor.specialization}</span>
                    <span className={`status-pill ${doctor.isActive ? 'status-active' : 'status-inactive'}`}>
                      {doctor.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </button>
                ))}
              </div>
            )}
            <Pagination
              page={expanded.page}
              pages={expanded.pages}
              onPageChange={(nextPage) => showDoctors(expanded.id, nextPage)}
            />
          </div>
        )}
        {!loading && (
          <Pagination
            page={page}
            pages={pages}
            onPageChange={(nextPage) => {
              setLoading(true);
              setPage(nextPage);
            }}
          />
        )}
      </section>
    </div>
  );
}
