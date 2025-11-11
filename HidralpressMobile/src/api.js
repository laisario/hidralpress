import _axios from 'axios'

const axios = _axios.create({
    baseURL: 'http://127.0.0.1:8000',
    // baseURL: 'https://hidralpress.ngrok.app',
    withCredentials: true,
    headers: {
        'Content-Type': 'multipart/form-data',
    }
});

export default axios