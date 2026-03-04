import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../services/api';
import Header from '../components/Header';

const CourtDetail = () => {
    const { id } = useParams(); 
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem('user'));

    const [matrixData, setMatrixData] = useState(null);
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    
    const [selectedSubCourt, setSelectedSubCourt] = useState(null);
    const [selectedHours, setSelectedHours] = useState([]);
    
    const [customerName, setCustomerName] = useState(user?.full_name || '');
    const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
    const [note, setNote] = useState('');

    useEffect(() => {
        if (!user) navigate('/login');
        else fetchMatrix();
    }, [id, selectedDate]);

    const fetchMatrix = async () => {
        try {
            const response = await API.get(`/bookings/matrix/${id}?date=${selectedDate}`);
            if (response.data.success) {
                setMatrixData(response.data);
                setSelectedSubCourt(null);
                setSelectedHours([]);
            }
        } catch (err) { console.error("Lỗi lấy dữ liệu lưới:", err); }
    };

    const handleCellClick = (subCourtId, hour, isBooked, isActive) => {
        // KHÔNG cho click nếu đã bị đặt hoặc ô MÀU ĐEN (Chưa setup)
        if (isBooked || !isActive) return;

        if (selectedSubCourt !== subCourtId) {
            setSelectedSubCourt(subCourtId);
            setSelectedHours([hour]);
        } else {
            if (selectedHours.includes(hour)) {
                setSelectedHours(selectedHours.filter(h => h !== hour));
            } else {
                setSelectedHours([...selectedHours, hour]);
            }
        }
    };

    // Hàm tính tổng tiền linh hoạt dựa vào mảng giờ khách chọn
    const calculateTotalPrice = () => {
        if (!matrixData || selectedHours.length === 0) return 0;
        let total = 0;
        const activeMap = {};
        matrixData.active_hours.forEach(item => { activeMap[item.hour_of_day] = item.price; });
        
        selectedHours.forEach(h => {
            if (activeMap[h]) total += Number(activeMap[h]);
        });
        return total;
    };

    const handleBooking = async () => {
        if (selectedHours.length === 0) { alert('Vui lòng chọn giờ trên lưới!'); return; }
        if (!customerPhone) { alert('Vui lòng nhập SĐT!'); return; }

        const sortedHours = [...selectedHours].sort((a, b) => a - b);
        for (let i = 0; i < sortedHours.length - 1; i++) {
            if (sortedHours[i + 1] - sortedHours[i] !== 1) {
                alert('Vui lòng chọn các khung giờ liên tiếp nhau!'); return;
            }
        }

        const start_time = sortedHours[0];
        const end_time = sortedHours[sortedHours.length - 1] + 1;

        try {
            const bookRes = await API.post('/bookings/create', {
                user_id: user.user_id,
                court_id: id,
                sub_court_id: selectedSubCourt,
                booking_date: selectedDate,
                start_time: start_time,
                end_time: end_time
            });

            if (bookRes.data.success) {
                navigate(`/checkout/${bookRes.data.booking_id}`, { 
                    state: { 
                        totalAmount: bookRes.data.total_price, 
                        courtName: matrixData.court.court_name, 
                        slot: { start_time, end_time }, 
                        date: selectedDate, 
                        customerName, customerPhone, 
                        ownerBank: bookRes.data.owner_bank
                    } 
                });
            }
        } catch (err) { alert(err.response?.data?.message || 'Lỗi đặt sân!'); }
    };

    if (!matrixData) return <div className="text-center mt-5">Đang tải dữ liệu sân...</div>;

    const { court, sub_courts, bookings, active_hours } = matrixData;
    
    // Mảng 24 giờ (0:00 đến 23:00)
    const hours = Array.from({ length: 24 }, (_, i) => i); 
    
    // Tạo Dictionary để tra cứu giá tiền nhanh
    const activeHoursMap = {};
    active_hours.forEach(item => { activeHoursMap[item.hour_of_day] = item.price; });

    return (
        <div className="bg-light min-vh-100 pb-5">
            <Header />
            <div className="container mt-4">
                <div className="row g-4">
                    
                    {/* CỘT TRÁI */}
                    <div className="col-lg-8">
                        
                        {/* Box Lưới chọn sân (MÀU XANH DƯƠNG THEME WEBSITE) */}
                        <div className="card border-0 shadow-sm rounded-4 mb-4 overflow-hidden">
                            <div className="text-white p-3 d-flex justify-content-between align-items-center" style={{ backgroundColor: '#005b9f' }}>
                                <h5 className="mb-0 fw-bold">Xem sân & bảng giá</h5>
                                <input type="date" className="form-control form-control-sm w-auto fw-bold text-primary border-0" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} min={new Date().toISOString().split('T')[0]} />
                            </div>
                            
                            {/* Chú giải */}
                            <div className="bg-white p-2 border-bottom d-flex gap-4 justify-content-center fw-semibold small">
                                <span className="d-flex align-items-center"><div className="border rounded me-2" style={{ width:'20px', height:'20px', backgroundColor:'#fff'}}></div> Trống</span>
                                <span className="d-flex align-items-center"><div className="border rounded me-2" style={{ width:'20px', height:'20px', backgroundColor:'#dc3545'}}></div> Đã đặt</span>
                                <span className="d-flex align-items-center"><div className="border rounded me-2" style={{ width:'20px', height:'20px', backgroundColor:'#212529'}}></div> Khóa</span>
                                <span className="d-flex align-items-center"><div className="border rounded me-2" style={{ width:'20px', height:'20px', backgroundColor:'#ffc107'}}></div> Đang chọn</span>
                            </div>

                            {/* Bảng Ma Trận */}
                            <div className="bg-white" style={{ overflowX: 'auto' }}>
                                <table className="table table-bordered mb-0 text-center align-middle" style={{ minWidth: '1200px' }}>
                                    <thead className="table-light">
                                        <tr>
                                            <th style={{ width: '80px', backgroundColor: '#e6f0fa', color: '#005b9f' }}>Sân</th>
                                            {hours.map(h => (
                                                <th key={h} className="text-muted small px-1" style={{ minWidth: '45px' }}>{h}:00</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sub_courts.map(sub => (
                                            <tr key={sub.sub_court_id}>
                                                <td className="fw-bold small" style={{ backgroundColor: '#e6f0fa', color: '#005b9f' }}>{sub.sub_court_name}</td>
                                                {hours.map(hour => {
                                                    const isActive = activeHoursMap.hasOwnProperty(hour);
                                                    const isBooked = bookings.some(b => b.sub_court_id === sub.sub_court_id && hour >= b.start_time && hour < b.end_time);
                                                    const isSelected = selectedSubCourt === sub.sub_court_id && selectedHours.includes(hour);

                                                    let bgColor = '#fff';
                                                    let cursor = 'pointer';
                                                    
                                                    if (!isActive) { bgColor = '#212529'; cursor = 'not-allowed'; } // MÀU ĐEN: Chủ sân chưa mở giờ này
                                                    else if (isBooked) { bgColor = '#dc3545'; cursor = 'not-allowed'; }
                                                    else if (isSelected) bgColor = '#ffc107'; // Màu vàng nổi bật khi chọn

                                                    return (
                                                        <td 
                                                            key={hour} 
                                                            style={{ backgroundColor: bgColor, cursor: cursor, transition: '0.1s', height: '45px', position: 'relative' }}
                                                            onClick={() => handleCellClick(sub.sub_court_id, hour, isBooked, isActive)}
                                                            className={isSelected ? 'border-warning' : ''}
                                                            title={isActive ? `Giá: ${Number(activeHoursMap[hour]).toLocaleString()}đ` : 'Chưa mở cửa'}
                                                        >
                                                            {/* Hiển thị giá mờ mờ ở ô Trống để khách dễ nhìn */}
                                                            {isActive && !isBooked && !isSelected && (
                                                                <span style={{ fontSize: '0.65rem', color: '#adb5bd' }}>
                                                                    {(Number(activeHoursMap[hour])/1000)}k
                                                                </span>
                                                            )}
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Box Form nhập thông tin */}
                        <div className="card border-0 shadow-sm rounded-4 p-4">
                            <h5 className="fw-bold mb-4 border-bottom pb-3"><i className="bi bi-person-lines-fill text-primary me-2"></i>Thông tin người đặt</h5>
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <label className="form-label fw-semibold small text-muted">Họ và Tên</label>
                                    <input type="text" className="form-control bg-light border-0 py-2" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label fw-semibold small text-muted">Số điện thoại</label>
                                    <input type="text" className="form-control bg-light border-0 py-2" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
                                </div>
                                <div className="col-12 mt-3">
                                    <label className="form-label fw-semibold small text-muted">Ghi chú cho Chủ sân</label>
                                    <textarea className="form-control bg-light border-0" rows="2" placeholder="Ví dụ: Cần mượn bóng..." value={note} onChange={(e) => setNote(e.target.value)}></textarea>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* CỘT PHẢI: HÓA ĐƠN THEME XANH DƯƠNG */}
                    <div className="col-lg-4">
                        <div className="card border-0 shadow-lg rounded-4 p-4 sticky-top text-white" style={{ top: '100px', backgroundColor: '#005b9f' }}>
                            <h5 className="fw-bold mb-3 text-warning"><i className="bi bi-map me-2"></i>Chi tiết đặt sân</h5>
                            <p className="mb-1 fw-bold fs-5">{court.court_name}</p>
                            <p className="small text-light opacity-75 mb-4 border-bottom pb-3"><i className="bi bi-geo-alt me-1"></i>{court.location}</p>

                            <div className="mb-3">
                                <span className="text-light opacity-75 small">Ngày chơi:</span>
                                <div className="fw-bold fs-6">{selectedDate.split('-').reverse().join('/')}</div>
                            </div>

                            <div className="mb-4">
                                <span className="text-light opacity-75 small">Khung giờ đã chọn:</span>
                                {selectedHours.length > 0 ? (
                                    <div className="fw-bold text-warning fs-5">
                                        {Math.min(...selectedHours)}:00 - {Math.max(...selectedHours) + 1}:00 
                                        <span className="fs-6 text-light fw-normal ms-2">({selectedHours.length} tiếng)</span>
                                    </div>
                                ) : (
                                    <div className="fst-italic opacity-50 small">Vui lòng click chọn ô trên lưới</div>
                                )}
                            </div>

                            <div className="d-flex justify-content-between align-items-center mb-4 pt-3 border-top border-light border-opacity-25">
                                <span className="fw-bold text-light">Tổng tiền:</span>
                                <span className="fw-bold fs-3 text-warning">
                                    {calculateTotalPrice().toLocaleString('vi-VN')} ₫
                                </span>
                            </div>

                            <button 
                                className="btn btn-warning btn-lg w-100 fw-bold text-dark rounded-3 shadow" 
                                onClick={handleBooking}
                                disabled={selectedHours.length === 0}
                            >
                                XÁC NHẬN & THANH TOÁN
                            </button>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default CourtDetail;