import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'

const DAYS = [
    ['MONDAY', 'Lundi'], ['TUESDAY', 'Mardi'], ['WEDNESDAY', 'Mercredi'], ['THURSDAY', 'Jeudi'],
    ['FRIDAY', 'Vendredi'], ['SATURDAY', 'Samedi'], ['SUNDAY', 'Dimanche'],
]
const STATUS = {
    EN_ATTENTE: ['En attente de validation', 'tag wait'],
    VALIDE: ['Profil validé', 'tag ok'],
    REFUSE: ['Profil refusé', 'tag bad'],
}
const emptyWeek = () => Object.fromEntries(DAYS.map(([key]) => [key, []]))
const hhmm = (t) => t.slice(0, 5)
const emptySecretary = { fullName: '', email: '', password: '', phone: '' }

export default function DoctorSettings() {
    const [doctor, setDoctor] = useState(null)
    const [week, setWeek] = useState(emptyWeek())
    const [slotMinutes, setSlotMinutes] = useState(30)
    const [secretaries, setSecretaries] = useState([])
    const [secForm, setSecForm] = useState(emptySecretary)
    const [secError, setSecError] = useState('')
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const navigate = useNavigate()

    const loadSecretaries = async () => {
        const { data } = await api.get('/auth/secretaries')
        setSecretaries(data)
    }

    useEffect(() => {
        const load = async () => {
            try {
                const { data: d } = await api.get('/doctors/me')
                setDoctor(d)

                const { data: slots } = await api.get(`/doctors/${d.id}/availability`)
                const w = emptyWeek()
                slots.forEach((s) => w[s.dayOfWeek].push({ startTime: hhmm(s.startTime), endTime: hhmm(s.endTime) }))
                Object.values(w).forEach((ranges) => ranges.sort((a, b) => a.startTime.localeCompare(b.startTime)))
                setWeek(w)
                if (slots.length) setSlotMinutes(slots[0].slotMinutes)

                await loadSecretaries()
            } catch (err) {
                const status = err.response?.status
                if (status === 401 || status === 403) navigate('/login')
                else if (status === 404) setError("Profil introuvable : inscrivez d'abord votre cabinet.")
                else setError('Chargement impossible')
            }
        }
        load()
    }, [navigate])

    const addRange = (day) =>
        setWeek({ ...week, [day]: [...week[day], { startTime: '09:00', endTime: '17:00' }] })

    const updateRange = (day, index, field, value) =>
        setWeek({ ...week, [day]: week[day].map((r, i) => (i === index ? { ...r, [field]: value } : r)) })

    const removeRange = (day, index) =>
        setWeek({ ...week, [day]: week[day].filter((_, i) => i !== index) })

    const save = async () => {
        setError('')
        setNotice('')
        const payload = []
        for (const [day, label] of DAYS) {
            const ranges = [...week[day]].sort((a, b) => a.startTime.localeCompare(b.startTime))
            for (let i = 0; i < ranges.length; i++) {
                const r = ranges[i]
                if (!r.startTime || !r.endTime || r.endTime <= r.startTime) {
                    return setError(`${label} : l'heure de fin doit être après l'heure de début`)
                }
                if (i > 0 && r.startTime < ranges[i - 1].endTime) {
                    return setError(`${label} : deux plages se chevauchent`)
                }
                payload.push({ dayOfWeek: day, startTime: r.startTime, endTime: r.endTime, slotMinutes })
            }
        }
        try {
            await api.put('/doctors/me/availability', payload)
            setNotice('Horaires enregistrés')
        } catch {
            setError("L'enregistrement a échoué")
        }
    }

    const addSecretary = async (e) => {
        e.preventDefault()
        setSecError('')
        try {
            await api.post('/auth/secretaries', secForm)
            setSecForm(emptySecretary)
            await loadSecretaries()
            setNotice('Secrétaire ajoutée')
        } catch (err) {
            setSecError(err.response?.status === 409 ? 'Cet email est déjà utilisé' : 'La création a échoué')
        }
    }

    const logout = () => {
        ['token', 'name', 'role'].forEach((k) => localStorage.removeItem(k))
        navigate('/login')
    }

    const [statusLabel, statusClass] = doctor ? STATUS[doctor.status] || [doctor.status, 'tag off'] : []

    return (
        <div>
            <header className="adm-top">
                <div className="brand"><span className="brand-icon">+</span> MedBooking · Mon cabinet</div>
                <div className="top-actions">
                    <button className="ghost" onClick={() => navigate('/staff')}>← Rendez-vous</button>
                    <button className="ghost" onClick={logout}>Se déconnecter</button>
                </div>
            </header>

            <main className="adm-content">
                {error && <p className="alert error">{error}</p>}
                {notice && <p className="alert success">{notice}</p>}

                {doctor && (
                    <>
                        <div className="doc big">
                            <div className="avatar">{doctor.fullName.replace(/^Dr\.?\s*/i, '').charAt(0).toUpperCase()}</div>
                            <div className="doc-info">
                                <h1>{doctor.fullName}</h1>
                                <span className="badge">{doctor.specialty}</span>
                                <small>{doctor.address}, {doctor.city}</small>
                            </div>
                            <span className={statusClass}>{statusLabel}</span>
                        </div>

                        {doctor.status !== 'VALIDE' && (
                            <p className="alert error">
                                Votre profil n'est pas encore visible par les patients : il doit être validé par l'administrateur.
                            </p>
                        )}

                        <div className="booking-grid">
                            <section className="panel">
                                <h2>Horaires d'ouverture</h2>
                                <label className="inline">Durée d'une consultation
                                    <select value={slotMinutes} onChange={(e) => setSlotMinutes(Number(e.target.value))}>
                                        {[15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} minutes</option>)}
                                    </select>
                                </label>

                                {DAYS.map(([key, label]) => (
                                    <div className="day-row" key={key}>
                                        <strong>{label}</strong>
                                        <div className="ranges">
                                            {week[key].length === 0 && <span className="closed">Fermé</span>}
                                            {week[key].map((r, i) => (
                                                <div className="range" key={i}>
                                                    <input type="time" value={r.startTime}
                                                           onChange={(e) => updateRange(key, i, 'startTime', e.target.value)} />
                                                    <span>→</span>
                                                    <input type="time" value={r.endTime}
                                                           onChange={(e) => updateRange(key, i, 'endTime', e.target.value)} />
                                                    <button type="button" className="icon-btn" onClick={() => removeRange(key, i)}>✕</button>
                                                </div>
                                            ))}
                                        </div>
                                        <button type="button" className="tab" onClick={() => addRange(key)}>+ Plage</button>
                                    </div>
                                ))}

                                <button onClick={save}>Enregistrer les horaires</button>
                            </section>

                            <section className="panel">
                                <h2>Mes secrétaires</h2>
                                {secretaries.length === 0 && <div className="empty">Aucune secrétaire</div>}
                                {secretaries.map((s) => (
                                    <div className="week-row" key={s.id}>
                                        <strong>{s.fullName}</strong>
                                        <span>{s.email}</span>
                                    </div>
                                ))}

                                <h3>Ajouter une secrétaire</h3>
                                <form onSubmit={addSecretary} className="book-form">
                                    <input placeholder="Nom complet" required value={secForm.fullName}
                                           onChange={(e) => setSecForm({ ...secForm, fullName: e.target.value })} />
                                    <input type="email" placeholder="Email" required value={secForm.email}
                                           onChange={(e) => setSecForm({ ...secForm, email: e.target.value })} />
                                    <input type="password" placeholder="Mot de passe (8 caractères min.)" minLength={8} required
                                           value={secForm.password}
                                           onChange={(e) => setSecForm({ ...secForm, password: e.target.value })} />
                                    <input type="tel" placeholder="Téléphone" value={secForm.phone}
                                           onChange={(e) => setSecForm({ ...secForm, phone: e.target.value })} />
                                    {secError && <p className="alert error">{secError}</p>}
                                    <button type="submit">Créer le compte</button>
                                </form>
                            </section>
                        </div>
                    </>
                )}
            </main>
        </div>
    )
}