import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import RegisterDoctor from './pages/RegisterDoctor'
import Admin from './pages/Admin'
import PatientHome from './pages/PatientHome'
import DoctorPage from './pages/DoctorPage'
import MyAppointments from './pages/MyAppointments'
import StaffDashboard from './pages/StaffDashboard'
import DoctorSettings from './pages/DoctorSettings'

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
                <Route path="/my-appointments" element={<MyAppointments />} />
                <Route path="/staff" element={<StaffDashboard />} />
                <Route path="/doctor/settings" element={<DoctorSettings />} />
                <Route path="*" element={<Navigate to="/login" />} />
            </Routes>
        </BrowserRouter>
    )
}