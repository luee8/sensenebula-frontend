<template>
  <div class="page-shell">
    <div class="page-header">
      <div>
        <h1 class="page-title">统计分析</h1>
        <p class="page-subtitle">按日期范围与通道维度查看抓拍、告警、命中率和处置效率。</p>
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
        <el-button type="primary" plain :loading="refreshing" @click="refresh">
          <el-icon><Refresh /></el-icon>刷新
        </el-button>
        <el-button @click="exportData">
          <el-icon><Download /></el-icon>导出概览
        </el-button>
      </div>
    </div>

    <el-alert
      class="stats-tip"
      type="info"
      :closable="false"
      show-icon
      title="统计说明"
      description="本页数据来自本地 MySQL 中已同步的抓拍、人脸明细与告警数据；统计按抓拍时间和告警时间聚合，不按入库时间聚合。"
    />

    <StatsPanel ref="statsRef" :start="start" :end="end" :channel-id="channelId" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { Download, Refresh } from '@element-plus/icons-vue'
import StatsPanel from '@/components/StatsPanel.vue'
import { deviceApi } from '@/api'
import { rangeDays } from '@/utils/format'

const statsRef = ref()
const channels = ref([])
const channelId = ref(null)
const range = ref(rangeDays(7))
const refreshing = ref(false)

const start = computed(() => range.value?.[0] || '')
const end = computed(() => range.value?.[1] || '')

const shortcuts = [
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
  {
    text: '近 90 天',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setDate(start.getDate() - 89)
      return [start, end]
    },
  },
]

async function refresh() {
  refreshing.value = true
  try {
    await statsRef.value?.reload?.()
  } finally {
    refreshing.value = false
  }
}

function exportData() {
  statsRef.value?.exportOverview?.()
}

onMounted(async () => {
  try {
    channels.value = await deviceApi.channels()
  } catch (e) {
    // 筛选项加载失败不影响统计主体。
  }
})
</script>

<style scoped>
.stats-tip {
  margin-bottom: 16px;
}
</style>
