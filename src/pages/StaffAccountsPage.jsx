import { startTransition, useCallback, useEffect, useState } from 'react';
import { userApi } from '../api/client';
import { Alert } from '../components/Alert';
import { Pagination } from '../components/Pagination';
import { SearchIcon } from '../components/Icons';
import { Spinner } from '../components/Spinner';

const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'doctor',
};

export function StaffAccountsPage() {
  const [users, setUsers] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [reload, setReload] = useState(0);

  const loadUsers = useCallback(async () => {
    try {
      const result = await userApi.getAll({
        page,
        limit: 10,
        role: roleFilter,
        search,
      });
      startTransition(() => {
        setUsers(result.users || []);
        setCount(result.count || 0);
        setPages(result.pages || 0);
        setError('');
      });
    } catch (requestError) {
      startTransition(() => {
        setError(requestError.message || 'Unable to load user accounts.');
      });
    } finally {
      startTransition(() => setLoading(false));
    }
  }, [page, roleFilter, search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers, reload]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const name = form.name.trim();
    const email = form.email.trim();
    if (!name || !email || !form.password) {
      setError('Name, email, and password are required.');
      return;
    }
    if (form.password.length < 8 || new TextEncoder().encode(form.password).length > 72) {
      setError('Password must be at least 8 characters and no more than 72 bytes.');
      return;
    }

    setSaving(true);
    try {
      const result = await userApi.createStaff({
        name,
        email,
        password: form.password,
        role: form.role,
      });
      setSuccess(result.message || 'Staff account created.');
      setForm(EMPTY_FORM);
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to create staff account.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Staff Accounts</h1>
          <p className="page-subtitle">
            Provision Doctor and Receptionist login accounts. Doctor accounts can then be linked explicitly in the Doctor editor.
          </p>
        </div>
      </div>

      <Alert type="success" message={success} onClose={() => setSuccess('')} />
      <Alert type="error" message={error} onClose={() => setError('')} />

      <form className="card section-card" onSubmit={handleSubmit} noValidate>
        <div className="section-header">
          <div>
            <h2 className="section-title">Create staff account</h2>
            <p className="section-subtitle">Only Doctor and Receptionist roles can be provisioned here.</p>
          </div>
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="staff-name">Full name <span className="required">*</span></label>
            <input
              id="staff-name"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              maxLength={100}
              disabled={saving}
            />
          </div>
          <div className="field">
            <label htmlFor="staff-email">Email address <span className="required">*</span></label>
            <input
              id="staff-email"
              type="email"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              maxLength={254}
              disabled={saving}
            />
          </div>
          <div className="field">
            <label htmlFor="staff-password">Temporary password <span className="required">*</span></label>
            <input
              id="staff-password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              minLength={8}
              disabled={saving}
            />
          </div>
          <div className="field">
            <label htmlFor="staff-role">Role <span className="required">*</span></label>
            <select
              id="staff-role"
              value={form.role}
              onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))}
              disabled={saving}
            >
              <option value="doctor">Doctor</option>
              <option value="receptionist">Receptionist</option>
            </select>
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Creating...' : 'Create account'}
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
              placeholder="Search name or email"
              aria-label="Search accounts"
            />
          </div>
          <select
            className="filter-input"
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value);
              setPage(1);
              setLoading(true);
            }}
            aria-label="Filter by role"
          >
            <option value="">All roles</option>
            <option value="doctor">Doctor</option>
            <option value="receptionist">Receptionist</option>
            <option value="patient">Patient</option>
            <option value="admin">Admin</option>
          </select>
          <span className="record-count tabular-nums">
            {count} {count === 1 ? 'account' : 'accounts'}
          </span>
        </div>

        {loading ? (
          <Spinner label="Loading accounts..." />
        ) : users.length === 0 ? (
          <div className="empty-state">
            <p className="empty-title">No accounts found</p>
            <p className="empty-copy">Try adjusting the search or role filter.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((account) => (
                  <tr key={account.id}>
                    <td className="cell-primary">{account.name}</td>
                    <td>{account.email}</td>
                    <td>{account.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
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
