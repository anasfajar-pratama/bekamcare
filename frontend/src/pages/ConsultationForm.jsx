import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  ClipboardList,
  Save,
  Sparkles,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { api, extractErrorMessage } from '../lib/api'
import { PageLoader, Spinner } from '../components/ui'
import AnamnesiSummary from '../components/AnamnesiSummary'
import { useToast } from '../context/ToastContext'
import {
  SEVERITY_LABELS,
  THERAPY_TYPES,
  VISIT_TYPES,
  addDaysTodayISO,
  buildAnalysisFromConsultation,
  initials,
  nowLocalInput,
  parseFollowUpIntervalDays,
  patientAgeLabel,
  toLocalInputValue,
} from '../lib/constants'

const EXAMPLE = {
  chief_complaint: 'Nyeri punggung bawah dan pegal leher',
  duration: '3 hari',
  severity: 'sedang',
  anamnesis_text: 'Pasien mengeluh nyeri punggung bawah sejak 3 hari, pegal pada leher dan bahu karena sering duduk lama di depan laptop. Kesemutan ringan pada tangan kanan. Tidak ada nyeri dada. Tidak ada mual maupun muntah.',
  history_past: 'Tidak ada',
  family_history: 'Tidak ada',
  allergy_note: 'Tidak ada',
  lifestyle: 'Kurang olahraga, sering duduk lebih dari 8 jam',
  blood_pressure: '130/80',
  pulse: '82',
  temperature: '36.7',
  respiration: '18',
  physical_exam: 'Nyeri tekan pada otot leher dan punggung bawah; tidak ada defisit neurologis.',
}

function createInitialForm() {
  return {
    patient_id: '',
    visit_date: nowLocalInput(),
    visit_type: 'Konsultasi Awal',
    chief_complaint: '',
    duration: '',
    severity: '',
    anamnesis_text: '',
    history_past: '',
    family_history: '',
    allergy_note: '',
    lifestyle: '',
    blood_pressure: '',
    pulse: '',
    temperature: '',
    respiration: '',
    physical_exam: '',
    therapy_type: '',
    bekam_points: [],
    therapy_notes: '',
    follow_up_date: '',
    follow_up_note: '',
  }
}

