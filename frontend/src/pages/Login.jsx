import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  CalendarCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { BrandMark, Spinner } from '../components/ui'
import {
  APP_NAME,
  APP_TAGLINE,
  CANDIDATE_NAME,
  CLINIC_NAME,
} from '../lib/constants'
import { extractErrorMessage } from '../lib/api'

const FEATURES = [
  {
    icon: Sparkles,
    title: 'AI Anamnesis Summarizer',
    text: 'Mengolah catatan anamnesis menjadi ringkasan SOAP terstruktur, lengkap dengan gejala terdeteksi dan tanda peringatan.',
  },
  {
    icon: Users,
    title: 'Rekam Medis Terpusat',
    text: 'Data pasien, riwayat kunjungan, terapi bekam, dan jadwal kontrol tersimpan rapi dalam satu sistem.',
  },
  {
    icon: CalendarCheck,
    title: 'Tindak Lanjut Terjadwal',
    text: 'Jadwal kontrol otomatis terbentuk dari konsultasi dan mudah dipantau statusnya.',
  },
  {
    icon: ShieldCheck,
    title: 'Siap Shared Hosting',
    text: 'Dibangun dengan Laravel, MySQL, dan React — ringan dan siap di-hosting di Hostinger.',
  },
]

const DEMO_EMAIL = 'admin@pusatbekam.test'
const DEMO_PASSWORD = 'password'

export default function Login() {
  const { user, login } = useAuth()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (user) {
    const target = location.state?.from?.pathname || '/'
    return <Navigate to={target} replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email.trim(), password)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const handleDemoLogin = async () => {
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
    setError('')
    setSubmitting(true)
    try {
      await login(DEMO_EMAIL, DEMO_PASSWORD)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login-page">
      <section className="login-hero">
        <div>
          <div className="brand">
            <BrandMark size={46} />
            <div>
              <div className="brand-name">{APP_NAME}</div>
              <div className="brand-sub">{APP_TAGLINE}</div>
            </div>
          </div>

          <div className="login-hero-body">
            <span className="hero-badge">
              <Sparkles size={14} /> AI Digital Medical Record
            </span>
            <h1 className="login-headline">
              Rekam medis bekam yang <span>rapi dan cerdas.</span>
            </h1>
            <p className="login-lead">
              Sistem konsultasi dan rekam medis untuk pusat bekam yang mengolah hasil anamnesis
              menjadi ringkasan terstruktur secara otomatis.
            </p>

            <div className="login-features">
              {FEATURES.map((feature) => {
                const Icon = feature.icon
                return (
                  <div key={feature.title} className="login-feature">
                    <div className="feature-icon">
                      <Icon size={18} />
                    </div>
                    <div>
                      <div className="feature-title">{feature.title}</div>
                      <div className="feature-text">{feature.text}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="login-hero-foot">
          <span>Credit by <strong>{CANDIDATE_NAME}</strong></span>
          <span>{CLINIC_NAME} • Data pasien fiktif</span>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="login-mobile-brand">
            <div className="brand">
              <BrandMark size={38} />
              <div>
                <div className="brand-name">{APP_NAME}</div>
                <div className="brand-sub">{APP_TAGLINE}</div>
              </div>
            </div>
          </div>

          <span className="eyebrow">Selamat datang</span>
          <h2 className="login-title">Masuk ke Aplikasi</h2>
          <p className="login-card-sub">
            Gunakan akun admin atau terapis untuk mengakses rekam medis digital.
          </p>

          <form className="login-form" onSubmit={handleSubmit}>
            {error && <div className="form-error">{error}</div>}

            <div className="field">
              <label className="field-label" htmlFor="login-email">Email</label>
              <div className="input-wrap">
                <span className="input-icon"><Mail size={17} /></span>
                <input
                  id="login-email"
                  type="email"
                  className="input"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nama@pusatbekam.test"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="login-password">Kata Sandi</label>
              <div className="input-wrap">
                <span className="input-icon"><Lock size={17} /></span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input input-has-right"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Masukkan kata sandi"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="input-right-btn"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
              {submitting ? (
                <>
                  <Spinner size={17} /> Memproses...
                </>
              ) : (
                <>
                  Masuk <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <div className="login-demo">
            <div className="login-demo-head">
              <strong>Akun Demo</strong>
              <span>Data pasien fiktif</span>
            </div>
            <div className="login-demo-creds">
              <span>Email <code>{DEMO_EMAIL}</code></span>
              <span>Sandi <code>{DEMO_PASSWORD}</code></span>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm btn-block"
              onClick={handleDemoLogin}
              disabled={submitting}
            >
              Masuk dengan Akun Demo
            </button>
          </div>

          <p className="login-credit">
            Credit by <strong>{CANDIDATE_NAME}</strong>
            <br />
            Data pasien fiktif untuk keperluan demo • {CLINIC_NAME}
          </p>
        </div>
      </section>
    </div>
  )
}
