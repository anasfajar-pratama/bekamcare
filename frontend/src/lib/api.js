const TOKEN_KEY = 'bekamcare_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

export class ApiError extends Error {
  constructor(message, status, errors = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

export async function api(path, { method = 'GET', body, token, headers = {} } = {}) {
  const activeToken = token !== undefined ? token : getToken()
  const options = {
    method,
    headers: {
      Accept: 'application/json',
      ...headers,
    },
  }

  if (activeToken) {
    options.headers.Authorization = `Bearer ${activeToken}`
  }

  if (body !== undefined) {
    if (body instanceof FormData) {
      options.body = body
    } else {
      options.headers['Content-Type'] = 'application/json'
      options.body = JSON.stringify(body)
    }
  }

  let response
  try {
    response = await fetch(`/api${path}`, options)
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi Anda.', 0)
  }

  if (response.status === 204) {
    return null
  }

  let data = null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null)
  }

  if (!response.ok) {
    const error = new ApiError(
      data?.message || `Permintaan gagal (${response.status}).`,
      response.status,
      data?.errors || null
    )

    if (response.status === 401 && path !== '/login') {
      window.dispatchEvent(new CustomEvent('bekamcare:unauthorized'))
    }

    throw error
  }

  return data
}

export function extractErrorMessage(error) {
  if (error?.errors && typeof error.errors === 'object') {
    const first = Object.values(error.errors)[0]
    if (Array.isArray(first) && first.length > 0) {
      return first[0]
    }
  }
  return error?.message || 'Terjadi kesalahan. Silakan coba lagi.'
}

export async function downloadFile(path, fallbackName = 'unduhan.csv') {
  const token = getToken()
  let response
  try {
    response = await fetch(`/api${path}`, {
      headers: {
        Accept: 'text/csv, application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server.', 0)
  }

  if (!response.ok) {
    throw new ApiError('Gagal mengunduh berkas.', response.status)
  }

  const blob = await response.blob()
  const disposition = response.headers.get('content-disposition') || ''
  const match = /filename="?([^";]+)"?/i.exec(disposition)
  const filename = match?.[1] || fallbackName

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
