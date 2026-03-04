import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import API from '../services/api';
import axios from 'axios';
import Header from '../components/Header';

const sportsList = ["Tất cả", "Bóng đá", "Cầu lông", "Tennis", "Pickleball", "Bóng rổ"];

const Home = () => {
    const [courts, setCourts] = useState([]);
    
    // States cho bộ lọc
    const [selectedSport, setSelectedSport] = useState('Tất cả'); 
    const [provinces, setProvinces] = useState([]);
    const [districts, setDistricts] = useState([]);
    const [selectedProvinceName, setSelectedProvinceName] = useState('');
    const [selectedDistrictName, setSelectedDistrictName] = useState('');
    
    const navigate = useNavigate();
    const location = useLocation();
    const user = JSON.parse(localStorage.getItem('user'));

    const searchParams = new URLSearchParams(location.search);
    const keywordFromHeader = searchParams.get('search') || '';

    // CHỈ CHẠY 1 LẦN: Tải danh sách sân và danh sách Tỉnh/Thành
    useEffect(() => {
        if (!user) { navigate('/login'); return; }

        const fetchCourts = async () => {
            try {
                const response = await API.get(`/courts/view?role_id=${user.role_id}`);
                if (response.data.success) {
                    setCourts(response.data.data);
                }
            } catch (err) { console.error('Lỗi tải sân'); }
        };

        const fetchProvinces = async () => {
            try {
                const res = await axios.get('https://provinces.open-api.vn/api/');
                setProvinces(res.data);
            } catch (err) { console.error('Lỗi tải Tỉnh Thành:', err); }
        };

        fetchCourts();
        fetchProvinces(); 
    }, [navigate]); // Không có biến nào dễ thay đổi ở đây -> KHÔNG BAO GIỜ NHÁY NỮA

    const handleProvinceChange = async (e) => {
        const provinceCode = e.target.value;
        const provName = e.target.options[e.target.selectedIndex].text;
        
        if (!provinceCode) {
            setSelectedProvinceName('');
            setSelectedDistrictName('');
            setDistricts([]);
            return;
        }

        const cleanProvName = provName.replace('Thành phố ', '').replace('Tỉnh ', '');
        setSelectedProvinceName(cleanProvName);
        setSelectedDistrictName(''); 

        try {
            const res = await axios.get(`https://provinces.open-api.vn/api/p/${provinceCode}?depth=2`);
            setDistricts(res.data.districts);
        } catch (err) { console.error('Lỗi tải Quận Huyện:', err); }
    };

    const handleDistrictChange = (e) => {
        const distName = e.target.options[e.target.selectedIndex].text;
        if (!e.target.value) {
            setSelectedDistrictName('');
            return;
        }
        const cleanDistName = distName.replace('Quận ', '').replace('Huyện ', '').replace('Thị xã ', '');
        setSelectedDistrictName(cleanDistName);
    };

    // TUYỆT CHIÊU useMemo: Tính toán dữ liệu lọc tức thì, không gây render lặp vòng
    const filteredCourts = useMemo(() => {
        let result = courts;

        if (selectedSport !== 'Tất cả') {
            result = result.filter(c => c.sport_type?.toLowerCase().includes(selectedSport.toLowerCase()));
        }

        if (keywordFromHeader) {
            const kw = keywordFromHeader.toLowerCase();
            result = result.filter(c => 
                c.court_name?.toLowerCase().includes(kw) || 
                c.location?.toLowerCase().includes(kw)
            );
        }

        if (selectedProvinceName) {
            result = result.filter(c => c.location?.toLowerCase().includes(selectedProvinceName.toLowerCase()));
        }
        if (selectedDistrictName) {
            result = result.filter(c => c.location?.toLowerCase().includes(selectedDistrictName.toLowerCase()));
        }

        return result;
    }, [courts, selectedSport, keywordFromHeader, selectedProvinceName, selectedDistrictName]);

    return (
        <div className="bg-light min-vh-100 pb-5">
            <Header />

            <div className="bg-white border-bottom py-3 d-none d-md-block shadow-sm">
                <div className="container d-flex justify-content-center gap-3">
                    {sportsList.map(sport => (
                        <button 
                            key={sport}
                            className={`btn rounded-pill px-4 fw-semibold transition ${selectedSport === sport ? 'btn-primary shadow' : 'btn-outline-secondary'}`}
                            onClick={() => setSelectedSport(sport)}
                        >
                            {sport}
                        </button>
                    ))}
                </div>
            </div>

            <div className="position-relative" style={{ height: '400px', backgroundImage: 'url(https://images.unsplash.com/photo-1579952363873-27f3bade9f55?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
                <div className="position-absolute top-0 start-0 w-100 h-100" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}></div>
                <div className="container position-relative h-100 d-flex flex-column justify-content-center text-white pb-5">
                    <h1 className="fw-bold display-4 mb-3">Compare The Best Courts !</h1>
                    <p className="fs-5 opacity-75">Tìm kiếm và đặt ngay sân thể thao phù hợp nhất với bạn.</p>
                </div>
            </div>

            <div className="container" style={{ marginTop: '-45px', position: 'relative', zIndex: 10 }}>
                <div className="bg-white p-2 rounded-4 shadow-lg border">
                    <div className="row g-2 align-items-center">
                        <div className="col-md-4">
                            <div className="form-floating">
                                <select className="form-select border-0 bg-light fw-semibold text-primary" id="provinceSelect" onChange={handleProvinceChange}>
                                    <option value="">Tất cả Tỉnh/Thành</option>
                                    {provinces.map(prov => (
                                        <option key={prov.code} value={prov.code}>{prov.name}</option>
                                    ))}
                                </select>
                                <label htmlFor="provinceSelect" className="text-muted"><i className="bi bi-geo-alt me-2"></i>Bạn muốn chơi ở đâu?</label>
                            </div>
                        </div>
                        <div className="col-md-5 border-start">
                            <div className="form-floating">
                                <select className="form-select border-0 bg-light fw-semibold text-primary" id="districtSelect" onChange={handleDistrictChange} disabled={districts.length === 0}>
                                    <option value="">Tất cả Quận/Huyện</option>
                                    {districts.map(dist => (
                                        <option key={dist.code} value={dist.code}>{dist.name}</option>
                                    ))}
                                </select>
                                <label htmlFor="districtSelect" className="text-muted"><i className="bi bi-map me-2"></i>Chọn Quận/Huyện</label>
                            </div>
                        </div>
                        <div className="col-md-3">
                            <button className="btn w-100 h-100 py-3 fw-bold fs-5 text-white rounded-3 shadow" style={{ backgroundColor: '#005b9f' }} onClick={() => document.getElementById('court-list').scrollIntoView({behavior: 'smooth'})}>
                                Tìm Kiếm
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div id="court-list" className="container mt-5 pt-4 pb-5">
                <div className="d-flex justify-content-between align-items-end mb-4 border-bottom pb-3">
                    <div>
                        <h3 className="fw-bold mb-1 text-dark">Explore Courts</h3>
                        <p className="text-muted mb-0">Hiển thị {filteredCourts.length} sân phù hợp</p>
                    </div>
                </div>

                <div className="row g-4">
                    {filteredCourts.length === 0 ? (
                        <div className="col-12 text-center text-muted py-5">
                            <i className="bi bi-search" style={{ fontSize: '3rem', opacity: 0.2 }}></i>
                            <h5 className="mt-3">Không tìm thấy sân nào phù hợp với bộ lọc.</h5>
                            <button className="btn btn-link" onClick={() => {setSelectedSport('Tất cả'); setSelectedProvinceName(''); document.getElementById('provinceSelect').value=''; navigate('/home');}}>Xóa bộ lọc</button>
                        </div>
                    ) : (
                        filteredCourts.map((court) => (
                            <div className="col-md-3" key={court.court_id}>
                                <div className="card h-100 border-0 shadow-sm rounded-4 overflow-hidden position-relative hover-shadow transition">
                                    <div style={{ height: '200px', overflow: 'hidden' }}>
                                        {/* ĐÃ FIX: Tự động lấy ảnh từ DB, nếu trống sẽ dùng ảnh mặc định */}
                                        <img 
                                            src={court.image_url || "https://images.unsplash.com/photo-1526232761682-d26e03ac148e?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80"} 
                                            className="w-100 h-100 object-fit-cover" 
                                            alt={court.court_name} 
                                        />
                                    </div>
                                    <div className="card-body">
                                        <h5 className="card-title fw-bold mb-1 text-truncate text-dark">{court.court_name}</h5>
                                        <span className="badge bg-light text-primary border border-primary small fw-semibold mb-2">{court.sport_type}</span>
                                        <p className="card-text text-secondary small mb-3 text-truncate"><i className="bi bi-geo-alt text-danger me-1"></i>{court.location}</p>
                                        <button className="btn w-100 rounded-3 fw-semibold text-white shadow-sm" style={{ backgroundColor: '#005b9f' }} onClick={() => navigate(`/court/${court.court_id}`, { state: { court } })}>
                                            Xem & Đặt lịch
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default Home;