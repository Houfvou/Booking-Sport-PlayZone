import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart } from 'recharts';
import API from '../services/api';
import Header from '../components/Header';

const OwnerDashboard = () => {
    const navigate = useNavigate();
    const [user] = useState(() => JSON.parse(localStorage.getItem('user')));
    
    const [activeTab, setActiveTab] = useState('courts'); 
    const [bookings, setBookings] = useState([]);
    const [allCourts, setAllCourts] = useState([]); 
    
    const [selectedCourtId, setSelectedCourtId] = useState('all');
    const [timeFilter, setTimeFilter] = useState('all'); 

    // States Form Lớn (Bổ sung Mô tả & Ảnh)
    const [showAddModal, setShowAddModal] = useState(false);
    const [newCourt, setNewCourt] = useState({ court_name: '', sport_type: 'Bóng đá', location: '', description: '', image_url: '' });
    
    const [showEditModal, setShowEditModal] = useState(false);
    const [editCourt, setEditCourt] = useState({ court_id: '', court_name: '', sport_type: '', location: '', description: '', image_url: '' });

    // States Cấu hình
    const [selectedConfigCourt, setSelectedConfigCourt] = useState(null);
    const [subCourts, setSubCourts] = useState([]);
    const [newSubCourtName, setNewSubCourtName] = useState('');
    const [prices, setPrices] = useState({}); 
    const [bulkPrice, setBulkPrice] = useState('');
    const [bulkStart, setBulkStart] = useState('5');
    const [bulkEnd, setBulkEnd] = useState('22');
    const [isSavingConfig, setIsSavingConfig] = useState(false);

    useEffect(() => {
        if (!user || user.role_id !== 2) { navigate('/login'); return; }
        fetchData();
    }, [navigate]);

    const fetchData = async () => {
        try {
            const resBookings = await API.get(`/bookings/list?role_id=2&user_id=${user.user_id}`);
            if (resBookings.data.success) setBookings(resBookings.data.data);

            const resCourts = await API.get(`/courts/view?role_id=2&user_id=${user.user_id}`);
            if (resCourts.data.success) setAllCourts(resCourts.data.data);
        } catch (err) { console.error('Lỗi tải dữ liệu:', err); }
    };

    const handleConfirmPayment = async (bookingId) => {
        if (window.confirm('Xác nhận duyệt tiền cho đơn này?')) {
            try {
                const response = await API.put(`/bookings/confirm-payment/${bookingId}`);
                if (response.data.success) { alert('Duyệt đơn thành công!'); fetchData(); }
            } catch (err) { alert('Lỗi hệ thống khi duyệt!'); }
        }
    };

    // --------------------------------------------------------
    // FIX 1: LẤY BỘ LỌC TỪ ALL COURTS (Thay vì Bookings)
    // --------------------------------------------------------
    const ownerCourts = useMemo(() => {
        return allCourts.map(c => ({ id: c.court_id, name: c.court_name }));
    }, [allCourts]);

    const filteredBookings = useMemo(() => {
        let result = bookings;
        if (selectedCourtId !== 'all') result = result.filter(b => b.court_id === selectedCourtId);
        if (timeFilter !== 'all') {
            const now = new Date();
            result = result.filter(b => {
                const bDate = new Date(b.booking_date);
                if (timeFilter === 'day') return bDate.toDateString() === now.toDateString();
                if (timeFilter === 'week') { const s = new Date(); s.setDate(now.getDate()-7); return bDate >= s && bDate <= now; }
                if (timeFilter === 'month') return bDate.getMonth() === now.getMonth() && bDate.getFullYear() === now.getFullYear();
                return true;
            });
        }
        return result;
    }, [bookings, selectedCourtId, timeFilter]);

    const chartData = useMemo(() => {
        const dateMap = {};
        filteredBookings.forEach(b => {
            if (b.status === 'CANCELLED') return; 
            const d = new Date(b.booking_date).toLocaleDateString('vi-VN');
            if (!dateMap[d]) dateMap[d] = { date: d, DoanhThu: 0, SoDon: 0, SoGio: 0 };
            dateMap[d].DoanhThu += Number(b.total_price); dateMap[d].SoDon += 1; dateMap[d].SoGio += Number(b.duration || 0);
        });
        return Object.values(dateMap).sort((a, b) => {
            const [d1, m1, y1] = a.date.split('/'); const [d2, m2, y2] = b.date.split('/');
            return new Date(y1, m1-1, d1) - new Date(y2, m2-1, d2);
        });
    }, [filteredBookings]);

    const pieData = useMemo(() => {
        const courtMap = {};
        filteredBookings.forEach(b => {
            if (b.status === 'CANCELLED') return;
            if (!courtMap[b.court_name]) courtMap[b.court_name] = 0;
            courtMap[b.court_name] += Number(b.total_price);
        });
        return Object.keys(courtMap).map(name => ({ name, value: courtMap[name] }));
    }, [filteredBookings]);

    const timeSlotStats = useMemo(() => {
        const slots = { 'Sáng (05:00-12:00)': { orders: 0, hours: 0, revenue: 0 }, 'Chiều (12:00-17:00)': { orders: 0, hours: 0, revenue: 0 }, 'Giờ Vàng (17:00-21:00)': { orders: 0, hours: 0, revenue: 0 }, 'Tối muộn (21:00-24:00)': { orders: 0, hours: 0, revenue: 0 }};
        filteredBookings.forEach(b => {
            if (b.status === 'CANCELLED') return;
            const st = parseInt(b.start_time); let n = '';
            if (st >= 5 && st < 12) n = 'Sáng (05:00-12:00)'; else if (st >= 12 && st < 17) n = 'Chiều (12:00-17:00)'; else if (st >= 17 && st < 21) n = 'Giờ Vàng (17:00-21:00)'; else n = 'Tối muộn (21:00-24:00)';
            slots[n].orders += 1; slots[n].hours += Number(b.duration || 0); slots[n].revenue += Number(b.total_price);
        });
        return Object.entries(slots).map(([name, data]) => ({ name, ...data }));
    }, [filteredBookings]);

    const customerStats = useMemo(() => {
        const cusMap = {};
        filteredBookings.forEach(b => {
            const key = b.customer_phone || b.customer_name; 
            if (!cusMap[key]) cusMap[key] = { name: b.customer_name, phone: b.customer_phone || '...', totalOrders: 0, cancelledOrders: 0, revenue: 0 };
            cusMap[key].totalOrders += 1;
            if (b.status === 'CANCELLED') cusMap[key].cancelledOrders += 1; else cusMap[key].revenue += Number(b.total_price);
        });
        return Object.values(cusMap).map(c => {
            const cancelRate = c.totalOrders > 0 ? Math.round((c.cancelledOrders / c.totalOrders) * 100) : 0;
            let status = 'Bình thường'; let badgeClass = 'bg-secondary';
            if (cancelRate >= 50 && c.totalOrders > 1) { status = '(!) Cảnh báo'; badgeClass = 'bg-danger'; } 
            else if (c.revenue >= 500000 || (c.totalOrders - c.cancelledOrders) >= 3) { status = 'Khách VIP'; badgeClass = 'bg-success'; } 
            else { status = 'Khách mới'; badgeClass = 'bg-primary'; }
            return { ...c, cancelRate, status, badgeClass };
        }).sort((a, b) => b.revenue - a.revenue); 
    }, [filteredBookings]);

    const totalRevenue = chartData.reduce((sum, item) => sum + item.DoanhThu, 0);
    const totalOrders = chartData.reduce((sum, item) => sum + item.SoDon, 0);

    const exportCSV = (filename, headers, dataRows) => {
        if (dataRows.length === 0) { alert("Không có dữ liệu!"); return; }
        let csvContent = "data:text/csv;charset=utf-8,\uFEFF" + headers + "\n";
        dataRows.forEach(row => { csvContent += row + "\n"; });
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a"); link.setAttribute("href", encodedUri); link.setAttribute("download", `${filename}.csv`);
        document.body.appendChild(link); link.click(); document.body.removeChild(link);
    };

    const handleAddCourt = async () => {
        if(!newCourt.court_name || !newCourt.location) { alert("Vui lòng nhập đủ tên và địa chỉ!"); return; }
        try {
            const res = await API.post('/courts/create', { ...newCourt, user_id: user.user_id });
            if(res.data.success) {
                alert('Tạo sân thành công!');
                setShowAddModal(false); 
                setNewCourt({ court_name: '', sport_type: 'Bóng đá', location: '', description: '', image_url: '' });
                fetchData();
            }
        } catch(e) { alert('Lỗi khi tạo sân!'); }
    };

    const handleEditCourt = async () => {
        if(!editCourt.court_name || !editCourt.location) { alert("Vui lòng nhập đủ tên và địa chỉ!"); return; }
        try {
            const res = await API.put(`/courts/update/${editCourt.court_id}`, { ...editCourt, owner_id: user.user_id });
            if(res.data.success) { alert('Cập nhật thành công!'); setShowEditModal(false); fetchData(); }
        } catch(e) { alert('Lỗi khi cập nhật!'); }
    };

    const handleDeleteCourt = async (courtId, courtName) => {
        if(window.confirm(`⚠️ Xóa sân [${courtName}] cùng toàn bộ Sân nhỏ và Bảng giá?`)) {
            try {
                const res = await API.delete(`/courts/delete/${courtId}`, { data: { owner_id: user.user_id } });
                if(res.data.success) { alert('Xóa sân thành công!'); fetchData(); }
            } catch(e) { alert('Không thể xóa sân này!'); }
        }
    };

    const handleImageUpload = async (e, isEditMode = false) => {
        const file = e.target.files[0];
        if (!file) return;

        // Đóng gói file vào FormData
        const formData = new FormData();
        formData.append('image', file);

        try {
            // Gọi API upload ảnh vừa tạo ở Backend
            const res = await API.post('/courts/upload-image', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            
            if (res.data.success) {
                // Nếu là đang Sửa sân thì lưu link vào EditCourt, nếu đang Thêm sân thì lưu vào NewCourt
                if (isEditMode) {
                    setEditCourt({...editCourt, image_url: res.data.image_url});
                } else {
                    setNewCourt({...newCourt, image_url: res.data.image_url});
                }
            }
        } catch (err) {
            alert('Lỗi tải ảnh lên server! Vui lòng thử lại.');
        }
    };

    const handleLoadConfig = async (court) => {
        setSelectedConfigCourt(court);
        try {
            const res = await API.get(`/bookings/court-config/${court.court_id}`);
            if (res.data.success) { setSubCourts(res.data.sub_courts || []); setPrices(res.data.prices || {}); }
        } catch (err) { setSubCourts([]); setPrices({}); }
    };

    const handleAddSubCourt = () => {
        if (!newSubCourtName.trim()) return;
        setSubCourts([...subCourts, { sub_court_name: newSubCourtName }]);
        setNewSubCourtName('');
    };

    const handleRemoveSubCourt = (index) => {
        if (window.confirm('Xóa sân nhỏ này?')) {
            const newList = subCourts.filter((_, i) => i !== index).map((sc, i) => {
                let newName = sc.sub_court_name;
                if (/\d+$/.test(newName)) newName = newName.replace(/\d+$/, i + 1);
                return { ...sc, sub_court_name: newName };
            });
            setSubCourts(newList);
        }
    };

    // FIX 2: LOGIC BULK PRICE TỚI 24h
    const handleApplyBulkPrice = () => {
        if (!bulkPrice) { alert("Nhập giá tiền!"); return; }
        const start = parseInt(bulkStart); const end = parseInt(bulkEnd);
        if (start >= end) { alert("Giờ bắt đầu phải nhỏ hơn giờ kết thúc!"); return; }
        const newPrices = { ...prices };
        for (let i = start; i < end; i++) { newPrices[i] = bulkPrice; } // i chạy tới 23 nếu end là 24
        setPrices(newPrices);
    };

    const handleSaveConfig = async () => {
        setIsSavingConfig(true);
        try {
            const res = await API.post(`/bookings/court-config/${selectedConfigCourt.court_id}`, { sub_courts: subCourts, prices: prices });
            if (res.data.success) { alert('Lưu cấu hình thành công!'); setSelectedConfigCourt(null); }
        } catch (err) { alert('Lỗi lưu cấu hình!'); }
        setIsSavingConfig(false);
    };


    return (
        <div className="bg-light min-vh-100 pb-5">
            <Header />
            <div className="container-fluid mt-4 px-4">
                <div className="row">
                    
                    <div className="col-md-3 col-lg-2 mb-4">
                        <div className="card border-0 shadow-sm rounded-4 overflow-hidden sticky-top" style={{ top: '90px' }}>
                            <div className="bg-dark text-white p-3 text-center"><h6 className="mb-0 fw-bold text-uppercase">QUẢN LÝ HỆ THỐNG</h6></div>
                            <div className="list-group list-group-flush">
                                <button className={`list-group-item list-group-item-action py-3 fw-semibold border-0 ${activeTab === 'home' ? 'active bg-primary text-white' : 'text-dark'}`} onClick={() => {setActiveTab('home'); setSelectedConfigCourt(null);}}><i className="bi bi-house-door me-2"></i> Trang chủ</button>
                                <button className={`list-group-item list-group-item-action py-3 fw-semibold border-0 ${activeTab === 'reports' ? 'active bg-primary text-white' : 'text-dark'}`} onClick={() => {setActiveTab('reports'); setSelectedConfigCourt(null);}}><i className="bi bi-bar-chart-line me-2"></i> Báo cáo thống kê</button>
                                <button className={`list-group-item list-group-item-action py-3 fw-semibold border-0 ${activeTab === 'approvals' ? 'active bg-primary text-white' : 'text-dark'}`} onClick={() => {setActiveTab('approvals'); setSelectedConfigCourt(null);}}><i className="bi bi-cart-check me-2"></i> Duyệt đơn <span className="badge bg-danger ms-2 rounded-pill">{bookings.filter(b => b.status === 'PENDING').length || ''}</span></button>
                                <button className={`list-group-item list-group-item-action py-3 fw-semibold border-0 ${activeTab === 'courts' ? 'active bg-primary text-white' : 'text-dark'}`} onClick={() => setActiveTab('courts')}><i className="bi bi-grid-1x2 me-2"></i> Quản lý Sân thể thao</button>
                            </div>
                        </div>
                    </div>

                    <div className="col-md-9 col-lg-10">
                        
                        {(activeTab === 'home' || activeTab === 'reports') && (
                            <div className="card border-0 shadow-sm rounded-4 p-3 mb-4 bg-white d-flex flex-wrap flex-row justify-content-between align-items-center gap-3">
                                <div className="d-flex gap-2 overflow-auto" style={{ whiteSpace: 'nowrap' }}>
                                    <button className={`btn rounded-pill px-4 fw-bold ${selectedCourtId === 'all' ? 'btn-primary shadow-sm' : 'btn-light border text-muted'}`} onClick={() => setSelectedCourtId('all')}>Tất cả cụm sân</button>
                                    {ownerCourts.map(court => (
                                        <button key={court.id} className={`btn rounded-pill px-4 fw-bold ${selectedCourtId === court.id ? 'btn-primary shadow-sm' : 'btn-light border text-muted'}`} onClick={() => setSelectedCourtId(court.id)}>{court.name}</button>
                                    ))}
                                </div>
                                <div className="btn-group bg-light p-1 rounded-pill border">
                                    <button className={`btn rounded-pill border-0 fw-semibold ${timeFilter === 'all' ? 'btn-dark' : 'text-muted'}`} onClick={() => setTimeFilter('all')}>Toàn thời gian</button>
                                    <button className={`btn rounded-pill border-0 fw-semibold ${timeFilter === 'day' ? 'btn-dark' : 'text-muted'}`} onClick={() => setTimeFilter('day')}>Hôm nay</button>
                                    <button className={`btn rounded-pill border-0 fw-semibold ${timeFilter === 'week' ? 'btn-dark' : 'text-muted'}`} onClick={() => setTimeFilter('week')}>Tuần này</button>
                                    <button className={`btn rounded-pill border-0 fw-semibold ${timeFilter === 'month' ? 'btn-dark' : 'text-muted'}`} onClick={() => setTimeFilter('month')}>Tháng này</button>
                                </div>
                            </div>
                        )}

                        {activeTab === 'home' && (
                            <div className="row g-4 mb-4 animate__animated animate__fadeIn">
                                <div className="col-md-6"><div className="card border-0 shadow-sm rounded-4 p-4 text-center bg-white border-start border-5 border-primary h-100"><p className="text-muted fw-bold mb-1 text-uppercase">Tổng Doanh Thu</p><h2 className="fw-bold text-primary mb-0">{totalRevenue.toLocaleString('vi-VN')} ₫</h2></div></div>
                                <div className="col-md-6"><div className="card border-0 shadow-sm rounded-4 p-4 text-center bg-white border-start border-5 border-success h-100"><p className="text-muted fw-bold mb-1 text-uppercase">Tổng Số Đơn Đặt</p><h2 className="fw-bold text-success mb-0">{totalOrders} Đơn</h2></div></div>
                                <div className="col-lg-12"><div className="card border-0 shadow-sm rounded-4 p-4 h-100"><h6 className="fw-bold text-dark mb-4"><i className="bi bi-graph-up text-primary me-2"></i>Lưu lượng & Doanh thu</h6>
                                    {chartData.length === 0 ? <p className="text-muted text-center py-5">Không có dữ liệu.</p> : (
                                        <div style={{ width: '100%', height: 350 }}>
                                            <ResponsiveContainer><ComposedChart data={chartData}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="date" /><YAxis yAxisId="left" /><YAxis yAxisId="right" orientation="right" /><Tooltip /><Legend /><Bar yAxisId="left" dataKey="DoanhThu" fill="#005b9f" maxBarSize={50} radius={[4,4,0,0]} /><Line yAxisId="right" type="monotone" dataKey="SoDon" stroke="#28a745" strokeWidth={3} /></ComposedChart></ResponsiveContainer>
                                        </div>
                                    )}
                                </div></div>
                            </div>
                        )}

                        {activeTab === 'reports' && (() => {
                            // 1. Tính toán TỔNG CỘNG cho các cột
                            const totalOrders = timeSlotStats.reduce((sum, r) => sum + r.orders, 0);
                            const totalHours = timeSlotStats.reduce((sum, r) => sum + r.hours, 0);
                            const totalRevenue = timeSlotStats.reduce((sum, r) => sum + r.revenue, 0);

                            // 2. Hàm gom dữ liệu thật để Xuất CSV (có cả dòng Tổng)
                            const handleExportCSV = () => {
                                const headers = "Khung gio,So luot dat,Tong gio thue,Doanh thu (VND)";
                                const dataRows = timeSlotStats.map(r => `${r.name},${r.orders},${r.hours},${r.revenue}`);
                                
                                // Thêm dòng Tổng cộng vào cuối file CSV
                                dataRows.push(`TONG CONG,${totalOrders},${totalHours},${totalRevenue}`);
                                
                                exportCSV("Bao_Cao_Khung_Gio", headers, dataRows);
                            };

                            return (
                                <div className="animate__animated animate__fadeIn">
                                    <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">
                                        <div className="d-flex justify-content-between align-items-center mb-4">
                                            <h5 className="fw-bold text-dark m-0">1. Hiệu suất theo Khung Giờ</h5>
                                            {/* Đã sửa nút Xuất CSV để gọi đúng hàm có dữ liệu */}
                                            <button className="btn btn-outline-success btn-sm fw-bold shadow-sm" onClick={handleExportCSV}>
                                                <i className="bi bi-file-earmark-spreadsheet me-1"></i> Xuất CSV
                                            </button>
                                        </div>
                                        <div className="table-responsive border rounded-3">
                                            <table className="table table-hover align-middle mb-0 text-center">
                                                <thead className="table-light">
                                                    <tr>
                                                        <th className="text-start ps-4">Khung giờ</th>
                                                        <th>Số lượt đặt</th>
                                                        <th>Tổng giờ thuê</th>
                                                        <th className="text-end pe-4">Doanh thu (VNĐ)</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {timeSlotStats.map((r, i) => (
                                                        <tr key={i}>
                                                            <td className="text-start ps-4 fw-bold text-secondary">{r.name}</td>
                                                            <td>{r.orders} lượt</td>
                                                            <td className="text-primary fw-semibold">{r.hours}h</td>
                                                            <td className="text-end pe-4 fw-bold text-dark">{r.revenue.toLocaleString('vi-VN')} ₫</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                                {/* ĐÃ THÊM: Chân bảng (tfoot) chứa dòng TỔNG CỘNG */}
                                                <tfoot className="table-light">
                                                    <tr>
                                                        <td className="text-start ps-4 fw-bold text-dark">TỔNG CỘNG</td>
                                                        <td className="fw-bold text-danger">{totalOrders} lượt</td>
                                                        <td className="fw-bold text-danger">{totalHours}h</td>
                                                        <td className="text-end pe-4 fw-bold text-danger fs-5">{totalRevenue.toLocaleString('vi-VN')} ₫</td>
                                                    </tr>
                                                </tfoot>
                                            </table>
                                        </div>
                                    </div>
                                    
                                    <div className="card border-0 shadow-sm rounded-4 p-4">
                                        <div className="d-flex justify-content-between align-items-center mb-4">
                                            <h5 className="fw-bold text-dark m-0">2. Trạng thái Khách hàng</h5>
                                        </div>
                                        <div className="table-responsive border rounded-3">
                                            <table className="table table-hover align-middle mb-0 text-center">
                                                <thead className="table-light">
                                                    <tr>
                                                        <th className="text-start ps-4">Khách hàng</th>
                                                        <th>SĐT</th>
                                                        <th>Đơn</th>
                                                        <th>% Hủy</th>
                                                        <th>Chi Tiêu</th>
                                                        <th>Trạng thái</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {customerStats.map((c, i) => (
                                                        <tr key={i}>
                                                            <td className="text-start ps-4 fw-bold text-primary">{c.name}</td>
                                                            <td>{c.phone}</td>
                                                            <td>{c.totalOrders}</td>
                                                            <td className={c.cancelRate > 0 ? "text-danger fw-bold" : "text-success"}>{c.cancelRate}%</td>
                                                            <td className="fw-bold text-dark">{c.revenue.toLocaleString('vi-VN')} ₫</td>
                                                            <td><span className={`badge ${c.badgeClass} px-3 py-2 rounded-pill shadow-sm`}>{c.status}</span></td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}

                        {activeTab === 'approvals' && (
                            <div className="card border-0 shadow-sm rounded-4 p-4 animate__animated animate__fadeIn">
                                <h4 className="fw-bold mb-4 text-dark"><i className="bi bi-cart-check me-2 text-primary"></i>Danh sách Đơn đặt sân</h4>
                                <div className="table-responsive">
                                    <table className="table table-hover align-middle mb-0 text-center border">
                                        <thead className="table-light"><tr><th>Mã Đơn</th><th>Khách hàng</th><th>Sân</th><th>Giờ chơi</th><th>Tổng tiền</th><th>Trạng thái</th><th>Hành động</th></tr></thead>
                                        <tbody>
                                            {filteredBookings.map(b => (
                                                <tr key={b.booking_id}>
                                                    <td className="fw-bold text-secondary">#PZ-{b.booking_id}</td>
                                                    <td className="fw-semibold text-start text-primary">{b.customer_name}</td>
                                                    <td className="text-start"><div className="fw-bold text-dark">{b.court_name}</div><div className="badge bg-light text-primary border">{b.sub_court_name}</div></td>
                                                    <td><div className="small text-muted">{b.booking_date}</div><div className="fw-bold">{b.start_time} - {b.end_time}</div></td>
                                                    <td className="text-danger fw-bold">{Number(b.total_price).toLocaleString('vi-VN')} ₫</td>
                                                    <td>{b.status === 'PENDING' ? <span className="badge bg-warning text-dark px-3 py-2">Chờ thanh toán</span> : <span className="badge bg-success px-3 py-2">Đã thanh toán</span>}</td>
                                                    <td>{b.status === 'PENDING' && <button className="btn btn-sm btn-primary fw-bold" onClick={() => handleConfirmPayment(b.booking_id)}>Duyệt Tiền</button>}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {activeTab === 'courts' && (
                            <div className="animate__animated animate__fadeIn">
                                {!selectedConfigCourt ? (
                                    <div className="card border-0 shadow-sm rounded-4 p-4">
                                        <div className="d-flex justify-content-between mb-4 align-items-center">
                                            <h4 className="fw-bold text-dark m-0"><i className="bi bi-grid-1x2 me-2 text-primary"></i>Quản lý Sân thể thao</h4>
                                            <button className="btn btn-success fw-bold shadow-sm" onClick={() => setShowAddModal(true)}><i className="bi bi-plus-lg me-1"></i>Thêm sân mới</button>
                                        </div>
                                        <div className="table-responsive border rounded-3">
                                            <table className="table table-hover align-middle mb-0 text-center">
                                                <thead className="table-light"><tr><th className="text-start ps-4">Tên sân</th><th>Môn Thể Thao</th><th>Khu vực</th><th className="text-center">Hành động</th></tr></thead>
                                                <tbody>
                                                    {allCourts.map(c => (
                                                        <tr key={c.court_id}>
                                                            <td className="text-start ps-4 fw-bold text-primary fs-6">
                                                                {c.court_name}
                                                                {/* Hiện ảnh Thumbnail siêu nhỏ nếu có */}
                                                                {c.image_url && <img src={c.image_url} alt="Sân" className="ms-2 rounded border" style={{width: '40px', height: '30px', objectFit: 'cover'}} />}
                                                            </td>
                                                            <td><span className="badge bg-light text-dark border">{c.sport_type}</span></td>
                                                            <td className="text-muted small"><i className="bi bi-geo-alt me-1 text-danger"></i>{c.location}</td>
                                                            <td className="text-center">
                                                                <button className="btn btn-sm btn-outline-primary fw-bold rounded-pill px-3 shadow-sm me-2" onClick={() => handleLoadConfig(c)}><i className="bi bi-gear-fill me-1"></i> Cấu hình</button>
                                                                <button className="btn btn-sm btn-outline-warning fw-bold rounded-pill px-3 shadow-sm me-2" onClick={() => { setEditCourt({ ...c, description: c.description || '', image_url: c.image_url || '' }); setShowEditModal(true); }}><i className="bi bi-pencil-square"></i></button>
                                                                <button className="btn btn-sm btn-outline-danger fw-bold rounded-pill px-3 shadow-sm" onClick={() => handleDeleteCourt(c.court_id, c.court_name)}><i className="bi bi-trash-fill"></i></button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="card border-0 shadow-sm rounded-4 p-4">
                                        <div className="d-flex align-items-center mb-4 border-bottom pb-3 bg-light p-3 rounded-4">
                                            <button className="btn btn-white border rounded-circle me-3 shadow-sm" style={{width:'40px', height:'40px'}} onClick={() => setSelectedConfigCourt(null)}><i className="bi bi-arrow-left fw-bold"></i></button>
                                            <div><h4 className="fw-bold text-dark m-0">Cấu hình: <span className="text-primary">{selectedConfigCourt.court_name}</span></h4><p className="small text-muted mb-0">Thiết lập sân con và giá tiền</p></div>
                                            <button className="btn btn-primary ms-auto fw-bold px-4 py-2 rounded-pill shadow" onClick={handleSaveConfig} disabled={isSavingConfig}>{isSavingConfig ? 'Đang lưu...' : 'LƯU CẤU HÌNH'}</button>
                                        </div>

                                        <div className="row g-5">
                                            <div className="col-md-4 border-end">
                                                <h6 className="fw-bold mb-3">1. Danh sách Sân Con</h6>
                                                <div className="input-group mb-4 shadow-sm rounded-3 overflow-hidden">
                                                    <input type="text" className="form-control border-0 bg-light" placeholder="VD: Sân 1..." value={newSubCourtName} onChange={e=>setNewSubCourtName(e.target.value)} />
                                                    <button className="btn btn-success fw-bold" onClick={handleAddSubCourt}>THÊM</button>
                                                </div>
                                                <ul className="list-group list-group-flush border-top">
                                                    {subCourts.map((sc, idx) => (
                                                        <li key={idx} className="list-group-item d-flex justify-content-between align-items-center px-0 py-3 border-bottom">
                                                            <span className="fw-bold text-dark"><i className="bi bi-check-circle-fill text-success me-2"></i>{sc.sub_court_name}</span>
                                                            <button className="btn btn-sm btn-outline-danger rounded-circle" onClick={() => handleRemoveSubCourt(idx)}><i className="bi bi-trash-fill"></i></button>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>

                                            <div className="col-md-8">
                                                <h6 className="fw-bold mb-3">2. Cài đặt Bảng Giá</h6>
                                                <div className="bg-light p-3 rounded-4 mb-4 border border-warning border-opacity-50 shadow-sm">
                                                    <label className="form-label small fw-bold text-dark">Thiết lập giá hàng loạt</label>
                                                    <div className="row g-2 align-items-center">
                                                        <div className="col-4"><input type="number" className="form-control fw-bold text-danger" placeholder="Nhập giá (VNĐ)" value={bulkPrice} onChange={e=>setBulkPrice(e.target.value)} /></div>
                                                        <div className="col-auto text-muted fw-semibold">từ</div>
                                                        <div className="col-2"><select className="form-select fw-bold" value={bulkStart} onChange={e=>setBulkStart(e.target.value)}>{Array.from({length:24}, (_,i) => <option key={i} value={i}>{i}:00</option>)}</select></div>
                                                        <div className="col-auto text-muted fw-semibold">đến</div>
                                                        {/* FIX 3: Đổi select kết thúc lên tới 24h */}
                                                        <div className="col-2">
                                                            <select className="form-select fw-bold" value={bulkEnd} onChange={e=>setBulkEnd(e.target.value)}>
                                                                {Array.from({length:25}, (_,i) => <option key={i} value={i}>{i===24 ? '24:00' : `${i}:00`}</option>)}
                                                            </select>
                                                        </div>
                                                        <div className="col-auto ms-auto"><button className="btn btn-warning fw-bold text-dark" onClick={handleApplyBulkPrice}>Áp dụng</button></div>
                                                    </div>
                                                </div>

                                                <div className="d-flex flex-wrap gap-2">
                                                    {/* FIX 4: Đổi nhãn hiển thị thành 23h-24h cho dễ hiểu */}
                                                    {Array.from({length: 24}, (_, hour) => (
                                                        <div key={hour} className={`border rounded-4 p-2 text-center position-relative transition ${prices[hour] ? 'border-primary bg-primary bg-opacity-10 shadow-sm' : 'bg-white'}`} style={{ width: '90px' }}>
                                                            <div className={`fw-bold small ${prices[hour] ? 'text-primary' : 'text-muted'}`} style={{fontSize: '0.75rem'}}>{hour}h - {hour+1}h</div>
                                                            <input 
                                                                type="text" className={`form-control form-control-sm text-center border-0 bg-transparent p-0 mt-1 fw-bold ${prices[hour] ? 'text-danger' : 'text-muted'}`} style={{ fontSize: '0.85rem' }} placeholder="Đóng cửa"
                                                                value={prices[hour] ? (prices[hour]/1000) + 'k' : ''}
                                                                onChange={(e) => { const val = e.target.value.replace('k', '').replace(/[^0-9]/g, '') * 1000; setPrices(prev => ({...prev, [hour]: val || 0})); }}
                                                                onFocus={(e) => e.target.value = prices[hour] || ''}
                                                                onBlur={(e) => { const val = e.target.value; if(!val || val === '0') { const newP = {...prices}; delete newP[hour]; setPrices(newP); } else { setPrices(prev => ({...prev, [hour]: val})); } }}
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* POPUP THÊM SÂN (CÓ MÔ TẢ & ẢNH) */}
                        {showAddModal && (
                            <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
                                <div className="modal-dialog modal-dialog-centered modal-lg">
                                    <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden">
                                        <div className="modal-header text-white border-0 py-3" style={{ backgroundColor: '#198754' }}>
                                            <h5 className="modal-title fw-bold"><i className="bi bi-plus-circle-fill me-2"></i>Thêm Sân Mới</h5>
                                            <button type="button" className="btn-close btn-close-white" onClick={() => setShowAddModal(false)}></button>
                                        </div>
                                        <div className="modal-body p-4 bg-light">
                                            <div className="row g-3">
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-muted small">Tên Sân <span className="text-danger">*</span></label>
                                                    <input type="text" className="form-control border-0 shadow-sm py-2" placeholder="VD: Sân Bóng Lai Xá" value={newCourt.court_name} onChange={e => setNewCourt({...newCourt, court_name: e.target.value})} />
                                                </div>
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-muted small">Môn Thể Thao <span className="text-danger">*</span></label>
                                                    <select className="form-select border-0 shadow-sm py-2 fw-semibold" value={newCourt.sport_type} onChange={e => setNewCourt({...newCourt, sport_type: e.target.value})}>
                                                        <option value="Bóng đá">Bóng đá</option>
                                                        <option value="Cầu lông">Cầu lông</option>
                                                        <option value="Tennis">Tennis</option>
                                                        <option value="Pickleball">Pickleball</option>
                                                        <option value="Bóng rổ">Bóng rổ</option>
                                                    </select>
                                                </div>
                                                <div className="col-md-12">
                                                    <label className="form-label fw-bold text-muted small">Khu vực / Địa chỉ <span className="text-danger">*</span></label>
                                                    <input type="text" className="form-control border-0 shadow-sm py-2" placeholder="VD: Ngõ 2, Lai Xá, Hà Nội" value={newCourt.location} onChange={e => setNewCourt({...newCourt, location: e.target.value})} />
                                                </div>
                                                <div className="col-md-12">
                                                    <label className="form-label fw-bold text-muted small">Tải ảnh sân lên từ máy</label>
                                                    <input 
                                                        type="file" 
                                                        className="form-control border-0 shadow-sm py-2" 
                                                        accept="image/*" 
                                                        onChange={(e) => handleImageUpload(e, false)} 
                                                    />
                                                    {/* Hiện ảnh xem trước ngay sau khi tải lên thành công */}
                                                    {newCourt.image_url && (
                                                        <div className="mt-2 text-center">
                                                            <img src={newCourt.image_url} alt="Preview" className="rounded shadow-sm" style={{ height: '120px', objectFit: 'cover' }} />
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="col-md-12">
                                                    <label className="form-label fw-bold text-muted small">Mô tả chi tiết</label>
                                                    <textarea className="form-control border-0 shadow-sm py-2" rows="3" placeholder="Ví dụ: Sân cỏ nhân tạo mới thay, có nước uống miễn phí..." value={newCourt.description} onChange={e => setNewCourt({...newCourt, description: e.target.value})}></textarea>
                                                </div>
                                            </div>
                                            <button className="btn btn-success w-100 fw-bold py-2 shadow-sm rounded-pill mt-4" onClick={handleAddCourt}>LƯU SÂN MỚI</button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* POPUP SỬA SÂN */}
                        {showEditModal && (
                            <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
                                <div className="modal-dialog modal-dialog-centered modal-lg">
                                    <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden">
                                        <div className="modal-header text-white border-0 py-3" style={{ backgroundColor: '#ffc107', color: '#000' }}>
                                            <h5 className="modal-title fw-bold text-dark"><i className="bi bi-pencil-square me-2"></i>Sửa Thông Tin Sân</h5>
                                            <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
                                        </div>
                                        <div className="modal-body p-4 bg-light">
                                            <div className="row g-3">
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-muted small">Tên Sân <span className="text-danger">*</span></label>
                                                    <input type="text" className="form-control border-0 shadow-sm py-2" value={editCourt.court_name} onChange={e => setEditCourt({...editCourt, court_name: e.target.value})} />
                                                </div>
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-muted small">Môn Thể Thao <span className="text-danger">*</span></label>
                                                    <select className="form-select border-0 shadow-sm py-2 fw-semibold" value={editCourt.sport_type} onChange={e => setEditCourt({...editCourt, sport_type: e.target.value})}>
                                                        <option value="Bóng đá">Bóng đá</option>
                                                        <option value="Cầu lông">Cầu lông</option>
                                                        <option value="Tennis">Tennis</option>
                                                    </select>
                                                </div>
                                                <div className="col-md-12">
                                                    <label className="form-label fw-bold text-muted small">Địa chỉ <span className="text-danger">*</span></label>
                                                    <input type="text" className="form-control border-0 shadow-sm py-2" value={editCourt.location} onChange={e => setEditCourt({...editCourt, location: e.target.value})} />
                                                </div>
                                                <div className="col-md-12">
                                                    <label className="form-label fw-bold text-muted small">Cập nhật ảnh sân từ máy</label>
                                                    <input 
                                                        type="file" 
                                                        className="form-control border-0 shadow-sm py-2" 
                                                        accept="image/*" 
                                                        onChange={(e) => handleImageUpload(e, true)} 
                                                    />
                                                    {editCourt.image_url && (
                                                        <div className="mt-2 text-center">
                                                            <img src={editCourt.image_url} alt="Preview" className="rounded shadow-sm" style={{ height: '120px', objectFit: 'cover' }} />
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="col-md-12">
                                                    <label className="form-label fw-bold text-muted small">Mô tả</label>
                                                    <textarea className="form-control border-0 shadow-sm py-2" rows="3" value={editCourt.description} onChange={e => setEditCourt({...editCourt, description: e.target.value})}></textarea>
                                                </div>
                                            </div>
                                            <button className="btn btn-warning text-dark w-100 fw-bold py-2 shadow-sm rounded-pill mt-4" onClick={handleEditCourt}>CẬP NHẬT</button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                    </div>
                </div>
            </div>
        </div>
    );
};

export default OwnerDashboard;