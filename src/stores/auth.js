import { reactive, computed } from 'vue'
import { authApi } from '@/api'
import {
  getStoredUser,
  getToken,
  setStoredUser,
  setToken,
  clearAuthStorage,
} from '@/utils/storage'

const state = reactive({
  token: getToken(),
  user: getStoredUser(),
})

function applyUser(user) {
  state.user = user || null
  setStoredUser(state.user)
}

function clear() {
  state.token = ''
  state.user = null
  clearAuthStorage()
}

async function login(form) {
  const data = await authApi.login(form)
  state.token = data.token
  setToken(data.token)
  applyUser(data.user)
  return data
}

async function fetchMe() {
  if (!state.token) return null
  const user = await authApi.me()
  applyUser(user)
  return user
}

async function logout() {
  try {
    if (state.token) await authApi.logout()
  } catch (e) {
    // 即使后端 token 已过期，前端也继续清理本地登录态。
  } finally {
    clear()
  }
}

async function changePassword(form) {
  await authApi.changePassword(form)
  clear()
}

function hasRole(roles) {
  if (!roles || roles.length === 0) return true
  const role = state.user?.roleCode
  if (!role) return false
  return Array.isArray(roles) ? roles.includes(role) : roles === role
}

const isLoggedIn = computed(() => Boolean(state.token))
const isAdmin = computed(() => state.user?.roleCode === 'ADMIN')
const roleLabel = computed(() => state.user?.roleName || state.user?.roleCode || '')

export const authStore = {
  state,
  login,
  fetchMe,
  logout,
  changePassword,
  hasRole,
  clear,
  isLoggedIn,
  isAdmin,
  roleLabel,
}
