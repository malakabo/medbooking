import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'

const STATUS = {
    EN_ATTENTE: ['En attente de confirmation', 'tag wait'],
    CONFIRME: ['Confirmé', 'tag ok'],
    REFUSE: ['Refusé', 'tag bad'],
    ANNULE: ['Annulé', 'tag off'],
    TERMINE: ['Terminé', 'tag off'],
}

export default function MyAppointments() {
    const [items, setItems] = useState([])
    const [doctors, setDoctors] = useState({})
    const [error, setError] = useState('')
    const navigate = useNavigate()

    const load = async () => {
        try {
            const { data } = await api.get('/appointments/mine')
            setItems(data)

            const ids = [...new Set(data.map((a) => a.doctorId))]
            const found = await Promise.all(
                ids.map((id) => api.get(`/doctors/${id}`).then((r) => r.data).catch(() => null))
            )
            const map = {}
            found.forEach((d) => { if (d) map[d.id] = d })
            setDoctors(map)
        } catch (err) {
            if (err.response?.status === 401) navigate('/login')
            else setError('Impossible de charger vos rendez-vous')
        }
    }

    useEffect(() => { load() }, [])

    const cancel = async (a) => {
        if (!window.confirm('Annuler ce rendez-vous ?')) return
        try {
            await api.put(`/appointments/${a.id}/cancel`)
            load()
        } catch {
            setError("L'annulation a échoué")
        }
    }

    return (
        <div>
            <header className="adm-top">
                <div className="brand"><span className="brand-icon">+</span> MedBooking</div>
                <button className="ghost" onClick={() => navigate('/patient')}>← Retour à la carte</button>
            </header>

            <main className="adm-content">
                <h1>Mes rendez-vous</h1>
                <p className="subtitle">Suivez vos demandes et leur confirmation par le cabinet</p>
                {error && <p className="alert error">{error}</p>}
                {items.length === 0 && !error && <div className="empty">Vous n'avez aucun rendez-vous</div>}

                {items.map((a) => {
                    const d = doctors[a.doctorId]
                    const [label, cls] = STATUS[a.status] || [a.status, 'tag off']
                    const canCancel = a.status === 'EN_ATTENTE' || a.status === 'CONFIRME'
                    return (
                        <article className="doc" key={a.id}>
                            <div className="date-box">
                                <strong>{a.date.slice(8, 10)}</strong>
                                <span>{a.date.slice(5, 7)}/{a.date.slice(0, 4)}</span>
                            </div>
                            <div className="doc-info">
                                <strong>{d ? d.fullName : `Médecin n°${a.doctorId}`}</strong>
                                {d && <span className="badge">{d.specialty}</span>}
                                <small>{a.startTime.slice(0, 5)} – {a.endTime.slice(0, 5)}
                                    {d && ` · ${d.address}, ${d.city}`}</small>
                                {a.reason && <small>Motif : {a.reason}</small>}
                            </div>
                            <div className="doc-side">
                                <span className={cls}>{label}</span>
                                {canCancel && (
                                    <button className="outline-danger" onClick={() => cancel(a)}>Annuler</button>
                                )}
                            </div>
                        </article>
                    )
                })}
            </main>
        </div>
    )
}