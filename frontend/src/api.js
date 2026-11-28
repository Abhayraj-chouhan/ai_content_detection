import axios from 'axios'

const baseURL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const api = axios.create({ baseURL })

export async function checkHealth() {
  const { data } = await api.get('/health')
  return data
}

export async function detectImage(file) {
  const form = new FormData()
  form.append('file', file)
  const { data } = await api.post('/api/detect/image', form)
  return data
}

export async function detectVideo(file) {
  const form = new FormData()
  form.append('file', file)
  const { data } = await api.post('/api/detect/video', form)
  return data
}

export async function detectText(text) {
  const { data } = await api.post('/api/detect/text', { text })
  return data
}

export async function detectCombined(text, file) {
  const form = new FormData()
  if (text) form.append('text', text)
  if (file) form.append('file', file)
  const { data } = await api.post('/api/detect/combined', form)
  return data
}
