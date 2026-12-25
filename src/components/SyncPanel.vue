<template>
  <section class="panel-card sync-panel" v-loading="loading">
    <div class="sync-head">
      <div>
        <h3 class="card-title">边缘同步中心</h3>
        <p class="sync-subtitle">边缘节点 sessionid 仅在后端保存；这里的操作会调用后端同步服务。</p>
      </div>
      <div class="sync-actions">
        <el-button size="small" :loading="busy === 'status'" @click="loadStatus">刷新状态</el-button>
        <el-button size="small" type="primary" :loading="busy === 'trigger'" @click="runSync">
          {{ hasRange ? '同步选中范围' : '手动同步' }}
        </el-button>
        <el-button size="small" :loading="busy === 'libraries'" @click="mirrorLibraries">镜像人像库</el-button>
        <el-button size="small" :loading="busy === 'persons'" @click="mirrorPersons">镜像人员</el-button>
      </div>
    </div>

    <div class="sync-tags">
      <el-tag :type="status?.syncEnabled ? 'success' : 'info'" effect="plain" round>
        定时同步：{{ status?.syncEnabled ? '开启' : '关闭' }}
      </el-tag>
      <el-tag :type="status?.edgeSessionActive ? 'success' : 'warning'" effect="plain" round>
        边缘会话：{{ status?.edgeSessionActive ? '有效' : '未建立' }}
      </el-tag>
      <el-tag :type="status?.captureSyncEnabled ? 'success' : 'info'" effect="plain" round>抓拍拉取</el-tag>
      <el-tag :type="status?.alarmSyncEnabled ? 'success' : 'info'" effect="plain" round>告警拉取</el-tag>
    </div>

    <div class="sync-grid">
      <div class="sync-item">
        <span>上次抓拍同步</span>
        <strong>{{ formatDateTime(status?.lastCaptureSyncAt) }}</strong>
      </div>
      <div class="sync-item">
        <span>上次告警同步</span>
        <strong>{{ formatDateTime(status?.lastAlarmSyncAt) }}</strong>
      </div>
      <div class="sync-item">
        <span>上次边缘统计</span>
        <strong>{{ formatDateTime(status?.lastStatsSyncAt) }}</strong>
      </div>
      <div class="sync-item">
        <span>sessionid 最近使用</span>
        <strong>{{ formatDateTime(status?.edgeSessionLastUsedAt) }}</strong>
      </div>
    </div>

    <div class="result-strip" :class="{ bad: status?.lastResult && !status.lastResult.success }">
      <template v-if="status?.lastResult">
        <el-tag :type="status.lastResult.success ? 'success' : 'danger'" effect="dark" round>
          {{ status.lastResult.success ? '最近同步成功' : '最近同步失败' }}
        </el-tag>
        <span>{{ status.lastResult.message || '--' }}</span>
        <span class="result-count">抓拍 {{ status.lastResult.captureCount || 0 }}</span>
        <span class="result-count">告警 {{ status.lastResult.alarmCount || 0 }}</span>
        <span class="result-count">失败 {{ status.lastResult.failedCount || 0 }}</span>
        <span class="result-time">{{ formatDateTime(status.lastResult.finishedAt) }}</span>
      </template>
      <span v-else class="muted">还没有同步记录。</span>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { syncApi } from '@/api'
import { formatDateTime } from '@/utils/format'

const props = defineProps({
  start: { type: String, default: '' },
  end: { type: String, default: '' },
})
const emit = defineEmits(['synced'])

const loading = ref(false)
const busy = ref('')
const status = ref(null)
const hasRange = computed(() => Boolean(props.start && props.end))

async function loadStatus() {
  busy.value = 'status'
  loading.value = !status.value
  try {
    status.value = await syncApi.status()
  } catch (e) {
    // 错误提示由拦截器统一处理。
  } finally {
    loading.value = false
    busy.value = ''
  }
}

function messageOf(result) {
  if (!result) return '操作完成'
  const parts = []
  if (result.captureCount !== undefined) parts.push(`抓拍 ${result.captureCount}`)
  if (result.alarmCount !== undefined) parts.push(`告警 ${result.alarmCount}`)
  if (result.mirrored !== undefined) parts.push(`镜像 ${result.mirrored}`)
  if (result.disabled !== undefined) parts.push(`停用 ${result.disabled}`)
  if (result.failedCount) parts.push(`失败 ${result.failedCount}`)
  return parts.length ? `操作完成：${parts.join('，')}` : '操作完成'
}

async function runSync() {
  busy.value = 'trigger'
  try {
    const params = {}
    if (hasRange.value) {
      params.start = `${props.start} 00:00:00`
      params.end = `${props.end} 23:59:59`
    }
    const result = await syncApi.trigger(params)
    ElMessage.success(messageOf(result))
    await loadStatus()
    emit('synced')
  } catch (e) {
    // 错误提示由请求拦截器统一处理。
  } finally {
    busy.value = ''
  }
}

async function mirrorLibraries() {
  busy.value = 'libraries'
  try {
    const result = await syncApi.librariesFromEdge()
    let message = messageOf(result)
    if (result?.disabledLibraryIds?.length) {
      message += `；已停用库ID：${result.disabledLibraryIds.join(', ')}`
    }
    ElMessage.success(message)
    await loadStatus()
    emit('synced')
  } catch (e) {
    // 错误提示由请求拦截器统一处理。
  } finally {
    busy.value = ''
  }
}

async function mirrorPersons() {
  busy.value = 'persons'
  try {
    const result = await syncApi.personsFromEdge()
    ElMessage.success(messageOf(result))
    await loadStatus()
    emit('synced')
  } catch (e) {
    // 错误提示由请求拦截器统一处理。
  } finally {
    busy.value = ''
  }
}

onMounted(loadStatus)
defineExpose({ loadStatus })
</script>

<style scoped>
.sync-panel {
  margin-top: 16px;
  padding: 15px 18px 16px;
}

.sync-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.sync-subtitle {
  margin: 6px 0 0 12px;
  color: #8a98aa;
  font-size: 11px;
}

.sync-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.sync-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 15px 0 12px;
}

.sync-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.sync-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px 12px;
  border-radius: 9px;
  background: #f7f9fc;
}

.sync-item span {
  color: #8b99aa;
  font-size: 10px;
}

.sync-item strong {
  color: #405069;
  font-size: 11px;
  font-weight: 600;
}

.result-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 12px;
  padding: 9px 12px;
  color: #526174;
  font-size: 11px;
  border-radius: 9px;
  background: #f2fbf6;
}

.result-strip.bad {
  background: #fff5f5;
}

.result-count {
  color: #7a8798;
}

.result-time {
  margin-left: auto;
  color: #8d99aa;
}

@media (max-width: 900px) {
  .sync-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .result-time {
    margin-left: 0;
  }
}
</style>
