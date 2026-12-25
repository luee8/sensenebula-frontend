<template>
  <div class="page-shell">
    <div class="page-header">
      <div>
        <h1 class="page-title">首页态势</h1>
        <p class="page-subtitle">实时查看校园人脸抓拍、告警处置与边缘同步状态。</p>
      </div>
      <div class="page-actions">
        <el-date-picker
          v-model="range"
          type="daterange"
          unlink-panels
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          value-format="YYYY-MM-DD"
          :shortcuts="shortcuts"
          :clearable="false"
          style="width: 270px"
        />
        <el-select v-model="channelId" clearable placeholder="全部通道" style="width: 150px">
          <el-option v-for="item in channels" :key="item.channelId" :label="item.channelName" :value="item.channelId" />
        </el-select>
        <el-button :loading="refreshing" @click="refresh">
          <el-icon><Refresh /></el-icon>刷新
        </el-button>
      </div>
    </div>

    <StatsPanel ref="statsRef" :start="start" :end="end" :channel-id="channelId" />

    <SyncPanel
      v-if="authStore.isAdmin.value"
      ref="syncRef"
      :start="start"
      :end="end"
      @synced="handleSynced"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { Refresh } from '@element-plus/icons-vue'
import StatsPanel from '@/components/StatsPanel.vue'
import SyncPanel from '@/components/SyncPanel.vue'
import { deviceApi } from '@/api'
import { authStore } from '@/stores/auth'
import { todayString } from '@/utils/format'

const statsRef = ref()
const syncRef = ref()
const channels = ref([])
const channelId = ref(null)
const range = ref([todayString(), todayString()])
const refreshing = ref(false)

const start = computed(() => range.value?.[0] || '')
const end = computed(() => range.value?.[1] || '')

const shortcuts = [
  {
    text: '今天',
    value: () => {
      const now = new Date()
      return [now, now]
    },
  },
  {
    text: '近 7 天',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setDate(start.getDate() - 6)
      return [start, end]
    },
  },
  {
    text: '近 30 天',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setDate(start.getDate() - 29)
      return [start, end]
    },
  },
]

async function refresh() {
  refreshing.value = true
  try {
    await Promise.all([
      statsRef.value?.reload?.(),
      authStore.isAdmin.value ? syncRef.value?.loadStatus?.() : Promise.resolve(),
    ])
  } finally {
    refreshing.value = false
  }
}

function handleSynced() {
  statsRef.value?.reload?.()
}

onMounted(async () => {
  try {
    channels.value = await deviceApi.channels()
  } catch (e) {
    // 错误提示由拦截器处理，筛选项加载失败不影响统计主内容。
  }
})
</script>
