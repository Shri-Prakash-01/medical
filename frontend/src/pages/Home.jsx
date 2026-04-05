import { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Pill, Clock, CheckCircle, AlertCircle, Plus, Mic, TrendingUp, Heart, AlertTriangle, Phone, Shield } from 'lucide-react';
import { UserContext } from '../App';
import './Home.css';

const API_URL = 'http://localhost:5500/api';

export default function Home() {
  const { user } = useContext(UserContext);
  const navigate = useNavigate();
  const [medicines, setMedicines] = useState([]);
  const [todayReminders, setTodayReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ taken: 0, pending: 0, streak: 0 });
  const [sosSending, setSosSending] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [contacts, setContacts] = useState([]);

  useEffect(() => {
    if (user?.id) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    if (!user?.id) return;
    try {
      const res = await fetch(`${API_URL}/medicines/${user.id}`);
      const data = await res.json();
      setMedicines(data.medicines || []);
      generateTodayReminders(data.medicines || []);
      
      const adherenceRes = await fetch(`${API_URL}/analytics/${user.id}/adherence`);
      const adherenceData = await adherenceRes.json();
      setStats({
        taken: adherenceData.taken || 0,
        pending: (data.medicines || []).filter(m => m.isActive).length,
        streak: user.streak || 0
      });
      
      const contactsRes = await fetch(`${API_URL}/contacts/${user.id}`);
      const contactsData = await contactsRes.json();
      setContacts(contactsData.contacts || []);
    } catch (err) {
      setMedicines([]);
    }
    setLoading(false);
  };

  const generateTodayReminders = (meds) => {
    const timings = ['Morning (8:00 AM)', 'Afternoon (2:00 PM)', 'Evening (6:00 PM)', 'Night (10:00 PM)'];
    const reminders = meds.filter(m => m.isActive).map(med => ({
      id: med.id,
      name: med.name,
      dosage: med.dosage,
      timing: med.timing || timings[Math.floor(Math.random() * timings.length)],
      status: Math.random() > 0.5 ? 'taken' : 'pending',
      foodOption: med.foodOption
    }));
    setTodayReminders(reminders.slice(0, 4));
  };

  const handleTakeMedicine = async (reminder) => {
    setTodayReminders(prev => 
      prev.map(r => r.id === reminder.id ? { ...r, status: 'taken' } : r)
    );
    setStats(prev => ({ ...prev, taken: prev.taken + 1 }));
  };

  const triggerSOS = async () => {
    if (contacts.length === 0) {
      alert('Please add emergency contacts first! Go to Emergency tab.');
      navigate('/emergency');
      return;
    }
    
    if (!confirm('🚨 EMERGENCY ALERT!\n\nThis will alert your emergency contacts immediately.\n\nContinue?')) return;
    
    setSosSending(true);
    try {
      const position = await getLocation();
      await fetch(`${API_URL}/emergency/sos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          latitude: position?.latitude || 28.6139,
          longitude: position?.longitude || 77.2090,
          type: 'manual_sos'
        }),
      });
      
      setSosSent(true);
      
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance("Emergency alert sent! Help is on the way.");
        utterance.rate = 0.9;
        speechSynthesis.speak(utterance);
      }
      
      setTimeout(() => {
        setSosSent(false);
      }, 10000);
    } catch (err) {
      console.error('SOS failed');
      alert('Failed to send SOS. Please try again.');
    }
    setSosSending(false);
  };

  const getLocation = () => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        () => resolve(null)
      );
    });
  };

  const currentTime = new Date().toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: true 
  });

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <div className="home">
      {/* ========== SOS BUTTON ========== */}
      <div className={`sos-banner ${sosSent ? 'sent' : ''}`}>
        <button 
          className={`sos-btn-home ${sosSending ? 'sending' : ''} ${sosSent ? 'sent' : ''}`}
          onClick={triggerSOS}
          disabled={sosSending}
        >
          <AlertTriangle size={32} />
          <span>{sosSending ? 'Sending...' : sosSent ? 'ALERT SENT!' : 'SOS - Need Help?'}</span>
        </button>
        {contacts.length === 0 && (
          <Link to="/emergency" className="add-contacts-link">
            <Plus size={16} /> Add Emergency Contacts
          </Link>
        )}
      </div>

      <div className="home-header">
        <div className="greeting">
          <h1>{greeting()}, {user?.name?.split(' ')[0] || 'Friend'}!</h1>
          <p className="date">{new Date().toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}</p>
        </div>
        <div className="time-badge">
          <Clock size={18} />
          {currentTime}
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon taken">
            <CheckCircle size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.taken}</span>
            <span className="stat-label">Taken Today</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon pending">
            <Clock size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.pending}</span>
            <span className="stat-label">Pending</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon streak">
            <TrendingUp size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.streak}</span>
            <span className="stat-label">Day Streak</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon health">
            <Heart size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.taken > 0 ? Math.round((stats.taken / (stats.taken + stats.pending || 1)) * 100) : 0}%</span>
            <span className="stat-label">Adherence</span>
          </div>
        </div>
      </div>

      <div className="home-grid">
        <div className="card reminders-card">
          <div className="card-header">
            <h2><Clock size={20} /> Today's Schedule</h2>
            <Link to="/medicines" className="view-all">View All</Link>
          </div>
          <div className="reminders-list">
            {loading ? (
              <div className="loading">Loading...</div>
            ) : todayReminders.length === 0 ? (
              <div className="empty">
                <Pill size={40} />
                <p>No medicines scheduled</p>
                <Link to="/add-medicine" className="add-btn">Add Medicine</Link>
              </div>
            ) : (
              todayReminders.map((reminder) => (
                <div key={reminder.id} className={`reminder-item ${reminder.status}`}>
                  <div className="reminder-info">
                    <Pill size={20} />
                    <div>
                      <span className="med-name">{reminder.name}</span>
                      <span className="med-dosage">{reminder.dosage}</span>
                    </div>
                  </div>
                  <div className="reminder-actions">
                    <span className="timing">{reminder.timing}</span>
                    {reminder.status === 'taken' ? (
                      <span className="status-badge taken"><CheckCircle size={16} /> Taken</span>
                    ) : (
                      <button onClick={() => handleTakeMedicine(reminder)} className="take-btn">
                        Mark Taken
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card quick-actions">
          <h2><Plus size={20} /> Quick Actions</h2>
          <div className="actions-grid">
            <Link to="/add-medicine" className="action-btn">
              <Pill size={28} />
              <span>Add Medicine</span>
            </Link>
            <Link to="/voice" className="action-btn voice">
              <Mic size={28} />
              <span>Voice Assistant</span>
            </Link>
            <Link to="/emergency" className="action-btn emergency">
              <Shield size={28} />
              <span>Safety Center</span>
            </Link>
            <Link to="/dashboard" className="action-btn">
              <TrendingUp size={28} />
              <span>View Analytics</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
