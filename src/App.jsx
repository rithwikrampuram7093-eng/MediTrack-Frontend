import { useCallback, useEffect, useState } from 'react';
import { setUnauthorizedHandler } from './api/client';
import { Layout } from './components/Layout';
import { AddPatientPage } from './pages/AddPatientPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { DashboardPage } from './pages/DashboardPage';
import { DepartmentManagementPage } from './pages/DepartmentManagementPage';
import { DoctorDetailPage } from './pages/DoctorDetailPage';
import { DoctorFormPage } from './pages/DoctorFormPage';
import { DoctorListPage } from './pages/DoctorListPage';
import { EditPatientPage } from './pages/EditPatientPage';
import { LoginPage } from './pages/LoginPage';
import { MedicalRecordsPage } from './pages/MedicalRecordsPage';
import { PatientPortalPage } from './pages/PatientPortalPage';
import { ProfilePage } from './pages/ProfilePage';
import { PatientListPage } from './pages/PatientListPage';
import { RegisterPage } from './pages/RegisterPage';
import { StaffAccountsPage } from './pages/StaffAccountsPage';
import { authStorage } from './utils/storage';
import {
  buildHash,
  getRoleDashboardName,
  parseHashRoute,
  resolveEffectiveRoute,
} from './utils/routing';

