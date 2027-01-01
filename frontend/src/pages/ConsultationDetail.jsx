import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarCheck,
  CalendarClock,
  ClipboardList,
  Pencil,
  Phone,
  Printer,
  Stethoscope,
  Trash2,
  UserRound,
} from 'lucide-react'
import { api, extractErrorMessage } from '../lib/api'
import { ConfirmDialog, EmptyState, PageLoader } from '../components/ui'
import AnamnesiSummary from '../components/AnamnesiSummary'
import { useToast } from '../context/ToastContext'
import {
  APP_NAME,
  CLINIC_NAME,
  FOLLOW_UP_STATUS,
  SEVERITY_LABELS,
  buildAnalysisFromConsultation,
  formatDate,
  formatDateTime,
  genderLabel,
  initials,
} from '../lib/constants'

const VISIT_BADGE = {
  'Konsultasi Awal': 'badge-green',
  Kontrol: 'badge-blue',
  Terapi: 'badge-amber',
}

export default function ConsultationDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { push } = useToast()

  const [consultation, setConsultation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api(`/consultations/${id}`)
      setConsultation(response.consultation)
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
      await api(`/consultations/${id}`, { method: 'DELETE' })
      push('Rekam medis berhasil dihapus.')
      navigate('/konsultasi', { replace: true })
    } catch (err) {
      push(extractErrorMessage(err), 'error')
      setConfirmOpen(false)
    } finally {
      setDeleting(false)
    }
  }

  if (loading && !consultation) {
    return <PageLoader label="Memuat rekam medis..." />
  }

  if (error && !consultation) {
    return (
      <div>
        <Link to="/konsultasi" className="back-link"><ArrowLeft size={15} /> Kembali ke daftar kunjungan</Link>
        <div className="card card-pad">
          <div className="form-error">{error}</div>
        </div>
      </div>
    )
  }

  if (!consultation) return null

  const patient = consultation.patient || {}
  const analysis = buildAnalysisFromConsultation(consultation)
  const followUp = consultation.follow_up
  const followUpStatus = followUp
    ? (FOLLOW_UP_STATUS[followUp.status] || { label: followUp.status, className: 'badge-gray' })
    : null

  const appliedPoints = consultation.bekam_points || []

  const fallbackVitals = [
    consultation.blood_pressure && { key: 'bp', label: 'Tekanan Darah', value: `${consultation.blood_pressure} mmHg`, status: '' },
    consultation.pulse && { key: 'pulse', label: 'Nadi', value: `${consultation.pulse} x/menit`, status: '' },
    consultation.temperature && { key: 'temp', label: 'Suhu', value: `${consultation.temperature} °C`, status: '' },
    consultation.respiration && { key: 'resp', label: 'Pernapasan', value: `${consultation.respiration} x/menit`, status: '' },
  ].filter(Boolean)

  const vitalSigns = analysis?.vital_signs?.length ? analysis.vital_signs : fallbackVitals

  return (
    <div>
      <Link to="/konsultasi" className="back-link no-print">
        <ArrowLeft size={15} /> Kembali ke daftar kunjungan
      </Link>

      <div className="print-only print-header">
        <div className="print-brand">
          <div>
            <strong>{CLINIC_NAME}</strong>
            <span>Rekam Medis Digital — {APP_NAME}</span>
          </div>
        </div>
        <div className="print-meta">
          No. Rekam Medis: {patient.medical_record_no} • Kunjungan #{consultation.id}
        </div>
      </div>

      <section className="record-head">
        <div className="record-head-left">
          <div className="record-topline">
            <span className="record-chip">{consultation.visit_type}</span>
            <span>{formatDateTime(consultation.visit_date)}</span>
          </div>
          <h1 className="record-patient-name">{patient.name}</h1>
          <div className="record-meta">
            <span className="record-chip">{patient.medical_record_no}</span>
            <span>{genderLabel(patient.gender)}{patient.age !== null && patient.age !== undefined ? ` • ${patient.age} tahun` : ''}</span>
            <span>Terapis: {consultation.therapist?.name || '—'}</span>
          </div>
        </div>
        <div className="record-head-right">
          {consultation.primary_category_label && (
            <span className="record-category">{consultation.primary_category_label}</span>
          )}
          <div className="record-actions no-print">
            <button type="button" className="btn record-btn" onClick={() => window.print()}>
              <Printer size={15} /> Cetak
            </button>
            <Link to={`/konsultasi/${consultation.id}/edit`} className="btn record-btn">
              <Pencil size={15} /> Edit
            </Link>
            <button type="button" className="btn record-btn danger" onClick={() => setConfirmOpen(true)}>
              <Trash2 size={15} /> Hapus
            </button>
          </div>
        </div>
      </section>

      <div className="detail-grid">
        <div className="detail-main">
          <section className="card card-pad">
            <AnamnesiSummary analysis={analysis} />
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Anamnesi & Pemeriksaan</h2>
                <p className="card-sub">Catatan langsung dari konsultasi yang menjadi dasar ringkasan anamnesi.</p>
              </div>
            </div>
            <div className="card-body">
              <div className="info-list">
                <div className="info-row">
                  <span className="info-key">Keluhan Utama</span>
                  <span className="info-val">
                    <strong>{consultation.chief_complaint}</strong>
                    {(consultation.duration || consultation.severity) && (
                      <span className="inline-tags">
                        {consultation.duration && <span className="badge badge-soft">{consultation.duration}</span>}
                        {consultation.severity && (
                          <span className="badge badge-soft">{SEVERITY_LABELS[consultation.severity] || consultation.severity}</span>
                        )}
                      </span>
                    )}
                  </span>
                </div>
                <div className="info-row">
                  <span className="info-key">Catatan Anamnesi</span>
                  <span className="info-val">{consultation.anamnesis_text || '—'}</span>
                </div>
                <div className="info-row">
                  <span className="info-key">Riwayat Penyakit Dahulu</span>
                  <span className="info-val">{consultation.history_past || '—'}</span>
                </div>
                <div className="info-row">
                  <span className="info-key">Riwayat Keluarga</span>
                  <span className="info-val">{consultation.family_history || '—'}</span>
                </div>
                <div className="info-row">
                  <span className="info-key">Alergi</span>
                  <span className="info-val">{consultation.allergy_note || patient.allergies || '—'}</span>
                </div>
                <div className="info-row">
                  <span className="info-key">Pola Hidup</span>
                  <span className="info-val">{consultation.lifestyle || '—'}</span>
                </div>
                <div className="info-row">
                  <span className="info-key">Pemeriksaan Fisik</span>
                  <span className="info-val">{consultation.physical_exam || '—'}</span>
                </div>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Terapi & Tindak Lanjut</h2>
                <p className="card-sub">Tindakan bekam yang diberikan serta rencana kontrol pasien.</p>
              </div>
              {consultation.therapy_type && (
                <span className="badge badge-green">{consultation.therapy_type}</span>
              )}
            </div>
            <div className="card-body">
              <div className="note-block">
                <span className="mini-label">Titik Bekam Diterapkan</span>
                {appliedPoints.length > 0 ? (
                  <div className="points-applied">
                    {appliedPoints.map((point) => (
                      <div key={`${point.id}-${point.code}`} className="applied-point">
                        <span className="point-code">{point.code}</span>
                        <div>
                          <div className="applied-point-name">{point.name}</div>
                          <div className="applied-point-region">{point.region}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="muted-text">Tidak ada titik bekam yang dicatat pada kunjungan ini.</p>
                )}
              </div>

              <div className="note-block">
                <span className="mini-label">Catatan Terapi</span>
                <p>{consultation.therapy_notes || 'Tidak ada catatan terapi tambahan.'}</p>
              </div>

              {followUp && (
                <div className="followup-box">
                  <div className="followup-box-icon"><CalendarCheck size={19} /></div>
                  <div className="followup-box-main">
                    <div className="followup-box-title">
                      Jadwal Kontrol: {formatDate(followUp.scheduled_date)}
                      <span className={`badge ${followUp.is_overdue ? 'badge-red' : followUpStatus.className}`}>
                        {followUp.is_overdue ? 'Terlambat' : followUpStatus.label}
                      </span>
                    </div>
                    <div className="followup-box-note">{followUp.note || 'Kontrol pasca kunjungan'}</div>
                  </div>
                  <Link to="/kontrol" className="btn btn-outline btn-sm no-print">Kelola</Link>
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="detail-side">
          <section className="card">
            <div className="card-head">
              <h2 className="card-title">Data Pasien</h2>
            </div>
            <div className="card-body">
              <div className="patient-brief">
                <div className="avatar">{initials(patient.name)}</div>
                <div>
                  <div className="cell-main">{patient.name}</div>
                  <div className="cell-sub">{patient.medical_record_no} • {genderLabel(patient.gender)}</div>
                </div>
              </div>
              <div className="info-list info-list-compact">
                <div className="info-row">
                  <span className="info-key">Telepon</span>
                  <span className="info-val">
                    {patient.phone ? <><Phone size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />{patient.phone}</> : '—'}
                  </span>
                </div>
                <div className="info-row">
                  <span className="info-key">Alergi</span>
                  <span className="info-val">{patient.allergies || '—'}</span>
                </div>
                <div className="info-row">
                  <span className="info-key">Riwayat</span>
                  <span className="info-val">{patient.medical_history || '—'}</span>
                </div>
              </div>
              <Link to={`/pasien/${patient.id}`} className="btn btn-outline btn-sm btn-block no-print" style={{ marginTop: 12 }}>
                <UserRound size={14} /> Lihat Profil Pasien
              </Link>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <h2 className="card-title">Tanda Vital</h2>
            </div>
            <div className="card-body">
              {vitalSigns.length === 0 ? (
                <p className="muted-text">Tanda vital tidak dicatat pada kunjungan ini.</p>
              ) : (
                <div className="vital-list">
                  {vitalSigns.map((vital) => (
                    <div key={vital.key} className={`vital-list-item ${vital.level || 'normal'}`}>
                      <span className="vital-list-label">{vital.label}</span>
                      <span className="vital-list-value">
                        {vital.value}
                        {vital.status && <em>{vital.status}</em>}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <h2 className="card-title">Informasi Kunjungan</h2>
            </div>
            <div className="card-body">
              <div className="info-list info-list-compact">
                <div className="info-row">
                  <span className="info-key">Jenis Kunjungan</span>
                  <span className="info-val">
                    <span className={`badge ${VISIT_BADGE[consultation.visit_type] || 'badge-soft'}`}>
                      {consultation.visit_type}
                    </span>
                  </span>
                </div>
                <div className="info-row">
                  <span className="info-key">Tanggal</span>
                  <span className="info-val">{formatDateTime(consultation.visit_date)}</span>
                </div>
                <div className="info-row">
                  <span className="info-key">Terapis</span>
                  <span className="info-val">{consultation.therapist?.name || '—'}</span>
                </div>
                <div className="info-row">
                  <span className="info-key">No. Rekam</span>
                  <span className="info-val">#{String(consultation.id).padStart(4, '0')}</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Hapus rekam medis?"
        message="Rekam medis beserta jadwal kontrol yang terkait akan dihapus permanen. Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Hapus Rekam Medis"
        loading={deleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
