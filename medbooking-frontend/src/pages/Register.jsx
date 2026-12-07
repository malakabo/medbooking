import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import AuthLayout from '../components/AuthLayout'

export default function Register() {
    const [form, setForm] = useState({ fullName: '', email: '', password: '', phone: '' })
    const [error, setError] = useState('')
    const navigate = useNavigate()

    const change = (e) => setForm({ ...form, [e.target.name]: e.target.value })

    const submit = async (e) => {
        e.preventDefault()
        setError('')
        try {
            await api.post('/auth/register', form)
            navigate('/login')
        } catch (err) {
            setError(err.response?.status === 409 ? 'Cet email est déjà utilisé' : "L'inscription a échoué")
        }
    }

    return (
        <AuthLayout title="Créer un compte" subtitle="Inscription patient">
            <form onSubmit={submit}>
                <label>Nom complet
                    <input name="fullName" placeholder="Prénom Nom" value={form.fullName}
                           onChange={change} required />
                </label>
                <label>Email
                    <input name="email" type="email" placeholder="vous@exemple.com" value={form.email}
                           onChange={change} required />
                </label>
                <label>Mot de passe
                    <input name="password" type="password" placeholder="8 caractères minimum" minLength={8}
                           value={form.password} onChange={change} required />
                </label>
                <label>Téléphone
                    <input name="phone" type="tel" placeholder="06 00 00 00 00" value={form.phone}
                           onChange={change} />
                </label>
                {error && <p className="alert error">{error}</p>}
                <button type="submit">S'inscrire</button>
            </form>
            <p className="switch">Déjà inscrit ? <Link to="/login">Se connecter</Link></p>
        </AuthLayout>
    )
}