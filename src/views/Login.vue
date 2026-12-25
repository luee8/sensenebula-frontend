<template>
  <div class="login-page">
    <div class="login-orb orb-one"></div>
    <div class="login-orb orb-two"></div>
    <div class="login-grid"></div>

    <section class="login-intro">
      <div class="intro-badge">
        <span class="pulse-dot"></span>
        SenseNebula-AIE · 校园安防
      </div>
      <h1>智慧校园<br /><span>人脸识别管理系统</span></h1>
      <p class="intro-desc">
        将边缘节点的人脸抓拍、名单比对、告警处置与统计分析汇聚到统一后台，
        让每一次识别都有记录，让每一条告警都有闭环。
      </p>
      <div class="intro-points">
        <div class="intro-point">
          <el-icon><Camera /></el-icon>
          <div>
            <strong>抓拍数据实时汇聚</strong>
            <span>3.13 / 3.16 / 3.27 边缘接口定时同步</span>
          </div>
        </div>
        <div class="intro-point">
          <el-icon><Bell /></el-icon>
          <div>
            <strong>告警处置全程留痕</strong>
            <span>待处理 → 处理中 → 已处理 / 已忽略</span>
          </div>
        </div>
        <div class="intro-point">
          <el-icon><DataAnalysis /></el-icon>
          <div>
            <strong>统计报表辅助决策</strong>
            <span>趋势、分布、排行与命中率一屏掌握</span>
          </div>
        </div>
      </div>
      <div class="intro-foot">SMART CAMPUS · FACE RECOGNITION PLATFORM</div>
    </section>

    <section class="login-card-wrap">
      <div class="login-card panel-card">
        <div class="card-eyebrow">WELCOME BACK</div>
        <h2>登录管理后台</h2>
        <p class="card-subtitle">请使用管理员分配的账号进入系统</p>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          size="large"
          @keyup.enter="submit"
        >
          <el-form-item label="用户名" prop="username">
            <el-input v-model="form.username" placeholder="请输入用户名" autocomplete="username" clearable>
              <template #prefix><el-icon><User /></el-icon></template>
            </el-input>
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              placeholder="请输入密码"
              show-password
              autocomplete="current-password"
            >
              <template #prefix><el-icon><Lock /></el-icon></template>
            </el-input>
          </el-form-item>
          <el-button class="login-button" type="primary" :loading="loading" @click="submit">
            <span v-if="!loading">进入系统</span>
            <span v-else>正在验证...</span>
          </el-button>
        </el-form>

        <div class="login-tip">
          <el-icon><InfoFilled /></el-icon>
          <span>账号由系统管理员维护，如忘记密码请联系管理员。</span>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Bell, Camera, DataAnalysis, InfoFilled, Lock, User } from '@element-plus/icons-vue'
import { authStore } from '@/stores/auth'

const router = useRouter()
const route = useRoute()
const formRef = ref()
const loading = ref(false)
const form = reactive({ username: '', password: '' })
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

