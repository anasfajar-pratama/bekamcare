import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  CalendarCheck,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Stethoscope,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { BrandMark } from './ui'
import {
  APP_NAME,
  APP_TAGLINE,
  CANDIDATE_NAME,
  CLINIC_NAME,
  initials,
} from '../lib/constants'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/pasien', label: 'Pasien', icon: Users },
  { to: '/konsultasi', label: 'Kunjungan & Rekam Medis', icon: Stethoscope },
  { to: '/kontrol', label: 'Jadwal Kontrol', icon: CalendarCheck },
  { to: '/laporan', label: 'Laporan', icon: BarChart3 },
  { to: '/titik-bekam', label: 'Titik Bekam', icon: MapPin },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="sidebar-brand-row">
          <div className="brand">
            <BrandMark size={42} />
            <div>
              <div className="brand-name">{APP_NAME}</div>
              <div className="brand-sub">{APP_TAGLINE}</div>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn sidebar-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Tutup menu"
          >
            <X size={18} />
          </button>
        </div>

        <div>
          <div className="nav-label">Menu Utama</div>
          <nav className="nav-list">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>
        </div>

        <div className="sidebar-spacer" />

        <div className="sidebar-user card-glass">
          <div className="avatar avatar-sm avatar-light">{initials(user?.name)}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.name}</div>
            <div className="sidebar-user-role">{user?.role === 'admin' ? 'Admin' : 'Terapis'}</div>
          </div>
          <button type="button" className="icon-btn sidebar-logout" onClick={handleLogout} title="Keluar" aria-label="Keluar">
            <LogOut size={17} />
          </button>
        </div>

        <div className="side-credit">
          Credit by <strong>{CANDIDATE_NAME}</strong>
          <br />
          Data pasien fiktif • {CLINIC_NAME}
        </div>
      </aside>

      {menuOpen && <button type="button" className="sidebar-overlay" onClick={() => setMenuOpen(false)} aria-label="Tutup menu" />}

      <div className="main-area">
        <header className="mobile-topbar">
          <button type="button" className="icon-btn" onClick={() => setMenuOpen(true)} aria-label="Buka menu">
            <Menu size={21} />
          </button>
          <div className="brand mobile-brand">
            <BrandMark size={32} />
            <div>
              <div className="brand-name">{APP_NAME}</div>
              <div className="brand-sub">{APP_TAGLINE}</div>
            </div>
          </div>
          <div className="avatar avatar-sm">{initials(user?.name)}</div>
        </header>

        <main className="page-wrap">
          <Outlet />
        </main>

        <footer className="app-footer">
          <span>© {new Date().getFullYear()} {APP_NAME} • {CLINIC_NAME}</span>
          <span>Credit by {CANDIDATE_NAME} • Data pasien fiktif untuk keperluan demo</span>
        </footer>
      </div>
    </div>
  )
}
