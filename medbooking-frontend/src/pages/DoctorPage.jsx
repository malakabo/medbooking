import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api'

const ORDER = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']
const FR = { MONDAY: 'Lundi', TUESDAY: 'Mardi', WEDNESDAY: 'Mercredi', THURSDAY: 'Jeudi',
    FRIDAY: 'Vendredi', SATURDAY: 'Samedi', SUNDAY: 'Dimanche' }

export default function DoctorPage() {
    const { id } = useParams()
    const [doctor, setDoctor] = useState(null)
    const [slots, setSlots] = useState([])
    const [error, setError] = useState('')
    const navigate = useNavigate()

    useEffect(() => {
        Promise.all([api.get(`/doctors/${id}`), api.get(`/doctors/${id}/availability`)])
            .then(([d, a]) => {
                setDoctor(d.data)
                setSlots([...a.data].sort((x, y) => ORDER.indexOf(x.dayOfWeek) - ORDER.indexOf(y.dayOfWeek)))
            })
            .catch((err) => {
                if (err.response?.status === 401) navigate('/login')
                else setError('Médecin introuvable')
            })
    }, [id, navigate])

    return (
        <div>
            <header className="adm-top">
                <div className="brand"><span className="brand-icon">+</span> MedBooking</div>
                <button className="ghost" onClick={() => navigate('/patient')}>← Retour à la carte</button>
            </header>

            <main className="adm-content">
                {error && <p className="alert error">{error}</p>}
                {doctor && (
                    <>
                        <div className="doc big">
                            <div className="avatar">{doctor.fullName.replace(/^Dr\.?\s*/i, '').charAt(0).toUpperCase()}</div>
                            <div className="doc-info">
                                <h1>{doctor.fullName}</h1>
                                <span className="badge">{doctor.specialty}</span>
                                <small>{doctor.address}, {doctor.city}</small>
                                {doctor.phone && <small>{doctor.phone}</small>}
                            </div>
                        </div>

                        <h2>Horaires du cabinet</h2>
                        {slots.length === 0 && <div className="empty">Horaires non renseignés</div>}
                        <div className="schedule">
                            {slots.map((s) => (
                                <div className="slot" key={s.id}>
                                    <strong>{FR[s.dayOfWeek]}</strong>
                                    <span>{s.startTime.slice(0, 5)} – {s.endTime.slice(0, 5)}</span>
                                </div>
                            ))}
                        </div>

                        <div className="alert success">
                            La réservation en ligne sera disponible à la prochaine étape.
                        </div>
                    </>
                )}
            </main>
        </div>
    )
}