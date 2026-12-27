import test from 'node:test';
import assert from 'node:assert/strict';
import { paginateStaffAccounts } from './staff.js';

const demoStaff = [
  { _id: 'doctor-1', name: 'Dr. Elena Rivera', email: 'doctor01@meditrack.test', role: 'Doctor' },
  { _id: 'doctor-2', name: 'Dr. James Okafor', email: 'doctor02@meditrack.test', role: 'Doctor' },
  { _id: 'receptionist-1', name: 'Olivia Brooks', email: 'receptionist01@meditrack.test', role: 'Receptionist' },
];

test('staff adapter normalizes backend roles and paginates seeded users', () => {
  const result = paginateStaffAccounts(demoStaff, { page: 1, limit: 2 });

  assert.equal(result.count, 3);
  assert.equal(result.pages, 2);
  assert.equal(result.users.length, 2);
  assert.equal(result.users[0].id, 'doctor-1');
  assert.equal(result.users[0].role, 'doctor');
});

test('staff adapter applies role and search filters before pagination', () => {
  const result = paginateStaffAccounts(demoStaff, {
    page: 1,
    limit: 10,
    role: 'receptionist',
    search: 'olivia',
  });

  assert.equal(result.count, 1);
  assert.equal(result.pages, 1);
  assert.equal(result.users[0].email, 'receptionist01@meditrack.test');
});
