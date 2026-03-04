import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../services/api';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            const response = await API.post('/auth/login', { email, password });
            if (response.data.success) {
                localStorage.setItem('user', JSON.stringify(response.data.user));
                const role = response.data.user.role_id;
                if(role === 1) navigate('/admin');
                else if(role === 2) navigate('/owner/courts');
                else navigate('/home');
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Lỗi kết nối máy chủ!');
        }
    };

    return (
        <div className="container-fluid vh-100 d-flex align-items-center justify-content-center bg-light">
            <div className="card shadow-lg border-0 rounded-4 overflow-hidden" style={{ maxWidth: '900px', width: '100%' }}>
                <div className="row g-0">
                    {/* Cột trái: Hình ảnh */}
                    <div className="col-md-6 d-none d-md-block">
                        <img 
                            src="https://images.unsplash.com/photo-1599586120429-48281b6f0ece?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" 
                            alt="Sports Booking" 
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                    </div>
                    
                    {/* Cột phải: Form đăng nhập */}
                    <div className="col-md-6 d-flex flex-column justify-content-center p-5 bg-white">
                        <div className="text-center mb-4">
                            <h2 className="fw-bold" style={{ color: '#005b9f' }}>Đăng Nhập</h2>
                            <p className="text-muted">Truy cập vào tài khoản PlayZone của bạn</p>
                        </div>

                        {error && <div className="alert alert-danger py-2">{error}</div>}

                        <form onSubmit={handleLogin}>
                            <div className="mb-3">
                                <label className="form-label fw-semibold" style={{ fontSize: '0.9rem' }}>Email</label>
                                <input 
                                    type="email" 
                                    className="form-control form-control-lg bg-light border-0" 
                                    placeholder="nhapemail@gmail.com"
                                    value={email} 
                                    onChange={(e) => setEmail(e.target.value)} 
                                    required 
                                />
                            </div>
                            <div className="mb-4">
                                <label className="form-label fw-semibold" style={{ fontSize: '0.9rem' }}>Mật khẩu</label>
                                <input 
                                    type="password" 
                                    className="form-control form-control-lg bg-light border-0" 
                                    placeholder="••••••••"
                                    value={password} 
                                    onChange={(e) => setPassword(e.target.value)} 
                                    required 
                                />
                            </div>
                            
                            <div className="d-flex justify-content-between align-items-center mb-4">
                                <div className="form-check">
                                    <input type="checkbox" className="form-check-input" id="rememberMe" />
                                    <label className="form-check-label text-muted" htmlFor="rememberMe" style={{ fontSize: '0.85rem' }}>Ghi nhớ tôi</label>
                                </div>
                                <a href="#!" className="text-decoration-none fw-semibold" style={{ fontSize: '0.85rem', color: '#005b9f' }}>Quên mật khẩu?</a>
                            </div>

                            <button type="submit" className="btn btn-lg w-100 text-white fw-bold" style={{ backgroundColor: '#005b9f', borderRadius: '8px' }}>
                                Đăng Nhập
                            </button>
                        </form>

                        <div className="text-center mt-4 text-muted" style={{ fontSize: '0.9rem' }}>
                            Bạn chưa có tài khoản? <Link to="/register" className="text-decoration-none fw-bold" style={{ color: '#005b9f' }}>Đăng ký ngay</Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;