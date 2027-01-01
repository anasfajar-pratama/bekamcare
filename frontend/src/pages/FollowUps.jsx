import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarCheck,
  CalendarClock,
  Check,
  Plus,
  Search,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react'
import { api, extractErrorMessage } from '../lib/api'
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  PageLoader,
  Spinner,
} from '../components/ui'
import { useToast } from '../context/ToastContext'
import {
  FOLLOW_UP_STATUS,
  addDaysTodayISO,
  formatDate,
  initials,
} from '../lib/constants'

const TABS = [
  { key: 'all', label: 'Semua' },
  { key: 'upcoming', label: 'Terjadwal' },
  { key: 'overdue', label: 'Terlambat' },
  { key: 'done', label: 'Selesai' },
  { key: 'cancelled', label: 'Dibatalkan' },
]

function FollowUpModal({ open, followUp, patients, onClose, onSaved }) {
  const { push } = useToast()
  const [form, setForm] = useState({ patient_id: '', scheduled_date: '', note: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setError('')
    if (followUp) {
      setForm({
        patient_id: String(followUp.patient_id),
        scheduled_date: followUp.scheduled_date || '',
        note: followUp.note || '',
      })
    } else {
      setForm({ patient_id: '', scheduled_date: addDaysTodayISO(3), note: '' })
    }
  }, [open, followUp])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (!followUp && !form.patient_id) {
      setError('Pasien wajib dipilih.')
      return
    }
    if (!form.scheduled_date) {
      setError('Tanggal kontrol wajib diisi.')
      return
    }
    setSaving(true)
    try {
      let response
      if (followUp) {
        response = await api(`/follow-ups/${followUp.id}`, {
          method: 'PATCH',
          body: { scheduled_date: form.scheduled_date, note: form.note || null },
        })
        push('Jadwal kontrol berhasil diperbarui.')
      } else {
        response = await api('/follow-ups', {
          method: 'POST',
          body: {
            patient_id: Number(form.patient_id),
            scheduled_date: form.scheduled_date,
            note: form.note || null,
          },
        })
        push('Jadwal kontrol berhasil ditambahkan.')
      }
      onSaved?.(response.follow_up)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={saving ? undefined : onClose}
      title={followUp ? 'Jadwalkan Ulang Kontrol' : 'Tambah Jadwal Kontrol'}
      subtitle={followUp ? `Pasien: ${followUp.patient?.name || '—'}` : 'Buat jadwal kontrol manual untuk pasien.'}
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" form="followup-form" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner size={16} />}
            {followUp ? 'Simpan Perubahan' : 'Simpan Jadwal'}
          </button>
        </>
      )}
    >
      <form id="followup-form" className="form-grid" onSubmit={handleSubmit}>
        {error && <div className="form-error">{error}</div>}

        {followUp ? (
          <div className="patient-mini-card">
            <div className="avatar avatar-sm">{initials(followUp.patient?.name)}</div>
            <div className="patient-mini-info">
              <div className="patient-mini-name">
                {followUp.patient?.name} <span>• {followUp.patient?.medical_record_no}</span>
              </div>
              <div className="patient-mini-meta">{followUp.patient?.phone || 'Tanpa nomor telepon'}</div>
            </div>
          </div>
        ) : (
          <div className="field">
            <label className="field-label" htmlFor="followup-patient">
              Pasien <span className="req">*</span>
            </label>
            <select
              id="followup-patient"
              className="select"
              value={form.patient_id}
              onChange={(event) => setForm((current) => ({ ...current, patient_id: event.target.value }))}
              required
            >
              <option value="">— Pilih pasien —</option>
              {patients.map((patient) => (
                <option key={patient.id} value={String(patient.id)}>
                  {patient.name} • {patient.medical_record_no}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="field">
          <label className="field-label" htmlFor="followup-date">
            Tanggal Kontrol <span className="req">*</span>
          </label>
          <input
            id="followup-date"
            type="date"
            className="input"
            value={form.scheduled_date}
            onChange={(event) => setForm((current) => ({ ...current, scheduled_date: event.target.value }))}
            required
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="followup-note">Catatan</label>
          <textarea
            id="followup-note"
            className="textarea"
            rows={2}
            value={form.note}
            onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
            placeholder="mis. Kontrol pasca terapi bekam"
          />
        </div>
      </form>
    </Modal>
  )
}

export default function FollowUps() {
  const { push } = useToast()

  const [followUps, setFollowUps] = useState([])
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingFollowUp, setEditingFollowUp] = useState(null)

  const [confirm, setConfirm] = useState({ open: false, type: 'delete', followUp: null })
  const [processing, setProcessing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [followUpsRes, patientsRes] = await Promise.all([
        api('/follow-ups'),
        api('/patients?per_page=100'),
      ])
      setFollowUps(followUpsRes.data || [])
      setPatients(patientsRes.data || [])
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const counts = useMemo(() => ({
    all: followUps.length,
    upcoming: followUps.filter((item) => item.status === 'pending' && !item.is_overdue).length,
    overdue: followUps.filter((item) => item.status === 'pending' && item.is_overdue).length,
    done: followUps.filter((item) => item.status === 'done').length,
    cancelled: followUps.filter((item) => item.status === 'cancelled').length,
  }), [followUps])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return followUps.filter((item) => {
      const matchesTab = tab === 'all'
        ? true
        : tab === 'upcoming'
          ? item.status === 'pending' && !item.is_overdue
          : tab === 'overdue'
            ? item.status === 'pending' && item.is_overdue
            : item.status === tab
      if (!matchesTab) return false
      if (!query) return true
      const haystack = [
        item.patient?.name,
        item.patient?.medical_record_no,
        item.note,
        item.consultation?.chief_complaint,
      ].filter(Boolean).join(' ').toLowerCase()
      return haystack.includes(query)
    })
  }, [followUps, tab, search])

  const markDone = async (followUp) => {
    try {
      await api(`/follow-ups/${followUp.id}`, { method: 'PATCH', body: { status: 'done' } })
      push('Jadwal kontrol ditandai selesai.')
      load()
    } catch (err) {
      push(extractErrorMessage(err), 'error')
    }
  }

  const openConfirm = (type, followUp) => setConfirm({ open: true, type, followUp })
  const closeConfirm = () => setConfirm({ open: false, type: 'delete', followUp: null })

  const handleConfirm = async () => {
    const { type, followUp } = confirm
    if (!followUp) return
    setProcessing(true)
    try {
      if (type === 'delete') {
        await api(`/follow-ups/${followUp.id}`, { method: 'DELETE' })
        push('Jadwal kontrol berhasil dihapus.')
      } else if (type === 'cancel') {
        await api(`/follow-ups/${followUp.id}`, { method: 'PATCH', body: { status: 'cancelled' } })
        push('Jadwal kontrol dibatalkan.')
      }
      closeConfirm()
      load()
    } catch (err) {
      push(extractErrorMessage(err), 'error')
    } finally {
      setProcessing(false)
    }
  }

  const openAdd = () => {
    setEditingFollowUp(null)
    setModalOpen(true)
  }

  const openEdit = (followUp) => {
    setEditingFollowUp(followUp)
    setModalOpen(true)
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Jadwal Kontrol</h1>
          <p className="page-sub">Pantau tindak lanjut pasien, tandai kunjungan kontrol, dan kelola penjadwalan ulang.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <Plus size={17} /> Tambah Jadwal
          </button>
        </div>
      </div>

      <div className="tabs">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`tab-btn ${tab === item.key ? 'active' : ''}`}
            onClick={() => setTab(item.key)}
          >
            {item.label}
            <span className="tab-count">{counts[item.key]}</span>
          </button>
        ))}
      </div>

      <div className="card rtable-wrap">
        <div className="toolbar">
          <div className="input-wrap search-box">
            <span className="input-icon"><Search size={17} /></span>
            <input
              className="input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama pasien, No. RM, atau catatan..."
              aria-label="Cari jadwal kontrol"
            />
          </div>
          <span className="toolbar-info">
            {loading ? <Spinner size={15} /> : `${filtered.length} jadwal ditampilkan`}
          </span>
        </div>

        {loading && followUps.length === 0 ? (
          <PageLoader label="Memuat jadwal kontrol..." />
        ) : error ? (
          <div className="form-error" style={{ margin: 18 }}>{error}</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<CalendarCheck size={24} />}
            title={search || tab !== 'all' ? 'Tidak ada jadwal pada filter ini' : 'Belum ada jadwal kontrol'}
            description={
              search || tab !== 'all'
                ? 'Coba ubah filter status atau kata kunci pencarian.'
                : 'Jadwal kontrol terbentuk otomatis saat konsultasi mengisi tanggal kontrol, atau tambah manual.'
            }
            action={(search || tab !== 'all') ? (
              <button type="button" className="btn btn-outline" onClick={() => { setTab('all'); setSearch('') }}>
                Tampilkan Semua
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={openAdd}>
                <Plus size={16} /> Tambah Jadwal
              </button>
            )}
          />
        ) : (
          <div className="table-scroll">
            <table className="data-table rtable">
              <thead>
                <tr>
                  <th>Pasien</th>
                  <th>Tanggal Kontrol</th>
                  <th>Catatan</th>
                  <th>Sumber</th>
                  <th>Status</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((followUp) => {
                  const statusMeta = FOLLOW_UP_STATUS[followUp.status] || { label: followUp.status, className: 'badge-gray' }
                  return (
                    <tr key={followUp.id}>
                      <td data-label="Pasien">
                        <Link to={`/pasien/${followUp.patient_id}`} className="cell-person">
                          <div className="avatar avatar-sm">{initials(followUp.patient?.name)}</div>
                          <div>
                            <div className="cell-main">{followUp.patient?.name}</div>
                            <div className="cell-sub">{followUp.patient?.medical_record_no}</div>
                          </div>
                        </Link>
                      </td>
                      <td data-label="Tanggal Kontrol">
                        <div>
                          <div className="cell-main">{formatDate(followUp.scheduled_date, { short: true })}</div>
                          {followUp.is_overdue && <div className="cell-sub overdue-text">Sudah lewat jadwal</div>}
                        </div>
                      </td>
                      <td data-label="Catatan">
                        <div className="clamp-2">{followUp.note || '—'}</div>
                      </td>
                      <td data-label="Sumber">
                        {followUp.consultation_id ? (
                          <Link to={`/konsultasi/${followUp.consultation_id}`} className="source-link">
                            <Stethoscope size={14} /> Lihat rekam medis
                          </Link>
                        ) : (
                          <span className="cell-sub">Jadwal manual</span>
                        )}
                      </td>
                      <td data-label="Status">
                        <span className={`badge ${followUp.is_overdue ? 'badge-red' : statusMeta.className}`}>
                          {followUp.is_overdue ? 'Terlambat' : statusMeta.label}
                        </span>
                      </td>
                      <td data-label="Aksi">
                        <div className="cell-actions cell-actions-wrap">
                          {followUp.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => markDone(followUp)}
                              >
                                <Check size={14} /> Selesai
                              </button>
                              <button
                                type="button"
                                className="icon-btn"
                                title="Jadwalkan ulang"
                                aria-label="Jadwalkan ulang"
                                onClick={() => openEdit(followUp)}
                              >
                                <CalendarClock size={16} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn"
                                title="Batalkan jadwal"
                                aria-label="Batalkan jadwal"
                                onClick={() => openConfirm('cancel', followUp)}
                              >
                                <X size={16} />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Hapus jadwal"
                            aria-label="Hapus jadwal"
                            onClick={() => openConfirm('delete', followUp)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <FollowUpModal
        open={modalOpen}
        followUp={editingFollowUp}
        patients={patients}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setModalOpen(false)
          setEditingFollowUp(null)
          load()
        }}
      />

      <ConfirmDialog
        open={confirm.open}
        title={confirm.type === 'cancel' ? 'Batalkan jadwal kontrol?' : 'Hapus jadwal kontrol?'}
        message={
          confirm.type === 'cancel'
            ? `Jadwal kontrol untuk ${confirm.followUp?.patient?.name || 'pasien'} akan ditandai dibatalkan.`
            : `Jadwal kontrol untuk ${confirm.followUp?.patient?.name || 'pasien'} akan dihapus permanen.`
        }
        confirmLabel={confirm.type === 'cancel' ? 'Batalkan Jadwal' : 'Hapus Jadwal'}
        tone={confirm.type === 'cancel' ? 'primary' : 'danger'}
        loading={processing}
        onCancel={closeConfirm}
        onConfirm={handleConfirm}
      />
    </div>
  )
}
