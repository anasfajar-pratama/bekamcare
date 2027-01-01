import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarCheck,
  CalendarClock,
  Cake,
  ClipboardList,
  Droplet,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Stethoscope,
  Trash2,
  UserRound,
} from 'lucide-react'
import { api, extractErrorMessage } from '../lib/api'
import { ConfirmDialog, EmptyState, PageLoader } from '../components/ui'
import PatientModal from '../components/PatientModal'
import { useToast } from '../context/ToastContext'
import {
  FOLLOW_UP_STATUS,
  formatDate,
  formatDateTime,
  genderLabel,
  initials,
} from '../lib/constants'

export default function PatientDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { push } = useToast()

  const [patient, setPatient] = useState(null)
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [editOpen, setEditOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api(`/patients/${id}`)
      setPatient(response.patient)
      setStats(response.stats)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await api(`/patients/${id}`, { method: 'DELETE' })
      push('Data pasien berhasil dihapus.')
      navigate('/pasien', { replace: true })
    } catch (err) {
      push(extractErrorMessage(err), 'error')
      setConfirmOpen(false)
    } finally {
      setDeleting(false)
    }
  }

  if (loading && !patient) {
    return <PageLoader label="Memuat profil pasien..." />
  }

  if (error && !patient) {
    return (
      <div>
        <Link to="/pasien" className="back-link"><ArrowLeft size={15} /> Kembali ke daftar pasien</Link>
        <div className="card card-pad">
          <div className="form-error">{error}</div>
        </div>
      </div>
    )
  }

  if (!patient) return null

  const consultations = patient.consultations || []
  const followUps = patient.followUps || []

  return (
    <div>
      <Link to="/pasien" className="back-link"><ArrowLeft size={15} /> Kembali ke daftar pasien</Link>

      <div className="card profile-card">
        <div className="profile-main">
          <div className="avatar avatar-xl">{initials(patient.name)}</div>
          <div className="profile-info">
            <div className="profile-name-row">
              <h1>{patient.name}</h1>
              <span className="badge badge-green">{patient.medical_record_no}</span>
            </div>
            <div className="profile-meta">
              <span><UserRound size={14} /> {genderLabel(patient.gender)}{patient.age !== null && patient.age !== undefined ? ` • ${patient.age} tahun` : ''}</span>
              {patient.birth_date && <span><Cake size={14} /> {formatDate(patient.birth_date)}</span>}
              {patient.occupation && <span><ClipboardList size={14} /> {patient.occupation}</span>}
              {patient.blood_type && <span><Droplet size={14} /> Gol. darah {patient.blood_type}</span>}
            </div>
          </div>
        </div>
        <div className="profile-actions no-print">
          <button type="button" className="btn btn-outline" onClick={() => setEditOpen(true)}>
            <Pencil size={15} /> Edit Data
          </button>
          <Link to={`/konsultasi/baru?patient_id=${patient.id}`} className="btn btn-primary">
            <Stethoscope size={15} /> Mulai Konsultasi
          </Link>
          <button
            type="button"
            className="icon-btn danger"
            title="Hapus pasien"
            aria-label="Hapus pasien"
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 size={17} />
          </button>
        </div>
      </div>

      <div className="stats-grid stats-grid-4">
        <div className="stat-card">
          <div className="stat-icon"><Stethoscope size={19} /></div>
          <div className="stat-value">{stats?.total_visits ?? consultations.length}</div>
          <div className="stat-label">Total Kunjungan</div>
          <div className="stat-hint">Rekam medis tersimpan</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><CalendarClock size={19} /></div>
          <div className="stat-value small">
            {stats?.last_visit_date ? formatDate(stats.last_visit_date, { short: true }) : '—'}
          </div>
          <div className="stat-label">Kunjungan Terakhir</div>
          <div className="stat-hint">
            {stats?.last_visit_date ? formatDateTime(stats.last_visit_date) : 'Belum ada kunjungan'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><CalendarCheck size={19} /></div>
          <div className="stat-value">{stats?.pending_followups ?? 0}</div>
          <div className="stat-label">Kontrol Aktif</div>
          <div className="stat-hint">Jadwal kontrol menunggu</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><UserRound size={19} /></div>
          <div className="stat-value small">{formatDate(patient.created_at, { short: true })}</div>
          <div className="stat-label">Terdaftar Sejak</div>
          <div className="stat-hint">Data pasien fiktif</div>
        </div>
      </div>

      <div className="patient-detail-grid">
        <div className="detail-main">
          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Riwayat Kunjungan & Rekam Medis</h2>
                <p className="card-sub">{consultations.length} rekam medis tersimpan untuk pasien ini.</p>
              </div>
              <Link to={`/konsultasi/baru?patient_id=${patient.id}`} className="btn btn-outline btn-sm no-print">
                <Plus size={14} /> Kunjungan Baru
              </Link>
            </div>
            <div className="card-body">
              {consultations.length === 0 ? (
                <EmptyState
                  icon={<Stethoscope size={22} />}
                  title="Belum ada riwayat kunjungan"
                  description="Mulai konsultasi pertama untuk menghasilkan ringkasan anamnesis terstruktur dengan AI."
                  action={(
                    <Link to={`/konsultasi/baru?patient_id=${patient.id}`} className="btn btn-primary btn-sm">
                      <Plus size={15} /> Mulai Konsultasi
                    </Link>
                  )}
                />
              ) : (
                <div className="timeline-list">
                  {consultations.map((consultation) => (
                    <Link key={consultation.id} to={`/konsultasi/${consultation.id}`} className="timeline-item">
                      <div className="timeline-date">
                        <span className="timeline-day">{formatDate(consultation.visit_date, { short: true, year: false })}</span>
                        <span className="timeline-year">{new Date(consultation.visit_date).getFullYear()}</span>
                      </div>
                      <div className="timeline-content">
                        <div className="timeline-top">
                          <span className="badge badge-soft">{consultation.visit_type}</span>
                          {consultation.primary_category_label && (
                            <span className="badge badge-green">{consultation.primary_category_label}</span>
                          )}
                        </div>
                        <div className="timeline-complaint">{consultation.chief_complaint}</div>
                        <div className="timeline-meta">
                          {formatDateTime(consultation.visit_date)} • Terapis: {consultation.therapist?.name || '—'}
                        </div>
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
                <h2 className="card-title">Jadwal Kontrol Pasien</h2>
                <p className="card-sub">Tindak lanjut pasca konsultasi atau terapi.</p>
              </div>
            </div>
            <div className="card-body">
              {followUps.length === 0 ? (
                <p className="muted-text">Belum ada jadwal kontrol untuk pasien ini.</p>
              ) : (
                <div className="simple-list">
                  {followUps.map((followUp) => {
                    const status = FOLLOW_UP_STATUS[followUp.status] || { label: followUp.status, className: 'badge-gray' }
                    return (
                      <div key={followUp.id} className="simple-list-item">
                        <div
                          className={`followup-date ${followUp.is_overdue ? 'overdue' : ''}`}
                        >
                          <CalendarCheck size={16} />
                          <span>{formatDate(followUp.scheduled_date, { short: true })}</span>
                        </div>
                        <div className="simple-list-main">
                          <div className="simple-list-title">{followUp.note || 'Kontrol pasca kunjungan'}</div>
                          <div className="simple-list-sub">
                            {followUp.consultation_id ? (
                              <Link to={`/konsultasi/${followUp.consultation_id}`}>Lihat rekam medis terkait</Link>
                            ) : 'Jadwal manual'}
                          </div>
                        </div>
                        <span className={`badge ${status.className}`}>
                          {followUp.is_overdue ? 'Terlambat' : status.label}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="detail-side">
          <section className="card">
            <div className="card-head">
              <h2 className="card-title">Kontak & Alamat</h2>
            </div>
            <div className="card-body">
              <div className="info-list">
                <div className="info-row">
                  <span className="info-key">No. Telepon</span>
                  <span className="info-val">
                    {patient.phone ? <><Phone size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />{patient.phone}</> : '—'}
                  </span>
                </div>
                <div className="info-row">
                  <span className="info-key">Alamat</span>
                  <span className="info-val">
                    {patient.address ? <><MapPin size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />{patient.address}</> : '—'}
                  </span>
                </div>
                <div className="info-row">
                  <span className="info-key">Pekerjaan</span>
                  <span className="info-val">{patient.occupation || '—'}</span>
                </div>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <h2 className="card-title">Catatan Medis Pasien</h2>
            </div>
            <div className="card-body">
              <div className="note-block">
                <span className="mini-label">Alergi</span>
                <p>{patient.allergies || 'Tidak ada catatan alergi.'}</p>
              </div>
              <div className="note-block">
                <span className="mini-label">Riwayat Penyakit</span>
                <p>{patient.medical_history || 'Tidak ada riwayat penyakit yang dicatat.'}</p>
              </div>
              <div className="note-block">
                <span className="mini-label">Catatan Tambahan</span>
                <p>{patient.notes || 'Tidak ada catatan tambahan.'}</p>
              </div>
            </div>
          </section>
        </div>
      </div>

      <PatientModal
        open={editOpen}
        patient={patient}
        onClose={() => setEditOpen(false)}
        onSaved={() => {
          setEditOpen(false)
          load()
        }}
      />

      <ConfirmDialog
        open={confirmOpen}
        title="Hapus data pasien?"
        message="Pasien yang sudah memiliki riwayat kunjungan tidak dapat dihapus. Data yang dihapus tidak dapat dikembalikan."
        confirmLabel="Hapus Pasien"
        loading={deleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
