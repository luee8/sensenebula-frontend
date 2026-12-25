import { API_BASE } from '@/api/http'
import { getToken } from './storage'

function withToken(path) {
  const token = getToken()
  const sep = path.includes('?') ? '&' : '?'
  return `${API_BASE}${path}${sep}token=${encodeURIComponent(token)}`
}

/** 抓拍图走后端代理，不直接访问边缘节点。 */
export function captureImageUrl(captureId) {
  return withToken(`/face/captures/${captureId}/image`)
}

/** 人员照片走后端代理；本地无图时会由后端到边缘 /ws 拉取。 */
export function personPhotoUrl(personId) {
  return withToken(`/persons/${personId}/photo`)
}
