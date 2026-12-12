import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, TileLayer, CircleMarker, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import api from '../api'
import AuthLayout from '../components/AuthLayout'

const fields = [
    ['fullName', 'Nom complet', 'text'],
    ['email', 'Email', 'email'],
    ['password', 'Mot de passe (8 caractères min.)', 'password'],
    ['specialty', 'Spécialité', 'text'],
    ['address', 'Adresse du cabinet', 'text'],
    ['city', 'Ville', 'text'],
    ['phone', 'Téléphone', 'tel'],
]

function ClickPicker({ onPick }) {
    useMapEvents({ click: (e) => onPick(e.latlng) })
    return null
}

export default function RegisterDoctor() {
    const [form, setForm] = useState({})
    const [position, setPosition] = useState(null)
    const [error, setError] = useState('')
    const [done, setDone] = useState(false)

    const submit = async (e) => {
        e.preventDefault()
        setError('')
        if (!position) return setError('Cliquez sur la carte pour placer votre cabinet')

        const { fullName, email, password, phone, specialty, address, city } = form
        try {
            try {
                await api.post('/auth/register/doctor', { fullName, email, password, phone })
            } catch (err) {
                // 409 : compte déjà créé lors d'un essai précédent, on continue
                if (err.response?.status !== 409) throw err
            }
            const { data } = await api.post('/auth/login', { email, password })
            localStorage.setItem('token', data.token)
            await api.post('/doctors', {
                fullName, specialty, address, city, phone,
                latitude: position.lat, longitude: position.lng,
            })
            localStorage.removeItem('token')
            setDone(true)
        } catch (err) {
            localStorage.removeItem('token')
            const status = err.response?.status
            setError(status === 409 ? 'Ce profil existe déjà'
                : status === 401 || status === 403 ? 'Cet email est déjà utilisé par un autre compte'
                    : "L'inscription a échoué")
        }
    }

    return (
        <AuthLayout title="Espace médecin" subtitle="Inscrivez votre cabinet">
            {done ? (
                <p className="alert success">Demande envoyée. Elle sera visible après validation.</p>
            ) : (
                <form onSubmit={submit}>
                    {fields.map(([name, label, type]) => (
                        <label key={name}>{label}
                            <input type={type} required={name !== 'phone'}
                                   minLength={name === 'password' ? 8 : undefined}
                                   value={form[name] || ''}
                                   onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
                        </label>
                    ))}
                    <label>Position du cabinet (cliquez sur la carte)</label>
                    <MapContainer center={[33.5731, -7.5898]} zoom={12} className="map-picker">
                        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                                   attribution="&copy; OpenStreetMap contributors" />
                        <ClickPicker onPick={setPosition} />
                        {position && <CircleMarker center={position} radius={9} />}
                    </MapContainer>
                    {error && <p className="alert error">{error}</p>}
                    <button type="submit">Envoyer la demande</button>
                </form>
            )}
            <p className="switch"><Link to="/login">Retour à la connexion</Link></p>
        </AuthLayout>
    )
}