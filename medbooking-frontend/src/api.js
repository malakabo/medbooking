import axios from 'axios'

const api = axios.create({ baseURL: 'http://localhost:8080/api' })

// Ajoute le token à chaque requête, sauf inscription et connexion
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')
    if (token && !config.url.startsWith('/auth/')) {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

export default api