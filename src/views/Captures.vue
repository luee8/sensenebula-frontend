<template>
  <div class="page-shell">
    <div class="page-header">
      <div>
        <h1 class="page-title">人脸抓拍</h1>
        <p class="page-subtitle">查询边缘抓拍记录，查看比对结果、人员属性和关联告警。</p>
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
      <el-form :inline="true" :model="filters" @submit.prevent>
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
        <el-form-item label="比对结果">
          <el-select v-model="filters.result" clearable placeholder="全部结果" style="width: 135px">
            <el-option v-for="item in MATCH_RESULT_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键词">
          <el-input v-model="filters.keyword" clearable placeholder="姓名 / 通道 / 摄像头" style="width: 180px" />
        </el-form-item>
        <el-form-item label="相似度">
          <div class="similarity-filter">
            <el-input-number v-model="filters.minSimilarity" :min="0" :max="100" :controls="false" placeholder="最小" />
            <span class="range-sep">—</span>
            <el-input-number v-model="filters.maxSimilarity" :min="0" :max="100" :controls="false" placeholder="最大" />
          </div>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="panel-card table-card" v-loading="loading">
      <el-table :data="rows" stripe row-key="capture_id" @row-dblclick="openDetail">
        <el-table-column label="抓拍图" width="88">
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
        <el-table-column label="抓拍时间" min-width="158">
          <template #default="{ row }">{{ formatDateTime(row.capture_time) }}</template>
        </el-table-column>
        <el-table-column label="通道 / 摄像头" min-width="145">
          <template #default="{ row }">
            <div class="cell-main">{{ row.channel_name || '--' }}</div>
            <div class="cell-sub">{{ row.camera_name || '未登记摄像头' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="命中人员" min-width="140">
          <template #default="{ row }">
            <div class="cell-main">{{ row.person_name || '未匹配' }}</div>
            <div class="cell-sub">{{ row.library_name || '未关联人脸库' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="比对结果" width="120">
          <template #default="{ row }">
            <el-tag :type="tagType(MATCH_RESULT_OPTIONS, row.match_result)" effect="plain" size="small">
              {{ labelOf(MATCH_RESULT_OPTIONS, row.match_result) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="相似度" width="96" align="right">
          <template #default="{ row }">
            <span class="similarity-value">{{ row.similarity != null ? `${formatNumber(row.similarity, 1)}%` : '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="92" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">详情</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <div class="empty-block">
            <el-empty description="暂无抓拍数据，请确认边缘同步或调整查询条件" :image-size="90" />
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

    <CaptureDetailDrawer v-model="detailVisible" :capture-id="activeId" />
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { Download, Search } from '@element-plus/icons-vue'
import CaptureDetailDrawer from '@/components/CaptureDetailDrawer.vue'
import { deviceApi, faceApi } from '@/api'
import { captureImageUrl } from '@/utils/url'
import { exportCsv } from '@/utils/csv'
import { formatDateTime, formatNumber } from '@/utils/format'
import { labelOf, MATCH_RESULT_OPTIONS, tagType } from '@/utils/dict'

const channels = ref([])
const rows = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(20)
const loading = ref(false)
const detailVisible = ref(false)
const activeId = ref(null)

const filters = reactive({
  range: [],
  channelId: null,
  result: '',
  keyword: '',
  minSimilarity: null,
  maxSimilarity: null,
})

function queryParams() {
  const params = { page: page.value, size: size.value }
  if (filters.range?.length === 2) {
    params.start = filters.range[0]
    params.end = filters.range[1]
  }
  if (filters.channelId) params.channelId = filters.channelId
  if (filters.result) params.result = filters.result
  if (filters.keyword.trim()) params.keyword = filters.keyword.trim()
  if (filters.minSimilarity !== null && filters.minSimilarity !== undefined) params.minSimilarity = filters.minSimilarity
  if (filters.maxSimilarity !== null && filters.maxSimilarity !== undefined) params.maxSimilarity = filters.maxSimilarity
  return params
}

async function load() {
  loading.value = true
  try {
    const data = await faceApi.captures(queryParams())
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
  filters.result = ''
  filters.keyword = ''
  filters.minSimilarity = null
  filters.maxSimilarity = null
  search()
}

function handleSizeChange(newSize) {
  page.value = 1
  size.value = newSize
  load()
}

function openDetail(row) {
  activeId.value = row.capture_id
  detailVisible.value = true
}

function exportCurrent() {
  if (!rows.value.length) {
    return
  }
  exportCsv(`人脸抓拍_${new Date().getTime()}.csv`, [
    { label: '抓拍ID', value: 'capture_id' },
    { label: '抓拍时间', value: (row) => formatDateTime(row.capture_time) },
    { label: '通道', value: 'channel_name' },
    { label: '摄像头', value: 'camera_name' },
    { label: '命中人员', value: 'person_name' },
    { label: '人脸库', value: 'library_name' },
    { label: '比对结果', value: (row) => labelOf(MATCH_RESULT_OPTIONS, row.match_result) },
    { label: '相似度', value: 'similarity' },
    { label: '图片路径', value: 'image_url' },
  ], rows.value)
}

onMounted(async () => {
  try {
    channels.value = await deviceApi.channels()
  } catch (e) {
    // 筛选项加载失败不影响列表主流程。
  }
  load()
})
</script>

<style scoped>
.similarity-filter {
  display: flex;
  align-items: center;
  gap: 7px;
}

.similarity-filter :deep(.el-input-number) {
  width: 86px;
}

.range-sep {
  color: #a4b0c0;
}

.thumb,
.thumb-fallback {
  width: 54px;
  height: 54px;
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

.similarity-value {
  color: #2563eb;
  font-weight: 650;
}

@media (max-width: 760px) {
  .similarity-filter :deep(.el-input-number) {
    width: 78px;
  }
}
</style>
