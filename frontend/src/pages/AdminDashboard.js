import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart } from 'recharts';
import API from '../services/api';
import Header from '../components/Header';

const AdminDashboard = () => {
    const navigate = useNavigate();
    const [user] = useState(() => JSON.parse(localStorage.getItem('user')));
    
    // States Tab & Data
    const [activeTab, setActiveTab] = useState('dashboard');
    const [allCourts, setAllCourts] = useState([]);
    const [allUsers, setAllUsers] = useState([]);
    const [allBookings, setAllBookings] = useState([]);

    // States Bộ lọc
    const [timeFilter, setTimeFilter] = useState('all');
    const [sportFilter, setSportFilter] = useState('Tất cả');

    // States Modal
    const [showEditModal, setShowEditModal] = useState(false);
    const [editCourt, setEditCourt] = useState(null);

    useEffect(() => {
        if (!user || user.role_id !== 1) { alert('Quyền truy cập bị từ chối!'); navigate('/login'); return; }
        fetchData();
    }, [navigate, user]);

    const fetchData = async () => {
        try {
            const resCourts = await API.get('/courts/list/all');
            if (resCourts.data.success) setAllCourts(resCourts.data.data);

            const resAdmin = await API.get('/admin/dashboard-data');
            if (resAdmin.data.success) {
                setAllUsers(resAdmin.data.users);
                setAllBookings(resAdmin.data.bookings);
            }
        } catch (error) { console.error('Lỗi lấy dữ liệu Admin:', error); }
    };

    // -----------------------------------------------------
    // LOGIC BỘ LỌC ĐA CHIỀU & PHÂN LOẠI DỮ LIỆU
    // -----------------------------------------------------
    const filteredBookings = useMemo(() => {
        let result = allBookings;
        if (sportFilter !== 'Tất cả') result = result.filter(b => b.sport_type === sportFilter);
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
    }, [allBookings, sportFilter, timeFilter]);

    const activeCourtsList = useMemo(() => {
        let list = allCourts.filter(c => c.status !== -1);
        if (sportFilter !== 'Tất cả') list = list.filter(c => c.sport_type === sportFilter);
        return list;
    }, [allCourts, sportFilter]);

    const deletedCourtsList = useMemo(() => allCourts.filter(c => c.status === -1), [allCourts]);

    // Các con số thống kê Dashboard
    const totalRevenue = filteredBookings.filter(b => b.status !== 'CANCELLED').reduce((sum, b) => sum + Number(b.total_price), 0);
    const totalOrders = filteredBookings.filter(b => b.status !== 'CANCELLED').length;
    const activeCourtsCount = activeCourtsList.filter(c => c.status === 1).length;
    const pendingOwners = allUsers.filter(u => u.role_id === 2 && u.status === 0);

    // Dữ liệu Biểu đồ
    const chartData = useMemo(() => {
        const dateMap = {};
        filteredBookings.forEach(b => {
            if (b.status === 'CANCELLED') return;
            const d = new Date(b.booking_date).toLocaleDateString('vi-VN');
            if (!dateMap[d]) dateMap[d] = { date: d, DoanhThu: 0, SoDon: 0 };
            dateMap[d].DoanhThu += Number(b.total_price); dateMap[d].SoDon += 1;
        });
        return Object.values(dateMap).sort((a, b) => {
            const [d1, m1, y1] = a.date.split('/'); const [d2, m2, y2] = b.date.split('/');
            return new Date(y1, m1-1, d1) - new Date(y2, m2-1, d2);
        });
    }, [filteredBookings]);

    // -----------------------------------------------------
    // BÁO CÁO THỐNG KÊ CHI TIẾT (NÂNG CẤP)
    // -----------------------------------------------------
    // 1. Báo cáo theo Môn Thể Thao
    const sportReportData = useMemo(() => {
        const stats = { 'Bóng đá': { orders: 0, rev: 0 }, 'Cầu lông': { orders: 0, rev: 0 }, 'Tennis': { orders: 0, rev: 0 }, 'Pickleball': { orders: 0, rev: 0 }, 'Bóng rổ': { orders: 0, rev: 0 } };
        filteredBookings.forEach(b => {
            if (b.status === 'CANCELLED' || !stats[b.sport_type]) return;
            stats[b.sport_type].orders += 1; stats[b.sport_type].rev += Number(b.total_price);
        });
        return Object.entries(stats).map(([name, data]) => ({ 
            name, 
            ...data,
            percent: totalRevenue > 0 ? ((data.rev / totalRevenue) * 100).toFixed(1) : 0
        })).filter(s => s.orders > 0);
    }, [filteredBookings, totalRevenue]);

    // 2. Báo cáo Hiệu suất chi tiết từng Cụm Sân
    const courtReportData = useMemo(() => {
        const map = {};
        filteredBookings.forEach(b => {
            const key = b.court_id;
            if (!map[key]) {
                map[key] = { id: b.court_id, name: b.court_name, sport: b.sport_type, totalOrders: 0, cancelledOrders: 0, rev: 0 };
            }
            map[key].totalOrders += 1;
            if (b.status === 'CANCELLED') map[key].cancelledOrders += 1;
            else map[key].rev += Number(b.total_price);
        });
        return Object.values(map).map(c => ({
            ...c,
            successOrders: c.totalOrders - c.cancelledOrders,
            cancelRate: c.totalOrders > 0 ? Math.round((c.cancelledOrders / c.totalOrders) * 100) : 0
        })).sort((a, b) => b.rev - a.rev);
    }, [filteredBookings]);

    // -----------------------------------------------------
    // CÁC HÀM XỬ LÝ API & XUẤT FILE
    // -----------------------------------------------------
    const handleToggleUserStatus = async (userId, currentStatus) => {
        const newStatus = currentStatus === 1 ? 0 : 1;
        const msg = newStatus === 1 ? "Duyệt/Mở khóa tài khoản này?" : "Khóa tài khoản này?";
        if (window.confirm(msg)) {
            await API.put(`/admin/toggle-user-status/${userId}`, { status: newStatus });
            fetchData();
        }
    };

    const handleDeleteCourt = async (courtId) => {
        if (window.confirm("Chuyển cụm sân này vào thùng rác?")) {
            await API.delete(`/admin/delete-court/${courtId}`);
            fetchData();
        }
    };

    const handleRestoreCourt = async (courtId) => {
        if (window.confirm("Khôi phục lại cụm sân này?")) {
            await API.put(`/admin/restore-court/${courtId}`);
            fetchData();
        }
    };

    const handleUpdateCourt = async () => {
        await API.put(`/admin/update-court/${editCourt.court_id}`, editCourt);
        alert('Cập nhật thành công!');
        setShowEditModal(false);
        fetchData();
    };

    const exportCSV = (type) => {
        let csvContent = "data:text/csv;charset=utf-8,\uFEFF";
        let filename = "";

        if (type === 'sport') {
            if (sportReportData.length === 0) return alert("Không có dữ liệu!");
            csvContent += "Mon the thao,So luot dat,Doanh thu (VND),Ti trong (%)\n";
            sportReportData.forEach(r => csvContent += `${r.name},${r.orders},${r.rev},${r.percent}%\n`);
            csvContent += `TONG CONG,${totalOrders},${totalRevenue},100%`;
            filename = "Bao_Cao_Theo_Mon.csv";
        } else {
            if (courtReportData.length === 0) return alert("Không có dữ liệu!");
            csvContent += "Ma San,Ten San,Mon The Thao,Tong Don,Don Huy,Ti Le Huy (%),Doanh Thu (VND)\n";
            courtReportData.forEach(c => csvContent += `#${c.id},${c.name},${c.sport},${c.totalOrders},${c.cancelledOrders},${c.cancelRate}%,${c.rev}\n`);
            filename = "Bao_Cao_Hieu_Suat_San.csv";
        }

        const link = document.createElement("a");
        link.href = encodeURI(csvContent); link.download = filename;
        link.click();
    };

    return (
        <div className="bg-light min-vh-100 pb-5">
            <Header />
            <div className="container-fluid mt-4 px-4">
                <div className="row">
                    
                    {/* SIDEBAR ADMIN */}
                    <div className="col-md-3 col-lg-2 mb-4">
                        <div className="card border-0 shadow-sm rounded-4 overflow-hidden sticky-top" style={{ top: '90px' }}>
                            <div className="bg-danger text-white p-3 text-center"><h6 className="mb-0 fw-bold text-uppercase"><i className="bi bi-shield-lock-fill me-2"></i>QUẢN TRỊ</h6></div>
                            <div className="list-group list-group-flush">
                                <button className={`list-group-item py-3 fw-semibold border-0 ${activeTab === 'dashboard' ? 'active bg-danger text-white' : 'text-dark'}`} onClick={() => setActiveTab('dashboard')}><i className="bi bi-speedometer2 me-2"></i> Tổng quan</button>
                                <button className={`list-group-item py-3 fw-semibold border-0 ${activeTab === 'approvals' ? 'active bg-danger text-white' : 'text-dark'} d-flex justify-content-between`} onClick={() => setActiveTab('approvals')}>
                                    <span><i className="bi bi-person-check-fill me-2"></i> Phê duyệt</span> {pendingOwners.length > 0 && <span className="badge bg-warning text-dark rounded-pill">{pendingOwners.length}</span>}
                                </button>
                                <button className={`list-group-item py-3 fw-semibold border-0 ${activeTab === 'users' ? 'active bg-danger text-white' : 'text-dark'}`} onClick={() => setActiveTab('users')}><i className="bi bi-people-fill me-2"></i> Người dùng</button>
                                <button className={`list-group-item py-3 fw-semibold border-0 ${activeTab === 'courts' ? 'active bg-danger text-white' : 'text-dark'}`} onClick={() => setActiveTab('courts')}><i className="bi bi-building me-2"></i> Quản lý Cụm sân</button>
                                <button className={`list-group-item py-3 fw-semibold border-0 ${activeTab === 'reports' ? 'active bg-danger text-white' : 'text-dark'}`} onClick={() => setActiveTab('reports')}><i className="bi bi-file-earmark-bar-graph me-2"></i> Báo cáo & Xuất file</button>
                                <button className={`list-group-item py-3 fw-semibold border-0 ${activeTab === 'recycle' ? 'active bg-danger text-white' : 'text-dark'} d-flex justify-content-between`} onClick={() => setActiveTab('recycle')}>
                                    <span><i className="bi bi-trash3-fill me-2"></i> Thùng rác</span> {deletedCourtsList.length > 0 && <span className="badge bg-secondary rounded-pill">{deletedCourtsList.length}</span>}
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="col-md-9 col-lg-10">
                        
                        {/* BỘ LỌC CHUNG */}
                        {(activeTab === 'dashboard' || activeTab === 'reports' || activeTab === 'courts') && (
                            <div className="card border-0 shadow-sm rounded-4 p-3 mb-4 bg-white d-flex flex-wrap flex-row justify-content-between align-items-center gap-3">
                                <div className="d-flex gap-2 overflow-auto">
                                    {['Tất cả', 'Bóng đá', 'Cầu lông', 'Tennis', 'Pickleball', 'Bóng rổ'].map(sport => (
                                        <button key={sport} className={`btn rounded-pill px-4 fw-bold ${sportFilter === sport ? 'btn-primary shadow-sm' : 'btn-light border text-muted'}`} onClick={() => setSportFilter(sport)}>{sport}</button>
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

                        {/* CÁC TAB KHÁC (GIỮ NGUYÊN) */}
                        {activeTab === 'dashboard' && (
                            <div className="row g-4 animate__animated animate__fadeIn">
                                <div className="col-md-3"><div className="card shadow-sm rounded-4 p-4 text-center border-start border-5 border-info h-100"><p className="text-muted fw-bold mb-1">TỔNG USER</p><h3 className="fw-bold text-info mb-0">{allUsers.length}</h3></div></div>
                                <div className="col-md-3"><div className="card shadow-sm rounded-4 p-4 text-center border-start border-5 border-success h-100"><p className="text-muted fw-bold mb-1">SÂN HOẠT ĐỘNG</p><h3 className="fw-bold text-success mb-0">{activeCourtsCount}</h3></div></div>
                                <div className="col-md-3"><div className="card shadow-sm rounded-4 p-4 text-center border-start border-5 border-warning h-100"><p className="text-muted fw-bold mb-1">LƯỢT ĐẶT SÂN</p><h3 className="fw-bold text-warning mb-0">{totalOrders}</h3></div></div>
                                <div className="col-md-3"><div className="card shadow-sm rounded-4 p-4 text-center border-start border-5 border-danger h-100"><p className="text-muted fw-bold mb-1">TỔNG DOANH THU</p><h3 className="fw-bold text-danger mb-0">{totalRevenue.toLocaleString()} ₫</h3></div></div>
                                
                                <div className="col-lg-12"><div className="card shadow-sm rounded-4 p-4 h-100"><h6 className="fw-bold text-dark mb-4">Biểu đồ Lượng đặt sân & Doanh thu</h6>
                                    {chartData.length === 0 ? <p className="text-muted text-center py-5">Chưa có dữ liệu.</p> : (
                                        <div style={{ width: '100%', height: 350 }}><ResponsiveContainer><ComposedChart data={chartData}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="date"/><YAxis yAxisId="left"/><YAxis yAxisId="right" orientation="right"/><Tooltip/><Legend/><Bar yAxisId="left" dataKey="DoanhThu" name="Doanh Thu (VNĐ)" fill="#dc3545" maxBarSize={50} radius={[4,4,0,0]}/><Line yAxisId="right" type="monotone" dataKey="SoDon" name="Lượt Đặt" stroke="#0dcaf0" strokeWidth={3}/></ComposedChart></ResponsiveContainer></div>
                                    )}
                                </div></div>
                            </div>
                        )}

                        {activeTab === 'approvals' && (
                            <div className="card border-0 shadow-sm rounded-4 p-4 animate__animated animate__fadeIn">
                                <h4 className="fw-bold text-dark mb-4"><i className="bi bi-person-check-fill me-2 text-warning"></i>Phê duyệt Chủ Sân mới</h4>
                                <div className="table-responsive border rounded-3"><table className="table table-hover align-middle mb-0 text-center"><thead className="table-light"><tr><th>Họ Tên</th><th>Email</th><th>SĐT</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>
                                    {pendingOwners.length === 0 ? <tr><td colSpan="5" className="py-4 text-muted">Không có yêu cầu chờ duyệt.</td></tr> : pendingOwners.map(u => (
                                        <tr key={u.user_id}>
                                            <td className="fw-bold text-primary">{u.full_name}</td><td>{u.email}</td><td>{u.phone}</td>
                                            <td><span className="badge bg-warning text-dark">Chờ duyệt</span></td>
                                            <td><button className="btn btn-sm btn-success fw-bold" onClick={() => handleToggleUserStatus(u.user_id, 0)}>Phê duyệt</button></td>
                                        </tr>
                                    ))}
                                </tbody></table></div>
                            </div>
                        )}

                        {activeTab === 'users' && (
                            <div className="card border-0 shadow-sm rounded-4 p-4 animate__animated animate__fadeIn">
                                <h4 className="fw-bold text-dark mb-4"><i className="bi bi-people-fill me-2 text-primary"></i>Danh sách Tài khoản</h4>
                                <div className="table-responsive border rounded-3"><table className="table table-hover align-middle mb-0 text-center"><thead className="table-light"><tr><th>ID</th><th>Họ Tên</th><th>Email</th><th>Vai trò</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>
                                    {allUsers.map(u => (
                                        <tr key={u.user_id}>
                                            <td className="text-secondary fw-bold">#{u.user_id}</td>
                                            <td className="fw-bold">{u.full_name}</td><td>{u.email}</td>
                                            <td>{u.role_id === 1 ? <span className="badge bg-danger">Admin</span> : u.role_id === 2 ? <span className="badge bg-primary">Chủ Sân</span> : <span className="badge bg-secondary">Khách Hàng</span>}</td>
                                            <td>{u.status === 1 ? <span className="badge bg-success">Hoạt động</span> : <span className="badge bg-danger">Bị khóa</span>}</td>
                                            <td>{u.role_id !== 1 && ( <button className={`btn btn-sm fw-bold ${u.status === 1 ? 'btn-outline-danger' : 'btn-outline-success'}`} onClick={() => handleToggleUserStatus(u.user_id, u.status)}>{u.status === 1 ? 'Khóa' : 'Mở Khóa'}</button>)}</td>
                                        </tr>
                                    ))}
                                </tbody></table></div>
                            </div>
                        )}

                        {activeTab === 'courts' && (
                            <div className="card border-0 shadow-sm rounded-4 p-4 animate__animated animate__fadeIn">
                                <h4 className="fw-bold text-dark mb-4"><i className="bi bi-building me-2 text-danger"></i>Quản lý Cụm sân hoạt động</h4>
                                <div className="table-responsive border rounded-3"><table className="table table-hover align-middle mb-0 text-center"><thead className="table-light"><tr><th>Mã Sân</th><th className="text-start">Tên sân</th><th>Thể loại</th><th>Trạng thái</th><th>Hành động</th></tr></thead><tbody>
                                    {activeCourtsList.length === 0 ? <tr><td colSpan="5" className="py-4 text-muted">Không có sân nào.</td></tr> : activeCourtsList.map(c => (
                                        <tr key={c.court_id}>
                                            <td className="fw-bold text-secondary">#{c.court_id}</td>
                                            <td className="text-start fw-bold text-primary">{c.court_name}</td>
                                            <td><span className="badge bg-light text-dark border">{c.sport_type}</span></td>
                                            <td>{c.status === 1 ? <span className="badge bg-success">Hoạt động</span> : <span className="badge bg-danger">Tạm Khóa</span>}</td>
                                            <td>
                                                <button className="btn btn-sm btn-outline-warning fw-bold me-2" onClick={() => {setEditCourt(c); setShowEditModal(true);}}><i className="bi bi-pencil-square"></i></button>
                                                <button className="btn btn-sm btn-outline-danger fw-bold" onClick={() => handleDeleteCourt(c.court_id)}><i className="bi bi-trash"></i></button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody></table></div>
                            </div>
                        )}

                        {activeTab === 'recycle' && (
                            <div className="card border-0 shadow-sm rounded-4 p-4 animate__animated animate__fadeIn bg-light">
                                <h4 className="fw-bold text-dark mb-4"><i className="bi bi-trash3-fill me-2 text-secondary"></i>Thùng rác (Sân đã xóa)</h4>
                                <div className="table-responsive border rounded-3 bg-white"><table className="table table-hover align-middle mb-0 text-center"><thead className="table-light"><tr><th>Mã Sân</th><th className="text-start">Tên sân</th><th>Thể loại</th><th>Trạng thái</th><th>Hành động</th></tr></thead><tbody>
                                    {deletedCourtsList.length === 0 ? <tr><td colSpan="5" className="py-4 text-muted">Thùng rác trống.</td></tr> : deletedCourtsList.map(c => (
                                        <tr key={c.court_id}>
                                            <td className="fw-bold text-muted">#{c.court_id}</td>
                                            <td className="text-start fw-bold text-muted"><del>{c.court_name}</del></td>
                                            <td><span className="badge bg-secondary border">{c.sport_type}</span></td>
                                            <td><span className="badge bg-dark">Đã xóa</span></td>
                                            <td><button className="btn btn-sm btn-success fw-bold shadow-sm" onClick={() => handleRestoreCourt(c.court_id)}><i className="bi bi-arrow-counterclockwise me-1"></i> Khôi phục</button></td>
                                        </tr>
                                    ))}
                                </tbody></table></div>
                            </div>
                        )}

                        {/* TAB BÁO CÁO (ĐÃ ĐƯỢC LÀM MỚI TOÀN BỘ) */}
                        {activeTab === 'reports' && (
                            <div className="animate__animated animate__fadeIn">
                                
                                {/* Bảng 1: Theo Môn Thể Thao */}
                                <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">
                                    <div className="d-flex justify-content-between align-items-center mb-4">
                                        <h5 className="fw-bold text-dark m-0">1. Phân bổ Doanh thu theo Môn thể thao</h5>
                                        <button className="btn btn-success btn-sm fw-bold shadow-sm" onClick={() => exportCSV('sport')}><i className="bi bi-file-earmark-excel me-1"></i>Xuất Excel</button>
                                    </div>
                                    <div className="table-responsive border rounded-3">
                                        <table className="table table-hover align-middle mb-0 text-center">
                                            <thead className="table-light">
                                                <tr><th className="text-start ps-4">Môn Thể Thao</th><th>Số Lượt Đặt</th><th>Tỉ trọng (%)</th><th className="text-end pe-4">Doanh Thu (VNĐ)</th></tr>
                                            </thead>
                                            <tbody>
                                                {sportReportData.map((r, i) => ( 
                                                    <tr key={i}>
                                                        <td className="text-start ps-4 fw-bold text-primary">{r.name}</td>
                                                        <td>{r.orders} lượt</td>
                                                        <td className="fw-bold text-secondary">{r.percent}%</td>
                                                        <td className="text-end pe-4 fw-bold">{r.rev.toLocaleString()} ₫</td>
                                                    </tr> 
                                                ))}
                                            </tbody>
                                            <tfoot className="table-light">
                                                <tr>
                                                    <td className="text-start ps-4 fw-bold text-dark">TỔNG CỘNG</td>
                                                    <td className="fw-bold text-danger">{totalOrders} lượt</td>
                                                    <td className="fw-bold text-danger">100%</td>
                                                    <td className="text-end pe-4 fw-bold text-danger fs-5">{totalRevenue.toLocaleString()} ₫</td>
                                                </tr>
                                            </tfoot>
                                        </table>
                                    </div>
                                </div>

                                {/* Bảng 2: Theo Hiệu Suất Từng Sân */}
                                <div className="card border-0 shadow-sm rounded-4 p-4">
                                    <div className="d-flex justify-content-between align-items-center mb-4">
                                        <h5 className="fw-bold text-dark m-0">2. Báo cáo Hiệu suất từng Cụm Sân</h5>
                                        <button className="btn btn-primary btn-sm fw-bold shadow-sm" onClick={() => exportCSV('court')}><i className="bi bi-file-earmark-excel me-1"></i>Xuất Excel</button>
                                    </div>
                                    <div className="table-responsive border rounded-3">
                                        <table className="table table-hover align-middle mb-0 text-center">
                                            <thead className="table-light">
                                                <tr>
                                                    <th className="text-start ps-4">Cụm Sân</th>
                                                    <th>Môn</th>
                                                    <th>Tổng Đơn</th>
                                                    <th>Đơn Hủy</th>
                                                    <th>Tỉ lệ Hủy</th>
                                                    <th className="text-end pe-4">Doanh Thu Thực Tế</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {courtReportData.map((c, i) => (
                                                    <tr key={i}>
                                                        <td className="text-start ps-4 fw-bold text-dark">
                                                            <div className="text-primary">{c.name}</div>
                                                            <div className="small text-muted">Mã: #{c.id}</div>
                                                        </td>
                                                        <td><span className="badge bg-light text-dark border">{c.sport}</span></td>
                                                        <td className="fw-semibold">{c.totalOrders}</td>
                                                        <td className={c.cancelledOrders > 0 ? 'text-danger fw-bold' : ''}>{c.cancelledOrders}</td>
                                                        <td className={c.cancelRate > 20 ? 'text-danger fw-bold' : 'text-success'}>{c.cancelRate}%</td>
                                                        <td className="text-end pe-4 fw-bold text-dark">{c.rev.toLocaleString()} ₫</td>
                                                    </tr>
                                                ))}
                                                {courtReportData.length === 0 && (
                                                    <tr><td colSpan="6" className="py-4 text-muted">Chưa có dữ liệu đặt sân.</td></tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                            </div>
                        )}

                        {/* MODAL SỬA SÂN */}
                        {showEditModal && editCourt && (
                            <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
                                <div className="modal-dialog modal-dialog-centered modal-lg"><div className="modal-content rounded-4 border-0">
                                    <div className="modal-header bg-warning py-3"><h5 className="modal-title fw-bold">Sửa thông tin Cụm Sân (Admin)</h5><button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button></div>
                                    <div className="modal-body p-4 row g-3">
                                        <div className="col-md-6"><label className="form-label small fw-bold text-muted">Tên Sân</label><input type="text" className="form-control" value={editCourt.court_name} onChange={e=>setEditCourt({...editCourt, court_name: e.target.value})} /></div>
                                        <div className="col-md-6"><label className="form-label small fw-bold text-muted">Trạng thái</label><select className="form-select" value={editCourt.status} onChange={e=>setEditCourt({...editCourt, status: parseInt(e.target.value)})}> <option value={1}>Hoạt động</option> <option value={0}>Tạm khóa</option> </select></div>
                                        <div className="col-md-12"><button className="btn btn-warning w-100 fw-bold mt-3" onClick={handleUpdateCourt}>LƯU THAY ĐỔI</button></div>
                                    </div>
                                </div></div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
export default AdminDashboard;