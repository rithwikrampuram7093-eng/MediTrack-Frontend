export function unwrapApiResponse(response) {
  return response?.success === true ? response.data : response;
}

export function adaptPage(response, key, mapper = (item) => item, requestedPage = 1) {
  const data = unwrapApiResponse(response);
  const items = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];
  const pagination = data?.pagination || {};
  const count = Number(pagination.total ?? items.length);

  return {
    [key]: items.map(mapper),
    count,
    pages: Number(pagination.pages ?? (count ? 1 : 0)),
    page: Number(pagination.page ?? requestedPage),
  };
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function addHalfHour(time) {
  const match = String(time || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return '';
  const minutes = (Number(match[1]) * 60 + Number(match[2]) + 30) % (24 * 60);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function calculateAge(value) {
  if (!value) return '';
  const birthDate = new Date(value);
  if (Number.isNaN(birthDate.getTime())) return '';
  const now = new Date();
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
  const beforeBirthday =
    now.getUTCMonth() < birthDate.getUTCMonth() ||
    (now.getUTCMonth() === birthDate.getUTCMonth() &&
      now.getUTCDate() < birthDate.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age;
}

export function adaptPatient(patient) {
  if (!patient || typeof patient !== 'object') return patient;
  const user = patient.user || {};
  return {
    ...patient,
    patientName: user.name || patient.patientName || patient.name || '',
    email: user.email || patient.email || '',
    phone: user.phone || patient.phone || '',
    age: patient.age ?? calculateAge(patient.dateOfBirth),
    medicalRecordNumber: patient.medicalRecordNumber || patient.patientId || '',
    medicalHistory:
      patient.medicalHistory ||
      [...(patient.existingConditions || []), ...(patient.allergies || [])].join(', '),
  };
}

export function adaptDoctor(doctor) {
  if (!doctor || typeof doctor !== 'object') return doctor;
  const user = doctor.user || {};
  return {
    ...doctor,
    name: user.name || doctor.name || '',
    email: user.email || doctor.email || '',
    phone: user.phone || doctor.phone || '',
    qualifications: doctor.qualifications || (doctor.qualification ? [doctor.qualification] : []),
    isActive: user.isActive ?? doctor.isActive ?? true,
    department: doctor.department || null,
    availability: Array.isArray(doctor.availability)
      ? doctor.availability.map((slot) => ({
          ...slot,
          startTime: slot.startTime || slot.start || '',
          endTime: slot.endTime || slot.end || '',
        }))
      : [],
  };
}

export function adaptDepartment(department) {
  if (!department || typeof department !== 'object') return department;
  return {
    ...department,
    doctors: Array.isArray(department.doctors)
      ? department.doctors.map(adaptDoctor)
      : [],
  };
}

export function adaptAppointment(appointment) {
  if (!appointment || typeof appointment !== 'object') return appointment;
  const status = String(appointment.status || '').toLowerCase();
  const normalizedStatus =
    status === 'pending' || status === 'confirmed'
      ? 'scheduled'
      : status === 'rejected'
        ? 'cancelled'
        : status;
  return {
    ...appointment,
    date: formatDate(appointment.date),
    startTime: appointment.time || appointment.startTime || '',
    endTime: appointment.endTime || addHalfHour(appointment.time || appointment.startTime),
    status: normalizedStatus,
    patient: appointment.patient
      ? {
          ...adaptPatient(appointment.patient),
          patientName: appointment.patient.user?.name || appointment.patient.patientName || '',
        }
      : appointment.patient,
    doctor: adaptDoctor(appointment.doctor),
  };
}

export function adaptVisit(record) {
  if (!record || typeof record !== 'object') return record;
  const doctor = adaptDoctor(record.doctor);
  return {
    ...record,
    visitDate: formatDate(record.visitDate),
    visitStatus: 'Completed',
    isDemo: Boolean(record.demoKey),
    doctor,
    department: doctor?.department || record.department || null,
    chiefComplaint: record.symptoms?.join(', ') || '',
    symptoms: record.symptoms?.join(', ') || '',
  };
}

function durationEndDate(startDate, duration) {
  const match = String(duration || '').match(/(\d+)\s*(day|week|month)/i);
  if (!match || !startDate) return '';
  const end = new Date(startDate);
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (unit === 'day') end.setDate(end.getDate() + amount);
  else if (unit === 'week') end.setDate(end.getDate() + amount * 7);
  else end.setMonth(end.getMonth() + amount);
  return formatDate(end);
}

export function adaptPrescriptionRows(prescriptions) {
  return (Array.isArray(prescriptions) ? prescriptions : []).flatMap((prescription) =>
    (prescription.medicines || []).map((medicine, index) => {
      const startDate = prescription.prescribedDate || prescription.createdAt;
      const endDate = durationEndDate(startDate, medicine.duration);
      return {
        recordId: prescription._id,
        medicationName: medicine.name,
        dosage: medicine.dosage || '',
        frequency: medicine.frequency || '',
        duration: medicine.duration || '',
        diagnosis: prescription.medicalRecord?.diagnosis || '',
        startDate: formatDate(startDate),
        endDate,
        active: Boolean(endDate && new Date(endDate) >= new Date()),
        doctor: adaptDoctor(prescription.doctor),
        isDemo: Boolean(prescription.demoKey),
        rowId: `${prescription._id}-${index}`,
      };
    })
  );
}

export function adaptReport(report) {
  if (!report || typeof report !== 'object') return report;
  return {
    ...report,
    recordId: report._id,
    reportDate: formatDate(report.createdDate || report.reportDate),
    reportType: report.type || 'Report',
    referringDoctor: adaptDoctor(report.doctor)?.name || '',
    diagnosis: report.medicalRecord?.diagnosis || '',
    summary: report.description || '',
    isDemo: Boolean(report.demoKey),
  };
}

export function paginateItems(items, page = 1, limit = 10) {
  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.max(1, Number(limit) || 10);
  const start = (currentPage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    count: items.length,
    page: currentPage,
    pages: Math.ceil(items.length / pageSize),
  };
}
