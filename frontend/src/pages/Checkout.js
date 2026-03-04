import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';

const Checkout = () => {
    const { bookingId } = useParams();
    const { state } = useLocation();
    const navigate = useNavigate();
    
    const [timeLeft, setTimeLeft] = useState(300);
    const [imagePreview, setImagePreview] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        if (!state) {
            navigate('/home');
            return;
        }
        
        const timer = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    alert("⏳ Đã hết thời gian giữ sân! Đơn của bạn đã bị hủy, vui lòng đặt lại.");
                    navigate('/home');
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [state, navigate]);

    if (!state) return null;

    const { totalAmount, courtName, slot, date, customerName, customerPhone, ownerBank } = state;
    const formattedDate = date.split('-').reverse().join('/');

    const bankId = ownerBank?.bank_name || "MB"; 
    const accountNo = ownerBank?.bank_account || "0123456789"; 
    const accountName = ownerBank?.bank_owner_name || "CHỦ SÂN PLAYZONE"; 
    const qrUrl = `https://img.vietqr.io/image/${bankId}-${accountNo}-compact2.png?amount=${totalAmount}&addInfo=Thanh toan san ${bookingId}&accountName=${accountName}`;

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleConfirmPayment = () => {
        if (!imagePreview) {
            alert('Vui lòng tải lên hình ảnh biên lai chuyển khoản trước khi xác nhận!');
            return;
        }
        
        setIsProcessing(true);
        setTimeout(() => {
            alert('🎉 Đã gửi thông tin! Vui lòng chờ Chủ sân xác nhận tiền và duyệt đơn.');
            navigate('/home'); 
        }, 1500);
    };

    return (
        <div className="container-fluid min-vh-100 bg-light d-flex align-items-center justify-content-center py-5">
            <div className="card shadow-lg border-0 rounded-4 overflow-hidden" style={{ maxWidth: '1000px', width: '100%' }}>
                <div className="row g-0">
                    
                    <div className="col-md-5 text-white p-5 d-flex flex-column" style={{ backgroundColor: '#005b9f' }}>
                        <div className="mb-auto">
                            <h3 className="fw-bold mb-4 d-flex align-items-center">
                                <i className="bi bi-shield-check me-2 fs-2"></i> Thanh Toán
                            </h3>
                            
                            <div className="bg-white bg-opacity-10 p-4 rounded-4 mb-4">
                                <p className="mb-1 text-white-50 small text-uppercase fw-bold">Mã Đơn Đặt Sân</p>
                                <h4 className="fw-bold mb-0">#PZ-{bookingId}</h4>
                            </div>

                            <div className="mb-4">
                                <p className="mb-1 text-white-50 small">Khách hàng</p>
                                <h6 className="fw-bold">{customerName} - {customerPhone}</h6>
                            </div>
                            <div className="mb-4">
                                <p className="mb-1 text-white-50 small">Sân thể thao</p>
                                <h6 className="fw-bold">{courtName}</h6>
                            </div>
                            <div className="mb-4">
                                <p className="mb-1 text-white-50 small">Thời gian chơi</p>
                                <h6 className="fw-bold">{slot.start_time}:00 - {slot.end_time}:00 | {formattedDate}</h6>
                            </div>
                        </div>

                        <div className="border-top border-white border-opacity-25 pt-4 mt-4">
                            <p className="mb-1 text-white-50 small text-uppercase fw-bold">Tổng Thanh Toán</p>
                            <h1 className="fw-bold text-warning mb-0">{Number(totalAmount).toLocaleString('vi-VN')} ₫</h1>
                        </div>
                    </div>

                    {/*QR, Đếm ngược & Upload*/}
                    <div className="col-md-7 p-5 bg-white d-flex flex-column h-100">
                        <div className="d-flex justify-content-between align-items-center border-bottom pb-3 mb-4">
                            <div>
                                <h5 className="fw-bold text-dark mb-1">Chuyển khoản VietQR</h5>
                                <p className="text-muted small mb-0">Quét mã bằng ứng dụng Ngân hàng</p>
                            </div>
                            <div className="text-end">
                                <p className="text-muted small mb-0">Giữ chỗ trong</p>
                                <h3 className="fw-bold text-danger mb-0">{formatTime(timeLeft)}</h3>
                            </div>
                        </div>

                        <div className="row align-items-center mb-4 bg-light p-3 rounded-4 border">
                            <div className="col-7">
                                <p className="mb-2 small text-muted">Ngân hàng: <strong className="text-dark fs-6">{bankId}</strong></p>
                                <p className="mb-2 small text-muted">Số tài khoản: <strong className="text-primary fs-5">{accountNo}</strong></p>
                                <p className="mb-0 small text-muted">Chủ tài khoản: <strong className="text-dark">{accountName}</strong></p>
                            </div>
                            <div className="col-5 text-center">
                                <img src={qrUrl} alt="QR Code" className="img-fluid rounded border bg-white p-1 shadow-sm" style={{ maxHeight: '130px' }} />
                            </div>
                        </div>

                        <div className="mb-4">
                            <label className="form-label fw-semibold small text-dark mb-2">Tải lên biên lai chuyển khoản <span className="text-danger">*</span></label>
                            <label 
                                htmlFor="upload-receipt" 
                                className="border border-2 border-primary border-opacity-50 rounded-4 d-flex flex-column align-items-center justify-content-center bg-light w-100 transition hover-bg-gray"
                                style={{ height: '160px', cursor: 'pointer', borderStyle: 'dashed !important', overflow: 'hidden' }}
                            >
                                {imagePreview ? (
                                    <img src={imagePreview} alt="Preview" className="w-100 h-100 object-fit-contain" />
                                ) : (
                                    <div className="text-center p-3">
                                        <i className="bi bi-cloud-arrow-up text-primary" style={{ fontSize: '2.5rem' }}></i>
                                        <p className="text-muted small mt-2 mb-0">Click để chọn ảnh hoặc kéo thả vào đây</p>
                                    </div>
                                )}
                            </label>
                            <input type="file" id="upload-receipt" className="d-none" accept="image/*" onChange={handleImageChange} />
                        </div>

                        <button 
                            className="btn btn-lg w-100 text-white fw-bold shadow-sm mt-auto" 
                            style={{ backgroundColor: '#005b9f', borderRadius: '8px', padding: '14px' }}
                            onClick={handleConfirmPayment}
                            disabled={isProcessing}
                        >
                            {isProcessing ? (
                                <><span className="spinner-border spinner-border-sm me-2"></span> ĐANG XỬ LÝ...</>
                            ) : "TÔI ĐÃ CHUYỂN KHOẢN XONG"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Checkout;