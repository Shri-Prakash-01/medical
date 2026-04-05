import { useState, useContext, useEffect, useRef } from 'react';
import { AlertTriangle, Phone, MapPin, Shield, Clock, Activity, Heart, CheckCircle, Volume2, Eye, Zap, Plus, X, Edit2, Trash2, User, Users, Save } from 'lucide-react';
import { UserContext } from '../App';
import './Emergency.css';

const API_URL = 'http://localhost:5500/api';

export default function Emergency() {
  const { user } = useContext(UserContext);
  const [sosActive, setSosActive] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  
  // Fall Detection State
  const [fallDetectionActive, setFallDetectionActive] = useState(false);
  const [fallDetected, setFallDetected] = useState(false);
  const [voiceCheckActive, setVoiceCheckActive] = useState(false);
  const [voiceResponse, setVoiceResponse] = useState('');
  const [currentFallEvent, setCurrentFallEvent] = useState(null);
  
  // Daily Check State
  const [checkedIn, setCheckedIn] = useState(false);
  const [streak, setStreak] = useState(0);
  const [checkinLoading, setCheckinLoading] = useState(false);
  const [riskStatus, setRiskStatus] = useState(null);
  
  // Emergency Contacts State
  const [contacts, setContacts] = useState([]);
  const [showContactForm, setShowContactForm] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [contactForm, setContactForm] = useState({ name: '', phone: '', relation: 'Family' });
  
  const motionRef = useRef(null);
  const inactivityTimerRef = useRef(null);
  const voiceCheckTimerRef = useRef(null);

  useEffect(() => {
    if (user?.id) {
      loadCheckinStatus();
      loadContacts();
    }
    return () => {
      if (motionRef.current) {
        motionRef.current = null;
      }
      clearTimeout(inactivityTimerRef.current);
      clearTimeout(voiceCheckTimerRef.current);
    };
  }, [user]);

  const loadCheckinStatus = async () => {
    try {
      const res = await fetch(`${API_URL}/checkin/status/${user.id}`);
      const data = await res.json();
      setCheckedIn(data.checkedInToday);
      setStreak(data.streak);
      setRiskStatus(data);
    } catch (err) {
      console.error('Failed to load checkin status');
    }
  };

  const loadContacts = async () => {
    try {
      const res = await fetch(`${API_URL}/contacts/${user.id}`);
      const data = await res.json();
      setContacts(data.contacts || []);
    } catch (err) {
      console.error('Failed to load contacts');
    }
  };

  const handleDailyCheckin = async () => {
    if (!user?.id || checkinLoading) return;
    
    setCheckinLoading(true);
    try {
      const res = await fetch(`${API_URL}/checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });
      const data = await res.json();
      setCheckedIn(true);
      setStreak(data.streak);
      alert(data.message);
    } catch (err) {
      console.error('Check-in failed');
    }
    setCheckinLoading(false);
  };

  // ========== EMERGENCY CONTACTS ==========
  const openAddContact = () => {
    setEditingContact(null);
    setContactForm({ name: '', phone: '', relation: 'Family' });
    setShowContactForm(true);
  };

  const openEditContact = (contact) => {
    setEditingContact(contact);
    setContactForm({ name: contact.name, phone: contact.phone, relation: contact.relation });
    setShowContactForm(true);
  };

  const saveContact = async () => {
    if (!contactForm.name.trim() || !contactForm.phone.trim()) {
      alert('Please enter name and phone number');
      return;
    }

    try {
      if (editingContact) {
        const res = await fetch(`${API_URL}/contacts/${editingContact.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(contactForm),
        });
        const data = await res.json();
        setContacts(prev => prev.map(c => c.id === editingContact.id ? data.contact : c));
      } else {
        const res = await fetch(`${API_URL}/contacts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...contactForm, userId: user.id }),
        });
        const data = await res.json();
        setContacts(prev => [...prev, data.contact]);
      }
      setShowContactForm(false);
      setContactForm({ name: '', phone: '', relation: 'Family' });
      setEditingContact(null);
    } catch (err) {
      console.error('Failed to save contact');
      alert('Failed to save contact');
    }
  };

  const deleteContact = async (id) => {
    if (!confirm('Delete this contact?')) return;
    
    try {
      await fetch(`${API_URL}/contacts/${id}`, { method: 'DELETE' });
      setContacts(prev => prev.filter(c => c.id !== id));
    } catch (err) {
      console.error('Failed to delete contact');
    }
  };

  const callContact = (phone) => {
    window.open(`tel:${phone}`);
  };

  // ========== FALL DETECTION SYSTEM ==========
  const startFallDetection = () => {
    if (!('DeviceMotionEvent' in window)) {
      alert('Motion sensors not available on this device');
      return;
    }

    setFallDetectionActive(true);
    
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      DeviceMotionEvent.requestPermission()
        .then(permission => {
          if (permission === 'granted') {
            enableMotionListening();
          }
        })
        .catch(console.error);
    } else {
      enableMotionListening();
    }
  };

  const enableMotionListening = () => {
    let lastMagnitude = 10;
    let inactivityTime = 0;

    motionRef.current = (event) => {
      const accel = event.accelerationIncludingGravity || event.acceleration || {};
      const x = accel.x || 0;
      const y = accel.y || 0;
      const z = accel.z || 0;
      
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const delta = Math.abs(magnitude - lastMagnitude);
      
      if (delta > 20 && magnitude > 25) {
        triggerFallAlert(x, y, z);
      }
      
      if (delta > 1) {
        inactivityTime = 0;
      } else {
        inactivityTime++;
      }
      
      if (inactivityTime > 30 && fallDetectionActive && !voiceCheckActive) {
        triggerInactivityCheck();
      }
      
      lastMagnitude = magnitude;
      
      fetch(`${API_URL}/fall/movement`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: user.id, 
          hasMovement: delta > 1,
          accelerometer: { x, y, z }
        }),
      });
    };

    window.addEventListener('devicemotion', motionRef.current);
  };

  const triggerFallAlert = async (x, y, z) => {
    if (fallDetected) return;
    
    setFallDetected(true);
    setVoiceCheckActive(true);
    
    try {
      const position = await getLocation();
      const res = await fetch(`${API_URL}/fall/detect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          accelerometer: { x, y, z },
          latitude: position?.latitude,
          longitude: position?.longitude
        }),
      });
      const data = await res.json();
      
      if (data.detected) {
        setCurrentFallEvent(data.fallEvent);
        speakText("Warning! Fall detected. Are you okay? Please respond or say 'I am fine' if you can hear me.");
        
        voiceCheckTimerRef.current = setTimeout(() => {
          if (voiceCheckActive) {
            sendEmergencyAlert('fall_no_response');
          }
        }, 30000);
      }
    } catch (err) {
      console.error('Fall detection failed:', err);
    }
  };

  const triggerInactivityCheck = () => {
    speakText("We haven't detected any movement. Are you okay? Please respond or press the button below.");
    setVoiceCheckActive(true);
    
    voiceCheckTimerRef.current = setTimeout(() => {
      if (voiceCheckActive) {
        sendEmergencyAlert('inactivity_no_response');
      }
    }, 30000);
  };

  const handleVoiceResponse = async () => {
    clearTimeout(voiceCheckTimerRef.current);
    
    if (!voiceResponse.trim()) {
      speakText("Please speak or type your response.");
      return;
    }
    
    try {
      const res = await fetch(`${API_URL}/ai/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: voiceResponse }),
      });
      const data = await res.json();
      
      if (data.action === 'emergency' || data.action === 'safe') {
        if (data.action === 'emergency') {
          sendEmergencyAlert('voice_emergency');
        } else {
          speakText("Good! Glad you're okay. Stay safe.");
          resetFallDetection();
        }
      } else {
        speakText(data.response);
      }
    } catch (err) {
      console.error('Voice response failed');
    }
    
    setVoiceResponse('');
  };

  const sendEmergencyAlert = async (type) => {
    try {
      const position = await getLocation();
      await fetch(`${API_URL}/emergency/sos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          latitude: position?.latitude || 28.6139,
          longitude: position?.longitude || 77.2090,
          type
        }),
      });
      
      setSosActive(true);
      setSent(true);
      speakText("Emergency alert sent! Help is on the way.");
      
      setTimeout(() => {
        setSosActive(false);
        resetFallDetection();
      }, 15000);
    } catch (err) {
      console.error('Emergency alert failed:', err);
    }
  };

  const resetFallDetection = () => {
    setFallDetected(false);
    setVoiceCheckActive(false);
    setCurrentFallEvent(null);
    setVoiceResponse('');
  };

  const stopFallDetection = () => {
    if (motionRef.current) {
      window.removeEventListener('devicemotion', motionRef.current);
    }
    clearTimeout(inactivityTimerRef.current);
    clearTimeout(voiceCheckTimerRef.current);
    setFallDetectionActive(false);
    resetFallDetection();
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

  const speakText = (text) => {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-IN';
      utterance.rate = 0.9;
      speechSynthesis.speak(utterance);
    }
  };

  const triggerSOS = async () => {
    if (contacts.length === 0) {
      alert('Please add at least one emergency contact first!');
      return;
    }
    if (!confirm('This will send an emergency alert to your caregiver. Continue?')) return;
    
    setSending(true);
    try {
      const position = await getLocation();
      await fetch(`${API_URL}/emergency/sos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          latitude: position?.latitude || 28.6139,
          longitude: position?.longitude || 77.2090
        }),
      });
      setSosActive(true);
      setSent(true);
      speakText("Emergency alert sent! Help is on the way.");
      
      setTimeout(() => {
        setSosActive(false);
      }, 10000);
    } catch (err) {
      console.error('SOS failed');
    }
    setSending(false);
  };

  const getRelationIcon = (relation) => {
    if (relation === 'Doctor') return 'Dr';
    if (relation === 'Family') return '👨‍👩‍👧';
    if (relation === 'Friend') return '👤';
    return '📞';
  };

  return (
    <div className="emergency-page">
      <div className="page-header">
        <h1>🛡️ Safety Center</h1>
        <p>Your 24/7 protection and monitoring</p>
      </div>

      {/* ========== DAILY ALIVE CHECK ========== */}
      <div className="daily-check-section">
        <div className="check-card">
          <div className="check-header">
            <Activity size={24} />
            <h3>Daily Alive Check</h3>
          </div>
          
          <div className="streak-display">
            <div className="streak-number">{streak}</div>
            <div className="streak-label">Day Streak 🔥</div>
          </div>
          
          {checkedIn ? (
            <div className="checked-in">
              <CheckCircle size={24} />
              <span>Checked in today! You're safe. ✓</span>
            </div>
          ) : (
            <button 
              className="checkin-btn"
              onClick={handleDailyCheckin}
              disabled={checkinLoading}
            >
              {checkinLoading ? 'Checking...' : "I'm OK - Daily Check In"}
            </button>
          )}
          
          {riskStatus && riskStatus.riskLevel !== 'low' && (
            <div className={`risk-badge ${riskStatus.riskLevel}`}>
              <AlertTriangle size={16} />
              {riskStatus.hoursSinceActivity > 12 ? 'No activity for hours!' : 'Low activity detected'}
            </div>
          )}
        </div>
      </div>

      {/* ========== FALL DETECTION ========== */}
      <div className="fall-detection-section">
        <div className="section-title">
          <Zap size={20} />
          <h3>Fall Detection System</h3>
          {fallDetectionActive && <span className="active-badge">ACTIVE</span>}
        </div>
        
        <div className="fall-card">
          <div className="fall-info">
            <div className="feature-row">
              <Eye size={18} />
              <span>Motion Monitoring</span>
              <span className={`status ${fallDetectionActive ? 'on' : 'off'}`}>
                {fallDetectionActive ? 'ON' : 'OFF'}
              </span>
            </div>
            <div className="feature-row">
              <Activity size={18} />
              <span>Inactivity Alert</span>
              <span className={`status ${fallDetectionActive ? 'on' : 'off'}`}>
                {fallDetectionActive ? 'ON' : 'OFF'}
              </span>
            </div>
            <div className="feature-row">
              <Volume2 size={18} />
              <span>Voice Check</span>
              <span className={`status ${voiceCheckActive ? 'on' : 'warning'}`}>
                {voiceCheckActive ? 'CHECKING...' : 'READY'}
              </span>
            </div>
          </div>
          
          {fallDetectionActive ? (
            <button className="stop-btn" onClick={stopFallDetection}>
              Stop Monitoring
            </button>
          ) : (
            <button className="start-btn" onClick={startFallDetection}>
              Start Fall Detection
            </button>
          )}
        </div>
        
        {voiceCheckActive && (
          <div className="voice-check-panel">
            <div className="voice-alert">
              <Volume2 size={24} />
              <p>Are you okay? Please respond!</p>
            </div>
            <div className="voice-input">
              <input
                type="text"
                placeholder="Type your response or say 'I'm fine'..."
                value={voiceResponse}
                onChange={(e) => setVoiceResponse(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleVoiceResponse()}
              />
              <button onClick={handleVoiceResponse}>Send</button>
            </div>
            <div className="quick-responses">
              <button onClick={() => { setVoiceResponse("I'm fine"); handleVoiceResponse(); }}>
                I'm Fine ✓
              </button>
              <button onClick={() => { setVoiceResponse("Help!"); handleVoiceResponse(); }}>
                Help! 🚨
              </button>
              <button onClick={() => { setVoiceResponse("I need help"); handleVoiceResponse(); }}>
                Need Help
              </button>
            </div>
          </div>
        )}
        
        {fallDetected && (
          <div className="fall-alert">
            <AlertTriangle size={32} />
            <h4>Fall Detected!</h4>
            <p>Checking if you're okay...</p>
          </div>
        )}
      </div>

      {/* ========== SOS BUTTON ========== */}
      <div className={`sos-button-container ${sosActive ? 'active' : ''}`}>
        <button 
          className={`sos-button ${sosActive ? 'pulsing' : ''}`}
          onClick={triggerSOS}
          disabled={sending}
        >
          <AlertTriangle size={48} />
          <span>{sending ? 'Sending...' : sosActive ? 'HELP SENT!' : 'SOS'}</span>
        </button>
        <p className="sos-info">Tap to alert your caregiver</p>
      </div>

      {sent && (
        <div className="alert-sent">
          <div className="alert-icon">
            <Phone size={32} />
          </div>
          <h3>Emergency Alert Sent!</h3>
          <p>Your caregiver has been notified with your location.</p>
        </div>
      )}

      {/* ========== EMERGENCY CONTACTS ========== */}
      <div className="emergency-contacts">
        <div className="contacts-header">
          <h3>Emergency Contacts</h3>
          <button className="add-contact-btn" onClick={openAddContact}>
            <Plus size={18} />
            Add Contact
          </button>
        </div>

        {contacts.length === 0 ? (
          <div className="no-contacts">
            <Users size={40} />
            <p>No emergency contacts added</p>
            <button onClick={openAddContact}>Add Your First Contact</button>
          </div>
        ) : (
          <div className="contact-list">
            {contacts.map((contact) => (
              <div key={contact.id} className="contact-item">
                <div className="contact-avatar">
                  {contact.relation === 'Doctor' ? 'Dr' : contact.name[0].toUpperCase()}
                </div>
                <div className="contact-info">
                  <span className="name">{contact.name}</span>
                  <span className="phone">{contact.phone}</span>
                  <span className="relation-badge">{contact.relation}</span>
                </div>
                <div className="contact-actions">
                  <button className="call-btn" onClick={() => callContact(contact.phone)}>
                    <Phone size={16} />
                  </button>
                  <button className="edit-btn" onClick={() => openEditContact(contact)}>
                    <Edit2 size={16} />
                  </button>
                  <button className="delete-btn" onClick={() => deleteContact(contact.id)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ========== ADD/EDIT CONTACT MODAL ========== */}
      {showContactForm && (
        <div className="modal-overlay" onClick={() => setShowContactForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingContact ? 'Edit Contact' : 'Add Emergency Contact'}</h3>
              <button className="close-btn" onClick={() => setShowContactForm(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label><User size={16} /> Name</label>
                <input
                  type="text"
                  placeholder="Enter contact name"
                  value={contactForm.name}
                  onChange={(e) => setContactForm({...contactForm, name: e.target.value})}
                />
              </div>
              
              <div className="form-group">
                <label><Phone size={16} /> Phone Number</label>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={contactForm.phone}
                  onChange={(e) => setContactForm({...contactForm, phone: e.target.value})}
                />
              </div>
              
              <div className="form-group">
                <label>Relation</label>
                <select
                  value={contactForm.relation}
                  onChange={(e) => setContactForm({...contactForm, relation: e.target.value})}
                >
                  <option value="Family">Family</option>
                  <option value="Doctor">Doctor</option>
                  <option value="Friend">Friend</option>
                  <option value="Neighbor">Neighbor</option>
                  <option value="Caregiver">Caregiver</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
            
            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowContactForm(false)}>
                Cancel
              </button>
              <button className="save-btn" onClick={saveContact}>
                <Save size={16} />
                {editingContact ? 'Update' : 'Save'} Contact
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
