import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import Header from '../components/Header';

// Danh sách 10 Ngân hàng phổ biến
const bankList = [
    { code: 'MB', name: 'MBBank - Ngân hàng Quân Đội' },
    { code: 'VCB', name: 'Vietcombank - Ngân hàng Ngoại Thương' },
    { code: 'TCB', name: 'Techcombank - Ngân hàng Kỹ Thương' },
    { code: 'BIDV', name: 'BIDV - Đầu tư và Phát triển' },
    { code: 'ICB', name: 'VietinBank - Ngân hàng Công Thương' },
    { code: 'VPB', name: 'VPBank - Việt Nam Thịnh Vượng' },
    { code: 'TPB', name: 'TPBank - Ngân hàng Tiên Phong' },
    { code: 'ACB', name: 'ACB - Ngân hàng Á Châu' },
    { code: 'STB', name: 'Sacombank - Ngân hàng Sài Gòn Thương Tín' },
    { code: 'VIB', name: 'VIB - Ngân hàng Quốc Tế' }
];

const Profile = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')));
    
    // Tham chiếu đến input file ẩn
    const fileInputRef = useRef(null);
    const [avatarPreview, setAvatarPreview] = useState(`https://ui-avatars.com/api/?name=${user?.full_name}&background=005b9f&color=fff&size=150`);

    const [formData, setFormData] = useState({
        full_name: '', phone: '', email: '',
        bank_name: 'MB', bank_account: '', bank_owner_name: ''
    });
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (!user) { navigate('/login'); return; }
        
        // Gọi API lấy thông tin Chủ sân (nếu có) để điền sẵn vào form Ngân hàng
        const fetchOwnerData = async () => {
            if (user.role_id === 2) {
                try {
                    // Chú ý: Cần nối thêm logic get bank info từ CSDL sau, tạm thời ta lưu dữ liệu dưới localStorage để form không bị trống
                    const savedBank = JSON.parse(localStorage.getItem('ownerBank')) || {};
                    setFormData(prev => ({
                        ...prev,
                        bank_name: savedBank.bank_name || 'MB',
                        bank_account: savedBank.bank_account || '',
                        bank_owner_name: savedBank.bank_owner_name || ''
                    }));
                } catch(e) {}
            }
        };

        setFormData(prev => ({
            ...prev,
            full_name: user.full_name || '',
            phone: user.phone || '',
            email: user.email || ''
        }));
        
        fetchOwnerData();
    }, [navigate, user]);

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    // XỬ LÝ CHỌN ẢNH VÀ PREVIEW
    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const imageUrl = URL.createObjectURL(file);
            setAvatarPreview(imageUrl); // Thay đổi ảnh hiển thị lập tức
        }
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            // Gửi toàn bộ data lên Backend
            const res = await API.put(`/users/update/${user.user_id}`, formData);

            if (res.data.success) {
                alert('🎉 Đã lưu thông tin thành công!');
                localStorage.setItem('user', JSON.stringify(res.data.user));
                
                // Nếu là chủ sân, lưu tạm bank info vào local để lần sau mở form còn hiện
                if (user.role_id === 2) {
                    localStorage.setItem('ownerBank', JSON.stringify({
                        bank_name: formData.bank_name,
                        bank_account: formData.bank_account,
                        bank_owner_name: formData.bank_owner_name
                    }));
                }
                
                setUser(res.data.user); 
                window.location.reload(); 
            }
        } catch (err) {
            alert(err.response?.data?.message || 'Lỗi hệ thống khi cập nhật hồ sơ!');
        } finally {
            setIsSaving(false); // Đảm bảo luôn tắt trạng thái "Đang lưu..." dù lỗi hay thành công
        }
    };

    if (!user) return null;

    return (
        <div className="bg-light min-vh-100 pb-5">
            <Header />
            <div className="container mt-5" style={{ maxWidth: '1000px' }}>
                <h3 className="fw-bold mb-4" style={{ color: '#005b9f' }}>
                    <i className="bi bi-person-lines-fill me-2"></i> Hồ sơ cá nhân
                </h3>

                <div className="row g-4">
                    {/* CỘT TRÁI: Avatar */}
                    <div className="col-md-4">
                        <div className="card border-0 shadow-sm rounded-4 p-4 text-center h-100">
                            <div className="position-relative d-inline-block mx-auto mb-3">
                                {/* Ảnh Đại Diện */}
                                <img 
                                    src={avatarPreview} 
                                    alt="Avatar" 
                                    className="rounded-circle shadow-sm border object-fit-cover" 
                                    style={{ width: '150px', height: '150px' }}
                                />
                                {/* Nút Camera đè lên ảnh */}
                                <button 
                                    className="btn btn-sm btn-primary position-absolute bottom-0 end-0 rounded-circle shadow" 
                                    style={{ width:'35px', height:'35px' }}
                                    onClick={() => fileInputRef.current.click()} // Kích hoạt thẻ input file ẩn
                                >
                                    <i className="bi bi-camera-fill"></i>
                                </button>
                                {/* Thẻ Input File Ẩn */}
                                <input 
                                    type="file" 
                                    ref={fileInputRef} 
                                    className="d-none" 
                                    accept="image/*"
                                    onChange={handleImageChange}
                                />
                            </div>
                            <h5 className="fw-bold text-dark mb-1">{user.full_name}</h5>
                            <p className="text-muted small mb-3">{user.email}</p>
                            <span className={`badge px-3 py-2 rounded-pill ${user.role_id === 1 ? 'bg-danger' : user.role_id === 2 ? 'bg-success' : 'bg-primary'}`}>
                                {user.role_id === 1 ? 'Quản trị viên' : user.role_id === 2 ? 'Chủ Sân' : 'Khách hàng Thành viên'}
                            </span>
                            <p className="small text-muted mt-4 text-start">
                                
                            </p>
                        </div>
                    </div>

                    {/* CỘT PHẢI: Form chỉnh sửa */}
                    <div className="col-md-8">
                        <div className="card border-0 shadow-sm rounded-4 p-4 h-100">
                            <h5 className="fw-bold mb-4 border-bottom pb-3">Cài đặt thông tin</h5>
                            
                            <form onSubmit={handleSaveProfile}>
                                <div className="row g-3">
                                    <div className="col-md-12 mb-2">
                                        <label className="form-label fw-semibold small text-muted">Họ và Tên <span className="text-danger">*</span></label>
                                        <input 
                                            type="text" className="form-control form-control-lg bg-light border-0" 
                                            name="full_name" value={formData.full_name} onChange={handleInputChange} required
                                        />
                                    </div>
                                    <div className="col-md-6 mb-2">
                                        <label className="form-label fw-semibold small text-muted">Số điện thoại</label>
                                        <input 
                                            type="text" className="form-control form-control-lg bg-light border-0" 
                                            name="phone" value={formData.phone} onChange={handleInputChange} placeholder="0123456789"
                                        />
                                    </div>
                                    <div className="col-md-6 mb-4">
                                        <label className="form-label fw-semibold small text-muted">Địa chỉ Email (Không thể đổi)</label>
                                        <input type="email" className="form-control form-control-lg bg-light border-0 text-muted" value={formData.email} disabled />
                                    </div>
                                </div>

                                {/* CHỈ HIỂN THỊ CÀI ĐẶT NGÂN HÀNG NẾU LÀ CHỦ SÂN */}
                                {user.role_id === 2 && (
                                    <>
                                        <h5 className="fw-bold mt-2 mb-3 border-bottom pb-2 text-success">
                                            <i className="bi bi-bank me-2"></i>Tài khoản nhận tiền (VietQR)
                                        </h5>
                                        <div className="row g-3 mb-4">
                                            <div className="col-md-4">
                                                <label className="form-label fw-semibold small text-muted">Ngân hàng</label>
                                                <select 
                                                    className="form-select bg-light border-0 py-2" 
                                                    name="bank_name" value={formData.bank_name} onChange={handleInputChange}
                                                >
                                                    {bankList.map(bank => (
                                                        <option key={bank.code} value={bank.code}>{bank.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="col-md-4">
                                                <label className="form-label fw-semibold small text-muted">Số tài khoản</label>
                                                <input 
                                                    type="text" className="form-control bg-light border-0 py-2" 
                                                    name="bank_account" value={formData.bank_account} onChange={handleInputChange} placeholder="0123456789" 
                                                />
                                            </div>
                                            <div className="col-md-4">
                                                <label className="form-label fw-semibold small text-muted">Tên chủ TK (Viết hoa)</label>
                                                <input 
                                                    type="text" className="form-control bg-light border-0 py-2" 
                                                    name="bank_owner_name" value={formData.bank_owner_name} onChange={(e) => setFormData({...formData, bank_owner_name: e.target.value.toUpperCase()})} placeholder="NGUYEN VAN A" 
                                                />
                                            </div>
                                        </div>
                                    </>
                                )}
                                
                                <button type="submit" className="btn btn-primary btn-lg px-5 fw-bold rounded-3 shadow-sm" disabled={isSaving} style={{ backgroundColor: '#005b9f' }}>
                                    {isSaving ? 'Đang lưu...' : 'LƯU THAY ĐỔI'}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profile;