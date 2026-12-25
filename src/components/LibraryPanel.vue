<template>
  <div class="library-panel">
    <div class="panel-head">
      <div>
        <h2 class="section-title">人像库</h2>
        <p class="section-desc">本地库是主数据，边缘节点接口用于识别业务；同步状态和外部 ID 都会保留。</p>
      </div>
      <div class="panel-actions">
        <el-button :loading="mirroring" @click="mirrorFromEdge">
          <el-icon><Refresh /></el-icon>从边缘镜像
        </el-button>
        <el-button type="primary" @click="openCreate">
          <el-icon><Plus /></el-icon>新增人像库
        </el-button>
      </div>
    </div>

    <div class="panel-card filter-card">
      <el-form :inline="true" @submit.prevent>
        <el-form-item label="库名">
          <el-input v-model="filters.keyword" clearable placeholder="搜索人像库名称" style="width: 190px" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="filters.type" clearable placeholder="全部类型" style="width: 140px">
            <el-option v-for="item in LIBRARY_TYPE_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filters.status" clearable placeholder="全部状态" style="width: 130px">
            <el-option label="启用" :value="1" />
            <el-option label="停用" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="reset">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="panel-card table-card" v-loading="loading">
      <el-table :data="rows" stripe row-key="libraryId">
        <el-table-column label="人像库" min-width="175">
          <template #default="{ row }">
            <div class="name-cell">{{ row.libraryName }}</div>
            <div class="id-cell">ID {{ row.libraryId }} · 外部 ID {{ row.externalId || '--' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="类型" width="108">
          <template #default="{ row }">
            <el-tag :type="tagType(LIBRARY_TYPE_OPTIONS, row.libraryType)" effect="plain" size="small">
              {{ labelOf(LIBRARY_TYPE_OPTIONS, row.libraryType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="说明" min-width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ row.description || '--' }}</template>
        </el-table-column>
        <el-table-column label="启用" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="plain" size="small">
              {{ row.status === 1 ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="同步状态" width="118">
          <template #default="{ row }">
            <el-tag :type="tagType(SYNC_STATUS_OPTIONS, row.syncStatus)" effect="plain" size="small">
              {{ labelOf(SYNC_STATUS_OPTIONS, row.syncStatus) }}
            </el-tag>
            <div class="sync-message" :title="row.syncMessage">{{ row.syncMessage || '--' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="最近同步" min-width="155">
          <template #default="{ row }">{{ formatDateTime(row.lastSyncAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="primary" @click="syncToEdge(row)">同步</el-button>
            <el-button link type="danger" @click="disable(row)">停用</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <div class="empty-block"><el-empty description="还没有人像库" :image-size="86" /></div>
        </template>
      </el-table>
      <div class="pagination-row">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="size"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          background
          @size-change="handleSizeChange"
          @current-change="load"
        />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增人像库' : '编辑人像库'" width="560px" append-to-body>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="92px">
        <el-form-item label="库名称" prop="libraryName">
          <el-input v-model="form.libraryName" maxlength="100" placeholder="例如：校园白名单" />
        </el-form-item>
        <el-form-item label="库类型" prop="libraryType">
          <el-radio-group v-model="form.libraryType">
            <el-radio v-for="item in LIBRARY_TYPE_OPTIONS" :key="item.value" :value="item.value" border>
              {{ item.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="form.description" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="可选" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" active-text="启用" inactive-text="停用" />
        </el-form-item>
        <el-form-item label="边缘同步">
          <el-switch v-model="form.syncEdge" active-text="保存后尝试同步" />
          <span class="form-hint">陌生人库由边缘端开启，不会调用标准库创建接口。</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import { libraryApi } from '@/api'
import { formatDateTime } from '@/utils/format'
import {
  LIBRARY_TYPE_OPTIONS, SYNC_STATUS_OPTIONS, labelOf, tagType,
} from '@/utils/dict'

const emit = defineEmits(['changed'])
const rows = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(20)
const loading = ref(false)
const mirroring = ref(false)
const filters = reactive({ keyword: '', type: '', status: null })

const dialogVisible = ref(false)
const dialogMode = ref('create')
const saving = ref(false)
const formRef = ref()
const form = reactive({
  libraryId: null,
  libraryName: '',
  libraryType: 'WHITE',
  description: '',
  status: 1,
  syncEdge: true,
})
const rules = {
  libraryName: [{ required: true, message: '请输入人像库名称', trigger: 'blur' }],
  libraryType: [{ required: true, message: '请选择库类型', trigger: 'change' }],
}

async function load() {
  loading.value = true
  try {
    const params = { page: page.value, size: size.value }
    if (filters.keyword.trim()) params.keyword = filters.keyword.trim()
    if (filters.type) params.type = filters.type
    if (filters.status !== null && filters.status !== '') params.status = filters.status
    const data = await libraryApi.list(params)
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
  filters.keyword = ''
  filters.type = ''
  filters.status = null
  search()
}

function handleSizeChange(newSize) {
  page.value = 1
  size.value = newSize
  load()
}

function resetForm() {
  form.libraryId = null
  form.libraryName = ''
  form.libraryType = 'WHITE'
  form.description = ''
  form.status = 1
  form.syncEdge = true
}

function openCreate() {
  resetForm()
  dialogMode.value = 'create'
  dialogVisible.value = true
  formRef.value?.clearValidate?.()
}

function openEdit(row) {
  resetForm()
  dialogMode.value = 'edit'
  Object.assign(form, {
    libraryId: row.libraryId,
    libraryName: row.libraryName,
    libraryType: row.libraryType,
    description: row.description || '',
    status: row.status,
    syncEdge: true,
  })
  dialogVisible.value = true
}

async function submit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload = {
      libraryName: form.libraryName,
      libraryType: form.libraryType,
      description: form.description,
      status: form.status,
      syncEdge: form.syncEdge,
    }
    if (dialogMode.value === 'create') {
      await libraryApi.create(payload)
      ElMessage.success('人像库已创建')
    } else {
      await libraryApi.update(form.libraryId, payload)
      ElMessage.success('人像库已更新')
    }
    dialogVisible.value = false
    await load()
    emit('changed')
  } finally {
    saving.value = false
  }
}

async function syncToEdge(row) {
  try {
    const result = await libraryApi.sync(row.libraryId)
    if (result?.syncStatus === 2) {
      ElMessage.warning(`同步失败：${result.syncMessage || '请查看同步消息'}`)
    } else {
      ElMessage.success('人像库已同步到边缘')
    }
    await load()
    emit('changed')
  } catch (e) {
    // 错误提示由拦截器统一处理。
  }
}

async function disable(row) {
  try {
    await ElMessageBox.confirm(`确认停用人像库“${row.libraryName}”？被通道绑定时会失败。`, '停用人像库', { type: 'warning' })
    await libraryApi.disable(row.libraryId)
    ElMessage.success('人像库已停用')
    await load()
    emit('changed')
  } catch (e) {
    // 取消或接口错误均不再继续。
  }
}

async function mirrorFromEdge() {
  mirroring.value = true
  try {
    const result = await libraryApi.syncFromEdge()
    let message = `镜像完成：处理 ${result?.mirrored ?? 0} 个库`
    if (result?.disabled) {
      message += `，软停用 ${result.disabled} 个`
      if (result.disabledLibraryIds?.length) message += `（ID：${result.disabledLibraryIds.join('、')}）`
    }
    ElMessage.success(message)
    await load()
    emit('changed')
  } catch (e) {
    // 错误提示由拦截器统一处理。
  } finally {
    mirroring.value = false
  }
}

onMounted(load)
defineExpose({ reload: load })
</script>

<style scoped>
.library-panel {
  min-height: 420px;
}

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 16px;
}

.section-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}

.section-desc {
  margin: 5px 0 0;
  color: #8b99aa;
  font-size: 11px;
}

.panel-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.filter-card {
  margin-bottom: 14px;
}

.name-cell {
  color: #24354c;
  font-size: 12px;
  font-weight: 600;
}

.id-cell {
  margin-top: 3px;
  color: #97a4b4;
  font-size: 10px;
}

.sync-message {
  margin-top: 3px;
  overflow: hidden;
  max-width: 110px;
  color: #96a3b4;
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.form-hint {
  margin-left: 10px;
  color: #9aa7b7;
  font-size: 10px;
}
</style>
