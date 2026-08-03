import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    Upload, FileText, Activity, LogOut, CheckCircle, MessageSquare, Moon, Sun, HelpCircle, Download, ShieldCheck, Calendar, CreditCard, Stethoscope, User
} from 'lucide-react';

const API_URL = 'http://localhost:8000';

// --- Chatbot Widget ---
const ChatWidget = () => {
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');

    const handleSend = async () => {
        if (!input.trim()) return;
        const newMsgs = [...messages, { sender: 'user', content: input }];
        setMessages(newMsgs);
        const msgToSend = input;
        setInput('');
        try {
            const token = localStorage.getItem('token');
            const res = await axios.post(`${API_URL}/chat`,
                new URLSearchParams({ message: msgToSend }),
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setMessages([...newMsgs, { sender: 'bot', content: res.data.response }]);
        } catch (e) { console.error(e); }
    };

    return (
        <div style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 100 }}>
            {open && (
                <div className="card" style={{ width: '300px', height: '400px', marginBottom: '1rem', display: 'flex', flexDirection: 'column', padding: '0' }}>
                    <div style={{ padding: '1rem', background: 'var(--primary)', color: 'white', borderTopLeftRadius: 'var(--radius)', borderTopRightRadius: 'var(--radius)' }}>
                        <h4 style={{ margin: 0 }}>Health Assistant</h4>
                    </div>
                    <div style={{ flex: 1, padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {messages.map((m, i) => (
                            <div key={i} style={{
                                alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                                background: m.sender === 'user' ? '#e0f2fe' : '#f1f5f9',
                                color: '#1e293b',
                                padding: '0.5rem', borderRadius: '0.5rem', fontSize: '0.9rem', maxWidth: '80%'
                            }}>
                                {m.content}
                            </div>
                        ))}
                    </div>
                    <div style={{ padding: '1rem', borderTop: '1px solid var(--border)', display: 'flex', gap: '0.5rem' }}>
                        <input type="text" className="form-input" value={input}
                            onChange={e => setInput(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleSend()}
                            placeholder="Ask about your health..."
                            style={{ flex: 1 }}
                        />
                        <button className="btn btn-primary" onClick={handleSend} style={{ padding: '0.5rem 0.75rem' }}>➤</button>
                    </div>
                </div>
            )}
            <button className="btn btn-primary" onClick={() => setOpen(!open)}
                style={{ width: '56px', height: '56px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(59,130,246,0.4)' }}>
                <MessageSquare size={24} />
            </button>
        </div>
    );
};

// --- TourGuide Component ---
const steps = [
    { title: 'Welcome to Your Portal', content: 'This is your personal health management dashboard. Let us walk you through the key features.' },
    { title: 'Run a Scan', content: 'Upload a medical image and select the cancer type. Our AI will analyze it and provide detailed results.' },
    { title: 'View Your Reports', content: 'All your past scan results are saved in the Reports tab for easy review.' },
    { title: 'Prescriptions', content: 'Doctors can issue digital prescriptions which appear in the Prescriptions tab. You can download them as PDF.' },
    { title: 'Messaging', content: 'Use the Messaging tab to chat directly with your booked doctor in real-time.' },
];

const TourGuide = ({ active, onClose }) => {
    const [step, setStep] = useState(0);
    if (!active) return null;
    return (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="card" style={{ maxWidth: '400px', width: '90%', textAlign: 'center' }}>
                <h3 style={{ marginBottom: '1rem', color: 'var(--primary)' }}>{steps[step].title}</h3>
                <p style={{ marginBottom: '2rem', color: 'var(--text-muted)' }}>{steps[step].content}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <button className="btn btn-outline" onClick={onClose}>Skip</button>
                    <button className="btn btn-primary" onClick={() => {
                        if (step < steps.length - 1) setStep(step + 1);
                        else onClose();
                    }}>
                        {step < steps.length - 1 ? 'Next' : 'Finish'}
                    </button>
                </div>
                <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                    {steps.map((_, i) => (
                        <div key={i} style={{ width: '8px', height: '8px', borderRadius: '50%', background: i === step ? 'var(--primary)' : 'var(--border)' }}></div>
                    ))}
                </div>
            </div>
        </div>
    );
};

// --- Main Dashboard ---
const PatientDashboard = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const isPreview = searchParams.get('preview') === 'true';

    // If in preview mode, use a demo user to keep things clean
    const user = isPreview
        ? { name: 'Guest User', role: 'patient', id: 0 }
        : JSON.parse(sessionStorage.getItem('user') || '{}');

    // Preview guard: intercepts any action and redirects to login
    const guard = (fn) => {
        if (isPreview) {
            navigate('/login?role=patient');
            return;
        }
        fn();
    };

    // Sample data shown in preview
    const sampleHistory = [
        { id: 1, created_at: new Date().toISOString(), prediction: 'Benign', risk_score: 0.12, explanation: ['Low risk markers detected'], recommendations: ['Annual check-up recommended'] },
        { id: 2, created_at: new Date(Date.now() - 86400000 * 10).toISOString(), prediction: 'Malignant', risk_score: 0.76, explanation: ['Elevated tissue density', 'Irregular margins'], recommendations: ['Consult oncologist immediately'] },
    ];
    const sampleDoctors = [
        { id: 1, name: 'Dr. Priya Sharma', specialty: 'Oncology', fee: 800 },
        { id: 2, name: 'Dr. Arjun Mehta', specialty: 'Radiology', fee: 600 },
    ];
    const sampleLifestyle = [
        'Maintain a balanced diet rich in fruits and vegetables',
        'Exercise for at least 30 minutes daily',
        'Avoid tobacco and limit alcohol consumption',
        'Schedule regular screenings as per doctor advice',
    ];


    // Tabs & Theme
    const [activeTab, setActiveTab] = useState('reports');
    const [theme, setTheme] = useState('light');
    const [showTour, setShowTour] = useState(false);

    useEffect(() => {
        if (theme === 'dark') document.body.classList.add('dark-mode');
        else document.body.classList.remove('dark-mode');
    }, [theme]);
    const toggleTheme = () => setTheme(theme === 'light' ? 'dark' : 'light');

    // Data States
    const [history, setHistory] = useState([]);
    const [prescriptions, setPrescriptions] = useState([]);
    const [lifestyle, setLifestyle] = useState([]);
    const [doctorsList, setDoctorsList] = useState([]);
    const [appointments, setAppointments] = useState([]);
    const [recentChats, setRecentChats] = useState([]);
    const [selectedReport, setSelectedReport] = useState(null);

    // Upload & Scan
    const [file, setFile] = useState(null);
    const [cancerType, setCancerType] = useState('Breast Cancer');
    const [clinicalText, setClinicalText] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);

    // AI Explanation
    const [isExplaining, setIsExplaining] = useState(false);
    const [explanationText, setExplanationText] = useState('');

    // Booking
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [showPayment, setShowPayment] = useState(false);
    const [paymentProcessing, setPaymentProcessing] = useState(false);

    // Messaging
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [chatWith, setChatWith] = useState(null);
    const [isMessaging, setIsMessaging] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isDashboardLoading, setDashboardLoading] = useState(!isPreview);

    // Fetch initial data (skip in preview mode — use sample data)
    useEffect(() => {
        if (isPreview) {
            setHistory(sampleHistory);
            setDoctorsList(sampleDoctors);
            setLifestyle(sampleLifestyle);
            return;
        }
        const fetchData = async () => {
            try {
                const token = sessionStorage.getItem('token');
                if (!token) { navigate('/login'); return; }
                const headers = { Authorization: `Bearer ${token}` };
                const [histRes, rxRes, lifeRes, docRes, aptRes, chatsRes, unreadRes] = await Promise.all([
                    axios.get(`${API_URL}/history`, { headers }),
                    axios.get(`${API_URL}/prescriptions`, { headers }),
                    axios.get(`${API_URL}/lifestyle_tips`, { headers }),
                    axios.get(`${API_URL}/doctors`, { headers }),
                    axios.get(`${API_URL}/appointments`, { headers }),
                    axios.get(`${API_URL}/messages/recent/chats`, { headers }),
                    axios.get(`${API_URL}/messages/unread`, { headers }),
                ]);
                setHistory(histRes.data);
                setPrescriptions(rxRes.data);
                setLifestyle(lifeRes.data);
                setDoctorsList(docRes.data);
                setAppointments(aptRes.data);
                setRecentChats(chatsRes.data);
                setUnreadCount(unreadRes.data.unread_count);
            } catch (err) {
                console.error(err);
                if (err.response?.status === 401) navigate('/login');
            } finally {
                setDashboardLoading(false);
            }
        };
        fetchData();
    }, [navigate, isPreview]);

    // Auto AI Explain
    const handleAutoExplain = async (diagResult) => {
        setIsExplaining(true);
        setExplanationText('');
        try {
            const token = sessionStorage.getItem('token');
            const data = new FormData();
            const context = diagResult.explanation ? diagResult.explanation.join(', ') : '';
            data.append('message', `Explain these cancer screening results in simple, clear language for a patient: Diagnosis: ${diagResult.prediction}, Risk Score: ${(diagResult.risk_score * 100).toFixed(1)}%. Context: ${context}. Keep it under 100 words.`);
            const res = await axios.post(`${API_URL}/chat`, data, { headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` } });
            setExplanationText(res.data.response);
        } catch (e) {
            setExplanationText('AI explanation could not be loaded. Please try again.');
        } finally {
            setIsExplaining(false);
        }
    };

    // Run Analysis
    const handleAnalysis = async () => {
        if (!file) return alert('Please upload a file');
        setLoading(true);
        setResult(null);
        setExplanationText('');
        try {
            const token = sessionStorage.getItem('token');
            const formData = new FormData();
            formData.append('image', file);
            formData.append('clinical_text', clinicalText || 'No notes provided.');
            formData.append('cancer_type', cancerType);
            formData.append('hr', 75);
            formData.append('bp_sys', 120);
            formData.append('bp_dia', 80);
            const res = await axios.post(`${API_URL}/predict`, formData, {
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
            });
            setResult(res.data);
            handleAutoExplain(res.data);
            const [histRes, lifeRes] = await Promise.all([
                axios.get(`${API_URL}/history`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${API_URL}/lifestyle_tips`, { headers: { Authorization: `Bearer ${token}` } }),
            ]);
            setHistory(histRes.data);
            setLifestyle(lifeRes.data);
        } catch (e) {
            console.error(e);
            alert('Analysis failed.');
        } finally {
            setLoading(false);
        }
    };

    // Booking
    const handleBookAppointment = (doctor) => { setSelectedDoctor(doctor); setShowPayment(true); };
    const handleConfirmPayment = async (e) => {
        e.preventDefault();
        setPaymentProcessing(true);
        try {
            const token = sessionStorage.getItem('token');
            const data = new FormData();
            data.append('doctor_id', selectedDoctor.id);
            data.append('date', new Date().toLocaleDateString());
            data.append('time', '10:00 AM');
            await axios.post(`${API_URL}/appointments/book`, data, { headers: { Authorization: `Bearer ${token}` } });
            const aptRes = await axios.get(`${API_URL}/appointments`, { headers: { Authorization: `Bearer ${token}` } });
            setAppointments(aptRes.data);
            alert('Payment Successful! Appointment Booked.');
            setShowPayment(false);
            setSelectedDoctor(null);
        } catch (err) {
            alert('Booking failed');
        } finally {
            setPaymentProcessing(false);
        }
    };

    // Messaging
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

    // Global notifications poll (unread count & recent chats)
    useEffect(() => {
        let interval;
        if (!isPreview) {
            interval = setInterval(async () => {
                try {
                    const token = sessionStorage.getItem('token');
                    if (token) {
                        const unreadRes = await axios.get(`${API_URL}/messages/unread`, { headers: { Authorization: `Bearer ${token}` } });
                        setUnreadCount(unreadRes.data.unread_count);
                        if (activeTab === 'messages') {
                            const chatsRes = await axios.get(`${API_URL}/messages/recent/chats`, { headers: { Authorization: `Bearer ${token}` } });
                            setRecentChats(chatsRes.data);
                        }
                    }
                } catch (e) { }
            }, 5000);
        }
        return () => clearInterval(interval);
    }, [isPreview, activeTab]);

    const startChat = async (doctor) => {
        setChatWith(doctor);
        setIsMessaging(true);
        try {
            const token = sessionStorage.getItem('token');
            const res = await axios.get(`${API_URL}/messages/${doctor.id}`, { headers: { Authorization: `Bearer ${token}` } });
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

    // Download Prescription
    const handleDownloadPrescription = async (prescriptionId) => {
        try {
            const token = sessionStorage.getItem('token');
            const res = await axios.get(`${API_URL}/prescriptions/${prescriptionId}/download`, {
                headers: { Authorization: `Bearer ${token}` },
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `prescription_${prescriptionId}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (e) {
            console.error('Download failed', e);
            alert('Failed to download prescription PDF.');
        }
    };

    const handleLogout = () => { sessionStorage.clear(); navigate('/'); };

    return (
        <>
            <div className="gradient-bg"></div>
            <div style={{ minHeight: '100vh', paddingBottom: '4rem', display: 'flex', flexDirection: 'column' }}>
                {/* Navbar */}
                <div style={{ background: 'var(--bg-card)', backdropFilter: 'blur(12px)', borderBottom: '1px solid var(--border)', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ background: 'var(--primary-light)', padding: '0.5rem', borderRadius: '0.5rem' }}>
                            <ShieldCheck color="var(--primary)" size={20} />
                        </div>
                        <h2 style={{ color: 'var(--text-main)', margin: 0, fontSize: '1.25rem' }}>Patient Portal</h2>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                        <button onClick={() => setShowTour(true)} className="btn btn-outline" style={{ padding: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-main)', border: 'none' }}>
                            <HelpCircle size={18} /> Help
                        </button>
                        <button onClick={toggleTheme} className="btn btn-outline" style={{ padding: '0.5rem', color: 'var(--text-main)', border: 'none' }}>
                            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
                        </button>
                        <div style={{ width: '1px', height: '24px', background: 'var(--border)', margin: '0 0.5rem' }}></div>
                        {isPreview ? (
                            <button onClick={() => navigate('/login?role=patient')} className="btn btn-primary" style={{ padding: '0.5rem 1.25rem', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                Sign In
                            </button>
                        ) : (
                            <>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.9rem' }}>
                                        {user.name ? user.name.charAt(0).toUpperCase() : 'P'}
                                    </div>
                                    <span style={{ fontWeight: 500, color: 'var(--text-main)', fontSize: '0.9rem' }}>{user.name || 'Patient'}</span>
                                </div>
                                <button onClick={handleLogout} className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                    <LogOut size={16} /> Logout
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* Preview Mode Banner */}
                {isPreview && (
                    <div style={{ background: 'linear-gradient(135deg, #1d4ed8, #7c3aed)', color: 'white', padding: '0.85rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <span style={{ fontSize: '1.2rem' }}>👁️</span>
                            <div>
                                <span style={{ fontWeight: 700 }}>You're viewing in Guest Preview Mode. </span>
                                <span style={{ opacity: 0.85, fontSize: '0.9rem' }}>Sign in to run scans, book doctors, and send messages.</span>
                            </div>
                        </div>
                        <button onClick={() => navigate('/login?role=patient')} style={{ background: 'white', color: '#1d4ed8', border: 'none', padding: '0.6rem 1.5rem', borderRadius: '0.5rem', fontWeight: 700, cursor: 'pointer', fontSize: '0.95rem', whiteSpace: 'nowrap' }}>
                            Sign In →
                        </button>
                    </div>
                )}

                {isDashboardLoading ? (
                    <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', flexDirection: 'column', gap: '1rem' }}>
                        <div className="spinner" style={{ width: '40px', height: '40px', border: '4px solid var(--border)', borderTop: '4px solid var(--primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
                        <div style={{ color: 'var(--text-muted)' }}>Loading patient dashboard...</div>
                    </div>
                ) : (
                    <div className="container fade-in" style={{ marginTop: '2rem', flex: 1 }}>

                        {/* Upload Section */}
                        <div className="card" style={{ marginBottom: '2rem' }}>
                            <div className="card-header">
                                <h3 className="card-title"><Upload size={20} style={{ color: 'var(--primary)' }} /> Run New Analysis</h3>
                            </div>
                            <div style={{ border: '2px dashed var(--border)', borderRadius: 'var(--radius)', padding: '2rem', textAlign: 'center', cursor: 'pointer', background: 'var(--bg-main)' }}
                                onClick={() => document.getElementById('upload-input').click()}>
                                <input id="upload-input" type="file" hidden onChange={e => setFile(e.target.files[0])} />
                                {file ? (
                                    <div style={{ color: 'var(--primary)' }}>
                                        <CheckCircle size={32} style={{ marginBottom: '0.5rem' }} />
                                        <div>{file.name}</div>
                                    </div>
                                ) : (
                                    <div style={{ color: 'var(--text-muted)' }}>
                                        <Upload size={32} style={{ marginBottom: '0.5rem' }} />
                                        <div>Click to upload or drag and drop</div>
                                        <div style={{ fontSize: '0.8rem' }}>PDF, PNG, JPG up to 20MB</div>
                                    </div>
                                )}
                            </div>
                            {file && (
                                <div style={{ marginTop: '1rem' }}>
                                    <div style={{ marginBottom: '1rem' }}>
                                        <label style={{ fontWeight: 600, marginBottom: '0.5rem', display: 'block' }}>Cancer Detection Model</label>
                                        <select className="form-input" value={cancerType} onChange={e => setCancerType(e.target.value)}
                                            style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-main)' }}>
                                            <option value="Breast Cancer">Breast Cancer Specialist</option>
                                            <option value="Skin Cancer">Skin Cancer Specialist</option>
                                            <option value="Lung Cancer">Lung Cancer Specialist</option>
                                        </select>
                                    </div>
                                    <textarea className="form-input" placeholder="Add clinical notes..." rows={2}
                                        value={clinicalText} onChange={e => setClinicalText(e.target.value)}></textarea>
                                    <button className="btn btn-primary btn-block" style={{ marginTop: '1rem' }} onClick={handleAnalysis} disabled={loading}>
                                        {loading ? 'Analyzing...' : 'Analyze Report'}
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Analysis Result */}
                        {result && (
                            <div className="card mt-4 fade-in" style={{ marginBottom: '2rem', borderLeft: `6px solid ${result.risk_score > 0.5 ? 'var(--danger)' : 'var(--success)'}` }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                                    <h3>Analysis Results</h3>
                                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Model: <strong>{result.specialist_model || 'General'}</strong></span>
                                </div>
                                <div className="grid-cols-2" style={{ gap: '1.5rem', marginBottom: '1.5rem' }}>
                                    <div>
                                        <div style={{ fontSize: '2rem', fontWeight: 700, color: result.risk_score > 0.5 ? 'var(--danger)' : 'var(--success)' }}>
                                            {result.prediction}
                                        </div>
                                        <div className="text-muted" style={{ fontWeight: 600 }}>
                                            Confidence: {((result.image_confidence || result.risk_score) * 100).toFixed(1)}%
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-muted" style={{ fontSize: '0.85rem' }}>Key Factors</label>
                                        <ul style={{ paddingLeft: '1.2rem', color: 'var(--text-muted)', margin: '0.5rem 0' }}>
                                            {result.explanation && result.explanation.map((exp, i) => <li key={i}>{exp}</li>)}
                                        </ul>
                                    </div>
                                </div>

                                {/* AI Clinical Explanation - Auto loads */}
                                <div style={{ background: 'var(--primary-light)', padding: '1.5rem', borderRadius: 'var(--radius)', borderLeft: '4px solid var(--primary)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                                        <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <Activity size={18} /> AI Clinical Explanation
                                        </h4>
                                        <button onClick={() => handleAutoExplain(result)} className="btn btn-outline"
                                            style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', color: 'var(--primary)', borderColor: 'var(--primary)' }}
                                            disabled={isExplaining}>
                                            {isExplaining ? 'Thinking...' : 'Refresh'}
                                        </button>
                                    </div>
                                    {isExplaining ? (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                                            <div style={{ width: '16px', height: '16px', border: '2px solid var(--primary)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }}></div>
                                            Loading Explanation using AI...
                                        </div>
                                    ) : (
                                        <div style={{ fontSize: '0.95rem', lineHeight: '1.7', color: 'var(--text-main)' }}>
                                            {explanationText || 'Your AI explanation will appear here automatically...'}
                                        </div>
                                    )}
                                </div>

                                {result.recommendations && result.recommendations.length > 0 && (
                                    <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                                        <h4>Personalized Recommendations</h4>
                                        <div style={{ display: 'grid', gap: '0.5rem' }}>
                                            {result.recommendations.map((rec, i) => (
                                                <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', background: 'var(--bg-card)', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
                                                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary)', flexShrink: 0 }}></div>
                                                    <span>{rec}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Tabs Section */}
                        <div className="card">
                            <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '1rem', display: 'flex', gap: '2rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
                                {[
                                    { key: 'reports', label: 'Your Reports' },
                                    { key: 'prescriptions', label: 'My Prescriptions' },
                                    { key: 'lifestyle', label: 'Lifestyle & Tips' },
                                    { key: 'doctors', label: 'Find a Doctor & Book' },
                                    { key: 'messages', label: 'Messaging', badge: unreadCount > 0 ? unreadCount : null },
                                ].map(tab => (
                                    <div key={tab.key} style={{ cursor: 'pointer', fontWeight: 600, color: activeTab === tab.key ? 'var(--primary)' : 'var(--text-muted)', borderBottom: activeTab === tab.key ? '2px solid var(--primary)' : 'none', paddingBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                                        onClick={() => setActiveTab(tab.key)}>
                                        {tab.label}
                                        {tab.badge && (
                                            <div style={{ background: 'var(--danger)', color: 'white', fontSize: '0.7rem', fontWeight: 'bold', padding: '0.1rem 0.4rem', borderRadius: '10px' }}>
                                                {tab.badge}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {/* Reports Tab */}
                            {activeTab === 'reports' && (
                                <div>
                                    {history.length === 0 ? (
                                        <div className="text-center text-muted" style={{ padding: '2rem' }}>No reports uploaded yet. Upload your first report above.</div>
                                    ) : (
                                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                            <thead>
                                                <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border)' }}>
                                                    <th style={{ padding: '1rem' }}>Date</th>
                                                    <th style={{ padding: '1rem' }}>Diagnosis</th>
                                                    <th style={{ padding: '1rem' }}>Risk Score</th>
                                                    <th style={{ padding: '1rem' }}>Details</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {history.map(report => (
                                                    <tr key={report.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                                        <td style={{ padding: '1rem' }}>{new Date(report.created_at).toLocaleDateString()}</td>
                                                        <td style={{ padding: '1rem' }}>{report.prediction}</td>
                                                        <td style={{ padding: '1rem' }}>
                                                            <span style={{ padding: '0.25rem 0.75rem', borderRadius: '1rem', background: report.risk_score > 0.5 ? '#fee2e2' : '#dcfce7', color: report.risk_score > 0.5 ? '#991b1b' : '#166534', fontSize: '0.85rem', fontWeight: 600 }}>
                                                                {(report.risk_score * 100).toFixed(0)}%
                                                            </span>
                                                        </td>
                                                        <td style={{ padding: '1rem', color: 'var(--primary)', cursor: 'pointer', fontWeight: 500 }} onClick={() => setSelectedReport(report)}>
                                                            View
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    )}
                                </div>
                            )}

                            {/* Prescriptions Tab */}
                            {activeTab === 'prescriptions' && (
                                <div style={{ display: 'grid', gap: '1rem' }}>
                                    {prescriptions.length === 0 ? (
                                        <div className="text-center text-muted">No prescriptions yet.</div>
                                    ) : prescriptions.map(rx => (
                                        <div key={rx.id} style={{ border: '1px solid var(--border)', padding: '1.5rem', borderRadius: '0.5rem' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', alignItems: 'center' }}>
                                                <h4 style={{ margin: 0 }}>Issued: {new Date(rx.date_issued).toLocaleDateString()}</h4>
                                                <button className="btn btn-outline"
                                                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--primary)', borderColor: 'var(--primary)' }}
                                                    onClick={() => handleDownloadPrescription(rx.id)}>
                                                    <Download size={14} /> Download PDF
                                                </button>
                                            </div>
                                            {rx.medications.map((med, i) => (
                                                <div key={i} style={{ display: 'flex', gap: '1rem', marginBottom: '0.5rem' }}>
                                                    <div style={{ fontWeight: 600 }}>{med.name}</div>
                                                    <div className="text-muted">{med.dosage}</div>
                                                </div>
                                            ))}
                                            <div style={{ marginTop: '1rem', fontSize: '0.9rem', fontStyle: 'italic', color: 'var(--text-muted)' }}>Note: {rx.notes}</div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Lifestyle Tab */}
                            {activeTab === 'lifestyle' && (
                                <div style={{ display: 'grid', gap: '1rem' }}>
                                    {lifestyle.length === 0 ? (
                                        <div className="text-center text-muted">Run a scan first to get personalized lifestyle tips.</div>
                                    ) : lifestyle.map((tip, i) => {
                                        const title = typeof tip === 'object' ? tip.title : '';
                                        const content = typeof tip === 'object' ? tip.content : tip;
                                        return (
                                            <div key={i} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', padding: '1rem', background: 'var(--bg-main)', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
                                                <div style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '2px' }}>✦</div>
                                                <div>
                                                    {title && <div style={{ fontWeight: 600 }}>{title}</div>}
                                                    <div style={{ fontSize: '0.9rem', color: title ? 'var(--text-muted)' : 'var(--text-main)' }}>{content}</div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Doctors Tab */}
                            {activeTab === 'doctors' && (
                                <div className="fade-in">
                                    {appointments.length > 0 && (
                                        <div style={{ marginBottom: '2rem' }}>
                                            <h4 style={{ marginBottom: '1rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                <Calendar size={20} /> Your Upcoming Appointments
                                            </h4>
                                            <div className="grid-cols-2">
                                                {appointments.map((apt, i) => {
                                                    const doc = doctorsList.find(d => d.id === apt.doctor_id);
                                                    return (
                                                        <div key={i} style={{ background: 'var(--primary-light)', padding: '1rem', borderRadius: '0.5rem', border: '1px solid var(--primary)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                                            <div style={{ background: 'white', padding: '0.5rem', borderRadius: '50%' }}>
                                                                <Stethoscope size={24} color="var(--primary)" />
                                                            </div>
                                                            <div>
                                                                <div style={{ fontWeight: 600, color: 'var(--primary)' }}>Dr. {doc ? doc.name : apt.doctor_name || 'Doctor'}</div>
                                                                <div className="text-muted" style={{ fontSize: '0.85rem' }}>{doc ? doc.specialty : apt.specialty}</div>
                                                                <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>{apt.date} at {apt.time}</div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                    <h4 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <Activity size={20} /> Available Specialists
                                    </h4>
                                    {doctorsList.length === 0 ? (
                                        <div className="text-center text-muted">No doctors registered yet. Ask your admin to add doctors.</div>
                                    ) : (
                                        <div className="grid-cols-2" style={{ gap: '1.5rem' }}>
                                            {doctorsList.map(doc => (
                                                <div key={doc.id} className="card" style={{ padding: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                                                    <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid var(--border)', flexShrink: 0 }}>
                                                        <Stethoscope color="var(--primary)" />
                                                    </div>
                                                    <div style={{ flex: 1 }}>
                                                        <h4 style={{ margin: 0, fontSize: '1.05rem' }}>Dr. {doc.name}</h4>
                                                        <p className="text-muted" style={{ margin: '0.25rem 0 0.5rem 0', fontSize: '0.85rem' }}>{doc.specialty || 'General Practitioner'}</p>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                            <span style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '0.9rem' }}>₹{doc.fee || 'N/A'}</span>
                                                            <span style={{ fontSize: '0.85rem', color: 'var(--success)' }}>● Available</span>
                                                        </div>
                                                    </div>
                                                    <button className="btn btn-primary" onClick={() => handleBookAppointment(doc)} style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>
                                                        Book
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Messaging Tab */}
                            {activeTab === 'messages' && (
                                <div>
                                    <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                                        <MessageSquare size={20} /> Your Doctor Conversations
                                    </h4>
                                    {doctorsList.length === 0 ? (
                                        <div className="text-center text-muted">Book a doctor first to start a conversation.</div>
                                    ) : (
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
                                            {(() => {
                                                // Combine doctors from appointments and doctors from recent chats
                                                const chatDoctorIds = new Set(recentChats.map(c => c.user_id));
                                                appointments.forEach(a => { if (a.doctor_id) chatDoctorIds.add(a.doctor_id); });

                                                const chatDoctors = Array.from(chatDoctorIds).map(did => doctorsList.find(d => d.id === did)).filter(Boolean);

                                                if (chatDoctors.length === 0) {
                                                    return <div className="text-muted" style={{ gridColumn: '1 / -1' }}>No conversations yet. Book an appointment to chat with a doctor.</div>;
                                                }

                                                return chatDoctors.map(doctor => {
                                                    const recentChat = recentChats.find(c => c.user_id === doctor.id);
                                                    return (
                                                        <div key={doctor.id} className="card" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', overflow: 'hidden' }}>
                                                                <div style={{ position: 'relative', width: '48px', height: '48px', borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                                    <User size={24} style={{ color: 'var(--primary)' }} />
                                                                    {recentChat?.unread_count > 0 && (
                                                                        <div style={{ position: 'absolute', top: '-2px', right: '-2px', background: 'var(--danger)', color: 'white', width: '18px', height: '18px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', border: '2px solid var(--bg-card)', fontWeight: 'bold' }}>
                                                                            {recentChat.unread_count}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                    <div style={{ fontWeight: 600 }}>Dr. {doctor.name}</div>
                                                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{doctor.specialty || 'General Practitioner'}</div>
                                                                    {recentChat && recentChat.last_message && (
                                                                        <div style={{ fontSize: '0.85rem', color: recentChat.unread_count > 0 ? 'var(--text-main)' : 'var(--text-muted)', fontWeight: recentChat.unread_count > 0 ? 600 : 'normal', marginTop: '0.25rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                            <span style={{ opacity: 0.6 }}>Recent:</span> {recentChat.last_message}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <button onClick={() => { startChat(doctor); setUnreadCount(prev => Math.max(0, prev - (recentChat?.unread_count || 0))); }} className="btn btn-primary" style={{ padding: '0.5rem 1rem', flexShrink: 0 }}>
                                                                Chat
                                                            </button>
                                                        </div>
                                                    );
                                                });
                                            })()}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Report Details Modal */}
                {selectedReport && (
                    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                        <div className="card fade-in" style={{ width: '90%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
                                <h3 style={{ margin: 0 }}>Report Details</h3>
                                <button onClick={() => setSelectedReport(null)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>&times;</button>
                            </div>
                            <div style={{ display: 'grid', gap: '1rem' }}>
                                <div className="grid-cols-2">
                                    <div>
                                        <label className="text-muted" style={{ fontSize: '0.85rem' }}>Date</label>
                                        <div style={{ fontWeight: 600 }}>{new Date(selectedReport.created_at).toLocaleDateString()}</div>
                                    </div>
                                    <div>
                                        <label className="text-muted" style={{ fontSize: '0.85rem' }}>Risk Score</label>
                                        <div style={{ fontWeight: 600, color: selectedReport.risk_score > 0.5 ? 'var(--danger)' : 'var(--success)' }}>
                                            {(selectedReport.risk_score * 100).toFixed(1)}% ({selectedReport.prediction})
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-muted" style={{ fontSize: '0.85rem' }}>Clinical Notes</label>
                                    <div style={{ background: 'var(--bg-main)', padding: '0.75rem', borderRadius: '0.5rem', fontSize: '0.9rem' }}>
                                        {selectedReport.clinical_text || 'No notes provided.'}
                                    </div>
                                </div>
                                <div>
                                    <label className="text-muted" style={{ fontSize: '0.85rem' }}>Explanation</label>
                                    <ul style={{ paddingLeft: '1.2rem', margin: '0.5rem 0', fontSize: '0.9rem', color: 'var(--text-main)' }}>
                                        {selectedReport.explanation && selectedReport.explanation.map((exp, i) => <li key={i}>{exp}</li>)}
                                    </ul>
                                </div>
                                {selectedReport.recommendations && selectedReport.recommendations.length > 0 && (
                                    <div>
                                        <label className="text-muted" style={{ fontSize: '0.85rem' }}>Recommendations</label>
                                        <div style={{ display: 'grid', gap: '0.5rem', marginTop: '0.5rem' }}>
                                            {selectedReport.recommendations.map((rec, i) => (
                                                <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: '0.9rem', background: 'var(--bg-main)', padding: '0.5rem', borderRadius: '0.5rem' }}>
                                                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--primary)' }}></div>
                                                    {rec}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)', textAlign: 'right' }}>
                                <button className="btn btn-primary" onClick={() => setSelectedReport(null)}>Close</button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Payment / Booking Modal */}
                {showPayment && selectedDoctor && (
                    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                        <div className="card fade-in" style={{ width: '90%', maxWidth: '400px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <CreditCard color="var(--primary)" />
                                    <h3 style={{ margin: 0 }}>Secure Checkout</h3>
                                </div>
                                <button onClick={() => setShowPayment(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>&times;</button>
                            </div>
                            <div style={{ background: 'var(--bg-main)', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem', border: '1px solid var(--border)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                                    <span>Dr. {selectedDoctor.name}</span>
                                    <span style={{ color: 'var(--primary)' }}>₹{selectedDoctor.fee}</span>
                                </div>
                                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{selectedDoctor.specialty || 'General Practitioner'}</div>
                            </div>
                            <form onSubmit={handleConfirmPayment} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                <input className="form-input" placeholder="Card Number (demo)" required />
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <input className="form-input" placeholder="MM/YY" required />
                                    <input className="form-input" placeholder="CVV" required />
                                </div>
                                <button type="submit" className="btn btn-primary btn-block" style={{ padding: '1rem' }} disabled={paymentProcessing}>
                                    {paymentProcessing ? 'Processing...' : `Pay ₹${selectedDoctor.fee} & Book`}
                                </button>
                            </form>
                        </div>
                    </div>
                )}

                {/* Direct Message Popup */}
                {isMessaging && chatWith && (
                    <div style={{ position: 'fixed', bottom: '2rem', right: '6rem', width: '340px', height: '480px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '1rem', boxShadow: '0 8px 32px rgba(0,0,0,0.15)', zIndex: 101, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                        <div style={{ background: 'var(--primary)', color: 'white', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ fontWeight: 600 }}>Dr. {chatWith.name}</div>
                                <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>{chatWith.specialty}</div>
                            </div>
                            <button onClick={() => setIsMessaging(false)} style={{ color: 'white', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.4rem', lineHeight: 1 }}>×</button>
                        </div>
                        <div style={{ flex: 1, padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            {messages.length === 0 && (
                                <div className="text-center text-muted" style={{ fontSize: '0.9rem', margin: 'auto' }}>
                                    Start the conversation with your doctor.
                                </div>
                            )}
                            {messages.map((m, i) => (
                                <div key={i} style={{ alignSelf: m.sender_id === user.id ? 'flex-end' : 'flex-start', background: m.sender_id === user.id ? 'var(--primary)' : 'var(--bg-main)', color: m.sender_id === user.id ? 'white' : 'var(--text-main)', padding: '0.75rem 1rem', borderRadius: '1rem', maxWidth: '80%', fontSize: '0.9rem', border: m.sender_id !== user.id ? '1px solid var(--border)' : 'none' }}>
                                    {m.content}
                                </div>
                            ))}
                        </div>
                        <div style={{ padding: '1rem', borderTop: '1px solid var(--border)', display: 'flex', gap: '0.5rem' }}>
                            <input value={newMessage} onChange={e => setNewMessage(e.target.value)} onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
                                placeholder="Type a message..."
                                style={{ flex: 1, padding: '0.6rem 1rem', borderRadius: '2rem', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-main)', fontSize: '0.9rem' }} />
                            <button onClick={handleSendMessage} className="btn btn-primary" style={{ padding: '0.6rem 1rem', borderRadius: '2rem' }}>Send</button>
                        </div>
                    </div>
                )}

                <ChatWidget />
                <TourGuide active={showTour} onClose={() => setShowTour(false)} />
            </div >
        </>
    );
};

export default PatientDashboard;
