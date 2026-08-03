import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Activity, MessageSquare, User, Stethoscope } from 'lucide-react';

const Welcome = () => {
    const navigate = useNavigate();
    const [showRolePicker, setShowRolePicker] = useState(false);

    // Redirect already-logged-in users to their dashboard
    useEffect(() => {
        const token = sessionStorage.getItem('token');
        const userStr = sessionStorage.getItem('user');
        if (token && userStr) {
            try {
                const user = JSON.parse(userStr);
                if (user.role === 'admin') navigate('/admin-dashboard');
                else if (user.role === 'doctor') navigate('/doctor-dashboard');
                else navigate('/dashboard');
            } catch (e) { /* ignore */ }
        }
    }, [navigate]);

    const scrollTo = (id) => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <div style={{ background: 'var(--bg-main)', minHeight: '100vh', color: 'var(--text-main)', fontFamily: 'Inter, sans-serif' }}>

            {/* ── Navbar ── */}
            <nav style={{ padding: '1.25rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1200px', margin: '0 auto', position: 'sticky', top: 0, background: 'var(--bg-main)', zIndex: 20, borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontWeight: 700, fontSize: '1.4rem', color: 'var(--primary)', cursor: 'pointer' }} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                    <ShieldCheck size={30} />
                    <span>NSSC <span style={{ color: 'var(--text-main)' }}>Diagnostics</span></span>
                </div>
                <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
                    <button onClick={() => scrollTo('about')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontWeight: 500, fontSize: '1rem' }}>About</button>
                    <button onClick={() => scrollTo('tech')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontWeight: 500, fontSize: '1rem' }}>Technology</button>
                    <button onClick={() => setShowRolePicker(true)} className="btn btn-primary" style={{ padding: '0.6rem 1.5rem' }}>Get Started</button>
                </div>
            </nav>

            {/* ── Role Picker Modal ── */}
            {showRolePicker && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div className="card fade-in" style={{ width: '90%', maxWidth: '480px', padding: '2.5rem', textAlign: 'center' }}>
                        <div style={{ marginBottom: '0.5rem', color: 'var(--primary)', display: 'flex', justifyContent: 'center' }}>
                            <ShieldCheck size={40} />
                        </div>
                        <h2 style={{ marginBottom: '0.5rem' }}>Sign In As</h2>
                        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '0.95rem' }}>
                            Choose your role to continue. New here? You can register as a patient.
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {/* Patient */}
                            <button onClick={() => navigate('/login?role=patient')} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem 1.5rem', border: '2px solid var(--border)', borderRadius: '0.75rem', background: 'var(--bg-main)', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left' }}
                                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--primary)'}
                                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
                                <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <User size={24} style={{ color: 'var(--primary)' }} />
                                </div>
                                <div>
                                    <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)' }}>Patient Portal</div>
                                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>View reports, book doctors, run AI scans</div>
                                </div>
                            </button>

                            {/* Doctor */}
                            <button onClick={() => navigate('/login?role=doctor')} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem 1.5rem', border: '2px solid var(--border)', borderRadius: '0.75rem', background: 'var(--bg-main)', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left' }}
                                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--primary)'}
                                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
                                <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <Stethoscope size={24} style={{ color: '#16a34a' }} />
                                </div>
                                <div>
                                    <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)' }}>Clinician Portal</div>
                                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Manage patients, issue prescriptions, message</div>
                                </div>
                            </button>
                        </div>

                        <button onClick={() => setShowRolePicker(false)} style={{ marginTop: '1.5rem', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.9rem' }}>
                            ← Back to home
                        </button>
                    </div>
                </div>
            )}

            {/* ── Hero ── */}
            <header style={{ padding: '7rem 2rem 5rem', position: 'relative', overflow: 'hidden', textAlign: 'center' }}>
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '100%', height: '100%', background: 'radial-gradient(circle at 50% 50%, var(--primary-light) 0%, transparent 70%)', opacity: 0.35, zIndex: 0 }}></div>
                <div style={{ maxWidth: '800px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
                    <div style={{ display: 'inline-flex', padding: '0.5rem 1rem', background: 'var(--bg-card)', borderRadius: '2rem', border: '1px solid var(--border)', marginBottom: '1.5rem', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 600, color: 'var(--primary)' }}>
                        <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary)', animation: 'pulse 2s infinite' }}></span>
                        Multimodal Fusion v2.5 — Now Live
                    </div>
                    <h1 style={{ fontSize: '4.5rem', fontWeight: 800, lineHeight: 1.1, marginBottom: '1.5rem', letterSpacing: '-0.04em' }}>
                        Advanced Cancer Detection <br />
                        <span style={{ color: 'var(--primary)' }}>Guided by AI.</span>
                    </h1>
                    <p style={{ fontSize: '1.2rem', color: 'var(--text-muted)', marginBottom: '2.5rem', lineHeight: 1.7 }}>
                        NSSC Diagnostics combines neural-symbolic AI with multimodal imaging to deliver high-precision cancer screening, real-time explanations, and secure clinical management.
                    </p>
                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <button onClick={() => navigate('/dashboard?preview=true')} className="btn btn-primary" style={{ padding: '1rem 2.5rem', fontSize: '1.1rem', borderRadius: '0.75rem' }}>
                            Patient Portal →
                        </button>
                        <button onClick={() => navigate('/doctor-dashboard?preview=true')} className="btn btn-outline" style={{ padding: '1rem 2.5rem', fontSize: '1.1rem', borderRadius: '0.75rem' }}>
                            Clinician Portal →
                        </button>
                    </div>
                </div>
            </header>

            {/* ── Stats ── */}
            <section style={{ padding: '4rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem', textAlign: 'center' }}>
                    {[
                        { value: '92.4%', label: 'Detection Accuracy', color: 'var(--primary)' },
                        { value: '~3s', label: 'Analysis Speed', color: 'var(--secondary)' },
                        { value: '3+', label: 'Cancer Modalities', color: 'var(--accent)' },
                        { value: '24/7', label: 'AI Assistant', color: 'var(--success)' },
                    ].map(stat => (
                        <div key={stat.label} className="card" style={{ padding: '2rem' }}>
                            <div style={{ fontSize: '2.5rem', fontWeight: 800, color: stat.color, marginBottom: '0.5rem' }}>{stat.value}</div>
                            <div style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{stat.label}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── About ── */}
            <section id="about" style={{ padding: '6rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4rem', alignItems: 'center' }}>
                    <div>
                        <div style={{ color: 'var(--primary)', fontWeight: 700, marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: '0.85rem' }}>About the Platform</div>
                        <h2 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '1.5rem', lineHeight: 1.2 }}>Precision medicine, powered by AI</h2>
                        <p style={{ color: 'var(--text-muted)', lineHeight: 1.8, marginBottom: '1rem' }}>
                            NSSC Diagnostics is an end-to-end clinical AI platform that analyzes medical images alongside patient vitals and clinical history to provide oncologists and patients with a comprehensive, explainable risk assessment.
                        </p>
                        <p style={{ color: 'var(--text-muted)', lineHeight: 1.8 }}>
                            The system supports breast, skin, and lung cancer screening — all with automated Gemini-powered explanations, real-time doctor mesaging, and a secure admin panel for managing the entire clinical workflow.
                        </p>
                    </div>
                    <div style={{ display: 'grid', gap: '1rem' }}>
                        {[
                            { icon: '🧬', title: 'Multimodal Analysis', desc: 'Images + vitals + clinical notes combined for one unified diagnosis.' },
                            { icon: '🤖', title: 'Gemini AI Explanations', desc: 'Every result automatically explained in plain language.' },
                            { icon: '💬', title: 'Secure Messaging', desc: 'Patients and doctors communicate directly within the platform.' },
                            { icon: '🔒', title: 'Role-Based Access', desc: 'Separate secure portals for patients, doctors, and admins.' },
                        ].map(f => (
                            <div key={f.title} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', padding: '1rem', background: 'var(--bg-card)', borderRadius: '0.75rem', border: '1px solid var(--border)' }}>
                                <span style={{ fontSize: '1.5rem' }}>{f.icon}</span>
                                <div>
                                    <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>{f.title}</div>
                                    <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{f.desc}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── Technology ── */}
            <section id="tech" style={{ padding: '6rem 2rem', background: 'var(--bg-card)', borderTop: '1px solid var(--border)' }}>
                <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
                    <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
                        <h2 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '1rem' }}>Our Technology Stack</h2>
                        <p style={{ color: 'var(--text-muted)', maxWidth: '600px', margin: '0 auto' }}>Combining deep learning with symbolic reasoning for healthcare you can trust.</p>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
                        {[
                            { icon: <Activity size={40} />, color: 'var(--primary)', title: 'Multimodal Fusion', desc: 'MRI, X-Ray, skin images analyzed alongside vitals and clinical history for a unified diagnostic risk score.' },
                            { icon: <ShieldCheck size={40} />, color: '#7c3aed', title: 'Neuro-Symbolic Reasoning', desc: 'Transparent AI that applies clinical expert rules to explain why a certain result was reached — not just a black-box score.' },
                            { icon: <MessageSquare size={40} />, color: '#0ea5e9', title: 'Clinical Messenger', desc: 'Bi-directional secure messaging lets patients and doctors discuss reports in real-time, right within the platform.' },
                        ].map(card => (
                            <div key={card.title} style={{ padding: '2rem', borderRadius: '1rem', border: '1px solid var(--border)', background: 'var(--bg-main)' }}>
                                <div style={{ color: card.color, marginBottom: '1.5rem' }}>{card.icon}</div>
                                <h3 style={{ marginBottom: '1rem' }}>{card.title}</h3>
                                <p style={{ color: 'var(--text-muted)', lineHeight: '1.7' }}>{card.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── CTA ── */}
            <section style={{ padding: '6rem 2rem', textAlign: 'center' }}>
                <h2 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '1rem' }}>Ready to get started?</h2>
                <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '1.1rem' }}>Join doctors and patients already using NSSC Diagnostics.</p>
                <button onClick={() => setShowRolePicker(true)} className="btn btn-primary" style={{ padding: '1rem 3rem', fontSize: '1.1rem', borderRadius: '0.75rem' }}>
                    Access Your Portal →
                </button>
            </section>

            {/* ── Footer ── */}
            <footer style={{ padding: '2rem', textAlign: 'center', borderTop: '1px solid var(--border)' }}>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    © 2026 NSSC Diagnostics — Built for better healthcare.
                </div>
            </footer>
        </div>
    );
};

export default Welcome;
