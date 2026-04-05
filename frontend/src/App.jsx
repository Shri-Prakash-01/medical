import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useState, createContext } from 'react';
import Login from './pages/Login';
import Home from './pages/Home';
import Medicines from './pages/Medicines';
import AddMedicine from './pages/AddMedicine';
import Dashboard from './pages/Dashboard';
import Emergency from './pages/Emergency';
import Settings from './pages/Settings';
import VoiceAssistant from './pages/VoiceAssistant';
import Layout from './components/Layout';
import './App.css';

export const UserContext = createContext(null);

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('medassist_user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = (userData) => {
    localStorage.setItem('medassist_user', JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('medassist_user');
    setUser(null);
  };

  return (
    <UserContext.Provider value={{ user, setUser, login, logout }}>
      <BrowserRouter>
        {!user ? (
          <Login />
        ) : (
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="medicines" element={<Medicines />} />
              <Route path="add-medicine" element={<AddMedicine />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="emergency" element={<Emergency />} />
              <Route path="settings" element={<Settings />} />
              <Route path="voice" element={<VoiceAssistant />} />
            </Route>
          </Routes>
        )}
      </BrowserRouter>
    </UserContext.Provider>
  );
}

export default App;
