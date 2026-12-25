<template>
  <div class="page-shell">
    <div class="page-header">
      <div>
        <h1 class="page-title">用户管理</h1>
        <p class="page-subtitle">维护系统账号、角色和启用状态；管理员操作会写入系统日志。</p>
      </div>
      <div class="page-actions">
        <el-button :loading="loading" @click="load">
          <el-icon><Refresh /></el-icon>刷新
        </el-button>
        <el-button type="primary" @click="openCreate">
          <el-icon><Plus /></el-icon>新增用户
        </el-button>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="user-tabs">
      <el-tab-pane label="系统用户" name="users">
        <div class="panel-card table-card" v-loading="loading">
          <el-table :data="users" stripe row-key="userId">
            <el-table-column label="用户" min-width="170">
              <template #default="{ row }">
                <div class="user-cell">
                  <span class="avatar">{{ String(row.realName || row.username || 'U').slice(0, 1) }}</span>
                  <div>
                    <div class="name-cell">{{ row.realName }}</div>
                    <div class="id-cell">{{ row.username }} · ID {{ row.userId }}</div>
                  </div>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="角色" width="135">
              <template #default="{ row }">
                <el-tag :type="tagType(ROLE_OPTIONS, row.roleCode)" effect="plain" size="small">
                  {{ row.roleName || row.roleCode }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="手机号" width="130">
              <template #default="{ row }">{{ row.phone || '--' }}</template>
            </el-table-column>
            <el-table-column label="最后登录" min-width="160">
              <template #default="{ row }">{{ formatDateTime(row.lastLoginAt) }}</template>
            </el-table-column>
            <el-table-column label="创建时间" min-width="160">
              <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="状态" width="125">
              <template #default="{ row }">
                <el-switch
                  :model-value="row.status === 1"
                  :loading="statusSavingId === row.userId"
                  active-text="启用"
                  inactive-text="停用"
                  inline-prompt
                  @update:model-value="(value) => changeStatus(row, value)"
                />
              </template>
            </el-table-column>
            <template #empty><div class="empty-block"><el-empty description="暂无用户" :image-size="86" /></div></template>
          </el-table>
        </div>
      </el-tab-pane>

      <el-tab-pane label="角色说明" name="roles">
        <div class="panel-card table-card" v-loading="loading">
          <el-table :data="roles" stripe row-key="roleId">
            <el-table-column label="角色" min-width="160">
              <template #default="{ row }">
                <div class="name-cell">{{ row.roleName }}</div>
                <div class="id-cell">{{ row.roleCode }} · ID {{ row.roleId }}</div>
              </template>
            </el-table-column>
            <el-table-column prop="description" label="职责说明" min-width="280">
              <template #default="{ row }">{{ row.description || '--' }}</template>
            </el-table-column>
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="plain" size="small">
                  {{ row.status === 1 ? '可用' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="dialogVisible" title="新增系统用户" width="520px" append-to-body>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" maxlength="50" placeholder="用于登录的唯一账号" />
        </el-form-item>
        <el-form-item label="真实姓名" prop="realName">
          <el-input v-model="form.realName" maxlength="50" placeholder="显示名称" />
        </el-form-item>
        <el-form-item label="初始密码" prop="password">
          <el-input v-model="form.password" type="password" show-password placeholder="至少 6 位" autocomplete="new-password" />
        </el-form-item>
        <el-form-item label="角色" prop="roleId">
          <el-select v-model="form.roleId" placeholder="请选择角色" style="width: 100%">
            <el-option v-for="item in roles" :key="item.roleId" :label="`${item.roleName}（${item.roleCode}）`" :value="item.roleId" />
          </el-select>
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.phone" maxlength="20" placeholder="可选，列表展示时脱敏" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" active-text="启用" inactive-text="停用" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submit">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import { systemApi } from '@/api'
import { formatDateTime } from '@/utils/format'
import { ROLE_OPTIONS, tagType } from '@/utils/dict'

const activeTab = ref('users')
const users = ref([])
const roles = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const saving = ref(false)
const statusSavingId = ref(null)
const formRef = ref()
const form = reactive({
  username: '',
  realName: '',
  password: '',
  roleId: null,
  phone: '',
  status: 1,
})
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  realName: [{ required: true, message: '请输入真实姓名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入初始密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' },
  ],
  roleId: [{ required: true, message: '请选择角色', trigger: 'change' }],
}

async function load() {
  loading.value = true
  try {
    const [usersData, rolesData] = await Promise.all([systemApi.users(), systemApi.roles()])
    users.value = usersData || []
    roles.value = rolesData || []
  } catch (e) {
    // 错误提示由拦截器统一处理。
  } finally {
    loading.value = false
  }
}

function openCreate() {
  Object.assign(form, { username: '', realName: '', password: '', roleId: null, phone: '', status: 1 })
  dialogVisible.value = true
  formRef.value?.clearValidate?.()
}

async function submit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    await systemApi.createUser({
      username: form.username.trim(),
      realName: form.realName.trim(),
      password: form.password,
      roleId: form.roleId,
      phone: form.phone,
      status: form.status,
    })
    ElMessage.success('用户已创建')
    dialogVisible.value = false
    await load()
  } finally {
    saving.value = false
  }
}

async function changeStatus(row, value) {
  const status = value ? 1 : 0
  statusSavingId.value = row.userId
  try {
    await systemApi.updateUserStatus(row.userId, status)
    row.status = status
    ElMessage.success(status === 1 ? '用户已启用' : '用户已停用')
  } catch (e) {
    // 后端拒绝（例如停用当前登录账号）时保持原状态。
  } finally {
    statusSavingId.value = null
  }
}

onMounted(load)
</script>

<style scoped>
.user-tabs :deep(.el-tabs__header) {
  margin-bottom: 16px;
  padding: 0 4px;
  border-radius: 10px;
  background: #fff;
}

.user-tabs :deep(.el-tabs__nav-wrap::after) {
  height: 0;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.avatar {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  place-items: center;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  border-radius: 50%;
  background: linear-gradient(140deg, #4f8df7, #1d4ed8);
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
</style>
