import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import RegisterDoctor from './pages/RegisterDoctor'
import Admin from './pages/Admin'
import PatientHome from './pages/PatientHome'
import DoctorPage from './pages/DoctorPage'
import MyAppointments from './pages/MyAppointments'

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/register-doctor" element={<RegisterDoctor />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/patient" element={<PatientHome />} />
                <Route path="/doctors/:id" element={<DoctorPage />} />
                <Route path="*" element={<Navigate to="/login" />} />
                <Route path="/my-appointments" element={<MyAppointments />} />
            </Routes>
        </BrowserRouter>
    )
}