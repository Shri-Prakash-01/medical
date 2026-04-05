import { NavLink, Outlet } from 'react-router-dom';
import { Home, Pill, BarChart3, AlertTriangle, Mic, Settings, LogOut } from 'lucide-react';
import { useContext } from 'react';
import { UserContext } from '../App';
import './Layout.css';

export default function Layout() {
  const { user, logout } = useContext(UserContext);

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo">
            <Pill size={28} />
          </div>
          <span className="logo-text">MedAssist</span>
        </div>

        <nav className="nav">
          <NavLink to="/" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <Home size={22} />
            <span>Home</span>
          </NavLink>
          <NavLink to="/medicines" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <Pill size={22} />
            <span>Medicines</span>
          </NavLink>
          <NavLink to="/voice" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <Mic size={22} />
            <span>Voice</span>
          </NavLink>
          <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <BarChart3 size={22} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/emergency" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <AlertTriangle size={22} />
            <span>Emergency</span>
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <Settings size={22} />
            <span>Settings</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="avatar">{user?.name?.[0]?.toUpperCase() || 'U'}</div>
            <div className="user-details">
              <span className="user-name">{user?.name || 'User'}</span>
              <span className="user-age">{user?.age || '--'} years</span>
            </div>
          </div>
          <button onClick={logout} className="logout-btn" title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
