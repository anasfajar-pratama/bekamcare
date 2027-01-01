import { useEffect, useState } from 'react'
import { Modal, Spinner } from './ui'
import { api, extractErrorMessage } from '../lib/api'
import { useToast } from '../context/ToastContext'
import { todayISO } from '../lib/constants'

const EMPTY_FORM = {
  name: '',
  gender: 'L',
  birth_date: '',
  phone: '',
  address: '',
  occupation: '',
  blood_type: '',
  allergies: '',
  medical_history: '',
  notes: '',
}

export default function PatientModal({ open, patient, onClose, onSaved }) {
  const { push } = useToast()
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setError('')
    if (patient) {
      setForm({
        name: patient.name || '',
        gender: patient.gender || 'L',
        birth_date: typeof patient.birth_date === 'string' ? patient.birth_date.slice(0, 10) : '',
        phone: patient.phone || '',
        address: patient.address || '',
        occupation: patient.occupation || '',
        blood_type: patient.blood_type || '',
        allergies: patient.allergies || '',
        medical_history: patient.medical_history || '',
        notes: patient.notes || '',
      })
    } else {
      setForm(EMPTY_FORM)
    }
  }, [open, patient])

  const setField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (!form.name.trim()) {
      setError('Nama pasien wajib diisi.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        birth_date: form.birth_date || null,
        blood_type: form.blood_type || null,
      }
      let response
      if (patient?.id) {
        response = await api(`/patients/${patient.id}`, { method: 'PUT', body: payload })
        push('Data pasien berhasil diperbarui.')
      } else {
        response = await api('/patients', { method: 'POST', body: payload })
        push('Pasien baru berhasil ditambahkan.')
      }
      onSaved?.(response.patient, !patient?.id)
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
      title={patient ? 'Edit Data Pasien' : 'Tambah Pasien Baru'}
      subtitle={patient ? `No. RM ${patient.medical_record_no}` : 'Nomor rekam medis dibuat otomatis oleh sistem.'}
      size="lg"
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
            Batal
          </button>
          <button type="submit" form="patient-form" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner size={16} />}
            {patient ? 'Simpan Perubahan' : 'Simpan Pasien'}
          </button>
        </>
      )}
    >
      <form id="patient-form" className="form-grid" onSubmit={handleSubmit}>
        {error && <div className="form-error">{error}</div>}

        <div className="grid-2">
          <div className="field span-2">
            <label className="field-label" htmlFor="patient-name">
              Nama Lengkap <span className="req">*</span>
            </label>
            <input
              id="patient-name"
              className="input"
              value={form.name}
              onChange={setField('name')}
              placeholder="Nama pasien (gunakan data fiktif)"
              required
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="patient-gender">
              Jenis Kelamin <span className="req">*</span>
            </label>
            <select id="patient-gender" className="select" value={form.gender} onChange={setField('gender')}>
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="patient-birth">
              Tanggal Lahir
            </label>
            <input
              id="patient-birth"
              type="date"
              className="input"
              value={form.birth_date}
              max={todayISO()}
              onChange={setField('birth_date')}
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="patient-blood">
              Golongan Darah
            </label>
            <select id="patient-blood" className="select" value={form.blood_type} onChange={setField('blood_type')}>
              <option value="">Tidak diketahui</option>
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="AB">AB</option>
              <option value="O">O</option>
            </select>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="patient-job">
              Pekerjaan
            </label>
            <input
              id="patient-job"
              className="input"
              value={form.occupation}
              onChange={setField('occupation')}
              placeholder="mis. Karyawan Swasta"
            />
          </div>

          <div className="field span-2">
            <label className="field-label" htmlFor="patient-phone">
              No. Telepon
            </label>
            <input
              id="patient-phone"
              className="input"
              value={form.phone}
              onChange={setField('phone')}
              placeholder="mis. 0812-xxxx-xxxx"
            />
          </div>

          <div className="field span-2">
            <label className="field-label" htmlFor="patient-address">
              Alamat
            </label>
            <textarea
              id="patient-address"
              className="textarea"
              rows={2}
              value={form.address}
              onChange={setField('address')}
              placeholder="Alamat tempat tinggal"
            />
          </div>
        </div>

        <div className="form-divider" />

        <div className="grid-2">
          <div className="field span-2">
            <label className="field-label" htmlFor="patient-allergies">
              Alergi
            </label>
            <textarea
              id="patient-allergies"
              className="textarea"
              rows={2}
              value={form.allergies}
              onChange={setField('allergies')}
              placeholder="Tidak ada / sebutkan alergi yang diketahui"
            />
          </div>

          <div className="field span-2">
            <label className="field-label" htmlFor="patient-history">
              Riwayat Penyakit
            </label>
            <textarea
              id="patient-history"
              className="textarea"
              rows={2}
              value={form.medical_history}
              onChange={setField('medical_history')}
              placeholder="Riwayat penyakit dahulu atau kondisi kronis"
            />
          </div>

          <div className="field span-2">
            <label className="field-label" htmlFor="patient-notes">
              Catatan Tambahan
            </label>
            <textarea
              id="patient-notes"
              className="textarea"
              rows={2}
              value={form.notes}
              onChange={setField('notes')}
              placeholder="Catatan lain terkait pasien"
            />
          </div>
        </div>
      </form>
    </Modal>
  )
}
