import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, MapPin, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { api, extractErrorMessage } from '../lib/api'
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  PageLoader,
  Spinner,
} from '../components/ui'
import { useToast } from '../context/ToastContext'
import { CATEGORY_LABELS, CATEGORY_OPTIONS } from '../lib/constants'

const EMPTY_POINT = {
  code: '',
  name: '',
  region: '',
  indication: '',
  description: '',
  categories: [],
  is_active: true,
}

function PointModal({ open, point, onClose, onSaved }) {
  const { push } = useToast()
  const [form, setForm] = useState(EMPTY_POINT)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setError('')
    if (point) {
      setForm({
        code: point.code || '',
        name: point.name || '',
        region: point.region || '',
        indication: point.indication || '',
        description: point.description || '',
        categories: Array.isArray(point.categories) ? point.categories : [],
        is_active: Boolean(point.is_active),
      })
    } else {
      setForm(EMPTY_POINT)
    }
  }, [open, point])

  const setField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  const toggleCategory = (key) => {
    setForm((current) => ({
      ...current,
      categories: current.categories.includes(key)
        ? current.categories.filter((item) => item !== key)
        : [...current.categories, key],
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (!form.code.trim() || !form.name.trim() || !form.region.trim()) {
      setError('Kode, nama titik, dan daerah lokasi wajib diisi.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...form,
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        region: form.region.trim(),
      }
      let response
      if (point?.id) {
        response = await api(`/bekam-points/${point.id}`, { method: 'PUT', body: payload })
        push('Titik bekam berhasil diperbarui.')
      } else {
        response = await api('/bekam-points', { method: 'POST', body: payload })
        push('Titik bekam berhasil ditambahkan.')
      }
      onSaved?.(response.bekam_point)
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
      title={point ? 'Edit Titik Bekam' : 'Tambah Titik Bekam'}
      subtitle="Kategori keluhan menjadi dasar rekomendasi titik bekam pada ringkasan anamnesi."
      size="lg"
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" form="point-form" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner size={16} />}
            {point ? 'Simpan Perubahan' : 'Simpan Titik'}
          </button>
        </>
      )}
    >
      <form id="point-form" className="form-grid" onSubmit={handleSubmit}>
        {error && <div className="form-error">{error}</div>}

        <div className="grid-2">
          <div className="field">
            <label className="field-label" htmlFor="point-code">
              Kode Titik <span className="req">*</span>
            </label>
            <input
              id="point-code"
              className="input"
              value={form.code}
              onChange={setField('code')}
              placeholder="mis. KHL"
              maxLength={20}
              required
            />
            <span className="hint">Kode singkat unik, ditampilkan sebagai label pada resep terapi.</span>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="point-name">
              Nama Titik <span className="req">*</span>
            </label>
            <input
              id="point-name"
              className="input"
              value={form.name}
              onChange={setField('name')}
              placeholder="mis. Al-Kahil"
              required
            />
          </div>

          <div className="field span-2">
            <label className="field-label" htmlFor="point-region">
              Daerah / Lokasi <span className="req">*</span>
            </label>
            <input
              id="point-region"
              className="input"
              value={form.region}
              onChange={setField('region')}
              placeholder="mis. Punggung atas (antara tulang belikat)"
              required
            />
          </div>

          <div className="field span-2">
            <label className="field-label" htmlFor="point-indication">Indikasi</label>
            <textarea
              id="point-indication"
              className="textarea"
              rows={2}
              value={form.indication}
              onChange={setField('indication')}
              placeholder="Keluhan atau kondisi yang cocok ditangani pada titik ini"
            />
          </div>

          <div className="field span-2">
            <label className="field-label" htmlFor="point-description">Deskripsi & Catatan Keamanan</label>
            <textarea
              id="point-description"
              className="textarea"
              rows={2}
              value={form.description}
              onChange={setField('description')}
              placeholder="Teknik, peringatan, atau kontraindikasi"
            />
          </div>
        </div>

        <div className="form-divider" />

        <div className="field">
          <span className="field-label">Kategori Keluhan yang Relevan</span>
          <div className="category-picker">
            {CATEGORY_OPTIONS.map((option) => {
              const selected = form.categories.includes(option.value)
              return (
                <button
                  type="button"
                  key={option.value}
                  className={`category-option ${selected ? 'selected' : ''}`}
                  onClick={() => toggleCategory(option.value)}
                  aria-pressed={selected}
                >
                  <span className={`check-box ${selected ? 'checked' : ''}`}>
                    {selected && <Check size={12} />}
                  </span>
                  <span>{option.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        <label className="toggle-row">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(event) => setForm((current) => ({ ...current, is_active: event.target.checked }))}
          />
          <span>
            <strong>Titik aktif</strong>
            <small>Titik aktif muncul di formulir konsultasi dan rekomendasi titik bekam.</small>
          </span>
        </label>
      </form>
    </Modal>
  )
}

export default function BekamPoints() {
  const { push } = useToast()

  const [points, setPoints] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingPoint, setEditingPoint] = useState(null)
  const [confirmPoint, setConfirmPoint] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api('/bekam-points')
      setPoints(response.data || [])
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return points
    return points.filter((point) => {
      const haystack = [
        point.code,
        point.name,
        point.region,
        point.indication,
        ...(point.categories || []).map((key) => CATEGORY_LABELS[key] || key),
      ].filter(Boolean).join(' ').toLowerCase()
      return haystack.includes(query)
    })
  }, [points, search])

  const activeCount = points.filter((point) => point.is_active).length

  const openCreate = () => {
    setEditingPoint(null)
    setModalOpen(true)
  }

  const openEdit = (point) => {
    setEditingPoint(point)
    setModalOpen(true)
  }

  const handleDelete = async () => {
    if (!confirmPoint) return
    setDeleting(true)
    try {
      await api(`/bekam-points/${confirmPoint.id}`, { method: 'DELETE' })
      push('Titik bekam berhasil dihapus.')
      setConfirmPoint(null)
      load()
    } catch (err) {
      push(extractErrorMessage(err), 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Titik Bekam</h1>
          <p className="page-sub">Master data titik bekam beserta indikasi dan kategori keluhan sebagai dasar rekomendasi titik bekam.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={17} /> Tambah Titik
          </button>
        </div>
      </div>

      <div className="card card-pad points-toolbar-card">
        <div className="input-wrap search-box">
          <span className="input-icon"><Search size={17} /></span>
          <input
            className="input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari kode, nama titik, daerah, atau indikasi..."
            aria-label="Cari titik bekam"
          />
        </div>
        <span className="toolbar-info">
          {loading ? <Spinner size={15} /> : `${filtered.length} titik • ${activeCount} aktif`}
        </span>
      </div>

      {loading && points.length === 0 ? (
        <PageLoader label="Memuat titik bekam..." />
      ) : error ? (
        <div className="form-error" style={{ marginTop: 16 }}>{error}</div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ marginTop: 16 }}>
          <EmptyState
            icon={<MapPin size={24} />}
            title={search ? 'Titik bekam tidak ditemukan' : 'Belum ada titik bekam'}
            description={search ? 'Coba gunakan kata kunci lain.' : 'Tambahkan master titik bekam untuk memulai.'}
            action={search ? (
              <button type="button" className="btn btn-outline" onClick={() => setSearch('')}>Reset Pencarian</button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={openCreate}>
                <Plus size={16} /> Tambah Titik
              </button>
            )}
          />
        </div>
      ) : (
        <div className="points-grid">
          {filtered.map((point) => (
            <article key={point.id} className={`point-card ${point.is_active ? '' : 'inactive'}`}>
              <div className="point-card-top">
                <span className="point-code">{point.code}</span>
                <span className={`badge ${point.is_active ? 'badge-green' : 'badge-gray'}`}>
                  {point.is_active ? 'Aktif' : 'Nonaktif'}
                </span>
                <div className="point-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    title="Edit titik"
                    aria-label="Edit titik"
                    onClick={() => openEdit(point)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    title="Hapus titik"
                    aria-label="Hapus titik"
                    onClick={() => setConfirmPoint(point)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <h3>{point.name}</h3>
              <div className="point-region"><MapPin size={14} /> {point.region}</div>
              {point.indication && <p className="point-indication">{point.indication}</p>}
              {(point.categories || []).length > 0 && (
                <div className="tag-row point-categories">
                  {point.categories.map((categoryKey) => (
                    <span key={categoryKey} className="tag tag-soft">
                      {CATEGORY_LABELS[categoryKey] || categoryKey}
                    </span>
                  ))}
                </div>
              )}
              {point.description && <p className="point-desc">{point.description}</p>}
            </article>
          ))}
        </div>
      )}

      <PointModal
        open={modalOpen}
        point={editingPoint}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setModalOpen(false)
          setEditingPoint(null)
          load()
        }}
      />

      <ConfirmDialog
        open={Boolean(confirmPoint)}
        title="Hapus titik bekam?"
        message={`Titik ${confirmPoint?.name || ''} (${confirmPoint?.code || ''}) akan dihapus. Rekam medis lama tetap menyimpan nama titik, namun titik ini tidak lagi muncul pada pilihan dan rekomendasi titik bekam.`}
        confirmLabel="Hapus Titik"
        loading={deleting}
        onCancel={() => setConfirmPoint(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
