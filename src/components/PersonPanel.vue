<template>
  <div class="person-panel">
    <div class="panel-head">
      <div>
        <h2 class="section-title">人员档案</h2>
        <p class="section-desc">维护人员编号、底图、有效期和边缘同步状态；同一人脸库内人员编号唯一。</p>
      </div>
      <div class="panel-actions">
        <el-button :loading="mirroring" @click="mirrorFromEdge">
          <el-icon><Refresh /></el-icon>从边缘镜像
        </el-button>
        <el-button type="primary" @click="openCreate">
          <el-icon><Plus /></el-icon>新增人员
        </el-button>
      </div>
    </div>

    <div class="panel-card filter-card">
      <el-form :inline="true" @submit.prevent>
        <el-form-item label="人脸库">
          <el-select v-model="filters.libraryId" clearable placeholder="全部人脸库" style="width: 170px">
            <el-option v-for="item in libraryOptions" :key="item.libraryId" :label="item.libraryName" :value="item.libraryId" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键词">
          <el-input v-model="filters.keyword" clearable placeholder="姓名 / 人员编号" style="width: 180px" />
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
      <el-table :data="rows" stripe row-key="personId">
        <el-table-column label="人员" min-width="175">
          <template #default="{ row }">
            <div class="person-cell">
              <el-image
                v-if="row.photoUrl"
                :src="personPhotoUrl(row.personId)"
                :preview-src-list="[personPhotoUrl(row.personId)]"
                fit="cover"
                class="avatar-img"
              >
                <template #error><div class="avatar-fallback">{{ avatarLetter(row) }}</div></template>
              </el-image>
              <div v-else class="avatar-fallback">{{ avatarLetter(row) }}</div>
              <div>
                <div class="name-cell">{{ row.name }}</div>
                <div class="id-cell">{{ row.personNo }}</div>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="性别 / 年龄" min-width="105">
          <template #default="{ row }">
            <div class="cell-main">{{ genderLabel(row.gender) }}</div>
            <div class="cell-sub">{{ row.ageGroup || '年龄未知' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="所属人脸库" min-width="135">
          <template #default="{ row }">{{ row.libraryName || '--' }}</template>
        </el-table-column>
        <el-table-column label="联系方式" width="128">
          <template #default="{ row }">{{ row.phone || '--' }}</template>
        </el-table-column>
        <el-table-column label="有效期" min-width="170">
          <template #default="{ row }">
            {{ row.validFrom || '--' }} 至 {{ row.validTo || '--' }}
          </template>
        </el-table-column>
        <el-table-column label="启用" width="78" align="center">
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
        <el-table-column label="操作" width="126" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑 / 照片</el-button>
            <el-button link type="danger" @click="disable(row)">停用</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <div class="empty-block"><el-empty description="还没有人员档案" :image-size="86" /></div>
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

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增人员' : '编辑人员'" width="620px" append-to-body>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="92px">
        <el-form-item label="所属人脸库" prop="libraryId">
          <el-select v-model="form.libraryId" placeholder="请选择人脸库" style="width: 100%">
            <el-option v-for="item in libraryOptions" :key="item.libraryId" :label="item.libraryName" :value="item.libraryId" />
          </el-select>
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="人员编号" prop="personNo">
              <el-input v-model="form.personNo" maxlength="50" placeholder="学号 / 工号 / 访客号" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="姓名" prop="name">
              <el-input v-model="form.name" maxlength="50" placeholder="人员姓名" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="性别">
              <el-select v-model="form.gender" style="width: 100%">
                <el-option label="男" value="MALE" />
                <el-option label="女" value="FEMALE" />
                <el-option label="未知" value="UNKNOWN" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="年龄段">
              <el-input v-model="form.ageGroup" maxlength="20" placeholder="例如：20-30" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="手机号">
              <el-input v-model="form.phone" maxlength="20" placeholder="不修改请留空；列表接口会脱敏显示" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态">
              <el-switch v-model="form.status" :active-value="1" :inactive-value="0" active-text="启用" inactive-text="停用" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="有效期开始">
              <el-date-picker v-model="form.validFrom" type="date" value-format="YYYY-MM-DD" placeholder="可选" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="有效期结束">
              <el-date-picker v-model="form.validTo" type="date" value-format="YYYY-MM-DD" placeholder="可选" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="人员照片">
          <el-upload
            ref="uploadRef"
            drag
            :auto-upload="false"
            :limit="1"
            accept=".jpg,.jpeg,.png,.bmp,.tif,.tiff"
            :on-change="onFileChange"
            :on-remove="onFileRemove"
            :on-exceed="onExceed"
            class="photo-upload"
          >
            <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
            <div class="el-upload__text">拖拽照片到此处，或 <em>点击选择</em></div>
            <template #tip>
              <div class="el-upload__tip">支持 jpg / jpeg / png / bmp / tif，大小不超过 5MB。</div>
            </template>
          </el-upload>
        </el-form-item>
        <el-form-item label="边缘同步">
          <el-switch v-model="form.syncEdge" active-text="保存后尝试同步" />
          <span class="form-hint">{{ selectedFile ? '已选择照片，保存后会先上传照片再同步。' : '' }}</span>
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
import { Plus, Refresh, UploadFilled } from '@element-plus/icons-vue'
import { libraryApi, personApi } from '@/api'
import { personPhotoUrl } from '@/utils/url'
import {
  SYNC_STATUS_OPTIONS, genderLabel, labelOf, tagType,
} from '@/utils/dict'

const emit = defineEmits(['changed'])
const rows = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(20)
const loading = ref(false)
const mirroring = ref(false)
const libraryOptions = ref([])
const filters = reactive({ libraryId: null, keyword: '', status: null })

const dialogVisible = ref(false)
const dialogMode = ref('create')
const saving = ref(false)
const formRef = ref()
const uploadRef = ref()
const selectedFile = ref(null)
const form = reactive({
  personId: null,
  libraryId: null,
  personNo: '',
  name: '',
  gender: 'UNKNOWN',
  ageGroup: '',
  phone: '',
  validFrom: '',
  validTo: '',
  status: 1,
  syncEdge: false,
})
const rules = {
  libraryId: [{ required: true, message: '请选择所属人脸库', trigger: 'change' }],
  personNo: [{ required: true, message: '请输入人员编号', trigger: 'blur' }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
}

function avatarLetter(row) {
  return String(row.name || '人').slice(0, 1)
}

async function load() {
  loading.value = true
  try {
    const params = { page: page.value, size: size.value }
    if (filters.libraryId) params.libraryId = filters.libraryId
    if (filters.keyword.trim()) params.keyword = filters.keyword.trim()
    if (filters.status !== null && filters.status !== '') params.status = filters.status
    const data = await personApi.list(params)
    rows.value = data?.list || []
    total.value = data?.total || 0
  } catch (e) {
    rows.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

async function loadLibraries(extra) {
  try {
    const list = await libraryApi.options()
    const map = new Map(list.map((item) => [item.libraryId, item]))
    if (extra?.libraryId) map.set(extra.libraryId, { libraryId: extra.libraryId, libraryName: extra.libraryName })
    libraryOptions.value = Array.from(map.values())
  } catch (e) {
    // 筛选项加载失败不阻塞人员列表。
  }
}

function search() {
  page.value = 1
  load()
}

function reset() {
  filters.libraryId = null
  filters.keyword = ''
  filters.status = null
  search()
}

function handleSizeChange(newSize) {
  page.value = 1
  size.value = newSize
  load()
}

function resetForm() {
  form.personId = null
  form.libraryId = libraryOptions.value[0]?.libraryId || null
  form.personNo = ''
  form.name = ''
  form.gender = 'UNKNOWN'
  form.ageGroup = ''
  form.phone = ''
  form.validFrom = ''
  form.validTo = ''
  form.status = 1
  form.syncEdge = false
  selectedFile.value = null
  uploadRef.value?.clearFiles?.()
}

function openCreate() {
  resetForm()
  dialogMode.value = 'create'
  dialogVisible.value = true
}

async function openEdit(row) {
  resetForm()
  dialogMode.value = 'edit'
  await loadLibraries(row)
  Object.assign(form, {
    personId: row.personId,
    libraryId: row.libraryId,
    personNo: row.personNo,
    name: row.name,
    gender: row.gender || 'UNKNOWN',
    ageGroup: row.ageGroup || '',
    // 返回的手机号已脱敏，编辑时留空表示不修改；后端会保留原手机号。
    phone: '',
    validFrom: row.validFrom || '',
    validTo: row.validTo || '',
    status: row.status,
    syncEdge: true,
  })
  dialogVisible.value = true
  uploadRef.value?.clearFiles?.()
}

function onFileChange(file) {
  const raw = file.raw
  if (!raw) return
  if (raw.size > 5 * 1024 * 1024) {
    ElMessage.error('照片大小不能超过 5MB')
    selectedFile.value = null
    uploadRef.value?.clearFiles?.()
    return
  }
  const lower = (raw.name || '').toLowerCase()
  if (!/\.(jpg|jpeg|png|bmp|tif|tiff)$/.test(lower)) {
    ElMessage.error('仅支持 jpg / jpeg / png / bmp / tif 图片')
    selectedFile.value = null
    uploadRef.value?.clearFiles?.()
    return
  }
  selectedFile.value = raw
}

function onFileRemove() {
  selectedFile.value = null
}

function onExceed() {
  ElMessage.warning('一次只能上传一张照片，请先移除已选照片')
}

async function submit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload = {
      libraryId: form.libraryId,
      personNo: form.personNo.trim(),
      name: form.name.trim(),
      gender: form.gender,
      ageGroup: form.ageGroup,
      validFrom: form.validFrom || null,
      validTo: form.validTo || null,
      status: form.status,
      syncEdge: selectedFile.value ? false : form.syncEdge,
    }
    if (form.phone.trim()) payload.phone = form.phone.trim()
    let saved
    if (dialogMode.value === 'create') {
      saved = await personApi.create(payload)
      ElMessage.success('人员已创建')
    } else {
      saved = await personApi.update(form.personId, payload)
      ElMessage.success('人员已更新')
    }
    if (selectedFile.value) {
      try {
        await personApi.uploadPhoto(saved.personId, selectedFile.value)
        ElMessage.success('照片已上传并尝试同步到边缘')
      } catch (e) {
        ElMessage.warning('人员档案已保存，但照片上传失败，请编辑后重试')
      }
    }
    dialogVisible.value = false
    await load()
    emit('changed')
  } finally {
    saving.value = false
  }
}

async function disable(row) {
  try {
    await ElMessageBox.confirm(`确认停用人员“${row.name}”？`, '停用人员', { type: 'warning' })
    await personApi.disable(row.personId)
    ElMessage.success('人员已停用')
    await load()
    emit('changed')
  } catch (e) {
    // 取消或接口错误。
  }
}

async function mirrorFromEdge() {
  mirroring.value = true
  try {
    const result = await personApi.syncFromEdge()
    ElMessage.success(`镜像完成：处理 ${result?.mirrored ?? 0} 个人员`)
    await load()
    emit('changed')
  } catch (e) {
    // 错误提示由拦截器统一处理。
  } finally {
    mirroring.value = false
  }
}

async function reload() {
  await loadLibraries()
  await load()
}

onMounted(reload)
defineExpose({ reload })
</script>

<style scoped>
.person-panel {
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

.person-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.avatar-img,
.avatar-fallback {
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  border-radius: 50%;
  background: #edf3fb;
}

.avatar-img {
  border: 1px solid #e0e8f3;
}

.avatar-fallback {
  display: grid;
  place-items: center;
  color: #4e75b7;
  font-size: 13px;
  font-weight: 700;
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

.cell-main {
  color: #314159;
  font-size: 12px;
}

.cell-sub {
  margin-top: 3px;
  color: #95a2b3;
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

.photo-upload {
  width: 100%;
}

.photo-upload :deep(.el-upload-dragger) {
  padding: 18px 10px;
  border-radius: 10px;
}

.form-hint {
  margin-left: 10px;
  color: #9aa7b7;
  font-size: 10px;
}
</style>
