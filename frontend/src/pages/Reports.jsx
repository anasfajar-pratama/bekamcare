import { useCallback, useEffect, useState } from 'react'
import { BarChart3, CalendarCheck, Download, Stethoscope, Users } from 'lucide-react'
import { api, downloadFile, extractErrorMessage } from '../lib/api'
import { PageLoader, Spinner } from '../components/ui'
import { useToast } from '../context/ToastContext'
import {
  addDaysTodayISO,
  addMonthsStartISO,
  formatDate,
  initials,
  todayISO,
} from '../lib/constants'

export default function Reports() {
  const { push } = useToast()

  const [from, setFrom] = useState(addMonthsStartISO(5))
  const [to, setTo] = useState(todayISO())
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)

  const load = useCallback(async (fromValue, toValue) => {
    if (!fromValue || !toValue) return
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ from: fromValue, to: toValue })
      const response = await api(`/reports?${params.toString()}`)
      setData(response)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(from, to)
  }, [from, to, load])

  const applyPreset = (preset) => {
    const today = todayISO()
    if (preset === 'month') {
      setFrom(`${today.slice(0, 7)}-01`)
      setTo(today)
    } else if (preset === '30') {
      setFrom(addDaysTodayISO(-29))
      setTo(today)
    } else {
      setFrom(addMonthsStartISO(5))
      setTo(today)
    }
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      await downloadFile(
        `/reports/export?from=${from}&to=${to}`,
        `laporan-kunjungan-${from}-sampai-${to}.csv`
      )
      push('Laporan CSV berhasil diunduh.')
    } catch (err) {
      push(extractErrorMessage(err), 'error')
    } finally {
      setExporting(false)
    }
  }

  if (loading && !data) {
    return <PageLoader label="Memuat laporan..." />
  }

  const summary = data?.summary || {}
  const byCategory = data?.by_category || []
  const byVisitType = data?.by_visit_type || []
  const byTherapist = data?.by_therapist || []
  const byMonth = data?.by_month || []

  const maxMonth = Math.max(1, ...byMonth.map((month) => month.count))
  const totalCategory = byCategory.reduce((sum, category) => sum + category.total, 0) || 1
  const maxVisitType = Math.max(1, ...byVisitType.map((item) => item.total))
  const maxTherapist = Math.max(1, ...byTherapist.map((item) => item.total))
  const topCategory = byCategory[0] || null

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Laporan</h1>
          <p className="page-sub">Analisis kunjungan, kategori keluhan, jenis layanan, dan kinerja terapis pada periode terpilih.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={handleExport} disabled={exporting}>
            {exporting ? <Spinner size={16} /> : <Download size={16} />}
            {exporting ? 'Mengunduh...' : 'Export CSV'}
          </button>
        </div>
      </div>

      <div className="card card-pad report-controls-card">
        <div className="report-controls">
          <div className="field">
            <label className="field-label" htmlFor="report-from">Dari Tanggal</label>
            <input
              id="report-from"
              type="date"
              className="input"
              value={from}
              max={to || undefined}
              onChange={(event) => setFrom(event.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="report-to">Sampai Tanggal</label>
            <input
              id="report-to"
              type="date"
              className="input"
              value={to}
              min={from || undefined}
              onChange={(event) => setTo(event.target.value)}
            />
          </div>
          <div className="report-presets">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => applyPreset('month')}>Bulan Ini</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => applyPreset('30')}>30 Hari Terakhir</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => applyPreset('6m')}>6 Bulan Terakhir</button>
          </div>
        </div>
        <div className="report-range-label">
          Periode: <strong>{formatDate(from)}</strong> — <strong>{formatDate(to)}</strong>
          {loading && <Spinner size={14} />}
        </div>
      </div>

      {error && <div className="form-error" style={{ marginTop: 16 }}>{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><Stethoscope size={19} /></div>
          <div className="stat-value">{summary.total_consultations ?? 0}</div>
          <div className="stat-label">Total Kunjungan</div>
          <div className="stat-hint">Pada periode terpilih</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><Users size={19} /></div>
          <div className="stat-value">{summary.new_patients ?? 0}</div>
          <div className="stat-label">Pasien Baru</div>
          <div className="stat-hint">Terdaftar pada periode ini</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><CalendarCheck size={19} /></div>
          <div className="stat-value">{summary.followups_done ?? 0}<span className="stat-value-total">/{summary.followups_total ?? 0}</span></div>
          <div className="stat-label">Kontrol Selesai</div>
          <div className="stat-hint">Dari total jadwal kontrol periode ini</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><BarChart3 size={19} /></div>
          <div className={`stat-value small clamp-2 ${topCategory ? '' : 'muted-value'}`}>
            {topCategory ? topCategory.label : 'Belum ada data'}
          </div>
          <div className="stat-label">Kategori Terbanyak</div>
          <div className="stat-hint">{topCategory ? `${topCategory.total} kunjungan` : 'Kunjungan pada periode ini'}</div>
        </div>
      </div>

      <div className="report-grid">
        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Kunjungan per Bulan</h2>
              <p className="card-sub">Tren volume layanan pada periode laporan.</p>
            </div>
          </div>
          <div className="card-body">
            {byMonth.length === 0 ? (
              <p className="muted-text">Belum ada kunjungan pada periode ini.</p>
            ) : (
              <div
                className="bar-chart report-bar-chart"
                style={{ gridTemplateColumns: `repeat(${Math.min(byMonth.length, 12)}, minmax(0, 1fr))` }}
              >
                {byMonth.slice(0, 12).map((month) => (
                  <div className="bar-col" key={month.key}>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{ height: `${Math.max(5, Math.round((month.count / maxMonth) * 100))}%` }}
                        title={`${month.label}: ${month.count} kunjungan`}
                      >
                        <span>{month.count}</span>
                      </div>
                    </div>
                    <span className="bar-label">{month.short_label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Distribusi Kategori Keluhan</h2>
              <p className="card-sub">Berdasarkan kategori utama hasil ringkasan anamnesi.</p>
            </div>
          </div>
          <div className="card-body">
            {byCategory.length === 0 ? (
              <p className="muted-text">Belum ada data kategori keluhan pada periode ini.</p>
            ) : (
              <div className="hbar-list">
                {byCategory.map((category) => (
                  <div key={category.key} className="hbar-row">
                    <div className="hbar-top">
                      <span className="hbar-label">{category.label}</span>
                      <span className="hbar-count">
                        {category.total}
                        <small> ({Math.round((category.total / totalCategory) * 100)}%)</small>
                      </span>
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

      <div className="report-grid">
        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Jenis Kunjungan</h2>
              <p className="card-sub">Perbandingan konsultasi awal, kontrol, dan terapi.</p>
            </div>
          </div>
          <div className="card-body">
            {byVisitType.length === 0 ? (
              <p className="muted-text">Belum ada data jenis kunjungan.</p>
            ) : (
              <div className="hbar-list">
                {byVisitType.map((item) => (
                  <div key={item.visit_type} className="hbar-row">
                    <div className="hbar-top">
                      <span className="hbar-label">{item.visit_type}</span>
                      <span className="hbar-count">{item.total}</span>
                    </div>
                    <div className="hbar-track">
                      <div
                        className="hbar-fill"
                        style={{ width: `${Math.max(5, Math.round((item.total / maxVisitType) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Kinerja Terapis</h2>
              <p className="card-sub">Jumlah kunjungan yang dicatat oleh setiap terapis.</p>
            </div>
          </div>
          <div className="card-body">
            {byTherapist.length === 0 ? (
              <p className="muted-text">Belum ada data terapis pada periode ini.</p>
            ) : (
              <div className="therapist-list">
                {byTherapist.map((item) => (
                  <div key={item.therapist_name} className="therapist-row">
                    <div className="avatar avatar-sm">{initials(item.therapist_name)}</div>
                    <div className="therapist-main">
                      <div className="therapist-top">
                        <span className="therapist-name">{item.therapist_name}</span>
                        <span className="hbar-count">{item.total} kunjungan</span>
                      </div>
                      <div className="hbar-track">
                        <div
                          className="hbar-fill"
                          style={{ width: `${Math.max(5, Math.round((item.total / maxTherapist) * 100))}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
