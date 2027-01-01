import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, Plus, Search, Stethoscope, Users } from 'lucide-react'
import { api, extractErrorMessage } from '../lib/api'
import { EmptyState, PageLoader, Pagination, Spinner } from '../components/ui'
import PatientModal from '../components/PatientModal'
import { formatDate, initials, patientAgeLabel } from '../lib/constants'
import { useToast } from '../context/ToastContext'

export default function Patients() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { push } = useToast()

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingPatient, setEditingPatient] = useState(null)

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
      const response = await api(`/patients?${params.toString()}`)
      setData(response)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingPatient(null)
      setModalOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('new')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const openCreate = () => {
    setEditingPatient(null)
    setModalOpen(true)
  }

  const handleSaved = (patient, created) => {
    setModalOpen(false)
    setEditingPatient(null)
    if (created && patient?.id) {
      navigate(`/pasien/${patient.id}`)
    } else {
      load()
    }
  }

  const patients = data?.data || []

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Pasien</h1>
          <p className="page-sub">Kelola identitas pasien, catatan medis dasar, dan akses cepat ke riwayat rekam medis.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={17} /> Tambah Pasien
          </button>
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
              placeholder="Cari nama, No. RM, atau telepon..."
              aria-label="Cari pasien"
            />
          </div>
          <span className="toolbar-info">
            {loading ? <Spinner size={15} /> : data ? `${data.total} pasien terdaftar` : ''}
          </span>
        </div>

        {loading && !data ? (
          <PageLoader label="Memuat data pasien..." />
        ) : error ? (
          <div className="form-error" style={{ margin: 18 }}>{error}</div>
        ) : patients.length > 0 ? (
          <>
            <div className="table-scroll">
              <table className="data-table rtable">
                <thead>
                  <tr>
                    <th>Pasien</th>
                    <th>Profil</th>
                    <th>Kontak</th>
                    <th>Kunjungan</th>
                    <th>Terdaftar</th>
                    <th className="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((patient) => (
                    <tr key={patient.id}>
                      <td data-label="Pasien">
                        <Link to={`/pasien/${patient.id}`} className="cell-person">
                          <div className="avatar">{initials(patient.name)}</div>
                          <div>
                            <div className="cell-main">{patient.name}</div>
                            <div className="cell-sub">{patient.medical_record_no}</div>
                          </div>
                        </Link>
                      </td>
                      <td data-label="Profil">
                        <div>
                          <div>{patientAgeLabel(patient)}</div>
                          <div className="cell-sub">
                            {patient.blood_type ? `Gol. darah ${patient.blood_type}` : (patient.occupation || '—')}
                          </div>
                        </div>
                      </td>
                      <td data-label="Kontak">
                        <div>
                          <div>{patient.phone || '—'}</div>
                          <div className="cell-sub clamp-1">{patient.address || ''}</div>
                        </div>
                      </td>
                      <td data-label="Kunjungan">
                        <span className="badge badge-green">{patient.consultations_count} kunjungan</span>
                      </td>
                      <td data-label="Terdaftar">{formatDate(patient.created_at, { short: true })}</td>
                      <td data-label="Aksi">
                        <div className="cell-actions">
                          <Link to={`/pasien/${patient.id}`} className="btn btn-outline btn-sm">
                            <Eye size={14} /> Detail
                          </Link>
                          <Link to={`/konsultasi/baru?patient_id=${patient.id}`} className="btn btn-primary btn-sm">
                            <Stethoscope size={14} /> Konsultasi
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
            icon={<Users size={24} />}
            title={search ? 'Pasien tidak ditemukan' : 'Belum ada data pasien'}
            description={
              search
                ? 'Coba gunakan kata kunci lain, misalnya nama atau nomor rekam medis.'
                : 'Tambahkan data pasien fiktif untuk mulai mengelola konsultasi dan rekam medis.'
            }
            action={!search && (
              <button type="button" className="btn btn-primary" onClick={openCreate}>
                <Plus size={16} /> Tambah Pasien
              </button>
            )}
          />
        )}
      </div>

      <PatientModal
        open={modalOpen}
        patient={editingPatient}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  )
}
