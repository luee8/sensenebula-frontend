<template>
  <div class="page-shell">
    <div class="page-header">
      <div>
        <h1 class="page-title">操作日志</h1>
        <p class="page-subtitle">查询登录、同步、告警处置、人像库和人员维护等操作审计记录。</p>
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
        <el-form-item label="用户">
          <el-select v-model="filters.userId" clearable placeholder="全部用户" style="width: 150px">
            <el-option v-for="item in users" :key="item.userId" :label="item.realName || item.username" :value="item.userId" />
          </el-select>
        </el-form-item>
        <el-form-item label="模块">
          <el-input v-model="filters.module" clearable placeholder="例如：告警中心" style="width: 150px" />
        </el-form-item>
        <el-form-item label="关键词">
          <el-input v-model="filters.keyword" clearable placeholder="操作 / 详情" style="width: 180px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="reset">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="panel-card table-card" v-loading="loading">
      <el-table :data="rows" stripe row-key="log_id">
        <el-table-column label="时间" min-width="160">
          <template #default="{ row }">{{ formatDateTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column label="操作人" min-width="110">
          <template #default="{ row }">{{ row.user_name || '系统/匿名' }}</template>
        </el-table-column>
        <el-table-column label="模块" width="110">
          <template #default="{ row }">
            <el-tag type="info" effect="plain" size="small">{{ row.module || '--' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" min-width="135">
          <template #default="{ row }">{{ row.operation || '--' }}</template>
        </el-table-column>
        <el-table-column label="详情" min-width="260" show-overflow-tooltip>
          <template #default="{ row }">{{ row.detail || '--' }}</template>
        </el-table-column>
        <el-table-column label="请求" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="mono">{{ row.method || '--' }} {{ row.path || '' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="IP" width="130">
          <template #default="{ row }">{{ row.ip || '--' }}</template>
        </el-table-column>
        <el-table-column label="结果" width="88" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'" effect="plain" size="small">
              {{ row.status === 1 ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <template #empty><div class="empty-block"><el-empty description="暂无日志" :image-size="86" /></div></template>
      </el-table>
      <div class="pagination-row">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="size"
          :total="total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          background
          @size-change="handleSizeChange"
          @current-change="load"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { Download, Search } from '@element-plus/icons-vue'
import { systemApi } from '@/api'
import { exportCsv } from '@/utils/csv'
import { formatDateTime } from '@/utils/format'

const rows = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(20)
const loading = ref(false)
const users = ref([])
const filters = reactive({ range: [], userId: null, module: '', keyword: '' })

function queryParams() {
  const params = { page: page.value, size: size.value }
  if (filters.range?.length === 2) {
    params.start = filters.range[0]
    params.end = filters.range[1]
  }
  if (filters.userId) params.userId = filters.userId
  if (filters.module.trim()) params.module = filters.module.trim()
  if (filters.keyword.trim()) params.keyword = filters.keyword.trim()
  return params
}

async function load() {
  loading.value = true
  try {
    const data = await systemApi.logs(queryParams())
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

function reset() {
  filters.range = []
  filters.userId = null
  filters.module = ''
  filters.keyword = ''
  search()
}

function handleSizeChange(newSize) {
  page.value = 1
  size.value = newSize
  load()
}

function exportCurrent() {
  if (!rows.value.length) return
  exportCsv(`系统操作日志_${new Date().getTime()}.csv`, [
    { label: '时间', value: (row) => formatDateTime(row.created_at) },
    { label: '操作人', value: 'user_name' },
    { label: '模块', value: 'module' },
    { label: '操作', value: 'operation' },
    { label: '详情', value: 'detail' },
    { label: '请求', value: (row) => `${row.method || ''} ${row.path || ''}` },
    { label: 'IP', value: 'ip' },
    { label: '结果', value: (row) => (row.status === 1 ? '成功' : '失败') },
  ], rows.value)
}

onMounted(async () => {
  try {
    users.value = await systemApi.users()
  } catch (e) {
    // 用户筛选项失败不影响日志查询。
  }
  load()
})
</script>
