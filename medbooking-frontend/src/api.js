import axios from 'axios'

const api = axios.create({ baseURL: 'http://localhost:8080/api' })

// Seules ces routes sont publiques : on n'y envoie pas de token
const PUBLIC_ROUTES = ['/auth/login', '/auth/register', '/auth/register/doctor']

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')
    if (token && !PUBLIC_ROUTES.includes(config.url)) {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

export default api