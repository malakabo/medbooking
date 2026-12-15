import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import api from '../api'

const CASABLANCA = { lat: 33.5731, lng: -7.5898 }

function Recenter({ position }) {
    const map = useMap()
    useEffect(() => { map.setView([position.lat, position.lng], 13) }, [position, map])
    return null
}

export default function PatientHome() {
    const [position, setPosition] = useState(CASABLANCA)
    const [radius, setRadius] = useState(10)
    const [onlyAvailable, setOnlyAvailable] = useState(false)
    const [doctors, setDoctors] = useState([])
    const [error, setError] = useState('')
    const [geoMessage, setGeoMessage] = useState('')
    const navigate = useNavigate()

    const locate = () => {
        if (!navigator.geolocation) {
            setGeoMessage('Géolocalisation non disponible : carte centrée sur Casablanca')
            return
        }
        navigator.geolocation.getCurrentPosition(
            (p) => {
                setPosition({ lat: p.coords.latitude, lng: p.coords.longitude })
                setGeoMessage('')
            },
            () => setGeoMessage('Position refusée : carte centrée sur Casablanca')
        )
    }

    useEffect(() => { locate() }, [])

    useEffect(() => {
        api.get('/doctors/nearby', { params: { lat: position.lat, lng: position.lng, radiusKm: radius } })
            .then(({ data }) => { setDoctors(data); setError('') })
            .catch((err) => {
                if (err.response?.status === 401) navigate('/login')
                else setError('Impossible de charger les médecins')
            })
    }, [position, radius, navigate])

    const logout = () => {
        localStorage.removeItem('token')
        localStorage.removeItem('name')
        navigate('/login')
    }

    const visible = doctors.filter((d) => !onlyAvailable || d.availableToday)
    const open = (id) => navigate(`/doctors/${id}`)

    return (
        <div>
            <header className="adm-top">
                <div className="brand"><span className="brand-icon">+</span> MedBooking</div>
                <div className="top-actions">
                    <button className="ghost" onClick={() => navigate('/my-appointments')}>Mes rendez-vous</button>
                    <button className="ghost" onClick={logout}>Se déconnecter</button>
                </div>
            </header>

            <main className="adm-content">
                <h1>Trouver un médecin près de vous</h1>
                <p className="subtitle">Cliquez sur un médecin pour prendre rendez-vous</p>

                {error && <p className="alert error">{error}</p>}
                {geoMessage && <p className="alert error">{geoMessage}</p>}

                <div className="adm-toolbar">
                    <div className="pat-controls">
                        <label className="inline">Rayon
                            <select value={radius} onChange={(e) => setRadius(Number(e.target.value))}>
                                {[5, 10, 25, 50, 100].map((r) => <option key={r} value={r}>{r} km</option>)}
                            </select>
                        </label>
                        <label className="inline">
                            <input type="checkbox" checked={onlyAvailable}
                                   onChange={(e) => setOnlyAvailable(e.target.checked)} />
                            Disponibles aujourd'hui
                        </label>
                    </div>
                    <button className="tab" onClick={locate}>Me localiser</button>
                </div>

                <div className="adm-grid">
                    <section>
                        {visible.length === 0 && <div className="empty">Aucun médecin trouvé dans ce rayon</div>}
                        {visible.map((d) => (
                            <article className="doc clickable" key={d.id} onClick={() => open(d.id)}>
                                <div className="avatar">{d.fullName.replace(/^Dr\.?\s*/i, '').charAt(0).toUpperCase()}</div>
                                <div className="doc-info">
                                    <strong>{d.fullName}</strong>
                                    <span className="badge">{d.specialty}</span>
                                    <small>{d.address}, {d.city} · à {d.distanceKm} km</small>
                                </div>
                                <span className={d.availableToday ? 'tag ok' : 'tag off'}>
                  {d.availableToday ? 'Disponible aujourd’hui' : 'Indisponible aujourd’hui'}
                </span>
                            </article>
                        ))}
                    </section>

                    <MapContainer center={[position.lat, position.lng]} zoom={13} className="adm-map">
                        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                                   attribution="&copy; OpenStreetMap contributors" />
                        <Recenter position={position} />
                        <CircleMarker center={[position.lat, position.lng]} radius={8}
                                      pathOptions={{ color: '#0b57d0', fillOpacity: 0.9 }}>
                            <Tooltip>Votre position</Tooltip>
                        </CircleMarker>
                        {visible.map((d) => (
                            <CircleMarker key={d.id} center={[d.latitude, d.longitude]} radius={11}
                                          pathOptions={{ color: d.availableToday ? '#17a673' : '#8a9aa0', fillOpacity: 0.85 }}
                                          eventHandlers={{ click: () => open(d.id) }}>
                                <Tooltip>{d.fullName} · {d.specialty}</Tooltip>
                            </CircleMarker>
                        ))}
                    </MapContainer>
                </div>
            </main>
        </div>
    )
}