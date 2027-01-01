import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import { PageLoader } from './components/ui'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Patients from './pages/Patients'
import PatientDetail from './pages/PatientDetail'
import Consultations from './pages/Consultations'
import ConsultationForm from './pages/ConsultationForm'
import ConsultationDetail from './pages/ConsultationDetail'
import FollowUps from './pages/FollowUps'
import Reports from './pages/Reports'
import BekamPoints from './pages/BekamPoints'

function ProtectedRoute() {
  const { user, booting } = useAuth()
  const location = useLocation()

  if (booting) {
    return (
      <div className="boot-screen">
        <PageLoader label="Memuat sesi Anda..." />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Layout />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/pasien" element={<Patients />} />
        <Route path="/pasien/:id" element={<PatientDetail />} />
        <Route path="/konsultasi" element={<Consultations />} />
        <Route path="/konsultasi/baru" element={<ConsultationForm />} />
        <Route path="/konsultasi/:id" element={<ConsultationDetail />} />
        <Route path="/konsultasi/:id/edit" element={<ConsultationForm />} />
        <Route path="/kontrol" element={<FollowUps />} />
        <Route path="/laporan" element={<Reports />} />
        <Route path="/titik-bekam" element={<BekamPoints />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
