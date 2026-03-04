import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const Header = () => {
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem('user'));
    // HÀM CHUYỂN HƯỚNG LOGO DỰA THEO QUYỀN
    const handleLogoClick = (e) => {
        e.preventDefault();
        if (!user) {
            navigate('/home'); 
        } else if (user.role_id === 1) {
            navigate('/admin'); // Admin về trang Quản trị
        } else if (user.role_id === 2) {
            navigate('/owner/courts'); // Chủ sân về trang Dashboard
        } else {
            navigate('/home');  // Khách hàng về trang Đặt lịch
        }
    };
    const [keyword, setKeyword] = useState('');
    const [isDropdownOpen, setIsDropdownOpen] = useState(false); // State tự quản lý Dropdown
    const dropdownRef = useRef(null);

    // Tự động đóng menu khi click ra ngoài
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('user');
        navigate('/login');
    };

    const handleSearch = (e) => {
        e.preventDefault();
        if(keyword.trim() !== '') {
            navigate(`/home?search=${keyword}`);
        } else {
            navigate('/home');
        }
    };

    return (
        <nav className="navbar navbar-expand-lg bg-white py-3 border-bottom sticky-top">
            <div className="container d-flex align-items-center">
                {/* Logo */}
                <span 
                    className="navbar-brand fw-bold d-flex align-items-center m-0" 
                    style={{ color: '#005b9f', fontSize: '1.5rem', cursor: 'pointer' }} 
                    onClick={handleLogoClick}
                >
                    <i className="bi bi-geo-alt-fill me-2"></i> PlayZone
                </span>

                {/* Thanh tìm kiếm */}
                <form className="d-none d-lg-flex ms-4" style={{ flex: 1, maxWidth: '400px' }} onSubmit={handleSearch}>
                    <div className="input-group">
                        <span className="input-group-text bg-light border-0"><i className="bi bi-search text-muted"></i></span>
                        <input 
                            type="text" 
                            className="form-control bg-light border-0" 
                            placeholder="Tìm kiếm tên sân, địa điểm..." 
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                        />
                    </div>
                </form>

                {/* Khu vực Tài khoản */}
                <div className="ms-auto d-flex align-items-center">
                    {user ? (
                        <div className="position-relative" ref={dropdownRef}>
                            {/* Nút bấm Tài khoản */}
                            <button 
                                className="btn btn-white border rounded-pill px-3 py-2 fw-semibold d-flex align-items-center shadow-sm"
                                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                style={{ transition: 'all 0.2s' }}
                            >
                                <img 
                                    src={`https://ui-avatars.com/api/?name=${user.full_name}&background=005b9f&color=fff`} 
                                    alt="avatar" 
                                    className="rounded-circle me-2" 
                                    style={{ width: '28px', height: '28px' }}
                                />
                                <span className="text-dark">{user.full_name}</span>
                                <i className={`bi bi-chevron-${isDropdownOpen ? 'up' : 'down'} ms-2 text-muted small`}></i>
                            </button>

                            {isDropdownOpen && (
                                <div 
                                    className="dropdown-menu show shadow-lg border-0 mt-2 p-0" 
                                    style={{ position: 'absolute', right: 0, top: '100%', minWidth: '280px', borderRadius: '12px', zIndex: 1050 }}
                                >
                                    {/* Header Menu */}
                                    <div className="d-flex align-items-center p-3 border-bottom bg-light" style={{ borderTopLeftRadius: '12px', borderTopRightRadius: '12px' }}>
                                        <img 
                                            src={`https://ui-avatars.com/api/?name=${user.full_name}&background=005b9f&color=fff`} 
                                            alt="avatar" 
                                            className="rounded-circle me-3 border shadow-sm" 
                                            style={{ width: '50px', height: '50px' }} 
                                        />
                                        <div>
                                            <h6 className="mb-0 fw-bold text-dark">{user.full_name}</h6>
                                            <small className="text-muted">{user.email || 'user@gmail.com'}</small>
                                        </div>
                                    </div>

                                    {/* Danh sách các nút chức năng */}
                                    <div className="p-2">
                                        <button 
                                            className="dropdown-item py-2 d-flex align-items-center rounded text-dark hover-bg-light mb-1"
                                            onClick={() => { setIsDropdownOpen(false); navigate('/profile'); }}
                                        >
                                            <i className="bi bi-person me-3 fs-5 text-secondary"></i> Hồ sơ cá nhân 
                                            <i className="bi bi-chevron-right ms-auto small text-muted"></i>
                                        </button>
                                        
                                        {user.role_id === 3 && (
                                            <button 
                                                className="dropdown-item py-2 d-flex align-items-center rounded text-white mb-1 shadow-sm" 
                                                style={{ backgroundColor: '#005b9f' }}
                                                onClick={() => { setIsDropdownOpen(false); navigate('/history'); }}
                                            >
                                                <i className="bi bi-card-list me-3 fs-5"></i> Danh sách lịch đã đặt 
                                                <i className="bi bi-chevron-right ms-auto small text-white-50"></i>
                                            </button>
                                        )}
                                        
                                        <button className="dropdown-item py-2 d-flex align-items-center rounded text-dark hover-bg-light mb-1">
                                            <i className="bi bi-gear me-3 fs-5 text-secondary"></i> Cài đặt 
                                            <i className="bi bi-chevron-right ms-auto small text-muted"></i>
                                        </button>
                                        
                                        <button className="dropdown-item py-2 d-flex align-items-center rounded text-dark hover-bg-light mb-1">
                                            <i className="bi bi-headset me-3 fs-5 text-secondary"></i> Hỗ trợ 
                                            <i className="bi bi-chevron-right ms-auto small text-muted"></i>
                                        </button>
                                        
                                        <div className="dropdown-divider my-2"></div>
                                        
                                        <button className="dropdown-item py-2 d-flex align-items-center rounded text-danger fw-bold hover-bg-light" onClick={handleLogout}>
                                            <i className="bi bi-box-arrow-right me-3 fs-5"></i> Đăng xuất
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <button className="btn btn-outline-primary fw-bold px-4 rounded-pill" onClick={() => navigate('/login')}>Đăng nhập</button>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default Header;