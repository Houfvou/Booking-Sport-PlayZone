import axios from 'axios';

const API = axios.create({
    baseURL: 'http://localhost:5000/api', // Sửa 127.0.0.1 thành localhost
});

export default API;