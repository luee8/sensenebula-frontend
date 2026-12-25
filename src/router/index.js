import { createRouter, createWebHistory } from 'vue-router'
import { authStore } from '@/stores/auth'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '登录', public: true },
  },
  {
    path: '/',
    component: () => import('@/components/AppLayout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: { title: '首页态势' },
      },
      {
        path: 'statistics',
        name: 'Statistics',
        component: () => import('@/views/Statistics.vue'),
        meta: { title: '统计分析', roles: ['ADMIN', 'GUARD', 'VIEWER'] },
      },
      {
        path: 'face/captures',
        name: 'Captures',
        component: () => import('@/views/Captures.vue'),
        meta: { title: '人脸抓拍', roles: ['ADMIN', 'GUARD'] },
      },
      {
        path: 'face/alarms',
        name: 'FaceAlarms',
        component: () => import('@/views/Alarms.vue'),
        meta: { title: '人脸告警', roles: ['ADMIN', 'GUARD'] },
      },
      {
        path: 'alarms',
        name: 'Alarms',
        component: () => import('@/views/Alarms.vue'),
        meta: { title: '告警中心', roles: ['ADMIN', 'GUARD'] },
      },
      {
        path: 'face/libraries',
        name: 'Libraries',
        component: () => import('@/views/Libraries.vue'),
        meta: { title: '人像库 / 人员', roles: ['ADMIN'] },
      },
      {
        path: 'devices',
        name: 'Devices',
        component: () => import('@/views/Devices.vue'),
        meta: { title: '设备管理', roles: ['ADMIN'] },
      },
      {
        path: 'system/users',
        name: 'SystemUsers',
        component: () => import('@/views/Users.vue'),
        meta: { title: '用户管理', roles: ['ADMIN'] },
      },
      {
        path: 'system/logs',
        name: 'SystemLogs',
        component: () => import('@/views/Logs.vue'),
        meta: { title: '操作日志', roles: ['ADMIN'] },
      },
      {
        path: 'forbidden',
        name: 'Forbidden',
        component: () => import('@/views/Forbidden.vue'),
        meta: { title: '无权限' },
      },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach(async (to) => {
  document.title = `${to.meta.title || '智慧校园'} - 智慧校园人脸识别管理系统`
  const token = authStore.state.token
  if (to.meta.public) {
    if (token && to.path === '/login') return '/dashboard'
    return true
  }
  if (!token) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  if (!authStore.state.user) {
    try {
      await authStore.fetchMe()
    } catch (e) {
      authStore.clear()
      return { path: '/login', query: { redirect: to.fullPath } }
    }
  }
  if (to.meta.roles && !authStore.hasRole(to.meta.roles)) {
    return '/forbidden'
  }
  return true
})

export default router
