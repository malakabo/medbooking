import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import AuthLayout from '../components/AuthLayout'

export default function Login() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [message, setMessage] = useState('')
    const navigate = useNavigate()

    const submit = async (e) => {
        e.preventDefault()
        setMessage('')
        try {
            const { data } = await api.post('/auth/login', { email, password })
            localStorage.setItem('token', data.token)
            localStorage.setItem('name', data.fullName)
            localStorage.setItem('role', data.role)

            if (data.role === 'ADMIN') navigate('/admin')
            else if (data.role === 'PATIENT') navigate('/patient')
            else navigate('/staff') // SECRETAIRE ou MEDECIN
        } catch (err) {
            setMessage(err.response?.status === 401 ? 'Email ou mot de passe incorrect' : 'Serveur indisponible')
        }
    }

    return (
        <AuthLayout title="Connexion" subtitle="Heureux de vous revoir">
            <form onSubmit={submit}>
                <label>Email
                    <input type="email" placeholder="vous@exemple.com" value={email}
                           onChange={(e) => setEmail(e.target.value)} required />
                </label>
                <label>Mot de passe
                    <input type="password" placeholder="••••••••" value={password}
                           onChange={(e) => setPassword(e.target.value)} required />
                </label>
                {message && <p className="alert error">{message}</p>}
                <button type="submit">Se connecter</button>
            </form>
            <p className="switch">Pas encore de compte ? <Link to="/register">Créer un compte</Link></p>
            <p className="switch"><Link to="/register-doctor">Je suis médecin</Link></p>
        </AuthLayout>
    )
}