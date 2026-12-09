import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginUser } from '../Login_Signup/Main_login_signup';
import logo from '../Assets/home_images/logo2.png';
import './xray.css';

export default function XrayLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    const result = await loginUser(email, password);
    setLoading(false);
    if (!result?.success) return setError(result?.message || result?.error || 'Invalid credentials.');
    if (result.user?.role !== 'xray_technician') return setError('This login is for X-ray staff only.');
    localStorage.setItem('authToken', result.token);
    localStorage.setItem('userRole', result.user.role);
    localStorage.setItem('userId', String(result.user.id || ''));
    navigate('/xray-dashboard', { replace: true });
  };

  return (
    <main className="xray-auth-page">
      <form className="xray-auth-card" onSubmit={submit}>
        <img src={logo} alt="SRM Medical College" className="xray-login-logo" />
        <span className="xray-badge">Department of Dentistry</span>
        <h1>X-ray Staff Login</h1>
        <p>Sign in to upload patient X-ray images.</p>
        {error && <div className="xray-error">{error}</div>}
        <label htmlFor="xray-email">Email</label>
        <input id="xray-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label htmlFor="xray-password">Password</label>
        <input id="xray-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );
}