export default function ConsultationForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { push } = useToast()
  const [searchParams] = useSearchParams()
  const initialPatientId = searchParams.get('patient_id')

  const [form, setForm] = useState(createInitialForm)
  const [patients, setPatients] = useState([])
  const [points, setPoints] = useState([])
  const [editPatient, setEditPatient] = useState(null)
  const [initializing, setInitializing] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [analysis, setAnalysis] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')

  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const aiPanelRef = useRef(null)

  useEffect(() => {
    let active = true

    async function init() {
      setInitializing(true)
      setLoadError('')
      try {
        const requests = [
          api('/patients?per_page=100'),
          api('/bekam-points?active_only=1'),
        ]
        if (isEdit) requests.push(api(`/consultations/${id}`))
        const [patientsRes, pointsRes, consultationRes] = await Promise.all(requests)
        if (!active) return

        setPatients(patientsRes.data || [])
        setPoints(pointsRes.data || [])

        if (isEdit) {
          const consultation = consultationRes.consultation
          setEditPatient(consultation.patient || null)
          setForm({
            patient_id: String(consultation.patient_id),
            visit_date: toLocalInputValue(consultation.visit_date),
            visit_type: consultation.visit_type || 'Konsultasi Awal',
            chief_complaint: consultation.chief_complaint || '',
            duration: consultation.duration || '',
            severity: consultation.severity || '',
            anamnesis_text: consultation.anamnesis_text || '',
            history_past: consultation.history_past || '',
            family_history: consultation.family_history || '',
            allergy_note: consultation.allergy_note || '',
            lifestyle: consultation.lifestyle || '',
            blood_pressure: consultation.blood_pressure || '',
            pulse: consultation.pulse ?? '',
            temperature: consultation.temperature ?? '',
            respiration: consultation.respiration ?? '',
            physical_exam: consultation.physical_exam || '',
            therapy_type: consultation.therapy_type || '',
            bekam_points: (consultation.bekam_points || []).map((point) => point.id).filter(Boolean),
            therapy_notes: consultation.therapy_notes || '',
            follow_up_date: consultation.follow_up && consultation.follow_up.status === 'pending'
              ? (consultation.follow_up.scheduled_date || '')
              : '',
            follow_up_note: consultation.follow_up && consultation.follow_up.status === 'pending'
              ? (consultation.follow_up.note || '')
              : '',
          })
          if (consultation.ai_analysis) {
            setAnalysis(buildAnalysisFromConsultation(consultation))
          }
        } else {
          const nextForm = createInitialForm()
          if (initialPatientId && (patientsRes.data || []).some((patient) => String(patient.id) === String(initialPatientId))) {
            nextForm.patient_id = String(initialPatientId)
          }
          setForm(nextForm)
        }
      } catch (err) {
        if (active) setLoadError(extractErrorMessage(err))
      } finally {
        if (active) setInitializing(false)
      }
    }

    init()
    return () => {
      active = false
    }
  }, [id, isEdit, initialPatientId])

  const patientOptions = useMemo(() => {
    if (editPatient && !patients.some((patient) => patient.id === editPatient.id)) {
      return [editPatient, ...patients]
    }
    return patients
  }, [patients, editPatient])

  const selectedPatient = useMemo(
    () => patientOptions.find((patient) => String(patient.id) === String(form.patient_id)) || null,
    [patientOptions, form.patient_id]
  )

  const recommendedPointIds = useMemo(
    () => new Set((analysis?.recommended_points || []).map((point) => point.id)),
    [analysis]
  )

  const followUpInterval = analysis?.follow_up_suggestion?.interval || null
  const followUpDays = parseFollowUpIntervalDays(followUpInterval)

  const setField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  const togglePoint = (pointId) => {
    setForm((current) => ({
      ...current,
      bekam_points: current.bekam_points.includes(pointId)
        ? current.bekam_points.filter((selectedId) => selectedId !== pointId)
        : [...current.bekam_points, pointId],
    }))
  }

  const fillExample = () => {
    setForm((current) => ({ ...current, ...EXAMPLE }))
    push('Contoh anamnesi berhasil diisi. Tekan "Buat Ringkasan Anamnesi".', 'info')
  }

  const buildAnalysisPayload = () => ({
    patient_id: Number(form.patient_id),
    chief_complaint: form.chief_complaint || null,
    duration: form.duration || null,
    severity: form.severity || null,
    anamnesis_text: form.anamnesis_text || null,
    history_past: form.history_past || null,
    family_history: form.family_history || null,
    allergy_note: form.allergy_note || null,
    lifestyle: form.lifestyle || null,
    blood_pressure: form.blood_pressure || null,
    pulse: form.pulse === '' ? null : Number(form.pulse),
    temperature: form.temperature === '' ? null : Number(form.temperature),
    respiration: form.respiration === '' ? null : Number(form.respiration),
    physical_exam: form.physical_exam || null,
  })

  const handleAnalyze = async () => {
    setAiError('')
    if (!form.patient_id) {
      push('Pilih pasien terlebih dahulu sebelum membuat ringkasan anamnesi.', 'error')
      return
    }
    if (!form.chief_complaint.trim() && !form.anamnesis_text.trim()) {
      push('Isi keluhan utama atau catatan anamnesi terlebih dahulu.', 'error')
      return
    }

    setAiLoading(true)
    try {
      const response = await api('/anamnesi/summarize', {
        method: 'POST',
        body: buildAnalysisPayload(),
      })
      const nextAnalysis = response.analysis
      setAnalysis(nextAnalysis)

      const recommendedIds = (nextAnalysis.recommended_points || [])
        .map((point) => point.id)
        .filter((pointId) => points.some((point) => point.id === pointId))
      const autoSelected = form.bekam_points.length === 0 && recommendedIds.length > 0
      if (autoSelected) {
        setForm((current) => ({ ...current, bekam_points: recommendedIds }))
      }

      push(
        autoSelected
          ? 'Ringkasan Anamnesi berhasil dibuat. Rekomendasi titik bekam dipilih otomatis.'
          : 'Ringkasan Anamnesi berhasil dibuat.',
        'success'
      )

      if (window.innerWidth < 1221) {
        window.setTimeout(() => {
          aiPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 120)
      }
    } catch (err) {
      setAiError(extractErrorMessage(err))
    } finally {
      setAiLoading(false)
    }
  }

  const selectRecommendedPoints = () => {
    const recommendedIds = [...recommendedPointIds].filter((pointId) => points.some((point) => point.id === pointId))
    if (recommendedIds.length === 0) return
    setForm((current) => ({ ...current, bekam_points: recommendedIds }))
  }

  const applyFollowUpSuggestion = () => {
    if (!followUpDays) return
    setForm((current) => ({
      ...current,
      follow_up_date: addDaysTodayISO(followUpDays),
      follow_up_note: current.follow_up_note || 'Kontrol pasca terapi',
    }))
    push(`Saran jadwal kontrol diterapkan: ${followUpInterval} dari hari ini.`, 'info')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError('')
    if (!form.patient_id) {
      setSubmitError('Pilih pasien terlebih dahulu.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    if (!form.chief_complaint.trim()) {
      setSubmitError('Keluhan utama wajib diisi.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setSaving(true)
    try {
      const payload = {
        ...buildAnalysisPayload(),
        patient_id: Number(form.patient_id),
        visit_date: form.visit_date || null,
        visit_type: form.visit_type,
        chief_complaint: form.chief_complaint.trim(),
        therapy_type: form.therapy_type || null,
        bekam_points: form.bekam_points,
        therapy_notes: form.therapy_notes || null,
        follow_up_date: form.follow_up_date || null,
        follow_up_note: form.follow_up_note || null,
      }

      const response = isEdit
        ? await api(`/consultations/${id}`, { method: 'PUT', body: payload })
        : await api('/consultations', { method: 'POST', body: payload })

      push(isEdit ? 'Rekam medis berhasil diperbarui.' : 'Rekam medis berhasil disimpan.')
      navigate(`/konsultasi/${response.consultation.id}`, { replace: true })
    } catch (err) {
      setSubmitError(extractErrorMessage(err))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setSaving(false)
    }
  }

  if (initializing) {
    return <PageLoader label="Menyiapkan formulir konsultasi..." />
  }

  if (loadError) {
    return (
      <div>
        <Link to="/konsultasi" className="back-link"><ArrowLeft size={15} /> Kembali ke daftar kunjungan</Link>
        <div className="card card-pad">
          <div className="form-error">{loadError}</div>
        </div>
      </div>
    )
  }

  const backTarget = isEdit ? `/konsultasi/${id}` : '/konsultasi'

  return (
    <div>
      <Link to={backTarget} className="back-link">
        <ArrowLeft size={15} /> {isEdit ? 'Kembali ke rekam medis' : 'Kembali ke daftar kunjungan'}
      </Link>

      <div className="page-head">
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Rekam Medis' : 'Konsultasi Baru'}</h1>
          <p className="page-sub">
            Isi anamnesi, buat ringkasan anamnesi terstruktur (SOAP), lalu lengkapi terapi dan jadwal kontrol.
          </p>
        </div>
      </div>

      {submitError && <div className="form-error" style={{ marginBottom: 16 }}>{submitError}</div>}

      <form className="consult-layout" onSubmit={handleSubmit} noValidate>
        <div className="consult-main">
          <section className="card card-pad">
            <div className="form-section-head">
              <h2 className="section-title"><span className="num">1</span> Data Kunjungan</h2>
            </div>
            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="visit-patient">
                  Pasien <span className="req">*</span>
                </label>
                <select
                  id="visit-patient"
                  className="select"
                  value={form.patient_id}
                  onChange={setField('patient_id')}
                  required
                >
                  <option value="">— Pilih pasien —</option>
                  {patientOptions.map((patient) => (
                    <option key={patient.id} value={String(patient.id)}>
                      {patient.name} • {patient.medical_record_no}
                    </option>
                  ))}
                </select>
              </div>

              {selectedPatient && (
                <div className="patient-mini-card">
                  <div className="avatar avatar-sm">{initials(selectedPatient.name)}</div>
                  <div className="patient-mini-info">
                    <div className="patient-mini-name">
                      {selectedPatient.name}
                      <span> • {selectedPatient.medical_record_no}</span>
                    </div>
                    <div className="patient-mini-meta">
                      {patientAgeLabel(selectedPatient)}
                      {selectedPatient.allergies ? ` • Alergi: ${selectedPatient.allergies}` : ''}
                      {selectedPatient.medical_history ? ` • Riwayat: ${selectedPatient.medical_history}` : ''}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="visit-date">Tanggal & Waktu Kunjungan</label>
                  <input
                    id="visit-date"
                    type="datetime-local"
                    className="input"
                    value={form.visit_date}
                    onChange={setField('visit_date')}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="visit-type">
                    Jenis Kunjungan <span className="req">*</span>
                  </label>
                  <select id="visit-type" className="select" value={form.visit_type} onChange={setField('visit_type')}>
                    {VISIT_TYPES.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </section>

          <section className="card card-pad">
            <div className="form-section-head">
              <h2 className="section-title"><span className="num">2</span> Anamnesi & Pemeriksaan</h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={fillExample}>
                <ClipboardList size={14} /> Isi Contoh
              </button>
            </div>

            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="chief-complaint">
                  Keluhan Utama <span className="req">*</span>
                </label>
                <input
                  id="chief-complaint"
                  className="input"
                  value={form.chief_complaint}
                  onChange={setField('chief_complaint')}
                  placeholder="mis. Nyeri punggung bawah dan pegal leher"
                />
              </div>

              <div className="grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="duration">Lama Keluhan</label>
                  <input
                    id="duration"
                    className="input"
                    value={form.duration}
                    onChange={setField('duration')}
                    placeholder="mis. 3 hari / 2 minggu"
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="severity">Intensitas Keluhan</label>
                  <select id="severity" className="select" value={form.severity} onChange={setField('severity')}>
                    <option value="">Tidak disebutkan</option>
                    {Object.entries(SEVERITY_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="anamnesis-text">Catatan Anamnesi</label>
                <textarea
                  id="anamnesis-text"
                  className="textarea"
                  rows={4}
                  value={form.anamnesis_text}
                  onChange={setField('anamnesis_text')}
                  placeholder="Tuliskan riwayat keluhan pasien secara bebas. Ringkasan anamnesi akan mengekstrak gejala, kategori keluhan, dan tanda peringatan dari catatan ini."
                />
                <span className="hint">Semakin lengkap catatan anamnesi, semakin akurat ringkasan terstruktur yang dihasilkan.</span>
              </div>

              <div className="grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="history-past">Riwayat Penyakit Dahulu</label>
                  <textarea
                    id="history-past"
                    className="textarea"
                    rows={2}
                    value={form.history_past}
                    onChange={setField('history_past')}
                    placeholder="mis. Hipertensi, diabetes, maag"
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="family-history">Riwayat Keluarga</label>
                  <textarea
                    id="family-history"
                    className="textarea"
                    rows={2}
                    value={form.family_history}
                    onChange={setField('family_history')}
                    placeholder="mis. Ayah memiliki riwayat hipertensi"
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="allergy-note">Alergi</label>
                  <textarea
                    id="allergy-note"
                    className="textarea"
                    rows={2}
                    value={form.allergy_note}
                    onChange={setField('allergy_note')}
                    placeholder="mis. Tidak ada / alergi debu"
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="lifestyle">Pola Hidup</label>
                  <textarea
                    id="lifestyle"
                    className="textarea"
                    rows={2}
                    value={form.lifestyle}
                    onChange={setField('lifestyle')}
                    placeholder="mis. Kurang olahraga, sering begadang"
                  />
                </div>
              </div>

              <div>
                <div className="field-label-row">
                  <span className="field-label">Tanda Vital</span>
                  <span className="hint">Isi bila sudah diukur</span>
                </div>
                <div className="vitals-grid">
                  <div className="field">
                    <label className="field-label small" htmlFor="blood-pressure">Tekanan Darah</label>
                    <div className="input-wrap">
                      <input
                        id="blood-pressure"
                        className="input input-has-right"
                        value={form.blood_pressure}
                        onChange={setField('blood_pressure')}
                        placeholder="120/80"
                      />
                      <span className="input-suffix">mmHg</span>
                    </div>
                  </div>
                  <div className="field">
                    <label className="field-label small" htmlFor="pulse">Nadi</label>
                    <div className="input-wrap">
                      <input
                        id="pulse"
                        type="number"
                        min="0"
                        max="300"
                        className="input input-has-right"
                        value={form.pulse}
                        onChange={setField('pulse')}
                        placeholder="80"
                      />
                      <span className="input-suffix">x/mnt</span>
                    </div>
                  </div>
                  <div className="field">
                    <label className="field-label small" htmlFor="temperature">Suhu</label>
                    <div className="input-wrap">
                      <input
                        id="temperature"
                        type="number"
                        step="0.1"
                        min="30"
                        max="45"
                        className="input input-has-right"
                        value={form.temperature}
                        onChange={setField('temperature')}
                        placeholder="36.7"
                      />
                      <span className="input-suffix">°C</span>
                    </div>
                  </div>
                  <div className="field">
                    <label className="field-label small" htmlFor="respiration">Pernapasan</label>
                    <div className="input-wrap">
                      <input
                        id="respiration"
                        type="number"
                        min="0"
                        max="80"
                        className="input input-has-right"
                        value={form.respiration}
                        onChange={setField('respiration')}
                        placeholder="18"
                      />
                      <span className="input-suffix">x/mnt</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="physical-exam">Pemeriksaan Fisik</label>
                <textarea
                  id="physical-exam"
                  className="textarea"
                  rows={2}
                  value={form.physical_exam}
                  onChange={setField('physical_exam')}
                  placeholder="Temuan pemeriksaan fisik, mis. nyeri tekan otot leher"
                />
              </div>

              <div className="ai-actions">
                <button type="button" className="btn btn-ai" onClick={handleAnalyze} disabled={aiLoading}>
                  {aiLoading ? <Spinner size={17} /> : <Sparkles size={17} />}
                  {aiLoading ? 'Menyusun ringkasan anamnesi...' : 'Buat Ringkasan Anamnesi'}
                </button>
                <span className="hint ai-actions-hint">
                  Fitur ini menyusun ringkasan SOAP, gejala terdeteksi, tanda peringatan medis, edukasi, dan rekomendasi titik bekam.
                </span>
              </div>

              {aiError && <div className="form-error">{aiError}</div>}
            </div>
          </section>

          <section className="card card-pad">
            <div className="form-section-head">
              <h2 className="section-title"><span className="num">3</span> Terapi & Tindak Lanjut</h2>
            </div>

            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="therapy-type">Jenis Terapi</label>
                <select id="therapy-type" className="select" value={form.therapy_type} onChange={setField('therapy_type')}>
                  <option value="">— Pilih jenis terapi —</option>
                  {THERAPY_TYPES.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <div className="field-label-row">
                  <span className="field-label">Titik Bekam</span>
                  <span className="hint">{form.bekam_points.length} titik dipilih</span>
                </div>

                {recommendedPointIds.size > 0 && (
                  <div className="ai-reco-note">
                    <Sparkles size={14} />
                    <span>Titik bertanda Saran direkomendasikan berdasarkan ringkasan anamnesi.</span>
                    <button type="button" className="link-btn" onClick={selectRecommendedPoints}>Pilih rekomendasi</button>
                    {form.bekam_points.length > 0 && (
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => setForm((current) => ({ ...current, bekam_points: [] }))}
                      >
                        Kosongkan
                      </button>
                    )}
                  </div>
                )}

                {points.length === 0 ? (
                  <p className="muted-text">Belum ada master titik bekam aktif.</p>
                ) : (
                  <div className="points-picker">
                    {points.map((point) => {
                      const selected = form.bekam_points.includes(point.id)
                      const isRecommended = recommendedPointIds.has(point.id)
                      return (
                        <button
                          type="button"
                          key={point.id}
                          className={`point-option ${selected ? 'selected' : ''} ${isRecommended ? 'recommended' : ''}`}
                          onClick={() => togglePoint(point.id)}
                          aria-pressed={selected}
                        >
                          <span className={`check-box ${selected ? 'checked' : ''}`}>
                            {selected && <Check size={13} />}
                          </span>
                          <span className="point-option-body">
                            <span className="point-option-top">
                              <span className="point-code">{point.code}</span>
                              <span className="point-name">{point.name}</span>
                              {isRecommended && <span className="ai-rec-badge">Saran</span>}
                            </span>
                            <span className="point-region-text">{point.region}</span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="therapy-notes">Catatan Terapi</label>
                <textarea
                  id="therapy-notes"
                  className="textarea"
                  rows={2}
                  value={form.therapy_notes}
                  onChange={setField('therapy_notes')}
                  placeholder="Catatan tindakan, respons pasien, atau saran pasca terapi"
                />
              </div>

              <div className="form-divider" />

              <div className="grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="follow-up-date">Jadwal Kontrol (opsional)</label>
                  <input
                    id="follow-up-date"
                    type="date"
                    className="input"
                    value={form.follow_up_date}
                    onChange={setField('follow_up_date')}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="follow-up-note">Catatan Kontrol</label>
                  <input
                    id="follow-up-note"
                    className="input"
                    value={form.follow_up_note}
                    onChange={setField('follow_up_note')}
                    placeholder="mis. Kontrol pasca terapi"
                  />
                </div>
              </div>

              {analysis?.follow_up_suggestion && (
                <div className="followup-suggestion">
                  <span>
                    <Sparkles size={13} /> Saran kontrol ulang: dalam <strong>{analysis.follow_up_suggestion.interval}</strong>
                  </span>
                  {followUpDays && (
                    <button type="button" className="link-btn" onClick={applyFollowUpSuggestion}>
                      Terapkan tanggal
                    </button>
                  )}
                </div>
              )}

              <div className="form-submit-row">
                <Link to={backTarget} className="btn btn-outline">Batal</Link>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <Spinner size={16} /> : <Save size={16} />}
                  {saving ? 'Menyimpan...' : (isEdit ? 'Perbarui Rekam Medis' : 'Simpan Rekam Medis')}
                </button>
              </div>
            </div>
          </section>
        </div>

        <div className="ai-panel-col" ref={aiPanelRef}>
          {analysis ? (
            <div className="card card-pad ai-result-card">
              {aiLoading && (
                <div className="ai-refreshing">
                  <Spinner size={14} /> Memperbarui ringkasan...
                </div>
              )}
              <AnamnesiSummary analysis={analysis} />
            </div>
          ) : (
            <div className="ai-placeholder">
              <div className="ai-placeholder-icon">
                {aiLoading ? <Spinner size={24} /> : <Sparkles size={24} />}
              </div>
              <h3>{aiLoading ? 'Menyusun ringkasan anamnesi...' : 'Ringkasan Anamnesi belum dibuat'}</h3>
              <p>
                {aiLoading
                  ? 'Menyusun ringkasan SOAP, gejala terdeteksi, tanda peringatan, dan rekomendasi titik bekam.'
                  : 'Isi formulir anamnesi di samping, lalu tekan tombol "Buat Ringkasan Anamnesi" untuk mengubah catatan anamnesi menjadi ringkasan terstruktur.'}
              </p>
              <div className="soap-mini">
                {[
                  ['S', 'Subjektif'],
                  ['O', 'Objektif'],
                  ['A', 'Asesmen'],
                  ['P', 'Rencana'],
                ].map(([letter, name]) => (
                  <div key={letter} className="soap-mini-item">
                    <span className={`soap-letter soap-letter-${letter.toLowerCase()}`}>{letter}</span>
                    <span>{name}</span>
                  </div>
                ))}
              </div>
              <div className="ai-placeholder-foot">
                <Stethoscope size={15} /> Hasil ringkasan anamnesi dapat ditinjau dan disimpan bersama rekam medis.
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  )
}
