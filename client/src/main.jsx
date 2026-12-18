import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import Auth from './Auth.jsx';
import Dashboard from './Dashboard.jsx';
import './styles.css';

function App() {
  const [name, setName] = useState(localStorage.getItem('name'));
  const login = (session) => {
    localStorage.setItem('token', session.token);
    localStorage.setItem('name', session.name);
    setName(session.name);
  };
  const logout = () => { localStorage.clear(); setName(null); };
  return name ? <Dashboard name={name} onLogout={logout} /> : <Auth onLogin={login} />;
}
createRoot(document.getElementById('root')).render(<App />);
