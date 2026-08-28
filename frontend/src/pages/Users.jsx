import React, { useState, useEffect } from 'react';
import { useAuth } from '@clerk/clerk-react';
import api from '../utils/api';

const Users = () => {
    const { getToken, isLoaded, isSignedIn } = useAuth();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    // Modal Form State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'user'
    });
    const [submitting, setSubmitting] = useState(false);

    // Fetch users list
    const fetchUsers = async () => {
        if (!isLoaded || !isSignedIn) return;
        setLoading(true);
        try {
            const token = await getToken();
            if (!token) {
                setLoading(false);
                return;
            }
            const res = await api.get('/users', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setUsers(Array.isArray(res.data) ? res.data : []);
            setLoading(false);
        } catch (err) {
            console.error(err);
            setError('Failed to fetch user list from database.');
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isLoaded && isSignedIn) {
            fetchUsers();
        } else if (isLoaded && !isSignedIn) {
            setLoading(false);
        }
    }, [isLoaded, isSignedIn]);

    // Handle Form Submit
    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        setSuccessMessage('');

        try {
            const token = await getToken();
            const res = await api.post('/users', formData, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setSuccessMessage(`User "${res.data.name}" added successfully!`);
            setIsModalOpen(false);
            setFormData({ name: '', email: '', password: '', role: 'user' });
            
            // Refresh table
            fetchUsers();
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || 'Failed to create user. Ensure email is unique and password is at least 8 characters.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="users-page">
            <div className="container">
                <header className="page-header glass-card">
                    <div className="header-info">
                        <h1>User Directory</h1>
                        <p>Manage authenticated users stored in local MongoDB and Clerk auth.</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
                        + Add New User
                    </button>
                </header>

                {error && <div className="alert alert-danger">{error}</div>}
                {successMessage && <div className="alert alert-success">{successMessage}</div>}

                {loading ? (
                    <div className="loading-state glass-card">
                        <div className="spinner"></div>
                        <p>Loading users list from database...</p>
                    </div>
                ) : (
                    <div className="table-container glass-card">
                        {users.length === 0 ? (
                            <div className="empty-state">No users registered in MongoDB.</div>
                        ) : (
                            <table className="users-table">
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Email</th>
                                        <th>Clerk ID</th>
                                        <th>Role</th>
                                        <th>Created At</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map((user) => (
                                        <tr key={user._id}>
                                            <td>
                                                <div className="user-name-cell">
                                                    <div className="avatar">
                                                        {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                                                    </div>
                                                    <span>{user.name || 'Anonymous User'}</span>
                                                </div>
                                            </td>
                                            <td>{user.email}</td>
                                            <td><code className="clerk-id">{user.clerkId}</code></td>
                                            <td>
                                                <span className={`role-badge ${user.role}`}>
                                                    {user.role}
                                                </span>
                                            </td>
                                            <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                )}
            </div>

            {/* Modal Dialog */}
            {isModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass-card animate-slide-up">
                        <div className="modal-header">
                            <h2>Add New User</h2>
                            <button className="close-btn" onClick={() => setIsModalOpen(false)}>×</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>Full Name</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Enter full name"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="form-group">
                                <label>Email Address</label>
                                <input
                                    type="email"
                                    required
                                    placeholder="Enter email address"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                />
                            </div>
                            <div className="form-group">
                                <label>Password (Min. 8 characters)</label>
                                <input
                                    type="password"
                                    required
                                    placeholder="Enter password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                />
                            </div>
                            <div className="form-group">
                                <label>Role</label>
                                <select
                                    value={formData.role}
                                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                >
                                    <option value="user">User (Standard)</option>
                                    <option value="admin">Admin (Full Access)</option>
                                </select>
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary" disabled={submitting}>
                                    {submitting ? 'Registering...' : 'Register User'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <style dangerouslySetInnerHTML={{
                __html: `
                .users-page {
                    padding: 40px 0;
                    background: var(--background);
                    min-height: calc(100vh - 70px);
                    color: white;
                }
                .page-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 24px 32px !important;
                    margin-bottom: 24px;
                    border-radius: 12px !important;
                }
                .header-info h1 {
                    font-size: 1.8rem;
                    font-weight: 700;
                    margin: 0 0 6px 0;
                    background: linear-gradient(135deg, #fff 0%, #a5b4fc 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                }
                .header-info p {
                    color: var(--text-secondary);
                    margin: 0;
                    font-size: 0.95rem;
                }
                .table-container {
                    padding: 0 !important;
                    border-radius: 12px !important;
                    overflow: hidden;
                }
                .users-table {
                    width: 100%;
                    border-collapse: collapse;
                    text-align: left;
                }
                .users-table th {
                    background: rgba(255, 255, 255, 0.02);
                    padding: 16px 24px;
                    font-size: 0.85rem;
                    font-weight: 600;
                    text-transform: uppercase;
                    color: var(--text-secondary);
                    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
                }
                .users-table td {
                    padding: 16px 24px;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
                    font-size: 0.95rem;
                }
                .users-table tr:hover {
                    background: rgba(255, 255, 255, 0.01);
                }
                .user-name-cell {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }
                .avatar {
                    width: 32px;
                    height: 32px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: 600;
                    color: white;
                    font-size: 0.9rem;
                }
                .clerk-id {
                    background: rgba(255, 255, 255, 0.05);
                    padding: 4px 8px;
                    border-radius: 4px;
                    font-size: 0.8rem;
                    color: #a5b4fc;
                }
                .role-badge {
                    padding: 4px 8px;
                    border-radius: 12px;
                    font-size: 0.75rem;
                    font-weight: 600;
                    text-transform: capitalize;
                }
                .role-badge.admin {
                    background: rgba(239, 68, 68, 0.1);
                    color: #f87171;
                    border: 1px solid rgba(239, 68, 68, 0.2);
                }
                .role-badge.user {
                    background: rgba(59, 130, 246, 0.1);
                    color: #60a5fa;
                    border: 1px solid rgba(59, 130, 246, 0.2);
                }
                .alert {
                    padding: 12px 20px;
                    border-radius: 8px;
                    margin-bottom: 20px;
                    font-size: 0.95rem;
                }
                .alert-danger {
                    background: rgba(239, 68, 68, 0.1);
                    color: #f87171;
                    border: 1px solid rgba(239, 68, 68, 0.2);
                }
                .alert-success {
                    background: rgba(16, 185, 129, 0.1);
                    color: #34d399;
                    border: 1px solid rgba(16, 185, 129, 0.2);
                }
                
                /* Modal Styles */
                .modal-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.75);
                    backdrop-filter: blur(4px);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 1000;
                }
                .modal-content {
                    width: 100%;
                    max-width: 480px;
                    padding: 32px !important;
                    border-radius: 16px !important;
                }
                .modal-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 24px;
                }
                .modal-header h2 {
                    font-size: 1.4rem;
                    margin: 0;
                    font-weight: 700;
                }
                .close-btn {
                    background: none;
                    border: none;
                    color: var(--text-secondary);
                    font-size: 1.8rem;
                    cursor: pointer;
                    line-height: 1;
                }
                .form-group {
                    margin-bottom: 20px;
                }
                .form-group label {
                    display: block;
                    font-size: 0.85rem;
                    font-weight: 500;
                    color: var(--text-secondary);
                    margin-bottom: 8px;
                }
                .form-group input, .form-group select {
                    width: 100%;
                    padding: 12px 16px;
                    background: rgba(255, 255, 255, 0.04);
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    border-radius: 8px;
                    color: white;
                    outline: none;
                    font-size: 0.95rem;
                    transition: all 0.2s;
                    box-sizing: border-box;
                }
                .form-group input:focus, .form-group select:focus {
                    border-color: var(--accent);
                    background: rgba(255, 255, 255, 0.06);
                }
                .modal-actions {
                    display: flex;
                    justify-content: flex-end;
                    gap: 12px;
                    margin-top: 32px;
                }
                
                .loading-state {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    padding: 60px 0 !important;
                }
                .spinner {
                    width: 40px;
                    height: 40px;
                    border: 3px solid rgba(255, 255, 255, 0.05);
                    border-top-color: var(--accent);
                    border-radius: 50%;
                    animation: spin 1s infinite linear;
                    margin-bottom: 16px;
                }
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
                .empty-state {
                    padding: 48px;
                    text-align: center;
                    color: var(--text-secondary);
                }
                .animate-slide-up {
                    animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                }
                @keyframes slideUp {
                    from { transform: translateY(20px); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
            `}} />
        </div>
    );
};

export default Users;
