import { useState, useContext } from 'react';
import { User, Bell, Moon, Globe, Shield, HelpCircle, LogOut } from 'lucide-react';
import { UserContext } from '../App';
import './Settings.css';

export default function Settings() {
  const { user, logout } = useContext(UserContext);
  const [settings, setSettings] = useState({
    notifications: true,
    darkMode: false,
    language: 'en',
    privacyMode: false
  });

  const toggleSetting = (key) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="settings-page">
      <div className="page-header">
        <h1>Settings</h1>
        <p>Customize your MedAssist experience</p>
      </div>

      <div className="settings-section">
        <h3><User size={20} /> Profile</h3>
        <div className="profile-card">
          <div className="avatar-large">
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="profile-info">
            <h2>{user?.name || 'User'}</h2>
            <p>Age: {user?.age || '--'} years</p>
            <span className="member-since">Member since {new Date().toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h3><Bell size={20} /> Notifications</h3>
        <div className="setting-item">
          <div>
            <span className="setting-label">Medicine Reminders</span>
            <span className="setting-desc">Get notified when it's time to take medicine</span>
          </div>
          <button 
            className={`toggle ${settings.notifications ? 'on' : ''}`}
            onClick={() => toggleSetting('notifications')}
          >
            <span className="toggle-slider"></span>
          </button>
        </div>
      </div>

      <div className="settings-section">
        <h3><Moon size={20} /> Appearance</h3>
        <div className="setting-item">
          <div>
            <span className="setting-label">Dark Mode</span>
            <span className="setting-desc">Switch to dark theme</span>
          </div>
          <button 
            className={`toggle ${settings.darkMode ? 'on' : ''}`}
            onClick={() => toggleSetting('darkMode')}
          >
            <span className="toggle-slider"></span>
          </button>
        </div>
        <div className="setting-item">
          <div>
            <span className="setting-label">Language</span>
            <span className="setting-desc">English / Hindi</span>
          </div>
          <select 
            value={settings.language}
            onChange={(e) => setSettings(prev => ({ ...prev, language: e.target.value }))}
            className="select-input"
          >
            <option value="en">English</option>
            <option value="hi">Hindi</option>
          </select>
        </div>
      </div>

      <div className="settings-section">
        <h3><Shield size={20} /> Privacy</h3>
        <div className="setting-item">
          <div>
            <span className="setting-label">Privacy Mode</span>
            <span className="setting-desc">Hide medicine names on home screen</span>
          </div>
          <button 
            className={`toggle ${settings.privacyMode ? 'on' : ''}`}
            onClick={() => toggleSetting('privacyMode')}
          >
            <span className="toggle-slider"></span>
          </button>
        </div>
      </div>

      <div className="settings-section">
        <h3><HelpCircle size={20} /> Help & Support</h3>
        <div className="help-links">
          <button>FAQ</button>
          <button>Contact Support</button>
          <button>Privacy Policy</button>
          <button>Terms of Service</button>
        </div>
      </div>

      <button onClick={logout} className="logout-btn">
        <LogOut size={20} />
        Logout
      </button>

      <div className="version">
        MedAssist v1.0.0
      </div>
    </div>
  );
}
