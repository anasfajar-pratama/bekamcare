import { useEffect } from 'react'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  HeartPulse,
  Loader2,
  X,
} from 'lucide-react'

export function BrandMark({ size = 40 }) {
  return (
    <span
      className="brand-mark"
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.3) }}
    >
      <HeartPulse size={Math.round(size * 0.52)} strokeWidth={2.2} />
    </span>
  )
}

export function Spinner({ size = 18 }) {
  return <Loader2 size={size} className="spin" aria-hidden="true" />
}

export function PageLoader({ label = 'Memuat data...' }) {
  return (
    <div className="page-loader">
      <Spinner size={26} />
      <span>{label}</span>
    </div>
  )
}

export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined
    const handleKey = (event) => {
      if (event.key === 'Escape' && onClose) onClose()
    }
    document.addEventListener('keydown', handleKey)
    document.body.classList.add('modal-open')
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.classList.remove('modal-open')
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && onClose) onClose()
      }}
    >
      <div className={`modal-card ${size === 'lg' ? 'modal-lg' : ''}`} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <h3>{title}</h3>
            {subtitle && <p className="modal-sub">{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Hapus',
  cancelLabel = 'Batal',
  tone = 'danger',
  loading = false,
  onCancel,
  onConfirm,
}) {
  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onCancel}
      title={title}
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && <Spinner size={16} />}
            {confirmLabel}
          </button>
        </>
      )}
    >
      <div className="confirm-content">
        <div className={`confirm-icon ${tone}`}>
          <AlertTriangle size={20} />
        </div>
        <p>{message}</p>
      </div>
    </Modal>
  )
}

export function Pagination({ meta, onPage, info }) {
  if (!meta) return null

  const current = meta.current_page || 1
  const last = meta.last_page || 1
  const total = meta.total || 0
  const from = meta.from || 0
  const to = meta.to || 0

  if (last <= 1) {
    return (
      <div className="pagination">
        <span className="pagination-info">{info || `Menampilkan ${total} data`}</span>
      </div>
    )
  }

  const pages = []
  const start = Math.max(1, current - 1)
  const end = Math.min(last, current + 1)
  if (start > 1) pages.push(1)
  if (start > 2) pages.push('start-dots')
  for (let page = start; page <= end; page += 1) pages.push(page)
  if (end < last - 1) pages.push('end-dots')
  if (end < last) pages.push(last)

  return (
    <div className="pagination">
      <span className="pagination-info">
        {info || `Menampilkan ${from}–${to} dari ${total} data`}
      </span>
      <div className="pagination-buttons">
        <button
          type="button"
          className="page-btn"
          disabled={current <= 1}
          onClick={() => onPage(current - 1)}
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft size={16} />
        </button>
        {pages.map((page) => (typeof page === 'string' ? (
          <span key={page} className="page-dots">…</span>
        ) : (
          <button
            key={page}
            type="button"
            className={`page-btn ${page === current ? 'active' : ''}`}
            onClick={() => onPage(page)}
          >
            {page}
          </button>
        )))}
        <button
          type="button"
          className="page-btn"
          disabled={current >= last}
          onClick={() => onPage(current + 1)}
          aria-label="Halaman berikutnya"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-icon">{icon}</div>}
      <h3 className="empty-title">{title}</h3>
      {description && <p className="empty-text">{description}</p>}
      {action}
    </div>
  )
}
