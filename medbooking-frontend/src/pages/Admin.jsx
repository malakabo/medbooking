import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import api from '../api'

export default function Admin() {
    const [pending, setPending] = useState([])
    const [validated, setValidated] = useState([])
    const [tab, setTab] = useState('pending')
    const [search, setSearch] = useState('')
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const navigate = useNavigate()

    const load = async () => {
        try {
            const [p, v] = await Promise.all([api.get('/doctors/pending'), api.get('/doctors')])
            setPending(p.data)
            setValidated(v.data)
            setError('')
        } catch {
            setError('Accès impossible. Connectez-vous avec un compte administrateur.')
        }
    }

    useEffect(() => { load() }, [])

    const decide = async (doctor, value) => {
        if (value === 'REFUSE' && !window.confirm(`Refuser la demande de ${doctor.fullName} ?`)) return
        try {
            await api.put(`/doctors/${doctor.id}/status?value=${value}`)
            setNotice(`${doctor.fullName} : demande ${value === 'VALIDE' ? 'validée' : 'refusée'}`)
            await load()
        } catch {
            setError("L'action a échoué")
        }
    }

    const logout = () => {
        localStorage.removeItem('token')
        navigate('/login')
    }

    const list = (tab === 'pending' ? pending : validated).filter((d) =>
        `${d.fullName} ${d.specialty} ${d.city}`.toLowerCase().includes(search.toLowerCase()))

    const specialties = new Set(validated.map((d) => d.specialty.toLowerCase())).size

    return (
        <div className="adm">
            <header className="adm-top">
                <div className="brand"><span className="brand-icon">+</span> MedBooking · Admin</div>
                <button className="ghost" onClick={logout}>Se déconnecter</button>
            </header>

            <main className="adm-content">
                <h1>Gestion des médecins</h1>
                <p className="subtitle">Validez les demandes d'inscription des cabinets</p>

                {error && <p className="alert error">{error}</p>}
                {notice && <p className="alert success">{notice}</p>}

                <section className="adm-stats">
                    <div className="stat"><span>En attente</span><strong>{pending.length}</strong></div>
                    <div className="stat"><span>Médecins validés</span><strong>{validated.length}</strong></div>
                    <div className="stat"><span>Spécialités</span><strong>{specialties}</strong></div>
                </section>

                <div className="adm-toolbar">
                    <div className="tabs">
                        <button className={tab === 'pending' ? 'tab active' : 'tab'} onClick={() => setTab('pending')}>
                            En attente ({pending.length})
                        </button>
                        <button className={tab === 'valid' ? 'tab active' : 'tab'} onClick={() => setTab('valid')}>
                            Validés ({validated.length})
                        </button>
                    </div>
                    <input placeholder="Rechercher (nom, spécialité, ville)" value={search}
                           onChange={(e) => setSearch(e.target.value)} />
                </div>

                <div className="adm-grid">
                    <section>
                        {list.length === 0 && <div className="empty">Aucun médecin à afficher</div>}
                        {list.map((d) => (
                            <article className="doc" key={d.id}>
                                <div className="avatar">{d.fullName.replace(/^Dr\.?\s*/i, '').charAt(0).toUpperCase()}</div>
                                <div className="doc-info">
                                    <strong>{d.fullName}</strong>
                                    <span className="badge">{d.specialty}</span>
                                    <small>{d.address}, {d.city}</small>
                                    {d.phone && <small>{d.phone}</small>}
                                </div>
                                {tab === 'pending' && (
                                    <div className="actions">
                                        <button onClick={() => decide(d, 'VALIDE')}>Valider</button>
                                        <button className="outline-danger" onClick={() => decide(d, 'REFUSE')}>Refuser</button>
                                    </div>
                                )}
                            </article>
                        ))}
                    </section>

                    <MapContainer center={[33.5731, -7.5898]} zoom={12} className="adm-map">
                        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                                   attribution="&copy; OpenStreetMap contributors" />
                        {list.map((d) => (
                            <CircleMarker key={d.id} center={[d.latitude, d.longitude]} radius={9}>
                                <Popup>{d.fullName}<br />{d.specialty}</Popup>
                            </CircleMarker>
                        ))}
                    </MapContainer>
                </div>
            </main>
        </div>
    )
}