import { useContext, useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext.jsx';
import {
  BsCameraVideoFill,
  BsChevronDown,
  BsClockHistory,
  BsBuildings,
  BsGraphUpArrow,
  BsCalendarCheck,
  BsLightningChargeFill,
  BsX,
} from 'react-icons/bs';
import { MdDashboard, MdLogout, MdOutlinePerson } from 'react-icons/md';
import ThemeToggle from '../ThemeToggle';
import './index.css';

function Navbar() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [profileOpen, setProfileOpen] = useState(false);

  const initials = user?.name
    ?.split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'U';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const closeProfile = () => setProfileOpen(false);

  return (
    <>
      <aside className="navbar-container">
        <NavLink to="/" className="navbar-brand" aria-label="InterviewX dashboard">
          <span className="brand-mark"><BsCameraVideoFill /></span>
          <span className="brand-copy">
            <span className="brand-text">interview<span>X</span></span>
            <span className="brand-caption">
              Your AI-Powered Interview Preparation Platform
            </span>
          </span>
        </NavLink>

        <div className="sidebar-section-label">Workspace</div>
        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
            <MdDashboard className="nav-link-icon" />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/setup" className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
            <BsLightningChargeFill className="nav-link-icon" />
            <span>Practice interviews</span>
          </NavLink>
          <NavLink to="/history" className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
            <BsClockHistory className="nav-link-icon" />
            <span>Interview history</span>
          </NavLink>
          <NavLink
            to="/company-preparation"
            className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
            title="Company Preparation Hub"
            aria-label="Company Preparation Hub"
          >
            <BsBuildings className="nav-link-icon" />
            <span className="company-hub-nav-label">Company Preparation Hub</span>
          </NavLink>
          <NavLink
            to="/preparation"
            className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
            title="AI Preparation Planner"
            aria-label="AI Preparation Planner"
          >
            <BsCalendarCheck className="nav-link-icon" />
            <span>Preparation Planner</span>
          </NavLink>
          <NavLink
            to="/#performance"
            className={() => `nav-link ${location.pathname === '/' && location.hash === '#performance' ? 'nav-link-active' : ''}`}
          >
            <BsGraphUpArrow className="nav-link-icon" />
            <span>Performance</span>
          </NavLink>
          <button
            type="button"
            className={`nav-link profile-nav-link ${profileOpen ? 'nav-link-active' : ''}`}
            onClick={() => setProfileOpen(true)}
          >
            <MdOutlinePerson className="nav-link-icon" />
            <span>Profile</span>
          </button>
        </nav>

        <div className="sidebar-spacer" />
        <button type="button" className="sidebar-user" onClick={() => setProfileOpen(true)}>
          <span className="user-avatar">{initials}</span>
          <span className="sidebar-user-copy">
            <span className="user-name">{user?.name || 'Your account'}</span>
            <span className="user-plan">Personal workspace</span>
          </span>
          <BsChevronDown className="user-chevron" />
        </button>
      </aside>

      {profileOpen && (
        <div className="profile-overlay" onMouseDown={closeProfile}>
          <section
            className="profile-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button type="button" className="profile-close" onClick={closeProfile} aria-label="Close profile">
              <BsX />
            </button>
            <span className="profile-avatar">{initials}</span>
            <span className="profile-eyebrow">YOUR PROFILE</span>
            <h2 id="profile-title">{user?.name || 'Your account'}</h2>
            <p className="profile-email">{user?.email || 'Signed in to InterviewX'}</p>
            <div className="profile-divider" />
            <p className="profile-note">Your practice history and feedback are saved to this account.</p>
            <ThemeToggle className="profile-theme-toggle" />
            <button type="button" className="profile-logout" onClick={handleLogout}>
              <MdLogout /> Sign out
            </button>
          </section>
        </div>
      )}
    </>
  );
}

export default Navbar;
