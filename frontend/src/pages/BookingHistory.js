import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import Header from '../components/Header';

const BookingHistory = () => {
    const [bookings, setBookings] = useState([]);
    const [selectedBooking, setSelectedBooking] = useState(null); 
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem('user'));

    useEffect(() => {
        if (!user || user.role_id !== 3) { navigate('/login'); return; }
        fetchHistory();
    }, [navigate, user]);

    const fetchHistory = async () => {
        try {
            const response = await API.get(`/bookings/list?role_id=3&user_id=${user.user_id}`);
            if (response.data.success) {
                setBookings(response.data.data);
            }
        } catch (err) { console.error('Lỗi tải lịch sử'); }
    };

    const handleCancel = async (bookingId) => {
        if(window.confirm("Bạn có chắc chắn muốn hủy lịch đặt này không?")) {
            try {
                const res = await API.put(`/bookings/cancel/${bookingId}`);
                if (res.data.success) {
                    alert('Hủy thành công!');
                    setSelectedBooking(null); 
                    fetchHistory(); 
                }
            } catch (err) { alert('Lỗi khi hủy'); }
        }
    };

    return (
        <div className="bg-light min-vh-100 pb-5">
            <Header />
            <div className="container mt-5" style={{ maxWidth: '900px' }}>
                <h3 className="fw-bold mb-4" style={{ color: '#005b9f' }}>
                    <i className="bi bi-card-list me-2"></i> Danh sách lịch đã đặt
                </h3>

                <div className="row g-3">
                    {bookings.length === 0 ? (
                        <div className="text-center py-5 text-muted">
                            <i className="bi bi-calendar-x fs-1 opacity-25"></i>
                            <p className="mt-3">Bạn chưa có lịch đặt sân nào.</p>
                        </div>
                    ) : (
                        bookings.map(b => (
                            <div className="col-12" key={b.booking_id}>
                                <div 
                                    className="card border-0 shadow-sm rounded-4 p-3 hover-shadow transition" 
                                    style={{ cursor: 'pointer', borderLeft: b.status === 'BOOKED' ? '5px solid #198754' : b.status === 'PENDING' ? '5px solid #ffc107' : '5px solid #dc3545' }}
                                    onClick={() => setSelectedBooking(b)} 
                                >
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                        {/* BỔ SUNG: Hiện Sân 1, Sân 2... bên cạnh Tên Cụm Sân */}
                                        <h5 className="fw-bold text-dark mb-0">
                                            {b.court_name} <span className="text-primary fs-6 ms-1">({b.sub_court_name || 'Chưa rõ'})</span>
                                        </h5>
                                        {b.status === 'BOOKED' && <span className="badge bg-success rounded-pill px-3 py-2">Đã xác nhận</span>}
                                        {b.status === 'PENDING' && <span className="badge bg-warning text-dark rounded-pill px-3 py-2">Chờ thanh toán</span>}
                                        {b.status === 'CANCELLED' && <span className="badge bg-danger rounded-pill px-3 py-2">Đã hủy</span>}
                                    </div>
                                    <div className="d-flex align-items-center text-secondary small">
                                        <span className="me-3"><i className="bi bi-calendar-event me-1"></i>Ngày: <strong>{b.booking_date.split('-').reverse().join('/')}</strong></span>
                                        <span><i className="bi bi-clock me-1"></i>Giờ: <strong>{b.start_time} - {b.end_time}</strong> ({b.duration} tiếng)</span>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* POPUP HIỂN THỊ CHI TIẾT */}
            {selectedBooking && (
                <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden">
                            <div className="modal-header text-white border-0 py-3" style={{ backgroundColor: '#005b9f' }}>
                                <h5 className="modal-title fw-bold"><i className="bi bi-info-circle-fill me-2"></i>Chi tiết đặt lịch</h5>
                                <button type="button" className="btn-close btn-close-white" onClick={() => setSelectedBooking(null)}></button>
                            </div>
                            
                            <div className="modal-body p-4 bg-light">
                                <div className="bg-white p-3 rounded-3 shadow-sm mb-3">
                                    <p className="mb-2 text-muted small">Mã lịch đặt</p>
                                    <h6 className="fw-bold text-primary mb-0">#PZ-{selectedBooking.booking_id}</h6>
                                </div>

                                <div className="bg-white p-3 rounded-3 shadow-sm mb-3">
                                    <h6 className="fw-bold border-bottom pb-2 mb-3 text-dark">Thông tin Sân</h6>
                                    
                                    <p className="mb-2 small">
                                        <span className="text-muted">Tên cụm sân:</span> 
                                        <strong className="float-end text-dark">{selectedBooking.court_name}</strong>
                                    </p>
                                    
                                    {/* BỔ SUNG: Sân số mấy */}
                                    <p className="mb-2 small">
                                        <span className="text-muted">Sân thi đấu:</span> 
                                        <strong className="float-end text-primary">{selectedBooking.sub_court_name || 'Chưa rõ'}</strong>
                                    </p>
                                    
                                    {/* BỔ SUNG: Giờ chơi và Số giờ */}
                                    <p className="mb-2 small">
                                        <span className="text-muted">Lịch chơi:</span> 
                                        <strong className="float-end text-dark">{selectedBooking.start_time} - {selectedBooking.end_time}</strong>
                                    </p>
                                    <p className="mb-2 small">
                                        <span className="text-muted">Thời lượng:</span> 
                                        <strong className="float-end text-dark">{selectedBooking.duration} tiếng</strong>
                                    </p>

                                    <p className="mb-0 small">
                                        <span className="text-muted">Ngày:</span> 
                                        <strong className="float-end text-dark">{selectedBooking.booking_date.split('-').reverse().join('/')}</strong>
                                    </p>
                                </div>

                                <div className="bg-white p-3 rounded-3 shadow-sm mb-4">
                                    <h6 className="fw-bold border-bottom pb-2 mb-3 text-dark">Thanh toán</h6>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <span className="text-muted small">Tổng tiền:</span>
                                        <span className="fw-bold fs-5 text-danger">{Number(selectedBooking.total_price).toLocaleString()} ₫</span>
                                    </div>
                                    <p className="mb-0 small mt-2">
                                        <span className="text-muted">Trạng thái:</span> 
                                        <strong className={`float-end ${selectedBooking.status === 'BOOKED' ? 'text-success' : selectedBooking.status === 'CANCELLED' ? 'text-danger' : 'text-warning'}`}>
                                            {selectedBooking.status === 'BOOKED' ? 'Đã thanh toán' : selectedBooking.status === 'PENDING' ? 'Chưa thanh toán' : 'Đã hủy'}
                                        </strong>
                                    </p>
                                </div>

                                {selectedBooking.status !== 'CANCELLED' && (
                                    <button 
                                        className="btn btn-outline-danger w-100 fw-bold rounded-3 py-2"
                                        onClick={() => handleCancel(selectedBooking.booking_id)}
                                    >
                                        HỦY ĐẶT LỊCH
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default BookingHistory;