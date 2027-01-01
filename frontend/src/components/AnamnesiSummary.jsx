import { AlertTriangle, Info, ShieldAlert, Sparkles } from 'lucide-react'

const SOAP_META = [
  { key: 'subjective', letter: 'S', name: 'Subjektif' },
  { key: 'objective', letter: 'O', name: 'Objektif' },
  { key: 'assessment', letter: 'A', name: 'Asesmen' },
  { key: 'plan', letter: 'P', name: 'Rencana' },
]

export function VitalChips({ vitals = [] }) {
  if (!vitals.length) return null
  return (
    <div className="vital-row">
      {vitals.map((vital) => (
        <span key={vital.key} className={`vital-chip ${vital.level}`}>
          <span className="dot" />
          {vital.label}: <strong>{vital.value}</strong>
          <em>({vital.status})</em>
        </span>
      ))}
    </div>
  )
}

export default function AiSummary({ analysis, showTitle = true }) {
  if (!analysis) return null

  const summary = analysis.summary || {}
  const alerts = Array.isArray(analysis.alerts) ? analysis.alerts : []
  const vitals = Array.isArray(analysis.vital_signs) ? analysis.vital_signs : []
  const symptoms = Array.isArray(analysis.symptoms) ? analysis.symptoms : []
  const recommended = Array.isArray(analysis.recommended_points) ? analysis.recommended_points : []
  const categories = Array.isArray(analysis.categories) ? analysis.categories : []
  const primaryLabel = analysis.primary_category?.label

  return (
    <div className="ai-summary">
      {showTitle && (
        <div className="ai-summary-head">
          <div>
            <span className="ai-pill">
              <Sparkles size={13} /> Ringkasan Anamnesi
            </span>
            <h3 className="ai-title">Ringkasan Anamnesi Terstruktur</h3>
          </div>
          {primaryLabel && <span className="badge badge-green">{primaryLabel}</span>}
        </div>
      )}

      {alerts.length > 0 && (
        <div className="alert-list">
          {alerts.map((alert, index) => (
            <div
              key={`${alert.title}-${index}`}
              className={`alert-card ${alert.type === 'danger' ? 'danger' : 'caution'}`}
            >
              {alert.type === 'danger' ? <ShieldAlert size={17} /> : <AlertTriangle size={17} />}
              <div>
                <strong>{alert.title}</strong>
                <p>{alert.message || alert.text}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {vitals.length > 0 && <VitalChips vitals={vitals} />}

      <div className="soap-grid">
        {SOAP_META.map((item) => (
          <div key={item.key} className={`soap-block soap-${item.letter.toLowerCase()}`}>
            <div className="soap-head">
              <span className="soap-letter">{item.letter}</span>
              <span className="soap-name">{item.name}</span>
            </div>
            <p className="soap-text">{summary[item.key] || '—'}</p>
          </div>
        ))}
      </div>

      {symptoms.length > 0 && (
        <div>
          <span className="mini-label">Gejala terdeteksi</span>
          <div className="tag-row">
            {symptoms.map((symptom) => (
              <span key={symptom.key} className="tag">{symptom.label}</span>
            ))}
          </div>
        </div>
      )}

      {categories.length > 1 && (
        <div>
          <span className="mini-label">Kategori keluhan</span>
          <div className="tag-row">
            {categories.map((category) => (
              <span key={category.key} className="tag tag-soft">{category.label}</span>
            ))}
          </div>
        </div>
      )}

      {recommended.length > 0 && (
        <div>
          <span className="mini-label">Rekomendasi titik bekam</span>
          <div className="tag-row">
            {recommended.map((point) => (
              <span key={point.id || point.code} className="tag tag-point" title={point.reason || point.region}>
                <strong>{point.code}</strong> {point.name}
              </span>
            ))}
          </div>
        </div>
      )}

      <p className="disclaimer">
        <Info size={14} />
        <span>
          {analysis.disclaimer || 'Ringkasan Anamnesi bersifat asistif untuk dokumentasi dan bukan pengganti diagnosis atau evaluasi tenaga kesehatan.'}
        </span>
      </p>
    </div>
  )
}
