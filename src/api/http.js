import axios from 'axios'
import { ElMessage } from 'element-plus'
import { clearAuthStorage, getToken } from '@/utils/storage'

const configuredBase = import.meta.env.VITE_API_BASE_URL || '/api'
export const API_BASE = configuredBase.replace(/\/+$/, '')

const http = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
})

http.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

function redirectToLogin() {
  clearAuthStorage()
  if (window.location.pathname === '/login') return
  const current = window.location.pathname + window.location.search
  window.location.replace(`/login?redirect=${encodeURIComponent(current)}`)
}

http.interceptors.response.use(
  (response) => {
    const body = response.data
    if (body && typeof body === 'object' && Object.prototype.hasOwnProperty.call(body, 'code')) {
      if (body.code === 0) {
        return body.data
      }
      const error = new Error(body.message || '请求失败')
      error.code = body.code
      error.response = response
      ElMessage.error(error.message)
      return Promise.reject(error)
    }
    return body
  },
  (error) => {
    const status = error.response?.status
    const body = error.response?.data
    const message = body?.message || (status === 401
      ? '登录已过期，请重新登录'
      : status === 403
        ? '没有权限访问该资源'
        : error.message === 'Network Error'
          ? '无法连接后端服务，请确认后端已启动'
          : '请求失败，请稍后重试')
    const isLogin = String(error.config?.url || '').includes('/auth/login')
    if (status === 401 && !isLogin) {
      ElMessage.error(message)
      redirectToLogin()
    } else if (!error.config?.silent) {
      ElMessage.error(message)
    }
    return Promise.reject(error)
  },
)

export default http
