<template>
  <div class="page-shell forbidden-page">
    <div class="panel-card forbidden-card">
      <div class="forbidden-code">403</div>
      <h1>当前账号无权访问该页面</h1>
      <p>该功能需要更高的角色权限。当前登录角色：{{ authStore.roleLabel.value || '未知' }}</p>
      <el-button type="primary" @click="router.replace('/dashboard')">返回首页</el-button>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { authStore } from '@/stores/auth'

const router = useRouter()
</script>

<style scoped>
.forbidden-page {
  display: grid;
  place-items: center;
}

.forbidden-card {
  max-width: 520px;
  padding: 46px 38px;
  text-align: center;
}

.forbidden-code {
  color: #dbe7ff;
  font-size: 86px;
  font-weight: 800;
  line-height: 1;
  letter-spacing: -4px;
}

.forbidden-card h1 {
  margin: 16px 0 8px;
  font-size: 20px;
}

.forbidden-card p {
  margin: 0 0 24px;
  color: #8390a3;
  font-size: 12px;
}
</style>
