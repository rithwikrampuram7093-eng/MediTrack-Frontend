import { normalizeUser } from './auth.js';

export function paginateStaffAccounts(accounts, { page = 1, limit = 10, role = '', search = '' } = {}) {
  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.max(1, Number(limit) || 10);
  const query = String(search).trim().toLowerCase();
  const normalizedRole = String(role).trim().toLowerCase();
  const filteredAccounts = (Array.isArray(accounts) ? accounts : [])
    .map((account) => ({
      ...normalizeUser(account),
      id: account.id || account._id,
    }))
    .filter((account) => {
      const matchesRole = !normalizedRole || account.role === normalizedRole;
      const matchesSearch =
        !query || `${account.name || ''} ${account.email || ''}`.toLowerCase().includes(query);
      return matchesRole && matchesSearch;
    });

  return {
    users: filteredAccounts.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    count: filteredAccounts.length,
    pages: Math.ceil(filteredAccounts.length / pageSize),
  };
}
