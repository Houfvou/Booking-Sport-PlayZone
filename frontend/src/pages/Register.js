import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../services/api';

const Register = () => {
    const [formData, setFormData] = useState({
        full_name: '', email: '', password: '', phone: '', role_id: 3 
    });
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        try {
            const response = await API.post('/auth/register', formData);
            if (response.data.success) {
                alert(response.data.message);
                navigate('/login');
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Lỗi hệ thống!');
        }
    };

    return (
        <div className="container-fluid vh-100 d-flex align-items-center justify-content-center bg-light">
            <div className="card shadow-lg border-0 rounded-4 overflow-hidden" style={{ maxWidth: '900px', width: '100%' }}>
                <div className="row g-0">
                    {/* Cột trái: Hình ảnh */}
                    <div className="col-md-5 d-none d-md-block">
                        <img 
                            src="https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" 
                            alt="Sports Register" 
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                    </div>
                    
                    {/* Cột phải: Form đăng ký */}
                    <div className="col-md-7 d-flex flex-column justify-content-center p-5 bg-white">
                        <div className="text-center mb-4">
                            <h2 className="fw-bold" style={{ color: '#005b9f' }}>Đăng Ký</h2>
                            <p className="text-muted">Tạo tài khoản PlayZone mới</p>
                        </div>

                        {error && <div className="alert alert-danger py-2">{error}</div>}

                        <form onSubmit={handleRegister}>
                            <div className="row">
                                <div className="col-md-6 mb-3">
                                    <label className="form-label fw-semibold" style={{ fontSize: '0.9rem' }}>Họ và tên</label>
                                    <input type="text" name="full_name" className="form-control bg-light border-0" onChange={handleChange} required />
                                </div>
                                <div className="col-md-6 mb-3">
                                    <label className="form-label fw-semibold" style={{ fontSize: '0.9rem' }}>Số điện thoại</label>
                                    <input type="text" name="phone" className="form-control bg-light border-0" onChange={handleChange} />
                                </div>
                            </div>

                            <div className="mb-3">
                                <label className="form-label fw-semibold" style={{ fontSize: '0.9rem' }}>Email</label>
                                <input type="email" name="email" className="form-control bg-light border-0" onChange={handleChange} required />
                            </div>
                            
                            <div className="mb-3">
                                <label className="form-label fw-semibold" style={{ fontSize: '0.9rem' }}>Mật khẩu</label>
                                <input type="password" name="password" className="form-control bg-light border-0" onChange={handleChange} required />
                            </div>

                            <div className="mb-4">
                                <label className="form-label fw-semibold" style={{ fontSize: '0.9rem' }}>Bạn là:</label>
                                <select name="role_id" className="form-select bg-light border-0" onChange={handleChange}>
                                    <option value={3}>Khách Hàng</option>
                                    <option value={2}>Chủ Sân</option>
                                </select>
                            </div>

                            <div className="form-check mb-4">
                                <input type="checkbox" className="form-check-input" required />
                                <label className="form-check-label text-muted" style={{ fontSize: '0.85rem' }}>
                                    Tôi đồng ý với các Điều khoản & Chính sách bảo mật
                                </label>
                            </div>

                            <button type="submit" className="btn btn-lg w-100 text-white fw-bold" style={{ backgroundColor: '#005b9f', borderRadius: '8px' }}>
                                Đăng Ký Ngay
                            </button>
                        </form>

                        <div className="text-center mt-3 text-muted" style={{ fontSize: '0.9rem' }}>
                            Đã có tài khoản? <Link to="/login" className="text-decoration-none fw-bold" style={{ color: '#005b9f' }}>Đăng nhập</Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;