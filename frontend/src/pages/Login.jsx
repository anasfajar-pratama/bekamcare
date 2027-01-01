import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { BrandMark, Spinner } from '../components/ui'
import {
  APP_NAME,
  APP_TAGLINE,
  CANDIDATE_NAME,
  CLINIC_NAME,
} from '../lib/constants'
import { extractErrorMessage } from '../lib/api'

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@pusatbekam.test', password: 'password' },
  { role: 'Terapis', email: 'terapis@pusatbekam.test', password: 'password' },
]

export default function Login() {
  const { user, login } = useAuth()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [demoPending, setDemoPending] = useState(null)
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

  const handleDemoLogin = async (account) => {
    setEmail(account.email)
    setPassword(account.password)
    setError('')
    setDemoPending(account.role)
    setSubmitting(true)
    try {
      await login(account.email, account.password)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setSubmitting(false)
      setDemoPending(null)
    }
  }

  return (
    <div className="login-page login-simple">
      <div className="login-shell">
        <div className="login-simple-brand brand">
          <BrandMark size={46} />
          <div>
            <div className="brand-name">{APP_NAME}</div>
            <div className="brand-sub">{APP_TAGLINE}</div>
          </div>
        </div>

        <div className="login-card login-card-solid">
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
              {DEMO_ACCOUNTS.map((account) => (
                <span key={account.email}>
                  <strong>{account.role}</strong> <code>{account.email}</code>
                </span>
              ))}
              <span><strong>Sandi</strong> <code>password</code></span>
            </div>
            <div className="login-demo-actions">
              {DEMO_ACCOUNTS.map((account, index) => (
                <button
                  key={account.email}
                  type="button"
                  className={`btn btn-sm btn-block ${index === 0 ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => handleDemoLogin(account)}
                  disabled={submitting}
                >
                  {demoPending === account.role ? (
                    <>
                      <Spinner size={15} /> Memproses...
                    </>
                  ) : (
                    `Masuk sebagai ${account.role}`
                  )}
                </button>
              ))}
            </div>
          </div>

          <p className="login-credit">
            Credit by <strong>{CANDIDATE_NAME}</strong>
            <br />
            Data pasien fiktif untuk keperluan demo • {CLINIC_NAME}
          </p>
        </div>
      </div>
    </div>
  )
}
