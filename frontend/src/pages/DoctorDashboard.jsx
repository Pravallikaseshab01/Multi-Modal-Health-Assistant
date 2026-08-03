import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Users, FilePlus, LogOut, Search, Activity, User, ShieldCheck, MessageSquare, Calendar, Brain } from 'lucide-react';

const API_URL = 'http://localhost:8000';

const DoctorDashboard = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const isPreview = searchParams.get('preview') === 'true';
    const user = isPreview ? { name: '' } : JSON.parse(sessionStorage.getItem('user') || '{}');

    // Preview guard: redirect to login on any real action
    const guard = (fn) => {
        if (isPreview) { navigate('/login?role=doctor'); return; }
        fn();
    };

    const [patients, setPatients] = useState(isPreview ? [
        { id: 1, name: 'Priya Sharma', age: 34, gender: 'Female', last_prediction: 'Benign', last_risk: 0.18 },
        { id: 2, name: 'Rahul Verma', age: 52, gender: 'Male', last_prediction: 'Malignant', last_risk: 0.82 },
        { id: 3, name: 'Anjali Nair', age: 28, gender: 'Female', last_prediction: 'Benign', last_risk: 0.09 },
    ] : []);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [activeTab, setActiveTab] = useState('patients'); // 'patients' or 'appointments'
    const [unreadCount, setUnreadCount] = useState(0);
    const [recentChats, setRecentChats] = useState([]);
    const [isLoading, setIsLoading] = useState(!isPreview);

    // AI Treatment Plan State
    const [aiPlan, setAiPlan] = useState('');
    const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);

    // Prescription Form State
    const [medName, setMedName] = useState("");
    const [dosage, setDosage] = useState("");
    const [notes, setNotes] = useState("");

    useEffect(() => {
        if (isPreview) return; // sample data already set in useState
        const fetchPatientsAndAppointments = async () => {
            try {
                const token = sessionStorage.getItem('token');
                const [patRes, aptRes, unreadRes, chatsRes] = await Promise.all([
                    axios.get(`${API_URL}/doctor/patients`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${API_URL}/appointments`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${API_URL}/messages/unread`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${API_URL}/messages/recent/chats`, { headers: { Authorization: `Bearer ${token}` } })
                ]);
                setPatients(patRes.data);
                setAppointments(aptRes.data);
                setUnreadCount(unreadRes.data.unread_count);
                setRecentChats(chatsRes.data);
            } catch (err) {
                console.error(err);
                if (err.response?.status === 401) navigate('/login');
            } finally {
                setIsLoading(false);
            }
        };
        fetchPatientsAndAppointments();
    }, [navigate, isPreview]);

    const handleLogout = () => {
        sessionStorage.clear();
        navigate('/');
    };

    // Messaging
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [chatWith, setChatWith] = useState(null);
    const [isMessaging, setIsMessaging] = useState(false);

    // Auto-poll messages when chat is open
    useEffect(() => {
        let interval;
        if (isMessaging && chatWith) {
            interval = setInterval(async () => {
                try {
                    const token = sessionStorage.getItem('token');
                    if (token) {
                        const res = await axios.get(`${API_URL}/messages/${chatWith.id}`, { headers: { Authorization: `Bearer ${token}` } });
                        setMessages(res.data);
                    }
                } catch (e) { }
            }, 3000);
        }
        return () => clearInterval(interval);
    }, [isMessaging, chatWith]);

    // Global poll for messages
    useEffect(() => {
        let interval;
        if (!isPreview) {
            interval = setInterval(async () => {
                try {
                    const token = sessionStorage.getItem('token');
                    if (token) {
                        const unreadRes = await axios.get(`${API_URL}/messages/unread`, { headers: { Authorization: `Bearer ${token}` } });
                        setUnreadCount(unreadRes.data.unread_count);
                        const chatsRes = await axios.get(`${API_URL}/messages/recent/chats`, { headers: { Authorization: `Bearer ${token}` } });
                        setRecentChats(chatsRes.data);
                    }
                } catch (e) { }
            }, 5000);
        }
        return () => clearInterval(interval);
    }, [isPreview]);

    const startPatientChat = async (patient) => {
        setChatWith(patient);
        setIsMessaging(true);
        try {
            const token = sessionStorage.getItem('token');
            const res = await axios.get(`${API_URL}/messages/${patient.id}`, { headers: { Authorization: `Bearer ${token}` } });
            setMessages(res.data);
        } catch (e) { console.error('Fetch messages failed', e); }
    };

    const handleSendMessage = async () => {
        if (!newMessage.trim() || !chatWith) return;
        try {
            const token = sessionStorage.getItem('token');
            const data = new FormData();
            data.append('receiver_id', chatWith.id);
            data.append('content', newMessage);
            await axios.post(`${API_URL}/messages/send`, data, { headers: { Authorization: `Bearer ${token}` } });
            setNewMessage('');
            const res = await axios.get(`${API_URL}/messages/${chatWith.id}`, { headers: { Authorization: `Bearer ${token}` } });
            setMessages(res.data);
        } catch (e) { console.error('Message send failed', e); }
    };

    const handlePrescribe = async (e) => {
        e.preventDefault();
        if (!selectedPatient) return;
        if (isPreview) { navigate('/login?role=doctor'); return; }

        try {
            const token = sessionStorage.getItem('token');
            const formData = new FormData();
            formData.append('patient_id', selectedPatient.id);
            formData.append('medication_name', medName);
            formData.append('dosage', dosage);
            formData.append('notes', notes);

            await axios.post(`${API_URL}/doctor/prescribe`, formData, {
                headers: { Authorization: `Bearer ${token}` }
            });

            alert("Prescription Issued!");
            setMedName("");
            setDosage("");
            setNotes("");
            setSelectedPatient(null);
        } catch (e) {
            console.error(e);
            alert("Failed to issue prescription");
        }
    };

    const handleGenerateAIPlan = async () => {
        if (!selectedPatient || isPreview) return;
        setIsGeneratingPlan(true);
        setAiPlan('');
        try {
            const token = sessionStorage.getItem('token');
            const data = new FormData();
            data.append('patient_id', selectedPatient.id);
            const res = await axios.post(`${API_URL}/doctor/generate_plan`, data, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setAiPlan(res.data.treatment_plan);
        } catch (e) {
            console.error(e);
            setAiPlan("Failed to generate AI plan. Please try again.");
        } finally {
            setIsGeneratingPlan(false);
        }
    };

    return (
        <>
            <div className="gradient-bg"></div>
            <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
                {/* Navbar */}
                <div style={{ background: 'var(--bg-card)', backdropFilter: 'blur(12px)', borderBottom: '1px solid var(--border)', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ background: 'var(--primary-light)', padding: '0.5rem', borderRadius: '0.5rem' }}>
                            <Activity color="var(--primary)" size={20} />
                        </div>
                        <h2 style={{ color: 'var(--text-main)', margin: 0, fontSize: '1.25rem' }}>Clinical Portal</h2>
                    </div>
                    <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                        {isPreview ? (
                            <button onClick={() => navigate('/login?role=doctor')} className="btn btn-primary" style={{ padding: '0.5rem 1.25rem', fontSize: '0.9rem' }}>
                                Sign In
                            </button>
                        ) : (
                            <>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.9rem' }}>
                                        {user.name ? user.name.charAt(0).toUpperCase() : 'D'}
                                    </div>
                                    <span className="text-main" style={{ fontWeight: 500 }}>Dr. {user.name}</span>
                                </div>
                                <button onClick={handleLogout} className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                                    <LogOut size={16} /> Logout
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* Preview Banner */}
                {isPreview && (
                    <div style={{ background: 'linear-gradient(135deg, #1d4ed8, #7c3aed)', color: 'white', padding: '0.85rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                        <div>
                            <span style={{ fontWeight: 700 }}>👁️ Guest Preview Mode. </span>
                            <span style={{ opacity: 0.85, fontSize: '0.9rem' }}>Sign in as a doctor to issue prescriptions and message patients.</span>
                        </div>
                        <button onClick={() => navigate('/login?role=doctor')} style={{ background: 'white', color: '#1d4ed8', border: 'none', padding: '0.6rem 1.5rem', borderRadius: '0.5rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                            Sign In →
                        </button>
                    </div>
                )}

                {isLoading ? (
                    <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', flexDirection: 'column', gap: '1rem' }}>
                        <div className="spinner" style={{ width: '40px', height: '40px', border: '4px solid var(--border)', borderTop: '4px solid var(--primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
                        <div style={{ color: 'var(--text-muted)' }}>Loading doctor dashboard...</div>
                    </div>
                ) : (
                    <div className="container fade-in" style={{ marginTop: '2rem', flex: 1 }}>
                        <div className="grid-cols-2" style={{ gridTemplateColumns: '1.5fr 1fr', gap: '2rem' }}>

                            {/* Left Column: Tabs + Data List */}
                            <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                                <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', gap: '2rem' }}>
                                    <div onClick={() => setActiveTab('patients')} style={{ cursor: 'pointer', fontWeight: 600, color: activeTab === 'patients' ? 'var(--primary)' : 'var(--text-muted)', borderBottom: activeTab === 'patients' ? '2px solid var(--primary)' : 'none', paddingBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <div><Users size={18} style={{ display: 'inline', marginRight: '0.5rem', verticalAlign: 'text-bottom' }} /> Patients</div>
                                        {unreadCount > 0 && <span style={{ background: 'var(--danger)', color: 'white', borderRadius: '10px', padding: '2px 6px', fontSize: '0.7rem' }}>{unreadCount}</span>}
                                    </div>
                                    <div onClick={() => setActiveTab('appointments')} style={{ cursor: 'pointer', fontWeight: 600, color: activeTab === 'appointments' ? 'var(--primary)' : 'var(--text-muted)', borderBottom: activeTab === 'appointments' ? '2px solid var(--primary)' : 'none', paddingBottom: '0.25rem' }}>
                                        <Calendar size={18} style={{ display: 'inline', marginRight: '0.5rem', verticalAlign: 'text-bottom' }} /> Appointments
                                    </div>
                                </div>

                                {activeTab === 'patients' ? (
                                    <>
                                        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <h3 className="card-title">Patient Directory</h3>
                                            <div style={{ background: 'var(--bg-main)', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                <Search size={16} className="text-muted" />
                                                <input type="text" placeholder="Search patients..." style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '0.9rem', width: '150px' }} />
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', overflowY: 'auto', flex: 1, paddingRight: '0.5rem' }}>
                                            {patients.length === 0 ? (
                                                <div className="text-center text-muted" style={{ padding: '3rem 0' }}>
                                                    <Users size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
                                                    <p>No patients assigned yet.</p>
                                                </div>
                                            ) : (
                                                patients.map(p => (
                                                    <div key={p.id}
                                                        style={{
                                                            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                                            padding: '1.25rem', background: selectedPatient?.id === p.id ? 'var(--primary-light)' : 'var(--bg-main)',
                                                            borderRadius: 'var(--radius-sm)',
                                                            border: selectedPatient?.id === p.id ? '1px solid var(--primary)' : '1px solid var(--border)',
                                                            cursor: 'pointer',
                                                            transition: 'all 0.2s ease',
                                                            boxShadow: selectedPatient?.id === p.id ? '0 4px 12px rgba(59, 130, 246, 0.1)' : 'none'
                                                        }}
                                                        onClick={() => setSelectedPatient(p)}
                                                        onMouseEnter={(e) => { if (selectedPatient?.id !== p.id) e.currentTarget.style.borderColor = 'var(--primary)'; }}
                                                        onMouseLeave={(e) => { if (selectedPatient?.id !== p.id) e.currentTarget.style.borderColor = 'var(--border)'; }}
                                                    >
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                                            <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'white', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                                                                <User size={20} />
                                                            </div>
                                                            <div>
                                                                <div style={{ fontWeight: 600, fontSize: '1.05rem', color: selectedPatient?.id === p.id ? 'var(--primary)' : 'var(--text-main)' }}>{p.name}</div>
                                                                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>ID: #{p.id.toString().padStart(4, '0')} • Age: {p.age || 'N/A'} • {p.gender || 'N/A'}</div>
                                                            </div>
                                                        </div>
                                                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                            <div style={{ textAlign: 'right', background: 'white', padding: '0.5rem 0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
                                                                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: p.last_risk > 0.5 ? 'var(--danger)' : 'var(--success)' }}>
                                                                    {p.last_prediction || 'No Data'}
                                                                </div>
                                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Risk: {(p.last_risk * 100).toFixed(0)}%</div>
                                                            </div>
                                                            {(() => {
                                                                const recentChat = recentChats.find(c => c.user_id === p.id);
                                                                const unreadChatCount = recentChat?.unread_count > 0 ? recentChat.unread_count : 0;
                                                                return (
                                                                    <button className="btn btn-outline" title="Message patient"
                                                                        style={{ position: 'relative', padding: '0.5rem', color: 'var(--primary)', borderColor: 'var(--primary)', borderRadius: '0.5rem' }}
                                                                        onClick={(e) => { e.stopPropagation(); startPatientChat(p); setUnreadCount(prev => Math.max(0, prev - unreadChatCount)); }}>
                                                                        <MessageSquare size={16} />
                                                                        {unreadChatCount > 0 && (
                                                                            <div style={{ position: 'absolute', top: '-5px', right: '-5px', background: 'var(--danger)', color: 'white', width: '16px', height: '16px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 'bold' }}>
                                                                                {unreadChatCount}
                                                                            </div>
                                                                        )}
                                                                    </button>
                                                                );
                                                            })()}
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </>
                                ) : (
                                    <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
                                        <h3 style={{ marginBottom: '1rem', color: 'var(--primary)' }}>Upcoming Appointments</h3>
                                        {appointments.length === 0 ? (
                                            <div className="text-center text-muted" style={{ padding: '3rem 0' }}>
                                                <Calendar size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
                                                <p>No upcoming appointments.</p>
                                            </div>
                                        ) : (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                                {appointments.map(apt => {
                                                    const p = patients.find(pat => pat.id === apt.patient_id) || { name: apt.patient_name, id: apt.patient_id };
                                                    return (
                                                        <div key={apt.id} style={{ padding: '1.25rem', background: 'var(--bg-main)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                            <div>
                                                                <div style={{ fontWeight: 600, fontSize: '1.05rem', color: 'var(--primary)' }}>{apt.patient_name}</div>
                                                                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{apt.date} at {apt.time}</div>
                                                            </div>
                                                            <button className="btn btn-outline" onClick={() => { setActiveTab('patients'); setSelectedPatient(p); }} style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>View Record</button>
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Prescription Panel */}
                            <div className="card" style={{ height: 'fit-content', position: 'sticky', top: '6rem' }}>
                                <div className="card-header" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '1rem', margin: '-2rem -2rem 2rem -2rem', padding: '1.5rem 2rem' }}>
                                    <h3 className="card-title" style={{ fontSize: '1.1rem' }}>
                                        <FilePlus size={20} style={{ color: 'var(--primary)' }} />
                                        Issue Medical Prescription
                                    </h3>
                                </div>

                                {selectedPatient ? (
                                    <form onSubmit={handlePrescribe} className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

                                        <div style={{ background: 'var(--primary-light)', color: 'var(--primary)', padding: '1rem', borderRadius: 'var(--radius-sm)', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                                            <ShieldCheck size={18} />
                                            <span>Prescribing for: <strong>{selectedPatient.name}</strong></span>
                                        </div>

                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            <label className="form-label">Medication Name</label>
                                            <input className="form-input" value={medName} onChange={e => setMedName(e.target.value)} required placeholder="e.g. Pembrolizumab, Tamoxifen..." />
                                        </div>

                                        {/* AI Plan Generator Action */}
                                        <div style={{ background: 'var(--bg-main)', padding: '1rem', borderRadius: '0.5rem', border: '1px dashed var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                                            <div>
                                                <div style={{ fontWeight: 600, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                    <Brain size={18} color="var(--primary)" /> Gemini Copilot
                                                </div>
                                                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Draft a treatment plan based on {selectedPatient.name}'s records.</div>
                                            </div>
                                            <button type="button" onClick={handleGenerateAIPlan} className="btn" style={{ background: 'var(--primary-light)', color: 'var(--primary)', borderColor: 'var(--primary)', padding: '0.5rem 1rem', fontSize: '0.85rem' }} disabled={isGeneratingPlan}>
                                                {isGeneratingPlan ? 'Generating...' : 'Auto-Draft'}
                                            </button>
                                        </div>
                                        {aiPlan && (
                                            <div style={{ background: 'var(--bg-main)', padding: '1rem', borderRadius: '0.5rem', fontSize: '0.9rem', color: 'var(--text-main)', borderLeft: '3px solid var(--primary)', whiteSpace: 'pre-wrap' }}>
                                                <div style={{ fontWeight: 600, marginBottom: '0.5rem', color: 'var(--primary)' }}>AI Suggested Treatment Plan:</div>
                                                {aiPlan}
                                            </div>
                                        )}

                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            <label className="form-label">Dosage & Frequency</label>
                                            <input className="form-input" value={dosage} onChange={e => setDosage(e.target.value)} required placeholder="e.g. 200 mg every 3 weeks" />
                                        </div>

                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            <label className="form-label">Clinical Notes / Instructions</label>
                                            <textarea className="form-input" value={notes} onChange={e => setNotes(e.target.value)} required rows={4} placeholder="Take with food. Monitor for immune-related adverse events..." style={{ resize: 'vertical' }} />
                                        </div>

                                        <div style={{ marginTop: '0.5rem' }}>
                                            <button type="submit" className="btn btn-primary btn-block" style={{ padding: '1rem', fontSize: '1rem' }}>
                                                Issue Official Prescription
                                            </button>
                                            <p className="text-center text-muted" style={{ fontSize: '0.8rem', marginTop: '1rem', margin: '1rem 0 0 0' }}>
                                                This action creates a secure digital record for the patient.
                                            </p>
                                        </div>
                                    </form>
                                ) : (
                                    <div className="text-muted" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                                        <div style={{ background: 'var(--bg-main)', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
                                            <User size={24} />
                                        </div>
                                        <p style={{ fontSize: '1.05rem', color: 'var(--text-main)', marginBottom: '0.5rem' }}>No Patient Selected</p>
                                        <p style={{ fontSize: '0.9rem' }}>Select a patient from the directory to review their case and issue a prescription.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Direct Message Popup */}
            {isMessaging && chatWith && (
                <div style={{ position: 'fixed', bottom: '2rem', right: '2rem', width: '340px', height: '480px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '1rem', boxShadow: '0 8px 32px rgba(0,0,0,0.15)', zIndex: 101, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    <div style={{ background: 'var(--primary)', color: 'white', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <div style={{ fontWeight: 600 }}>{chatWith.name}</div>
                            <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>Patient</div>
                        </div>
                        <button onClick={() => setIsMessaging(false)} style={{ color: 'white', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.4rem', lineHeight: 1 }}>×</button>
                    </div>
                    <div style={{ flex: 1, padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {messages.length === 0 && (
                            <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem', margin: 'auto' }}>Start a conversation with {chatWith.name}.</div>
                        )}
                        {messages.map((m, i) => {
                            const docUser = JSON.parse(sessionStorage.getItem('user') || '{}');
                            const isMine = m.sender_id === docUser.id;
                            return (
                                <div key={i} style={{ alignSelf: isMine ? 'flex-end' : 'flex-start', background: isMine ? 'var(--primary)' : 'var(--bg-main)', color: isMine ? 'white' : 'var(--text-main)', padding: '0.75rem 1rem', borderRadius: '1rem', maxWidth: '80%', fontSize: '0.9rem', border: !isMine ? '1px solid var(--border)' : 'none' }}>
                                    {m.content}
                                </div>
                            );
                        })}
                    </div>
                    <div style={{ padding: '1rem', borderTop: '1px solid var(--border)', display: 'flex', gap: '0.5rem' }}>
                        <input value={newMessage} onChange={e => setNewMessage(e.target.value)} onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
                            placeholder="Type a message..."
                            style={{ flex: 1, padding: '0.6rem 1rem', borderRadius: '2rem', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-main)', fontSize: '0.9rem' }} />
                        <button onClick={handleSendMessage} className="btn btn-primary" style={{ padding: '0.6rem 1rem', borderRadius: '2rem' }}>Send</button>
                    </div>
                </div>
            )}
        </>
    );
};

export default DoctorDashboard;