async function submit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    await authStore.login({ username: form.username, password: form.password })
    ElMessage.success('登录成功')
    const requested = typeof route.query.redirect === 'string' ? route.query.redirect : ''
    // 仅允许站内路径，避免 redirect 参数被用于开放重定向。
    const redirect = requested.startsWith('/') && !requested.startsWith('//') ? requested : '/dashboard'
    router.replace(redirect)
  } catch (e) {
    // 错误信息由请求拦截器统一提示。
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(380px, 0.75fr);
  align-items: center;
  min-height: 100vh;
  overflow: hidden;
  padding: 60px clamp(28px, 8vw, 128px);
  color: #edf5ff;
  background:
    radial-gradient(circle at 12% 18%, rgba(47, 124, 255, 0.24), transparent 30%),
    radial-gradient(circle at 78% 78%, rgba(22, 163, 121, 0.16), transparent 28%),
    linear-gradient(135deg, #071a31 0%, #0b2440 48%, #0d3052 100%);
}

.login-grid {
  position: absolute;
  inset: 0;
  opacity: 0.16;
  background-image:
    linear-gradient(rgba(150, 190, 255, 0.2) 1px, transparent 1px),
    linear-gradient(90deg, rgba(150, 190, 255, 0.2) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: linear-gradient(90deg, #000, transparent 74%);
}

.login-orb {
  position: absolute;
  border: 1px solid rgba(128, 180, 255, 0.24);
  border-radius: 50%;
  pointer-events: none;
}

.orb-one {
  top: -190px;
  right: 18%;
  width: 520px;
  height: 520px;
  box-shadow: inset 0 0 80px rgba(37, 99, 235, 0.14);
}

.orb-two {
  right: -160px;
  bottom: -220px;
  width: 560px;
  height: 560px;
  border-color: rgba(43, 205, 163, 0.18);
}

.login-intro,
.login-card-wrap {
  position: relative;
  z-index: 1;
}

.login-intro {
  max-width: 680px;
}

.intro-badge {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 24px;
  padding: 7px 12px;
  color: #a9c9fb;
  font-size: 11px;
  letter-spacing: 0.9px;
  border: 1px solid rgba(111, 161, 246, 0.25);
  border-radius: 999px;
  background: rgba(22, 62, 111, 0.45);
}

.pulse-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #4ade80;
  box-shadow: 0 0 0 4px rgba(74, 222, 128, 0.15);
}

.login-intro h1 {
  margin: 0;
  font-size: clamp(38px, 5.2vw, 66px);
  font-weight: 800;
  line-height: 1.12;
  letter-spacing: -1.5px;
}

.login-intro h1 span {
  color: #87b6ff;
}

.intro-desc {
  max-width: 530px;
  margin: 26px 0 32px;
  color: #a9bed9;
  font-size: 14px;
  line-height: 1.9;
}

.intro-points {
  display: grid;
  gap: 17px;
}

.intro-point {
  display: flex;
  align-items: flex-start;
  gap: 13px;
}

.intro-point > .el-icon {
  display: grid;
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  place-items: center;
  color: #8fc0ff;
  font-size: 17px;
  border: 1px solid rgba(105, 161, 242, 0.26);
  border-radius: 10px;
  background: rgba(28, 80, 149, 0.34);
}

.intro-point div {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.intro-point strong {
  font-size: 13px;
  color: #e7f1ff;
}

.intro-point span {
  color: #8da5c3;
  font-size: 11px;
}

.intro-foot {
  margin-top: 52px;
  color: #5f7b9e;
  font-size: 10px;
  letter-spacing: 2.5px;
}

.login-card-wrap {
  display: flex;
  justify-content: flex-end;
}

.login-card {
  width: min(100%, 430px);
  padding: 38px 38px 30px;
  color: var(--sb-ink);
  border-color: rgba(182, 211, 255, 0.28);
  background: rgba(246, 250, 255, 0.97);
  box-shadow: 0 28px 80px rgba(0, 12, 30, 0.35);
}

.card-eyebrow {
  color: #7b8da6;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 2px;
}

.login-card h2 {
  margin: 9px 0 6px;
  font-size: 25px;
  letter-spacing: -0.3px;
}

.card-subtitle {
  margin: 0 0 26px;
  color: #7a8799;
  font-size: 12px;
}

.login-card :deep(.el-form-item__label) {
  margin-bottom: 6px;
  color: #4d5d71;
  font-size: 12px;
  font-weight: 600;
}

.login-card :deep(.el-input__wrapper) {
  min-height: 44px;
  border-radius: 10px;
  box-shadow: 0 0 0 1px #dce5f0 inset;
}

.login-card :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px var(--sb-brand) inset, 0 0 0 3px rgba(37, 99, 235, 0.08);
}

.login-button {
  width: 100%;
  height: 46px;
  margin-top: 6px;
  border: 0;
  border-radius: 10px;
  background: linear-gradient(110deg, #2563eb, #1d4ed8);
  box-shadow: 0 10px 22px rgba(37, 99, 235, 0.24);
}

.login-tip {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 22px;
  color: #8896a8;
  font-size: 11px;
}

@media (max-width: 960px) {
  .login-page {
    grid-template-columns: 1fr;
    padding: 48px 24px;
  }

  .login-intro {
    display: none;
  }

  .login-card-wrap {
    justify-content: center;
  }
}
</style>
