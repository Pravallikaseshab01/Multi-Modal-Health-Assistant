import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Loader2 } from 'lucide-react';
import GoogleSSOButton from '../components/GoogleSSOButton';

const Login = () => {
    const [searchParams] = useSearchParams();
    const role = searchParams.get('role') || 'patient';
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // Use FormData for OAuth2 standard
            const formData = new FormData();
            formData.append('username', email); // FastAPI OAuth2 expects 'username'
            formData.append('password', password);

            const response = await axios.post('http://localhost:8000/auth/login', formData);

            const { access_token, user } = response.data;

            // Role mismatch handler
            if (role === 'doctor' && user.role !== 'doctor' && user.role !== 'admin') {
                sessionStorage.clear();
                setError('This account is registered as a Patient. Please use the Patient Portal.');
                setLoading(false);
                return;
            }
            if (role === 'patient' && user.role === 'doctor') {
                sessionStorage.clear();
                setError('This account is registered as a Doctor. Please use the Clinician Portal.');
                setLoading(false);
                return;
            }

            // Store token
            sessionStorage.setItem('token', access_token);
            sessionStorage.setItem('user', JSON.stringify(user));

            // Redirect based on role
            if (user.role === 'admin') {
                navigate('/admin-dashboard');
            } else if (user.role === 'doctor') {
                navigate('/doctor-dashboard');
            } else {
                navigate('/dashboard');
            }

        } catch (err) {
            console.error(err);
            setError('Invalid email or password. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-main)' }}>
            <div className="card" style={{ width: '100%', maxWidth: '450px' }}>

                <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
                    <ArrowLeft size={16} /> Back
                </button>

                <h1 className="mb-4">{role === 'doctor' ? 'Doctor Login' : 'Patient Portal'}</h1>
                <p className="text-muted mb-8">
                    {role === 'doctor'
                        ? 'Access your doctor dashboard to manage cases.'
                        : 'Sign in to access your reports and prescriptions.'}
                </p>

                <form onSubmit={handleLogin}>
                    <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <input
                            type="email"
                            className="form-input"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@example.com"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <input
                            type="password"
                            className="form-input"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', fontSize: '0.9rem' }}>{error}</div>}

                    <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                        {loading ? <><Loader2 className="animate-spin" size={18} /> Signing in...</> : 'Sign In'}
                    </button>
                </form>

                <div style={{ display: 'flex', alignItems: 'center', margin: '1.5rem 0' }}>
                    <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }}></div>
                    <span style={{ padding: '0 0.5rem', color: '#94a3b8', fontSize: '0.8rem' }}>OR</span>
                    <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }}></div>
                </div>

                <GoogleSSOButton role={role} />

                <div className="text-center mt-4" style={{ fontSize: '0.9rem' }}>
                    <span className="text-muted">Don't have an account? </span>
                    <button
                        onClick={() => navigate(`/register?role=${role}`)}
                        style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontWeight: 600 }}
                    >
                        Sign Up
                    </button>
                </div>

            </div>
        </div>
    );
};

export default Login;
