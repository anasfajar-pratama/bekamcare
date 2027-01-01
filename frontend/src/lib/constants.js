export const APP_NAME = 'BekamCare'
export const APP_TAGLINE = 'Rekam Medis Digital'
export const CLINIC_NAME = import.meta.env.VITE_CLINIC_NAME || 'PT Pusat Bekam Internasional'
export const CANDIDATE_NAME = import.meta.env.VITE_CANDIDATE_NAME || 'Anas Fajar Pratama'

export const CATEGORY_LABELS = {
  musculoskeletal: 'Nyeri Muskuloskeletal & Pegal Linu',
  headache: 'Sakit Kepala & Pusing',
  sleep: 'Gangguan Tidur',
  stress: 'Stres & Kecemasan',
  digestive: 'Gangguan Pencernaan',
  respiratory: 'Pernapasan & Alergi',
  cardiovascular: 'Tekanan Darah & Kardiovaskular',
  metabolic: 'Metabolik (Gula Darah, Kolesterol, Asam Urat)',
  women_health: 'Kesehatan Wanita',
  skin: 'Kulit & Dermatologi',
  fatigue: 'Kelelahan & Daya Tahan Tubuh',
  general: 'Keluhan Umum',
}

export const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS).map(([value, label]) => ({
  value,
  label,
}))

export const VISIT_TYPES = ['Konsultasi Awal', 'Kontrol', 'Terapi']

export const THERAPY_TYPES = [
  'Bekam Kering',
  'Bekam Basah',
  'Bekam Kering + Basah',
  'Konsultasi Saja',
]

export const SEVERITY_LABELS = {
  ringan: 'Ringan',
  sedang: 'Sedang',
  berat: 'Berat',
}

export const FOLLOW_UP_STATUS = {
  pending: { label: 'Terjadwal', className: 'badge-blue' },
  done: { label: 'Selesai', className: 'badge-green' },
  cancelled: { label: 'Dibatalkan', className: 'badge-gray' },
}

export const GENDER_LABELS = { L: 'Laki-laki', P: 'Perempuan' }

const ID_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

const ID_MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
]

function pad(value) {
  return String(value).padStart(2, '0')
}

function wibParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  const map = {}
  for (const part of formatter.formatToParts(date)) {
    map[part.type] = part.value
  }
  if (map.hour === '24') map.hour = '00'
  return map
}

export function todayISO() {
  const parts = wibParts()
  return `${parts.year}-${parts.month}-${parts.day}`
}

export function nowLocalInput() {
  const parts = wibParts()
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}

export function toLocalInputValue(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    if (typeof value === 'string' && value.length >= 16) {
      return value.slice(0, 16).replace(' ', 'T')
    }
    return ''
  }
  const parts = wibParts(date)
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}

export function addDaysTodayISO(days) {
  const [year, month, day] = todayISO().split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  date.setUTCDate(date.getUTCDate() + days)
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

export function addMonthsStartISO(monthsBack) {
  const [year, month] = todayISO().split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1 - monthsBack, 1))
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

export function formatDate(value, { short = false, year = true } = {}) {
  if (!value) return '—'
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number)
    const names = short ? ID_MONTHS_SHORT : ID_MONTHS
    return `${d} ${names[m - 1]}${year ? ` ${y}` : ''}`
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: short ? 'short' : 'long',
    year: year ? 'numeric' : undefined,
  }).format(date)
}

export function formatDateTime(value, { short = true, withTime = true } = {}) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: short ? 'short' : 'long',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date)
}

export function formatLongDate(value = new Date()) {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(value instanceof Date ? value : new Date(value))
}

export function formatTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function parseFollowUpIntervalDays(interval) {
  if (!interval) return null
  const matches = String(interval).match(/\d+/g)
  if (!matches || matches.length === 0) return null
  return Math.min(parseInt(matches[matches.length - 1], 10), 60)
}

export function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'P'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export function genderLabel(gender) {
  return GENDER_LABELS[gender] || '—'
}

export function buildAnalysisFromConsultation(consultation) {
  if (!consultation) return null
  const base = consultation.ai_analysis && typeof consultation.ai_analysis === 'object'
    ? consultation.ai_analysis
    : {}
  const baseSummary = base.summary || {}
  return {
    ...base,
    summary: {
      subjective: consultation.ai_subjective || baseSummary.subjective || '',
      objective: consultation.ai_objective || baseSummary.objective || '',
      assessment: consultation.ai_assessment || baseSummary.assessment || '',
      plan: consultation.ai_plan || baseSummary.plan || '',
    },
    primary_category: base.primary_category || (consultation.primary_category_key
      ? { key: consultation.primary_category_key, label: consultation.primary_category_label }
      : null),
    categories: base.categories || [],
    symptoms: base.symptoms || [],
    alerts: base.alerts || [],
    vital_signs: base.vital_signs || [],
    recommended_points: base.recommended_points || [],
    disclaimer: base.disclaimer || 'Ringkasan Anamnesi bersifat asistif untuk dokumentasi dan bukan pengganti diagnosis atau evaluasi tenaga kesehatan.',
  }
}

export function patientAgeLabel(patient) {
  if (!patient) return ''
  const gender = genderLabel(patient.gender)
  if (patient.age !== null && patient.age !== undefined) {
    return `${gender} • ${patient.age} tahun`
  }
  return gender
}
