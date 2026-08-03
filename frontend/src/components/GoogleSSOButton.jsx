import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

const GoogleSSOButton = ({ role = 'patient' }) => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);

    const handleGoogleLogin = async () => {
        setLoading(true);
        // Simulate network delay / popup
        setTimeout(async () => {
            try {
                // Mock Google User Data (In real app, this comes from Google OAuth)
                const mockGoogleUser = {
                    email: `google_user_${Math.floor(Math.random() * 1000)}@gmail.com`,
                    name: "Google User",
                    photoUrl: "https://via.placeholder.com/150"
                };

                const formData = new FormData();
                formData.append('email', mockGoogleUser.email);
                formData.append('name', mockGoogleUser.name);
                formData.append('photoUrl', mockGoogleUser.photoUrl);
                formData.append('role', role);

                const response = await axios.post('http://localhost:8000/auth/google', formData);
                const { access_token, user } = response.data;

                // Role mismatch handler
                if (role === 'doctor' && user.role !== 'doctor' && user.role !== 'admin') {
                    alert('This account is registered as a Patient. Please use the Patient Portal.');
                    setLoading(false);
                    return;
                }
                if (role === 'patient' && user.role === 'doctor') {
                    alert('This account is registered as a Doctor. Please use the Clinician Portal.');
                    setLoading(false);
                    return;
                }

                sessionStorage.setItem('token', access_token);
                sessionStorage.setItem('user', JSON.stringify(user));

                if (user.role === 'admin') {
                    navigate('/admin-dashboard');
                } else if (user.role === 'doctor') {
                    navigate('/doctor-dashboard');
                } else {
                    navigate('/dashboard');
                }
            } catch (err) {
                console.error("SSO Failed", err);
                alert("Google Sign-In Failed");
            } finally {
                setLoading(false);
            }
        }, 1500);
    };

    return (
        <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem',
                width: '100%',
                padding: '0.75rem',
                background: 'white',
                border: '1px solid #e2e8f0',
                borderRadius: '0.5rem',
                color: '#334155',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.2s',
                marginTop: '1rem'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#f8fafc'}
            onMouseOut={(e) => e.currentTarget.style.background = 'white'}
        >
            {loading ? (
                <Loader2 className="animate-spin" size={20} />
            ) : (
                <>
                    <svg width="20" height="20" viewBox="0 0 24 24">
                        <path
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                            fill="#4285F4"
                        />
                        <path
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            fill="#34A853"
                        />
                        <path
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                            fill="#FBBC05"
                        />
                        <path
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                            fill="#EA4335"
                        />
                    </svg>
                    <span>Sign in with Google</span>
                </>
            )}
        </button>
    );
};

export default GoogleSSOButton;
