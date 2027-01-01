import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, Pencil, Plus, RotateCcw, Search, Stethoscope } from 'lucide-react'
import { api, extractErrorMessage } from '../lib/api'
import { EmptyState, PageLoader, Pagination, Spinner } from '../components/ui'
import {
  CATEGORY_OPTIONS,
  VISIT_TYPES,
  formatDateTime,
  initials,
} from '../lib/constants'

const VISIT_BADGE = {
  'Konsultasi Awal': 'badge-green',
  Kontrol: 'badge-blue',
  Terapi: 'badge-amber',
}

export default function Consultations() {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [visitType, setVisitType] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 320)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '8' })
      if (search) params.set('search', search)
      if (category) params.set('category', category)
      if (visitType) params.set('visit_type', visitType)
      const response = await api(`/consultations?${params.toString()}`)
      setData(response)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [page, search, category, visitType])

  useEffect(() => {
    load()
  }, [load])

  const hasFilter = Boolean(search || category || visitType)

  const resetFilters = () => {
    setSearchInput('')
    setSearch('')
    setCategory('')
    setVisitType('')
    setPage(1)
  }

  const consultations = data?.data || []

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Kunjungan & Rekam Medis</h1>
          <p className="page-sub">Daftar konsultasi, terapi bekam, dan ringkasan anamnesis terstruktur hasil olahan AI.</p>
        </div>
        <div className="page-actions">
          <Link to="/konsultasi/baru" className="btn btn-primary">
            <Plus size={17} /> Konsultasi Baru
          </Link>
        </div>
      </div>

      <div className="card rtable-wrap">
        <div className="toolbar">
          <div className="input-wrap search-box">
            <span className="input-icon"><Search size={17} /></span>
            <input
              className="input"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari nama pasien, No. RM, atau keluhan..."
              aria-label="Cari kunjungan"
            />
          </div>
          <select
            className="select toolbar-select"
            value={category}
            onChange={(event) => { setCategory(event.target.value); setPage(1) }}
            aria-label="Filter kategori keluhan"
          >
            <option value="">Semua Kategori</option>
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <select
            className="select toolbar-select"
            value={visitType}
            onChange={(event) => { setVisitType(event.target.value); setPage(1) }}
            aria-label="Filter jenis kunjungan"
          >
            <option value="">Semua Jenis</option>
            {VISIT_TYPES.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
          {hasFilter && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
              <RotateCcw size={14} /> Reset
            </button>
          )}
          <span className="toolbar-info">
            {loading ? <Spinner size={15} /> : data ? `${data.total} kunjungan` : ''}
          </span>
        </div>

        {loading && !data ? (
          <PageLoader label="Memuat rekam medis..." />
        ) : error ? (
          <div className="form-error" style={{ margin: 18 }}>{error}</div>
        ) : consultations.length > 0 ? (
          <>
            <div className="table-scroll">
              <table className="data-table rtable">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Pasien</th>
                    <th>Keluhan Utama</th>
                    <th>Kategori Keluhan</th>
                    <th>Jenis</th>
                    <th>Terapis</th>
                    <th className="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {consultations.map((consultation) => (
                    <tr key={consultation.id}>
                      <td data-label="Tanggal">
                        <div className="cell-main">{formatDateTime(consultation.visit_date)}</div>
                      </td>
                      <td data-label="Pasien">
                        <Link to={`/pasien/${consultation.patient_id}`} className="cell-person">
                          <div className="avatar avatar-sm">{initials(consultation.patient?.name)}</div>
                          <div>
                            <div className="cell-main">{consultation.patient?.name}</div>
                            <div className="cell-sub">{consultation.patient?.medical_record_no}</div>
                          </div>
                        </Link>
                      </td>
                      <td data-label="Keluhan Utama">
                        <div className="clamp-2">{consultation.chief_complaint}</div>
                      </td>
                      <td data-label="Kategori">
                        {consultation.primary_category_label ? (
                          <span className="badge badge-green clamp-1" title={consultation.primary_category_label}>
                            {consultation.primary_category_label}
                          </span>
                        ) : '—'}
                      </td>
                      <td data-label="Jenis">
                        <span className={`badge ${VISIT_BADGE[consultation.visit_type] || 'badge-soft'}`}>
                          {consultation.visit_type}
                        </span>
                      </td>
                      <td data-label="Terapis">{consultation.therapist?.name || '—'}</td>
                      <td data-label="Aksi">
                        <div className="cell-actions">
                          <Link to={`/konsultasi/${consultation.id}`} className="btn btn-outline btn-sm">
                            <Eye size={14} /> Lihat
                          </Link>
                          <Link to={`/konsultasi/${consultation.id}/edit`} className="btn btn-ghost btn-sm">
                            <Pencil size={14} /> Edit
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={data} onPage={(nextPage) => setPage(nextPage)} />
          </>
        ) : (
          <EmptyState
            icon={<Stethoscope size={24} />}
            title={hasFilter ? 'Kunjungan tidak ditemukan' : 'Belum ada rekam medis'}
            description={
              hasFilter
                ? 'Coba ubah kata kunci atau filter yang digunakan.'
                : 'Mulai konsultasi baru untuk mengolah anamnesis menjadi ringkasan terstruktur dengan AI.'
            }
            action={hasFilter ? (
              <button type="button" className="btn btn-outline" onClick={resetFilters}>
                <RotateCcw size={15} /> Reset Filter
              </button>
            ) : (
              <Link to="/konsultasi/baru" className="btn btn-primary">
                <Plus size={16} /> Konsultasi Baru
              </Link>
            )}
          />
        )}
      </div>
    </div>
  )
}
