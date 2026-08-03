import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Users, UserPlus, LogOut, Search, Trash2, Edit } from 'lucide-react';

const API_URL = 'http://localhost:8000';

const AdminDashboard = () => {
    const navigate = useNavigate();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    // Form state
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formData, setFormData] = useState({
        name: '', email: '', password: '', role: 'doctor', specialty: '', fee: ''
    });

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const token = sessionStorage.getItem('token');
            const res = await axios.get(`${API_URL}/admin/users`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setUsers(res.data);
        } catch (err) {
            console.error(err);
            if (err.response?.status === 401 || err.response?.status === 403) navigate('/login');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        sessionStorage.clear();
        navigate('/');
    };

    const handleDelete = async (userId) => {
        if (!window.confirm("Are you sure you want to delete this user?")) return;
        try {
            const token = sessionStorage.getItem('token');
            await axios.delete(`${API_URL}/admin/users/${userId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchUsers();
        } catch (err) {
            alert("Failed to delete user.");
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        try {
            const token = sessionStorage.getItem('token');
            const data = new FormData();
            data.append('name', formData.name);
            data.append('email', formData.email);
            data.append('password', formData.password);
            data.append('role', formData.role);
            if (formData.role === 'doctor') {
                data.append('specialty', formData.specialty || 'General');
                data.append('fee', formData.fee || 150.0);
            }

            await axios.post(`${API_URL}/admin/users`, data, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setIsFormOpen(false);
            setFormData({ name: '', email: '', password: '', role: 'doctor', specialty: '', fee: '' });
            fetchUsers();
        } catch (err) {
            alert(err.response?.data?.detail || "Failed to create user");
        }
    };

    return (
        <>
            <div className="gradient-bg"></div>
            <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
                <div style={{ background: 'var(--bg-card)', backdropFilter: 'blur(12px)', borderBottom: '1px solid var(--border)', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ background: '#fef08a', padding: '0.5rem', borderRadius: '0.5rem' }}>
                            <Users color="#ca8a04" size={20} />
                        </div>
                        <h2 style={{ color: 'var(--text-main)', margin: 0, fontSize: '1.25rem' }}>Admin Control Panel</h2>
                    </div>
                    <button onClick={handleLogout} className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                        <LogOut size={16} /> Logout
                    </button>
                </div>

                {loading ? (
                    <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', flexDirection: 'column', gap: '1rem' }}>
                        <div className="spinner" style={{ width: '40px', height: '40px', border: '4px solid var(--border)', borderTop: '4px solid var(--primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
                        <div style={{ color: 'var(--text-muted)' }}>Loading admin dashboard...</div>
                    </div>
                ) : (
                    <div className="container fade-in" style={{ marginTop: '2rem', flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem', alignItems: 'center' }}>
                            <h2>User Management</h2>
                            <button className="btn btn-primary" onClick={() => setIsFormOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <UserPlus size={18} /> Add New User
                            </button>
                        </div>

                        <div className="card">
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                <thead>
                                    <tr style={{ borderBottom: '2px solid var(--border)' }}>
                                        <th style={{ padding: '1rem' }}>ID</th>
                                        <th style={{ padding: '1rem' }}>Name</th>
                                        <th style={{ padding: '1rem' }}>Email</th>
                                        <th style={{ padding: '1rem' }}>Role</th>
                                        <th style={{ padding: '1rem' }}>Info</th>
                                        <th style={{ padding: '1rem' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map((u) => (
                                        <tr key={u.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                            <td style={{ padding: '1rem' }}>#{u.id}</td>
                                            <td style={{ padding: '1rem', fontWeight: 600 }}>{u.name}</td>
                                            <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{u.email}</td>
                                            <td style={{ padding: '1rem' }}>
                                                <span style={{
                                                    background: u.role === 'admin' ? '#fef08a' : (u.role === 'doctor' ? '#bfdbfe' : '#dcfce7'),
                                                    color: u.role === 'admin' ? '#854d0e' : (u.role === 'doctor' ? '#1e3a8a' : '#14532d'),
                                                    padding: '0.25rem 0.5rem', borderRadius: '0.5rem', fontSize: '0.8rem', fontWeight: 600, textTransform: 'capitalize'
                                                }}>
                                                    {u.role}
                                                </span>
                                            </td>
                                            <td style={{ padding: '1rem', fontSize: '0.9rem' }}>
                                                {u.role === 'doctor' ? `Spec: ${u.specialty || 'N/A'}, Fee: ₹${u.fee || 0}` : 'N/A'}
                                            </td>
                                            <td style={{ padding: '1rem' }}>
                                                {u.role !== 'admin' && (
                                                    <button onClick={() => handleDelete(u.id)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}>
                                                        <Trash2 size={18} />
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {/* Create User Modal */}
            {isFormOpen && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div className="card fade-in" style={{ width: '90%', maxWidth: '400px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
                            <h3 style={{ margin: 0 }}>Create New User</h3>
                            <button onClick={() => setIsFormOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>&times;</button>
                        </div>
                        <form onSubmit={handleCreateUser}>
                            <div className="form-group" style={{ marginBottom: '1rem' }}>
                                <label className="form-label">Full Name</label>
                                <input className="form-input" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                            </div>
                            <div className="form-group" style={{ marginBottom: '1rem' }}>
                                <label className="form-label">Email</label>
                                <input type="email" className="form-input" required value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                            </div>
                            <div className="form-group" style={{ marginBottom: '1rem' }}>
                                <label className="form-label">Password</label>
                                <input type="password" className="form-input" required value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} />
                            </div>
                            <div className="form-group" style={{ marginBottom: '1rem' }}>
                                <label className="form-label">Role</label>
                                <select className="form-input" value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })}>
                                    <option value="patient">Patient</option>
                                    <option value="doctor">Doctor</option>
                                    <option value="admin">Admin</option>
                                </select>
                            </div>

                            {formData.role === 'doctor' && (
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                                    <div>
                                        <label className="form-label">Specialty</label>
                                        <input className="form-input" required value={formData.specialty} onChange={e => setFormData({ ...formData, specialty: e.target.value })} />
                                    </div>
                                    <div>
                                        <label className="form-label">Consultation Fee (₹)</label>
                                        <input type="number" className="form-input" required value={formData.fee} onChange={e => setFormData({ ...formData, fee: e.target.value })} />
                                    </div>
                                </div>
                            )}

                            <button type="submit" className="btn btn-primary btn-block mt-4" style={{ padding: '0.75rem' }}>Create User</button>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
};

export default AdminDashboard;
