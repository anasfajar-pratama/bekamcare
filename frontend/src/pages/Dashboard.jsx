import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  Plus,
  Stethoscope,
  UserPlus,
  Users,
} from 'lucide-react'
import { api, extractErrorMessage } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { EmptyState, PageLoader } from '../components/ui'
import {
  formatDate,
  formatDateTime,
  formatLongDate,
  initials,
} from '../lib/constants'

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api('/dashboard')
      setData(response)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (loading && !data) {
    return <PageLoader label="Memuat dashboard..." />
  }

  if (error && !data) {
    return (
      <div className="card card-pad">
        <div className="form-error">{error}</div>
        <button type="button" className="btn btn-primary" style={{ marginTop: 14 }} onClick={load}>
          Coba Lagi
        </button>
      </div>
    )
  }

  if (!data) return null

  const {
    stats,
    recent_consultations: recentConsultations,
    upcoming_follow_ups: upcomingFollowUps,
    monthly_visits: monthlyVisits,
    category_distribution: categoryDistribution,
  } = data

  const maxVisit = Math.max(1, ...monthlyVisits.map((month) => month.count))
  const totalCategory = categoryDistribution.reduce((sum, category) => sum + category.total, 0) || 1

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">
            Selamat datang kembali, {user?.name}. {formatLongDate()} — berikut ringkasan operasional pusat bekam.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/pasien?new=1" className="btn btn-outline">
            <UserPlus size={16} /> Tambah Pasien
          </Link>
          <Link to="/konsultasi/baru" className="btn btn-primary">
            <Plus size={17} /> Konsultasi Baru
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><Users size={19} /></div>
          <div className="stat-value">{stats.total_patients}</div>
          <div className="stat-label">Total Pasien</div>
          <div className="stat-hint">Terdaftar di rekam medis digital</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><Stethoscope size={19} /></div>
          <div className="stat-value">{stats.total_consultations}</div>
          <div className="stat-label">Total Kunjungan</div>
          <div className="stat-hint">Rekam medis tersimpan</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><CalendarDays size={19} /></div>
          <div className="stat-value">{stats.consultations_this_month}</div>
          <div className="stat-label">Kunjungan Bulan Ini</div>
          <div className="stat-hint">Periode bulan berjalan</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><CalendarCheck size={19} /></div>
          <div className="stat-value">{stats.pending_followups}</div>
          <div className="stat-label">Jadwal Kontrol Aktif</div>
          <div className={`stat-hint ${stats.overdue_followups > 0 ? 'warn' : ''}`}>
            {stats.overdue_followups > 0
              ? `${stats.overdue_followups} terlambat • perlu tindak lanjut`
              : 'Semua sesuai jadwal'}
          </div>
        </div>
      </div>

      <div className="dash-grid">
        <div className="dash-col">
          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Tren Kunjungan 6 Bulan Terakhir</h2>
                <p className="card-sub">Jumlah konsultasi dan terapi per bulan.</p>
              </div>
            </div>
            <div className="card-body">
              <div className="bar-chart">
                {monthlyVisits.map((month) => (
                  <div className="bar-col" key={month.key}>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{ height: `${Math.max(6, Math.round((month.count / maxVisit) * 100))}%` }}
                        title={`${month.label}: ${month.count} kunjungan`}
                      >
                        <span>{month.count}</span>
                      </div>
                    </div>
                    <span className="bar-label">{month.short_label}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Distribusi Kategori Keluhan</h2>
                <p className="card-sub">Kategori keluhan terbanyak dari hasil ringkasan anamnesi.</p>
              </div>
            </div>
            <div className="card-body">
              {categoryDistribution.length === 0 ? (
                <p className="muted-text">Belum ada data kategori keluhan.</p>
              ) : (
                <div className="hbar-list">
                  {categoryDistribution.map((category) => (
                    <div key={category.key} className="hbar-row">
                      <div className="hbar-top">
                        <span className="hbar-label">{category.label}</span>
                        <span className="hbar-count">{category.total}</span>
                      </div>
                      <div className="hbar-track">
                        <div
                          className="hbar-fill"
                          style={{ width: `${Math.max(5, Math.round((category.total / totalCategory) * 100))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="dash-col">
          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Jadwal Kontrol Terdekat</h2>
                <p className="card-sub">Tindak lanjut pasien yang masih menunggu.</p>
              </div>
              <Link to="/kontrol" className="link-more">
                Semua <ArrowRight size={14} />
              </Link>
            </div>
            <div className="card-body">
              {upcomingFollowUps.length === 0 ? (
                <EmptyState
                  icon={<CalendarCheck size={22} />}
                  title="Tidak ada jadwal kontrol"
                  description="Jadwal kontrol akan muncul di sini setelah dibuat dari konsultasi."
                />
              ) : (
                <div className="list">
                  {upcomingFollowUps.map((followUp) => (
                    <Link key={followUp.id} to="/kontrol" className="list-item">
                      <div className={`date-tile ${followUp.is_overdue ? 'overdue' : ''}`}>
                        <CalendarCheck size={17} />
                      </div>
                      <div className="list-main">
                        <div className="list-title">{followUp.patient?.name}</div>
                        <div className="list-sub clamp-1">{followUp.note || 'Kontrol pasca kunjungan'}</div>
                      </div>
                      <div className="list-side">
                        {followUp.is_overdue ? (
                          <span className="badge badge-red"><AlertTriangle size={12} /> Terlambat</span>
                        ) : (
                          <span className="badge badge-blue">Terjadwal</span>
                        )}
                        <span className="list-date">{formatDate(followUp.scheduled_date, { short: true })}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Kunjungan Terbaru</h2>
                <p className="card-sub">Rekam medis yang baru saja disimpan.</p>
              </div>
              <Link to="/konsultasi" className="link-more">
                Semua <ArrowRight size={14} />
              </Link>
            </div>
            <div className="card-body">
              {recentConsultations.length === 0 ? (
                <EmptyState
                  icon={<Stethoscope size={22} />}
                  title="Belum ada kunjungan"
                  description="Mulai konsultasi baru untuk menghasilkan rekam medis terstruktur."
                />
              ) : (
                <div className="list">
                  {recentConsultations.map((consultation) => (
                    <Link key={consultation.id} to={`/konsultasi/${consultation.id}`} className="list-item">
                      <div className="avatar avatar-sm">{initials(consultation.patient?.name)}</div>
                      <div className="list-main">
                        <div className="list-title">{consultation.patient?.name}</div>
                        <div className="list-sub clamp-1">{consultation.chief_complaint}</div>
                      </div>
                      <div className="list-side">
                        <span className="list-date">{formatDateTime(consultation.visit_date, { withTime: false })}</span>
                        {consultation.primary_category_label && (
                          <span className="badge badge-green clamp-1" title={consultation.primary_category_label}>
                            {consultation.primary_category_label}
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
