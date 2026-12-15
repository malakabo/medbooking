import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api'

const ORDER = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']
const FR = { MONDAY: 'Lundi', TUESDAY: 'Mardi', WEDNESDAY: 'Mercredi', THURSDAY: 'Jeudi',
    FRIDAY: 'Vendredi', SATURDAY: 'Samedi', SUNDAY: 'Dimanche' }

const today = () => new Date().toLocaleDateString('en-CA') // AAAA-MM-JJ
const maxDate = () => {
    const d = new Date()
    d.setDate(d.getDate() + 60)
    return d.toLocaleDateString('en-CA')
}

export default function DoctorPage() {
    const { id } = useParams()
    const navigate = useNavigate()

    const [doctor, setDoctor] = useState(null)
    const [schedule, setSchedule] = useState([])
    const [error, setError] = useState('')

    const [date, setDate] = useState(today())
    const [slots, setSlots] = useState([])
    const [selected, setSelected] = useState(null)
    const [form, setForm] = useState({ patientName: localStorage.getItem('name') || '', patientPhone: '', reason: '' })
    const [bookingError, setBookingError] = useState('')
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        Promise.all([api.get(`/doctors/${id}`), api.get(`/doctors/${id}/availability`)])
            .then(([d, a]) => {
                setDoctor(d.data)
                setSchedule([...a.data].sort((x, y) => ORDER.indexOf(x.dayOfWeek) - ORDER.indexOf(y.dayOfWeek)))
            })
            .catch((err) => {
                if (err.response?.status === 401) navigate('/login')
                else setError('Médecin introuvable')
            })
    }, [id, navigate])

    const loadSlots = () =>
        api.get('/appointments/slots', { params: { doctorId: id, date } })
            .then(({ data }) => setSlots(data))
            .catch(() => setSlots([]))

    useEffect(() => {
        setSelected(null)
        setBookingError('')
        if (date) loadSlots()
    }, [id, date])

    const book = async (e) => {
        e.preventDefault()
        setBookingError('')
        setLoading(true)
        try {
            await api.post('/appointments', {
                doctorId: Number(id), date, startTime: selected.startTime, ...form,
            })
            navigate('/my-appointments')
        } catch (err) {
            if (err.response?.status === 409) {
                setBookingError("Ce créneau vient d'être pris. Choisissez-en un autre.")
                setSelected(null)
                loadSlots()
            } else if (err.response?.status === 403) {
                setBookingError('Seuls les patients peuvent réserver un rendez-vous')
            } else {
                setBookingError('La réservation a échoué')
            }
        } finally {
            setLoading(false)
        }
    }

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

                        <div className="booking-grid">
                            <section className="panel">
                                <h2>Prendre rendez-vous</h2>
                                <label>Choisissez un jour
                                    <input type="date" value={date} min={today()} max={maxDate()}
                                           onChange={(e) => setDate(e.target.value)} />
                                </label>

                                <h3>Créneaux disponibles</h3>
                                {slots.length === 0 && <div className="empty">Aucun créneau libre ce jour-là</div>}
                                <div className="slots">
                                    {slots.map((s) => (
                                        <button key={s.startTime} type="button"
                                                className={selected?.startTime === s.startTime ? 'slot-btn active' : 'slot-btn'}
                                                onClick={() => setSelected(s)}>
                                            {s.startTime.slice(0, 5)}
                                        </button>
                                    ))}
                                </div>

                                {selected && (
                                    <form onSubmit={book} className="book-form">
                                        <p className="alert success">
                                            Rendez-vous le <strong>{date}</strong> à <strong>{selected.startTime.slice(0, 5)}</strong>
                                        </p>
                                        <label>Nom du patient
                                            <input required value={form.patientName}
                                                   onChange={(e) => setForm({ ...form, patientName: e.target.value })} />
                                        </label>
                                        <label>Téléphone
                                            <input type="tel" value={form.patientPhone}
                                                   onChange={(e) => setForm({ ...form, patientPhone: e.target.value })} />
                                        </label>
                                        <label>Motif de la consultation
                                            <input value={form.reason}
                                                   onChange={(e) => setForm({ ...form, reason: e.target.value })} />
                                        </label>
                                        {bookingError && <p className="alert error">{bookingError}</p>}
                                        <button type="submit" disabled={loading}>
                                            {loading ? 'Envoi...' : 'Envoyer la demande'}
                                        </button>
                                    </form>
                                )}
                                {!selected && bookingError && <p className="alert error">{bookingError}</p>}
                            </section>

                            <section className="panel">
                                <h2>Horaires du cabinet</h2>
                                {schedule.length === 0 && <div className="empty">Horaires non renseignés</div>}
                                <div className="week">
                                    {schedule.map((s) => (
                                        <div className="week-row" key={s.id}>
                                            <strong>{FR[s.dayOfWeek]}</strong>
                                            <span>{s.startTime.slice(0, 5)} – {s.endTime.slice(0, 5)}</span>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        </div>
                    </>
                )}
            </main>
        </div>
    )
}