function App() {
  const [token, setToken] = useState(() => authStorage.getToken());
  const [user, setUser] = useState(() => authStorage.getUser());
  const [route, setRoute] = useState(() => parseHashRoute());
  const [authNotice, setAuthNotice] = useState('');
  const [flashMessage, setFlashMessage] = useState('');

  const isAuthenticated = Boolean(token && user);

  const navigate = useCallback((name, entityId = null, replace = false) => {
    const targetHash = buildHash(name, entityId);
    if (replace) {
      window.history.replaceState(null, '', targetHash);
    } else if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute({ name, entityId });
  }, []);

  const handleLogout = useCallback(
    (noticeMessage = '') => {
      authStorage.clearSession();
      setToken(null);
      setUser(null);
      setFlashMessage('');
      setAuthNotice(typeof noticeMessage === 'string' ? noticeMessage : '');
      navigate('login', null, true);
    },
    [navigate]
  );

  // Automatically log out and return to login if any protected request returns 401
  useEffect(() => {
    setUnauthorizedHandler((message) => {
      handleLogout(message || 'Your session has expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [handleLogout]);

  // Keep route synced with browser Back / Forward buttons
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Resolve authentication and role access synchronously before rendering.
  const effectiveRoute = resolveEffectiveRoute({
    isAuthenticated,
    user,
    route,
  });

  // Keep the URL hash aligned with the effective route
  useEffect(() => {
    const targetHash = buildHash(effectiveRoute.name, effectiveRoute.entityId);
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash);
    }
  }, [effectiveRoute.name, effectiveRoute.entityId]);

  const handleAuthSuccess = (nextToken, nextUser) => {
    authStorage.saveSession(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
    setAuthNotice('');
    setFlashMessage('');
    navigate(getRoleDashboardName(nextUser?.role), null, true);
  };

  const handleProfileUpdated = (updatedUser) => {
    authStorage.saveSession(token, updatedUser);
    setUser(updatedUser);
  };

  const handleNavigate = (name) => {
    if (name !== 'patients') {
      setFlashMessage('');
    }
    navigate(name);
  };

  const handleEditPatient = (patientId) => {
    setFlashMessage('');
    navigate('edit-patient', patientId);
  };

  const handleDoctorSaved = (doctor) => {
    navigate('doctor-detail', doctor._id);
  };

  const handleEditDoctor = (doctorId) => {
    navigate('doctor-edit', doctorId);
  };

  const handlePatientSaved = (message) => {
    setFlashMessage(message);
    navigate('patients');
  };

  if (!isAuthenticated) {
    if (effectiveRoute.name === 'register') {
      return (
        <RegisterPage
          onRegisterSuccess={handleAuthSuccess}
          onGoLogin={() => {
            setAuthNotice('');
            navigate('login');
          }}
        />
      );
    }

    return (
      <LoginPage
        notice={authNotice}
        onClearNotice={() => setAuthNotice('')}
        onLoginSuccess={handleAuthSuccess}
        onGoRegister={() => {
          setAuthNotice('');
          navigate('register');
        }}
      />
    );
  }

  let pageContent;
  switch (effectiveRoute.name) {
    case 'doctor-dashboard':
      pageContent = (
        <DashboardPage
          user={user}
          onNavigate={handleNavigate}
          onEditPatient={handleEditPatient}
        />
      );
      break;
    case 'receptionist-dashboard':
      pageContent = (
        <DashboardPage
          user={user}
          onNavigate={handleNavigate}
          onEditPatient={handleEditPatient}
        />
      );
      break;
    case 'doctors':
      pageContent = (
        <DoctorListPage
          user={user}
          onViewDoctor={(doctorId) => navigate('doctor-detail', doctorId)}
          onAddDoctor={() => navigate('doctor-add')}
          onEditDoctor={handleEditDoctor}
        />
      );
      break;
    case 'doctor-detail':
      pageContent = (
        <DoctorDetailPage
          doctorId={effectiveRoute.entityId}
          isAdmin={user?.role === 'admin'}
          onBack={() => navigate('doctors')}
          onEdit={() => handleEditDoctor(effectiveRoute.entityId)}
        />
      );
      break;
    case 'doctor-add':
    case 'doctor-edit':
      pageContent = (
        <DoctorFormPage
          doctorId={effectiveRoute.name === 'doctor-edit' ? effectiveRoute.entityId : null}
          onSaved={handleDoctorSaved}
          onCancel={() => navigate('doctors')}
        />
      );
      break;
    case 'departments':
      pageContent = (
        <DepartmentManagementPage
          onViewDoctor={(doctorId) => navigate('doctor-detail', doctorId)}
        />
      );
      break;
    case 'staff':
      pageContent = <StaffAccountsPage />;
      break;
    case 'appointments':
      pageContent =
        user?.role === 'patient' ? (
          <PatientPortalPage
            user={user}
            initialTab="appointments"
            onTabChange={(nextTab) => navigate(`portal-${nextTab}`)}
          />
        ) : (
          <AppointmentsPage user={user} />
        );
      break;
    case 'records':
      pageContent =
        user?.role === 'patient' ? (
          <PatientPortalPage
            user={user}
            initialTab="history"
            onTabChange={(nextTab) => navigate(`portal-${nextTab}`)}
          />
        ) : (
          <MedicalRecordsPage user={user} />
        );
      break;
    case 'portal-overview':
    case 'portal-history':
    case 'portal-appointments':
    case 'portal-prescriptions':
    case 'portal-reports':
    case 'portal-profile':
      pageContent =
        user?.role === 'patient' ? (
          <PatientPortalPage
            user={user}
            initialTab={effectiveRoute.name.slice(7)}
            onTabChange={(nextTab) => navigate(`portal-${nextTab}`)}
          />
        ) : (
          <DashboardPage
            user={user}
            onNavigate={handleNavigate}
            onEditPatient={handleEditPatient}
          />
        );
      break;
    case 'profile':
      pageContent = (
        <ProfilePage user={user} onUserUpdated={handleProfileUpdated} />
      );
      break;
    case 'patients':
      pageContent = (
        <PatientListPage
          flashMessage={flashMessage}
          onClearFlash={() => setFlashMessage('')}
          onAddPatient={() => handleNavigate('add-patient')}
          onEditPatient={handleEditPatient}
        />
      );
      break;
    case 'add-patient':
      pageContent = (
        <AddPatientPage
          onCreated={handlePatientSaved}
          onCancel={() => handleNavigate('patients')}
        />
      );
      break;
    case 'edit-patient':
      pageContent = (
        <EditPatientPage
          patientId={effectiveRoute.entityId}
          onUpdated={handlePatientSaved}
          onCancel={() => handleNavigate('patients')}
        />
      );
      break;
    default:
      if (user?.role === 'admin') {
        pageContent = (
          <AdminDashboardPage user={user} onNavigate={handleNavigate} />
        );
      } else if (user?.role === 'patient') {
        pageContent = (
          <PatientPortalPage
            user={user}
            initialTab="overview"
            onTabChange={(nextTab) => navigate(`portal-${nextTab}`)}
          />
        );
      } else {
        pageContent = (
          <DashboardPage
            user={user}
            onNavigate={handleNavigate}
            onEditPatient={handleEditPatient}
          />
        );
      }
      break;
  }

  return (
    <Layout
      user={user}
      currentRoute={effectiveRoute.name}
      onNavigate={handleNavigate}
      onLogout={() => handleLogout('You have been logged out.')}
    >
      {pageContent}
    </Layout>
  );
}

export default App;
