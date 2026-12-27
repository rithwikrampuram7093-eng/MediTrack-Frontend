import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildHash,
  getRoleDashboardName,
  isRouteAllowed,
  normalizeApiBaseUrl,
  parseHashRoute,
  resolveEffectiveRoute,
} from './routing.js';
import { normalizeAuthResponse } from './auth.js';

test('login redirects each role to the correct dashboard route', () => {
  assert.equal(getRoleDashboardName('admin'), 'dashboard');
  assert.equal(getRoleDashboardName('Admin'), 'dashboard');
  assert.equal(getRoleDashboardName('patient'), 'portal-overview');
  assert.equal(getRoleDashboardName('doctor'), 'doctor-dashboard');
  assert.equal(getRoleDashboardName('receptionist'), 'receptionist-dashboard');
});

test('backend auth envelopes are unwrapped and backend role casing is normalized', () => {
  assert.deepEqual(
    normalizeAuthResponse({
      success: true,
      message: 'Signed in',
      data: { token: 'test-token', user: { name: 'Admin', role: 'Admin' } },
    }),
    { token: 'test-token', user: { name: 'Admin', role: 'admin' } }
  );
});

test('hash parsing preserves existing dashboard and protected routes', () => {
  assert.deepEqual(parseHashRoute('#/dashboard'), { name: 'dashboard', entityId: null });
  assert.deepEqual(parseHashRoute('#/dashboard/'), { name: 'dashboard', entityId: null });
  assert.deepEqual(parseHashRoute('#/dashboard?tab=overview'), {
    name: 'dashboard',
    entityId: null,
  });
  assert.deepEqual(parseHashRoute('#/portal/history'), {
    name: 'portal-history',
    entityId: null,
  });
  assert.deepEqual(parseHashRoute('#/patients/edit/abc'), {
    name: 'edit-patient',
    entityId: 'abc',
  });
});

test('role route allowlist blocks unauthorized protected routes', () => {
  assert.equal(isRouteAllowed('admin', 'staff'), true);
  assert.equal(isRouteAllowed('patient', 'staff'), false);
  assert.equal(isRouteAllowed('patient', 'portal-history'), true);
  assert.equal(isRouteAllowed('doctor', 'records'), true);
  assert.equal(isRouteAllowed('receptionist', 'records'), false);
});

test('unauthenticated users are redirected to login', () => {
  assert.deepEqual(
    resolveEffectiveRoute({
      isAuthenticated: false,
      user: null,
      route: { name: 'dashboard', entityId: null },
    }),
    { name: 'login', entityId: null }
  );
});

test('authenticated users are normalized to their role dashboard', () => {
  assert.deepEqual(
    resolveEffectiveRoute({
      isAuthenticated: true,
      user: { role: 'admin' },
      route: { name: null, entityId: null },
    }),
    { name: 'dashboard', entityId: null }
  );
  assert.deepEqual(
    resolveEffectiveRoute({
      isAuthenticated: true,
      user: { role: 'patient' },
      route: { name: 'staff', entityId: null },
    }),
    { name: 'portal-overview', entityId: null }
  );
  assert.deepEqual(
    resolveEffectiveRoute({
      isAuthenticated: true,
      user: { role: 'doctor' },
      route: { name: 'doctor-dashboard', entityId: null },
    }),
    { name: 'doctor-dashboard', entityId: null }
  );
});

test('exact login dashboard hash reproduces and resolves without route-not-found', () => {
  const hash = '#/dashboard';
  const route = parseHashRoute(hash);

  for (const role of ['admin', 'patient', 'doctor', 'receptionist']) {
    const resolved = resolveEffectiveRoute({
      isAuthenticated: true,
      user: { role },
      route,
    });
    assert.equal(buildHash(resolved.name, resolved.entityId).startsWith('#/'), true);
  }
});

test('buildHash creates supported hashes', () => {
  assert.equal(buildHash('dashboard'), '#/dashboard');
  assert.equal(buildHash('portal-overview'), '#/portal/overview');
  assert.equal(buildHash('doctor-dashboard'), '#/doctor-dashboard');
  assert.equal(buildHash('receptionist-dashboard'), '#/receptionist-dashboard');
});

test('API base URL avoids duplicate /api suffixes', () => {
  assert.equal(normalizeApiBaseUrl('http://localhost:5000'), 'http://localhost:5000');
  assert.equal(normalizeApiBaseUrl('http://localhost:5000/'), 'http://localhost:5000');
  assert.equal(normalizeApiBaseUrl('https://example.test/api'), 'https://example.test');
  assert.equal(normalizeApiBaseUrl(''), 'http://localhost:5000');
  assert.equal(
    normalizeApiBaseUrl('', 'https://meditrack-epqy.onrender.com'),
    'https://meditrack-epqy.onrender.com'
  );
});

test('frontend API roots match mounted Express API roots', () => {
  const repositoryRoot = path.resolve(process.cwd(), '..');
  const clientSource = fs.readFileSync(
    path.join(process.cwd(), 'src/api/client.js'),
    'utf8'
  );
  const serverSource = fs.readFileSync(
    path.join(repositoryRoot, 'server.js'),
    'utf8'
  );

  const expectedRoots = [
    'auth',
    'users',
    'patients',
    'doctors',
    'departments',
    'appointments',
    'records',
    'patient-portal',
    'analytics',
  ];

  for (const root of expectedRoots) {
    assert.equal(
      serverSource.includes(`app.use('/api/${root}'`),
      true,
      `Express must mount /api/${root}`
    );
    assert.equal(
      clientSource.includes(`/api/${root}`),
      true,
      `Frontend must call /api/${root}`
    );
  }
});

test('post-login dashboard API endpoints exist with matching methods', () => {
  const repositoryRoot = path.resolve(process.cwd(), '..');
  const routeFiles = [
    'authRoutes.js',
    'patientPortalRoutes.js',
    'analyticsRoutes.js',
    'patientRoutes.js',
  ];

  const routeSource = routeFiles
    .map((fileName) =>
      fs.readFileSync(path.join(repositoryRoot, 'routes', fileName), 'utf8')
    )
    .join('\n');

  assert.match(routeSource, /router\.post\('\/login'/);
  assert.match(routeSource, /router\.get\('\/overview'/);
  assert.match(routeSource, /router\.get\('\/history'/);
  assert.match(routeSource, /router\.get\('\/prescriptions'/);
  assert.match(routeSource, /router\.get\('\/reports'/);
  assert.match(routeSource, /router\.get\('\/appointments'/);
  assert.match(routeSource, /router\.get\('\/overview'/);
  assert.match(routeSource, /router\.get\('\/trends'/);
  assert.match(routeSource, /router\.get\('\/patients'/);
  assert.match(routeSource, /router\.get\('\/departments'/);
  assert.match(routeSource, /router\.get\('\/doctors'/);
  assert.match(routeSource, /router\.get\('\/activity'/);
  assert.match(routeSource, /router\.get\('\/audit-logs'/);
});
