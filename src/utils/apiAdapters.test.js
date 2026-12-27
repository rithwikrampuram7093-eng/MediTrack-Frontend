import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adaptAppointment,
  adaptPage,
  adaptPatient,
  adaptPrescriptionRows,
} from './apiAdapters.js';

test('resource page adapter unwraps backend envelopes and maps linked patient users', () => {
  const result = adaptPage({
    success: true,
    data: {
      items: [{
        _id: 'patient-id',
        patientId: 'MRN-001',
        user: { name: 'Demo Patient', email: 'patient@example.test', phone: '555-0100' },
        existingConditions: ['Asthma'],
      }],
      pagination: { page: 1, total: 1, pages: 1 },
    },
  }, 'patients', adaptPatient);

  assert.equal(result.count, 1);
  assert.equal(result.patients[0].patientName, 'Demo Patient');
  assert.equal(result.patients[0].medicalRecordNumber, 'MRN-001');
  assert.equal(result.patients[0].medicalHistory, 'Asthma');
});

test('appointment adapter maps backend statuses and time fields to portal display values', () => {
  const appointment = adaptAppointment({
    _id: 'appointment-id',
    date: '2026-12-29T00:00:00.000Z',
    time: '09:00',
    status: 'Confirmed',
    doctor: { user: { name: 'Demo Doctor' } },
  });

  assert.equal(appointment.date, '2026-12-29');
  assert.equal(appointment.startTime, '09:00');
  assert.equal(appointment.endTime, '09:30');
  assert.equal(appointment.status, 'scheduled');
  assert.equal(appointment.doctor.name, 'Demo Doctor');
});

test('prescription adapter expands each backend medicine into a portal row', () => {
  const rows = adaptPrescriptionRows([{
    _id: 'prescription-id',
    prescribedDate: '2026-12-01T00:00:00.000Z',
    medicines: [{ name: 'Medication A', dosage: '10 mg', duration: '30 days' }],
  }]);

  assert.equal(rows.length, 1);
  assert.equal(rows[0].medicationName, 'Medication A');
  assert.equal(rows[0].dosage, '10 mg');
  assert.equal(rows[0].recordId, 'prescription-id');
});
