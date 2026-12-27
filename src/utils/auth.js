export function normalizeUser(user) {
  if (!user || typeof user !== 'object') return user;

  return {
    ...user,
    role: typeof user.role === 'string' ? user.role.trim().toLowerCase() : user.role,
  };
}

export function normalizeAuthResponse(response) {
  const payload =
    response?.success === true && response.data && typeof response.data === 'object'
      ? response.data
      : response;

  if (!payload || typeof payload !== 'object' || !payload.user) return payload;

  return {
    ...payload,
    user: normalizeUser(payload.user),
  };
}
