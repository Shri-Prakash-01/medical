import { useState, useContext } from 'react';
import { Pill, Heart, Mic } from 'lucide-react';
import { UserContext } from '../App';
import './Login.css';

const API_URL = 'http://localhost:5500/api';

export default function Login() {
  const { login } = useContext(UserContext);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your name');
      return;
    }
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, age: parseInt(age) || 65 }),
      });
      const data = await res.json();
      if (data.success) {
        login(data.user);
      }
    } catch (err) {
      setError('Server not running. Please start backend on port 5500');
    }
    setLoading(false);
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-header">
          <div className="logo">
            <Pill size={48} />
            <Heart className="heart" size={24} />
          </div>
          <h1>MedAssist</h1>
          <p>Your AI-powered medicine companion</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label>Your Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>Age (optional)</label>
            <input
              type="number"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="65"
              min="1"
              max="120"
            />
          </div>

          {error && <div className="error">{error}</div>}

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? 'Getting Ready...' : 'Get Started'}
          </button>
        </form>

        <div className="features">
          <div className="feature">
            <Pill size={20} />
            <span>Medicine Tracking</span>
          </div>
          <div className="feature">
            <Mic size={20} />
            <span>Voice Assistant</span>
          </div>
          <div className="feature">
            <Heart size={20} />
            <span>Emergency SOS</span>
          </div>
        </div>
      </div>

      <div className="login-bg">
        <div className="circle circle-1"></div>
        <div className="circle circle-2"></div>
        <div className="circle circle-3"></div>
      </div>
    </div>
  );
}
