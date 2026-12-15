import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import AuthLayout from '../components/AuthLayout'

export default function Login() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [message, setMessage] = useState('')
    const [success, setSuccess] = useState(false)
    const navigate = useNavigate()

    const submit = async (e) => {
        e.preventDefault()
        setMessage('')
        setSuccess(false)
        try {
            const { data } = await api.post('/auth/login', { email, password })
            localStorage.setItem('token', data.token)
            localStorage.setItem('name', data.fullName)

            if (data.role === 'ADMIN') {
                navigate('/admin')
                return
            }
            if (data.role === 'PATIENT') {
                navigate('/patient')
                return
            }

            setSuccess(true)
            setMessage(`Bienvenue ${data.fullName} (${data.role})`)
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
                {message && <p className={success ? 'alert success' : 'alert error'}>{message}</p>}
                <button type="submit">Se connecter</button>
            </form>
            <p className="switch">Pas encore de compte ? <Link to="/register">Créer un compte</Link></p>
            <p className="switch"><Link to="/register-doctor">Je suis médecin</Link></p>
        </AuthLayout>
    )
}