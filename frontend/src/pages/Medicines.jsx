import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pill, Edit2, Trash2, Clock, Search } from 'lucide-react';
import { UserContext } from '../App';
import './Medicines.css';

const API_URL = 'http://localhost:5500/api';

export default function Medicines() {
  const { user } = useContext(UserContext);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadMedicines();
  }, [user]);

  const loadMedicines = async () => {
    if (!user?.id) return;
    try {
      const res = await fetch(`${API_URL}/medicines/${user.id}`);
      const data = await res.json();
      setMedicines(data.medicines || []);
    } catch (err) {
      setMedicines([]);
    }
    setLoading(false);
  };

  const deleteMedicine = async (id) => {
    if (!confirm('Delete this medicine?')) return;
    try {
      await fetch(`${API_URL}/medicines/${id}`, { method: 'DELETE' });
      setMedicines(prev => prev.filter(m => m.id !== id));
    } catch (err) {
      console.error('Failed to delete');
    }
  };

  const filteredMeds = medicines.filter(med => {
    const matchesSearch = med.name.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' || 
      (filter === 'active' && med.isActive) || 
      (filter === 'inactive' && !med.isActive);
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="medicines-page">
      <div className="page-header">
        <div>
          <h1>My Medicines</h1>
          <p>{medicines.length} medicines in your list</p>
        </div>
        <Link to="/add-medicine" className="add-btn">
          <Plus size={20} />
          Add Medicine
        </Link>
      </div>

      <div className="filters">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search medicines..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="filter-tabs">
          <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
            All ({medicines.length})
          </button>
          <button className={filter === 'active' ? 'active' : ''} onClick={() => setFilter('active')}>
            Active ({medicines.filter(m => m.isActive).length})
          </button>
          <button className={filter === 'inactive' ? 'active' : ''} onClick={() => setFilter('inactive')}>
            Inactive ({medicines.filter(m => !m.isActive).length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading medicines...</div>
      ) : filteredMeds.length === 0 ? (
        <div className="empty-state">
          <Pill size={60} />
          <h3>No medicines found</h3>
          <p>Add your first medicine to start tracking</p>
          <Link to="/add-medicine" className="add-btn">Add Medicine</Link>
        </div>
      ) : (
        <div className="medicines-grid">
          {filteredMeds.map((medicine) => (
            <div key={medicine.id} className={`medicine-card ${medicine.isActive ? 'active' : 'inactive'}`}>
              <div className="medicine-header">
                <div className="medicine-icon">
                  <Pill size={24} />
                </div>
                <div className="medicine-status">
                  <span className={medicine.isActive ? 'status active' : 'status inactive'}>
                    {medicine.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
              
              <h3>{medicine.name}</h3>
              <p className="dosage">{medicine.dosage}</p>
              
              <div className="medicine-details">
                <div className="detail">
                  <Clock size={16} />
                  <span>{medicine.timing || 'Not set'}</span>
                </div>
                <div className="detail">
                  <span className="food-badge">{medicine.foodOption || 'after'} food</span>
                </div>
              </div>

              {medicine.condition && (
                <div className="condition">
                  For: {medicine.condition}
                </div>
              )}

              <div className="medicine-actions">
                <button className="edit-btn">
                  <Edit2 size={16} />
                  Edit
                </button>
                <button className="delete-btn" onClick={() => deleteMedicine(medicine.id)}>
                  <Trash2 size={16} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
