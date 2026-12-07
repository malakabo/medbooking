export default function AuthLayout({ title, subtitle, children }) {
    return (
        <div className="auth">
            <aside className="auth-hero">
                <div className="brand"><span className="brand-icon">+</span> MedBooking</div>
                <div>
                    <h2>Votre rendez-vous médical, en quelques clics.</h2>
                    <ul>
                        <li>Trouvez un médecin près de chez vous</li>
                        <li>Réservez le créneau qui vous convient</li>
                        <li>Recevez la confirmation du cabinet</li>
                    </ul>
                </div>
                <small>Plateforme de gestion des rendez-vous</small>
            </aside>

            <main className="auth-main">
                <div className="auth-card">
                    <h1>{title}</h1>
                    <p className="subtitle">{subtitle}</p>
                    {children}
                </div>
            </main>
        </div>
    )
}