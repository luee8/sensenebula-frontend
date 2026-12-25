<template>
  <div class="page-shell">
    <div class="page-header">
      <div>
        <h1 class="page-title">告警中心</h1>
        <p class="page-subtitle">统一查看人脸告警，按值班流程完成处置、忽略或重新打开。</p>
      </div>
      <div class="page-actions">
        <el-button @click="exportCurrent">
          <el-icon><Download /></el-icon>导出当前页
        </el-button>
        <el-button type="primary" :loading="loading" @click="load">
          <el-icon><Search /></el-icon>查询
        </el-button>
      </div>
    </div>

    <div class="panel-card filter-card">
      <el-form :inline="true" @submit.prevent>
        <el-form-item label="日期范围">
          <el-date-picker
            v-model="filters.range"
            type="daterange"
            unlink-panels
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            clearable
            style="width: 255px"
          />
        </el-form-item>
        <el-form-item label="通道">
          <el-select v-model="filters.channelId" clearable placeholder="全部通道" style="width: 150px">
            <el-option v-for="item in channels" :key="item.channelId" :label="item.channelName" :value="item.channelId" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filters.status" clearable placeholder="全部状态" style="width: 130px">
            <el-option v-for="item in ALARM_STATUS_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="filters.type" clearable placeholder="全部类型" style="width: 135px">
            <el-option v-for="item in ALARM_TYPE_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键词">
          <el-input v-model="filters.keyword" clearable placeholder="姓名 / 通道 / 处置人" style="width: 180px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="panel-card table-card" v-loading="loading">
      <el-table :data="rows" stripe row-key="alarm_id">
        <el-table-column label="抓拍图" width="84">
          <template #default="{ row }">
            <el-image
              v-if="row.image_url"
              :src="captureImageUrl(row.capture_id)"
              :preview-src-list="[captureImageUrl(row.capture_id)]"
              fit="cover"
              class="thumb"
            >
              <template #error><div class="thumb-fallback">无图</div></template>
            </el-image>
            <div v-else class="thumb-fallback">无图</div>
          </template>
        </el-table-column>
        <el-table-column label="告警" min-width="160">
          <template #default="{ row }">
            <div class="cell-main">{{ labelOf(ALARM_TYPE_OPTIONS, row.alarm_type) }}</div>
            <div class="cell-sub">ID {{ row.alarm_id }} · 等级 {{ row.alarm_level }}</div>
          </template>
        </el-table-column>
        <el-table-column label="告警时间" min-width="158">
          <template #default="{ row }">{{ formatDateTime(row.alarm_time) }}</template>
        </el-table-column>
        <el-table-column label="命中人员" min-width="120">
          <template #default="{ row }">
            <div class="cell-main">{{ row.person_name || '未匹配' }}</div>
            <div class="cell-sub">{{ row.channel_name || '--' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="108">
          <template #default="{ row }">
            <el-tag :type="tagType(ALARM_STATUS_OPTIONS, row.alarm_status)" effect="plain" size="small">
              {{ labelOf(ALARM_STATUS_OPTIONS, row.alarm_status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="处置人" min-width="100">
          <template #default="{ row }">{{ row.handler_name || '--' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="126" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">详情</el-button>
            <el-button link type="warning" @click="openStatus(row)">处置</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <div class="empty-block">
            <el-empty description="暂无告警数据" :image-size="90" />
          </div>
        </template>
      </el-table>

      <div class="pagination-row">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="size"
          :total="total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @size-change="handleSizeChange"
          @current-change="load"
        />
      </div>
    </div>

    <AlarmDetailDrawer ref="detailRef" v-model="detailVisible" :alarm-id="activeId" />

    <el-dialog v-model="statusVisible" title="处置告警" width="460px" append-to-body>
      <div v-if="statusForm.alarmId" class="status-dialog-head">
        <el-tag :type="tagType(ALARM_STATUS_OPTIONS, statusForm.current)" effect="plain" round>
          当前：{{ labelOf(ALARM_STATUS_OPTIONS, statusForm.current) }}
        </el-tag>
        <span class="muted">告警 #{{ statusForm.alarmId }}</span>
      </div>
      <el-form ref="statusFormRef" :model="statusForm" label-width="76px">
        <el-form-item label="目标状态" prop="target" :rules="[{ required: true, message: '请选择目标状态', trigger: 'change' }]">
          <el-radio-group v-model="statusForm.target" class="status-radio" :disabled="!statusTargets.length">
            <el-radio v-for="item in statusTargets" :key="item.value" :value="item.value" border>
              {{ item.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="处置备注">
          <el-input
            v-model="statusForm.remark"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
            placeholder="填写核实情况或处置说明"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="statusVisible = false">取消</el-button>
        <el-button type="primary" :loading="statusSaving" @click="submitStatus">确认处置</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Download, Search } from '@element-plus/icons-vue'
import AlarmDetailDrawer from '@/components/AlarmDetailDrawer.vue'
import { deviceApi, faceApi } from '@/api'
import { captureImageUrl } from '@/utils/url'
import { exportCsv } from '@/utils/csv'
import { formatDateTime } from '@/utils/format'
import {
  ALARM_STATUS_OPTIONS, ALARM_TYPE_OPTIONS, labelOf, tagType,
} from '@/utils/dict'

const channels = ref([])
const rows = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(20)
const loading = ref(false)
const detailVisible = ref(false)
const activeId = ref(null)
const detailRef = ref()

const filters = reactive({
  range: [],
  channelId: null,
  status: '',
  type: '',
  keyword: '',
})

const statusVisible = ref(false)
const statusSaving = ref(false)
const statusFormRef = ref()
const statusForm = reactive({ alarmId: null, current: '', target: '', remark: '' })

function queryParams() {
  const params = { page: page.value, size: size.value }
  if (filters.range?.length === 2) {
    params.start = filters.range[0]
    params.end = filters.range[1]
  }
  if (filters.channelId) params.channelId = filters.channelId
  if (filters.status) params.status = filters.status
  if (filters.type) params.type = filters.type
  if (filters.keyword.trim()) params.keyword = filters.keyword.trim()
  return params
}

async function load() {
  loading.value = true
  try {
    const data = await faceApi.alarms(queryParams())
    rows.value = data?.list || []
    total.value = data?.total || 0
  } catch (e) {
    rows.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

function search() {
  page.value = 1
  load()
}

function resetFilters() {
  filters.range = []
  filters.channelId = null
  filters.status = ''
  filters.type = ''
  filters.keyword = ''
  search()
}

function handleSizeChange(newSize) {
  page.value = 1
  size.value = newSize
  load()
}

function openDetail(row) {
  activeId.value = row.alarm_id
  detailVisible.value = true
}

const statusTargets = computed(() => {
  const current = statusForm.current
  if (current === 'PENDING') return ALARM_STATUS_OPTIONS.filter((item) => ['PROCESSING', 'IGNORED'].includes(item.value))
  if (current === 'PROCESSING') return ALARM_STATUS_OPTIONS.filter((item) => ['HANDLED', 'IGNORED'].includes(item.value))
  if (current === 'HANDLED' || current === 'IGNORED') return ALARM_STATUS_OPTIONS.filter((item) => item.value === 'PENDING')
  return []
})

function openStatus(row) {
  statusForm.alarmId = row.alarm_id
  statusForm.current = row.alarm_status
  statusForm.target = ''
  statusForm.remark = ''
  statusVisible.value = true
}

async function submitStatus() {
  if (!statusFormRef.value) return
  const valid = await statusFormRef.value.validate().catch(() => false)
  if (!valid) return
  statusSaving.value = true
  try {
    await faceApi.updateAlarmStatus(statusForm.alarmId, {
      status: statusForm.target,
      remark: statusForm.remark,
    })
    ElMessage.success('告警状态已更新')
    statusVisible.value = false
    await load()
    if (detailVisible.value && activeId.value === statusForm.alarmId) {
      detailRef.value?.reload()
    }
  } catch (e) {
    // 错误提示由接口拦截器统一处理。
  } finally {
    statusSaving.value = false
  }
}

function exportCurrent() {
  if (!rows.value.length) return
  exportCsv(`人脸告警_${new Date().getTime()}.csv`, [
    { label: '告警ID', value: 'alarm_id' },
    { label: '告警类型', value: (row) => labelOf(ALARM_TYPE_OPTIONS, row.alarm_type) },
    { label: '告警等级', value: 'alarm_level' },
    { label: '告警时间', value: (row) => formatDateTime(row.alarm_time) },
    { label: '抓拍时间', value: (row) => formatDateTime(row.capture_time) },
    { label: '状态', value: (row) => labelOf(ALARM_STATUS_OPTIONS, row.alarm_status) },
    { label: '命中人员', value: 'person_name' },
    { label: '通道', value: 'channel_name' },
    { label: '处置人', value: 'handler_name' },
    { label: '处置备注', value: 'handle_remark' },
  ], rows.value)
}

onMounted(async () => {
  try {
    channels.value = await deviceApi.channels()
  } catch (e) {
    // 筛选项加载失败不影响告警列表。
  }
  load()
})
</script>

<style scoped>
.thumb,
.thumb-fallback {
  width: 52px;
  height: 52px;
  border-radius: 8px;
  background: #f1f5fa;
}

.thumb {
  cursor: zoom-in;
}

.thumb-fallback {
  display: grid;
  place-items: center;
  color: #a3afbf;
  font-size: 10px;
}

.cell-main {
  color: #26364d;
  font-size: 12px;
}

.cell-sub {
  margin-top: 3px;
  color: #94a1b2;
  font-size: 10px;
}

.status-dialog-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  padding: 10px 12px;
  border-radius: 9px;
  background: #f7f9fc;
}

.status-radio {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.status-radio :deep(.el-radio) {
  margin-right: 0;
}
</style>
