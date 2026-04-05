import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Pill, Plus, Clock, X } from 'lucide-react';
import { UserContext } from '../App';
import './AddMedicine.css';

const API_URL = 'http://localhost:5500/api';

const commonMedicines = [
  'Paracetamol', 'Aspirin', 'Ibuprofen', 'Metformin', 'Amlodipine',
  'Metoprolol', 'Omeprazole', 'Lisinopril', 'Simvastatin', 'Losartan'
];

const timings = [
  'Morning (8:00 AM)', 'Afternoon (2:00 PM)', 'Evening (6:00 PM)', 'Night (10:00 PM)'
];

const foodOptions = ['before', 'after', 'with-food'];

export default function AddMedicine() {
  const navigate = useNavigate();
  const { user } = useContext(UserContext);
  const [form, setForm] = useState({
    name: '',
    dosage: '',
    timing: '',
    foodOption: 'after',
    condition: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.dosage) {
      setError('Please fill in medicine name and dosage');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_URL}/medicines`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, userId: user.id }),
      });
      const data = await res.json();
      if (data.medicine) {
        navigate('/medicines');
      }
    } catch (err) {
      setError('Failed to add medicine. Please try again.');
    }
    setLoading(false);
  };

  const selectCommon = (med) => {
    setForm(prev => ({ ...prev, name: med }));
  };

  return (
    <div className="add-medicine-page">
      <button onClick={() => navigate(-1)} className="back-btn">
        <ArrowLeft size={20} />
        Back
      </button>

      <div className="form-container">
        <div className="form-header">
          <div className="icon">
            <Pill size={32} />
          </div>
          <h1>Add New Medicine</h1>
          <p>Enter your medicine details below</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Medicine Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
              placeholder="e.g., Paracetamol 500mg"
            />
          </div>

          <div className="form-group">
            <label>Dosage *</label>
            <input
              type="text"
              value={form.dosage}
              onChange={(e) => setForm(prev => ({ ...prev, dosage: e.target.value }))}
              placeholder="e.g., 1 tablet, 5ml, 2 capsules"
            />
          </div>

          <div className="form-group">
            <label><Clock size={16} /> Timing</label>
            <div className="timing-options">
              {timings.map(t => (
                <button
                  key={t}
                  type="button"
                  className={form.timing === t ? 'active' : ''}
                  onClick={() => setForm(prev => ({ ...prev, timing: t }))}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label>Take with food</label>
            <div className="food-options">
              {foodOptions.map(opt => (
                <button
                  key={opt}
                  type="button"
                  className={form.foodOption === opt ? 'active' : ''}
                  onClick={() => setForm(prev => ({ ...prev, foodOption: opt }))}
                >
                  {opt === 'before' && 'Before Food'}
                  {opt === 'after' && 'After Food'}
                  {opt === 'with-food' && 'With Food'}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label>Condition (optional)</label>
            <input
              type="text"
              value={form.condition}
              onChange={(e) => setForm(prev => ({ ...prev, condition: e.target.value }))}
              placeholder="e.g., Blood Pressure, Diabetes"
            />
          </div>

          {error && <div className="error">{error}</div>}

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? 'Adding...' : (
              <>
                <Plus size={20} />
                Add Medicine
              </>
            )}
          </button>
        </form>

        <div className="common-meds">
          <h3>Common Medicines</h3>
          <div className="common-list">
            {commonMedicines.map(med => (
              <button
                key={med}
                type="button"
                onClick={() => selectCommon(med)}
                className={form.name === med ? 'selected' : ''}
              >
                {form.name === med && <X size={14} />}
                {med}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
