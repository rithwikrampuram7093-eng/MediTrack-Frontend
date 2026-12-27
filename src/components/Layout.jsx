import { useState } from 'react';
import {
  CloseIcon,
  BuildingIcon,
  ClipboardIcon,
  ClockIcon,
  DashboardIcon,
  DoctorIcon,
  LogoIcon,
  LogoutIcon,
  MenuIcon,
  UserIcon,
  UserPlusIcon,
  UsersIcon,
} from './Icons';

const PATIENT_NAV_ITEMS = [
  { id: 'portal-overview', label: 'My Health Portal', icon: DashboardIcon },
  { id: 'portal-history', label: 'Medical History', icon: ClipboardIcon },
  { id: 'portal-appointments', label: 'Appointments', icon: ClockIcon },
  { id: 'portal-prescriptions', label: 'Prescriptions', icon: ClipboardIcon },
  { id: 'portal-reports', label: 'Lab & Reports', icon: ClipboardIcon },
  { id: 'portal-profile', label: 'Health Profile', icon: UserIcon },
  { id: 'doctors', label: 'Doctors', icon: DoctorIcon },
  { id: 'profile', label: 'Account Settings', icon: UserIcon },
];

const STAFF_NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: DashboardIcon },
  { id: 'patients', label: 'Patients', icon: UsersIcon },
  { id: 'add-patient', label: 'Add Patient', icon: UserPlusIcon },
  { id: 'doctors', label: 'Doctors', icon: DoctorIcon },
  { id: 'appointments', label: 'Appointments', icon: ClockIcon },
  { id: 'records', label: 'Medical Records', icon: ClipboardIcon },
  { id: 'profile', label: 'My Profile', icon: UserIcon },
];

function getDashboardNavRoute(role) {
  if (role === 'admin') return 'dashboard';
  if (role === 'patient') return 'portal-overview';
  if (role === 'doctor') return 'doctor-dashboard';
  if (role === 'receptionist') return 'receptionist-dashboard';
  return 'dashboard';
}

export function Layout({ user, currentRoute, onNavigate, onLogout, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  let navItems;
  if (user?.role === 'patient') {
    navItems = PATIENT_NAV_ITEMS;
  } else {
    const roleFiltered = STAFF_NAV_ITEMS.filter(
      (item) =>
        !(item.id === 'records' && user?.role === 'receptionist') &&
        !(item.id === 'add-patient' && user?.role === 'doctor')
    );
    navItems =
      user?.role === 'admin'
        ? [
            ...roleFiltered.slice(0, 3),
            { id: 'departments', label: 'Departments', icon: BuildingIcon },
            { id: 'staff', label: 'Staff Accounts', icon: UserPlusIcon },
            ...roleFiltered.slice(3),
          ]
        : roleFiltered;
  }

  const handleNav = (route) => {
    setMenuOpen(false);
    onNavigate(route);
  };

  const activeNav =
    currentRoute === 'edit-patient'
      ? 'patients'
      : currentRoute.startsWith('portal-')
        ? 'portal-overview'
      : currentRoute === 'dashboard' ||
          currentRoute === 'doctor-dashboard' ||
          currentRoute === 'receptionist-dashboard'
        ? 'dashboard'
      : currentRoute.startsWith('doctor-')
        ? 'doctors'
        : currentRoute;

  const initials = (user?.name || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <div className="app-shell">
      {menuOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <button
            type="button"
            className="brand-button"
            onClick={() => handleNav(getDashboardNavRoute(user?.role))}
          >
            <span className="brand-mark">
              <LogoIcon className="icon" />
            </span>
            <span className="brand-text">
              <span className="brand-name">MediTrack</span>
              <span className="brand-sub">Patient Records</span>
            </span>
          </button>
          <button
            type="button"
            className="icon-button mobile-only"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            <CloseIcon />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-link ${activeNav === id ? 'active' : ''}`}
              onClick={() => handleNav(id)}
              aria-current={activeNav === id ? 'page' : undefined}
            >
              <Icon className="icon" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar" aria-hidden="true">
              {initials}
            </div>
            <div className="user-meta">
              <div className="user-name" title={user?.name || ''}>
                {user?.name || 'User'}
              </div>
              <div className="user-role">{user?.role || 'patient'}</div>
            </div>
          </div>

          <button
            type="button"
            className="nav-link logout-button"
            onClick={onLogout}
          >
            <LogoutIcon className="icon" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="mobile-topbar">
          <button
            type="button"
            className="icon-button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation menu"
          >
            <MenuIcon />
          </button>
          <span className="mobile-brand">MediTrack</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onLogout}
          >
            Log out
          </button>
        </header>

        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}
