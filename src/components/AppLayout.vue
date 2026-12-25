<template>
  <el-container class="app-shell">
    <el-aside :width="isCollapse ? '68px' : '232px'" class="app-sidebar">
      <div class="brand" :class="{ 'brand-collapsed': isCollapse }">
        <div class="brand-mark">
          <el-icon :size="22"><Lock /></el-icon>
        </div>
        <div v-show="!isCollapse" class="brand-text">
          <strong>智慧校园</strong>
          <span>人脸识别管理系统</span>
        </div>
      </div>

      <el-menu
        :default-active="activeMenu"
        class="side-menu"
        :collapse="isCollapse"
        :collapse-transition="false"
        :router="true"
        background-color="transparent"
        text-color="#c6d4e8"
        active-text-color="#ffffff"
      >
        <el-menu-item v-for="item in menus" :key="item.path" :index="item.path">
          <el-icon><component :is="item.icon" /></el-icon>
          <template #title>{{ item.title }}</template>
        </el-menu-item>
      </el-menu>

      <div class="sidebar-foot" v-show="!isCollapse">
        <span class="status-dot"></span>
        <span>SenseNebula-AIE 接入</span>
      </div>
    </el-aside>

    <el-container class="app-main-wrap">
      <el-header class="app-header" height="64px">
        <div class="header-left">
          <el-button circle text class="collapse-btn" @click="isCollapse = !isCollapse">
            <el-icon :size="19"><Fold v-if="!isCollapse" /><Expand v-else /></el-icon>
          </el-button>
          <div>
            <div class="header-kicker">CAMPUS FACE RECOGNITION</div>
            <h1 class="header-title">{{ route.meta.title || '首页' }}</h1>
          </div>
        </div>

        <div class="header-right">
          <el-tag class="role-tag" effect="plain" round>{{ authStore.roleLabel.value }}</el-tag>
          <el-dropdown trigger="click" @command="handleCommand">
            <button class="user-trigger" type="button">
              <span class="avatar">{{ avatarText }}</span>
              <span class="user-meta">
                <strong>{{ authStore.state.user?.realName || authStore.state.user?.username }}</strong>
                <small>{{ authStore.state.user?.username }}</small>
              </span>
              <el-icon><ArrowDown /></el-icon>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="password">
                  <el-icon><Key /></el-icon>修改密码
                </el-dropdown-item>
                <el-dropdown-item divided command="logout">
                  <el-icon><SwitchButton /></el-icon>退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="app-content">
        <router-view v-slot="{ Component }">
          <transition name="page-fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>

    <el-dialog v-model="passwordVisible" title="修改登录密码" width="440px" append-to-body>
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="修改成功后会立即使当前 JWT 失效，需要重新登录。"
        class="password-tip"
      />
      <el-form ref="passwordFormRef" :model="passwordForm" :rules="passwordRules" label-width="86px">
        <el-form-item label="原密码" prop="oldPassword">
          <el-input v-model="passwordForm.oldPassword" type="password" show-password autocomplete="current-password" />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="passwordForm.newPassword" type="password" show-password autocomplete="new-password" />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input v-model="passwordForm.confirmPassword" type="password" show-password autocomplete="new-password" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="passwordVisible = false">取消</el-button>
        <el-button type="primary" :loading="passwordSaving" @click="submitPassword">确认修改</el-button>
      </template>
    </el-dialog>
  </el-container>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ArrowDown, Bell, Collection, DataAnalysis, Document, Expand, Fold, Key, Monitor, Odometer,
  SwitchButton, UserFilled, Lock,
} from '@element-plus/icons-vue'
import { authStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const isCollapse = ref(window.innerWidth < 1100)

const allMenus = [
  { path: '/dashboard', title: '首页态势', icon: Odometer, roles: ['ADMIN', 'GUARD', 'VIEWER'] },
  { path: '/face/captures', title: '人脸抓拍', icon: Collection, roles: ['ADMIN', 'GUARD'] },
  { path: '/alarms', title: '告警中心', icon: Bell, roles: ['ADMIN', 'GUARD'] },
  { path: '/statistics', title: '统计分析', icon: DataAnalysis, roles: ['ADMIN', 'GUARD', 'VIEWER'] },
  { path: '/face/libraries', title: '人像库 / 人员', icon: UserFilled, roles: ['ADMIN'] },
  { path: '/devices', title: '设备管理', icon: Monitor, roles: ['ADMIN'] },
  { path: '/system/users', title: '用户管理', icon: UserFilled, roles: ['ADMIN'] },
  { path: '/system/logs', title: '操作日志', icon: Document, roles: ['ADMIN'] },
]

const menus = computed(() => allMenus.filter((item) => authStore.hasRole(item.roles)))
const activeMenu = computed(() => (route.path === '/face/alarms' ? '/alarms' : route.path))

const avatarText = computed(() => {
  const name = authStore.state.user?.realName || authStore.state.user?.username || 'U'
  return String(name).slice(0, 1)
})

const passwordVisible = ref(false)
const passwordSaving = ref(false)
const passwordFormRef = ref()
const passwordForm = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' })
const passwordRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '新密码至少 6 位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (value !== passwordForm.newPassword) callback(new Error('两次输入的密码不一致'))
        else callback()
      },
      trigger: 'blur',
    },
  ],
}

