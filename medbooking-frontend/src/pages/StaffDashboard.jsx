import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'

const STATUS = {
    EN_ATTENTE: ['En attente', 'tag wait'],
    CONFIRME: ['Confirmé', 'tag ok'],
    REFUSE: ['Refusé', 'tag bad'],
    ANNULE: ['Annulé', 'tag off'],
    TERMINE: ['Terminé', 'tag off'],
}

const todayStr = () => new Date().toLocaleDateString('en-CA')
const shift = (dateStr, days) => {
    const d = new Date(dateStr + 'T12:00:00')
    d.setDate(d.getDate() + days)
    return d.toLocaleDateString('en-CA')
}
const formatDate = (dateStr) =>
    new Date(dateStr + 'T12:00:00').toLocaleDateString('fr-FR',
        { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export default function StaffDashboard() {
    const [date, setDate] = useState(todayStr())
    const [items, setItems] = useState([])
    const [blocked, setBlocked] = useState(false)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const navigate = useNavigate()

    const role = localStorage.getItem('role')
    const title = role === 'MEDECIN' ? 'Espace médecin' : 'Espace secrétaire'

    const load = useCallback(async () => {
        try {
            const [list, off] = await Promise.all([
                api.get('/appointments/manage', { params: { date } }),
                api.get('/appointments/day-off', { params: { date } }),
            ])
            setItems(list.data)
            setBlocked(off.data.blocked)
            setError('')
        } catch (err) {
            const status = err.response?.status
            if (status === 401 || status === 403) navigate('/login')
            else if (status === 404) setError("Profil médecin introuvable : le médecin doit d'abord créer son profil.")
            else setError('Impossible de charger les rendez-vous')
        }
    }, [date, navigate])

    useEffect(() => { setNotice(''); load() }, [load])

    const act = async (a, action, message, ask) => {
        if (ask && !window.confirm(ask)) return
        try {
            await api.put(`/appointments/${a.id}/${action}`)
            setNotice(`${a.patientName} : ${message}`)
            load()
        } catch {
            setError("L'action a échoué")
        }
    }

    const activeCount = items.filter((a) => a.status === 'EN_ATTENTE' || a.status === 'CONFIRME').length

    const dayOff = async () => {
        const ask = `Le médecin est empêché le ${formatDate(date)} ?\n\n` +
            `${activeCount} rendez-vous seront annulés et la journée sera fermée aux réservations.`
        if (!window.confirm(ask)) return
        try {
            const { data } = await api.post('/appointments/day-off', null, { params: { date } })
            setNotice(`Journée fermée : ${data.cancelled} rendez-vous annulé(s)`)
            load()
        } catch {
            setError("L'opération a échoué")
        }
    }

    const reopen = async () => {
        try {
            await api.delete('/appointments/day-off', { params: { date } })
            setNotice('Journée rouverte aux réservations')
            load()
        } catch {
            setError("L'opération a échoué")
        }
    }

    const logout = () => {
        ['token', 'name', 'role'].forEach((k) => localStorage.removeItem(k))
        navigate('/login')
    }

    const count = (s) => items.filter((a) => a.status === s).length

    return (
        <div>
            <header className="adm-top">
                <div className="brand"><span className="brand-icon">+</span> MedBooking · {title}</div>
                <div className="top-actions">
                    {role === 'MEDECIN' && (
                        <button className="ghost" onClick={() => navigate('/doctor/settings')}>Mon cabinet</button>
                    )}
                    <button className="ghost" onClick={logout}>Se déconnecter</button>
                </div>
            </header>

            <main className="adm-content">
                <h1>Rendez-vous du jour</h1>
                <p className="subtitle">{formatDate(date)}</p>

                <div className="adm-toolbar">
                    <div className="pat-controls">
                        <button className="tab" onClick={() => setDate(shift(date, -1))}>←</button>
                        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
                        <button className="tab" onClick={() => setDate(shift(date, 1))}>→</button>
                        <button className="tab" onClick={() => setDate(todayStr())}>Aujourd'hui</button>
                    </div>
                    {!blocked && (
                        <button className="outline-danger big-btn" onClick={dayOff}>Médecin empêché</button>
                    )}
                </div>

                {error && <p className="alert error">{error}</p>}
                {notice && <p className="alert success">{notice}</p>}

                {blocked && (
                    <div className="banner-off">
                        <div>
                            <strong>Journée fermée</strong>
                            <div>Le médecin est empêché : les patients ne peuvent plus réserver ce jour-là.</div>
                        </div>
                        <button onClick={reopen}>Rouvrir la journée</button>
                    </div>
                )}

                <section className="adm-stats">
                    <div className="stat"><span>À confirmer</span><strong>{count('EN_ATTENTE')}</strong></div>
                    <div className="stat"><span>Confirmés</span><strong>{count('CONFIRME')}</strong></div>
                    <div className="stat"><span>Total du jour</span><strong>{items.length}</strong></div>
                </section>

                {items.length === 0 && !error && <div className="empty">Aucun rendez-vous ce jour-là</div>}

                {items.map((a) => {
                    const [label, cls] = STATUS[a.status] || [a.status, 'tag off']
                    return (
                        <article className="doc" key={a.id}>
                            <div className="date-box time-box">
                                <strong>{a.startTime.slice(0, 5)}</strong>
                                <span>{a.endTime.slice(0, 5)}</span>
                            </div>
                            <div className="doc-info">
                                <strong>{a.patientName}</strong>
                                {a.patientPhone && <small>{a.patientPhone}</small>}
                                {a.reason && <small>Motif : {a.reason}</small>}
                            </div>
                            <div className="doc-side">
                                <span className={cls}>{label}</span>
                                <div className="actions">
                                    {a.status === 'EN_ATTENTE' && (
                                        <>
                                            <button onClick={() => act(a, 'confirm', 'rendez-vous confirmé')}>Confirmer</button>
                                            <button className="outline-danger"
                                                    onClick={() => act(a, 'refuse', 'rendez-vous refusé', `Refuser le rendez-vous de ${a.patientName} ?`)}>
                                                Refuser
                                            </button>
                                        </>
                                    )}
                                    {a.status === 'CONFIRME' && (
                                        <>
                                            <button onClick={() => act(a, 'complete', 'consultation terminée')}>Terminé</button>
                                            <button className="outline-danger"
                                                    onClick={() => act(a, 'cancel', 'rendez-vous annulé', `Annuler le rendez-vous de ${a.patientName} ?`)}>
                                                Annuler
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </article>
                    )
                })}
            </main>
        </div>
    )
}