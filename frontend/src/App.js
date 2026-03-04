import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import CourtDetail from './pages/CourtDetail';
import Checkout from './pages/Checkout';
import BookingHistory from './pages/BookingHistory';
import Profile from './pages/Profile';
import OwnerDashboard from './pages/OwnerDashboard';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/home" element={<Home />} />
          <Route path="/history" element={<BookingHistory />} />
          <Route path="/court/:id" element={<CourtDetail />} />
          <Route path="/checkout/:bookingId" element={<Checkout />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/admin" element={<AdminDashboard />} />
          
          <Route path="/owner/courts" element={<OwnerDashboard />} />
          <Route path="/admin" element={<h1 className="text-center mt-5">Trang Quản trị Admin (Đang xây dựng...)</h1>} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;