async function handleCommand(command) {
  if (command === 'password') {
    passwordForm.oldPassword = ''
    passwordForm.newPassword = ''
    passwordForm.confirmPassword = ''
    passwordVisible.value = true
    return
  }
  if (command === 'logout') {
    try {
      await ElMessageBox.confirm('确认退出当前账号？', '退出登录', { type: 'warning' })
    } catch (e) {
      return
    }
    await authStore.logout()
    ElMessage.success('已退出登录')
    router.replace('/login')
  }
}

async function submitPassword() {
  if (!passwordFormRef.value) return
  const valid = await passwordFormRef.value.validate().catch(() => false)
  if (!valid) return
  passwordSaving.value = true
  try {
    await authStore.changePassword({
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword,
    })
    passwordVisible.value = false
    ElMessage.success('密码修改成功，请重新登录')
    router.replace('/login')
  } finally {
    passwordSaving.value = false
  }
}
</script>

<style scoped>
.app-shell {
  height: 100vh;
  min-height: 700px;
}

.app-sidebar {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: linear-gradient(180deg, #0f2a4a 0%, #102f55 55%, #0b203b 100%);
  transition: width 0.2s ease;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 78px;
  padding: 0 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.brand-collapsed {
  justify-content: center;
  padding: 0;
}

.brand-mark {
  display: grid;
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  place-items: center;
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 11px;
  background: linear-gradient(140deg, #4f8df7, #1d4ed8);
  box-shadow: 0 8px 20px rgba(37, 99, 235, 0.35);
}

.brand-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: #fff;
  white-space: nowrap;
}

.brand-text strong {
  font-size: 15px;
  letter-spacing: 1px;
}

.brand-text span {
  color: #9fb6d3;
  font-size: 11px;
}

.side-menu {
  flex: 1;
  border-right: none;
  padding: 12px 8px;
  overflow-y: auto;
}

.side-menu :deep(.el-menu-item) {
  height: 44px;
  margin: 4px 0;
  border-radius: 9px;
  font-size: 13px;
}

.side-menu :deep(.el-menu-item:hover) {
  background: rgba(255, 255, 255, 0.08);
}

.side-menu :deep(.el-menu-item.is-active) {
  background: linear-gradient(90deg, rgba(79, 141, 247, 0.36), rgba(79, 141, 247, 0.08));
  box-shadow: inset 3px 0 0 #6ea4ff;
}

.sidebar-foot {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 14px 18px;
  color: #8fa9c8;
  font-size: 11px;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #35d39a;
  box-shadow: 0 0 0 4px rgba(53, 211, 154, 0.12);
}

.app-main-wrap {
  min-width: 0;
}

.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  border-bottom: 1px solid var(--sb-border);
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(10px);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.collapse-btn {
  color: #56657a;
}

.header-kicker {
  color: #98a4b5;
  font-size: 9px;
  letter-spacing: 1.8px;
}

.header-title {
  margin: 2px 0 0;
  font-size: 18px;
  font-weight: 700;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 18px;
}

.role-tag {
  border-color: #cbd9ef;
  color: #375d9b;
  background: #f3f7ff;
}

.user-trigger {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 5px 7px;
  color: var(--sb-ink);
  border: 0;
  border-radius: 10px;
  background: transparent;
  cursor: pointer;
}

.user-trigger:hover {
  background: #f3f6fb;
}

.avatar {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  border-radius: 50%;
  background: linear-gradient(140deg, #22c55e, #0f766e);
}

.user-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  min-width: 72px;
}

.user-meta strong {
  font-size: 12px;
}

.user-meta small {
  color: var(--sb-muted);
  font-size: 10px;
}

.app-content {
  overflow: auto;
  padding: 0;
}

.password-tip {
  margin-bottom: 18px;
}

.page-fade-enter-active,
.page-fade-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.page-fade-enter-from,
.page-fade-leave-to {
  opacity: 0;
  transform: translateY(5px);
}

@media (max-width: 760px) {
  .app-header {
    padding: 0 12px;
  }

  .header-kicker,
  .role-tag,
  .user-meta {
    display: none;
  }

  .header-title {
    font-size: 16px;
  }
}
</style>
