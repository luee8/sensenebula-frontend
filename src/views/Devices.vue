<template>
  <div class="page-shell">
    <div class="page-header">
      <div>
        <h1 class="page-title">设备管理</h1>
        <p class="page-subtitle">登记边缘节点、摄像头和视频通道，维护通道与人脸库的绑定关系。</p>
      </div>
    </div>

    <el-alert
      class="device-tip"
      type="info"
      :closable="false"
      show-icon
      title="设备与通道"
      description="边缘节点负责抓拍和人脸比对，摄像头通过通道接入边缘；通道绑定人脸库后，识别结果会按该库类型判定白名单/黑名单/陌生人。"
    />

    <el-tabs v-model="activeTab" class="device-tabs">
      <el-tab-pane label="边缘节点与摄像头" name="devices">
        <div class="panel-card table-card">
          <div class="card-head">
            <h3 class="card-title">设备列表</h3>
            <el-button type="primary" size="small" @click="openDeviceCreate">
              <el-icon><Plus /></el-icon>新增设备
            </el-button>
          </div>
          <el-table :data="devices" stripe row-key="deviceId" v-loading="loading">
            <el-table-column label="设备" min-width="175">
              <template #default="{ row }">
                <div class="name-cell">{{ row.deviceName }}</div>
                <div class="id-cell">{{ row.deviceCode }} · {{ row.deviceType === 'EDGE_NODE' ? '边缘节点' : '摄像头' }}</div>
              </template>
            </el-table-column>
            <el-table-column label="地址" min-width="150">
              <template #default="{ row }">
                <span class="mono">{{ row.protocol || 'HTTP' }}://{{ row.ipAddress }}:{{ row.port }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="model" label="型号" min-width="130">
              <template #default="{ row }">{{ row.model || '--' }}</template>
            </el-table-column>
            <el-table-column label="在线状态" width="110">
              <template #default="{ row }">
                <el-tag :type="row.onlineStatus === 1 ? 'success' : 'info'" effect="plain" size="small">
                  {{ row.onlineStatus === 1 ? '在线' : '离线' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="最近心跳" min-width="160">
              <template #default="{ row }">{{ formatDateTime(row.lastHeartbeatAt) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="90" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="openDeviceEdit(row)">编辑</el-button>
              </template>
            </el-table-column>
            <template #empty><div class="empty-block"><el-empty description="还没有设备" :image-size="86" /></div></template>
          </el-table>
        </div>
      </el-tab-pane>

      <el-tab-pane label="视频通道" name="channels">
        <div class="panel-card table-card">
          <div class="card-head">
            <h3 class="card-title">通道列表</h3>
            <el-button type="primary" size="small" @click="openChannelCreate">
              <el-icon><Plus /></el-icon>新增通道
            </el-button>
          </div>
          <el-table :data="channels" stripe row-key="channelId" v-loading="loading">
            <el-table-column label="通道" min-width="170">
              <template #default="{ row }">
                <div class="name-cell">{{ row.channelName }}</div>
                <div class="id-cell">通道号 {{ row.channelNo }} · ID {{ row.channelId }}</div>
              </template>
            </el-table-column>
            <el-table-column label="归属边缘" min-width="150">
              <template #default="{ row }">{{ deviceName(row.edgeId) || '--' }}</template>
            </el-table-column>
            <el-table-column label="摄像头" min-width="140">
              <template #default="{ row }">{{ deviceName(row.cameraId) || '未绑定' }}</template>
            </el-table-column>
            <el-table-column label="绑定人脸库" min-width="140">
              <template #default="{ row }">{{ libraryName(row.faceLibraryId) || '未绑定' }}</template>
            </el-table-column>
            <el-table-column label="状态" width="90">
              <template #default="{ row }">
                <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="plain" size="small">
                  {{ row.status === 1 ? '启用' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="90" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="openChannelEdit(row)">编辑</el-button>
              </template>
            </el-table-column>
            <template #empty><div class="empty-block"><el-empty description="还没有通道" :image-size="86" /></div></template>
          </el-table>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="deviceVisible" :title="deviceMode === 'create' ? '新增设备' : '编辑设备'" width="560px" append-to-body>
      <el-form ref="deviceFormRef" :model="deviceForm" :rules="deviceRules" label-width="92px">
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="设备编码" prop="deviceCode">
              <el-input v-model="deviceForm.deviceCode" maxlength="50" placeholder="例如：EDGE-192.168.1.101" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="设备类型" prop="deviceType">
              <el-select v-model="deviceForm.deviceType" style="width: 100%">
                <el-option v-for="item in DEVICE_TYPE_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="设备名称" prop="deviceName">
              <el-input v-model="deviceForm.deviceName" maxlength="100" placeholder="设备显示名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="型号">
              <el-input v-model="deviceForm.model" maxlength="50" placeholder="可选" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="16">
            <el-form-item label="IP 地址" prop="ipAddress">
              <el-input v-model="deviceForm.ipAddress" maxlength="45" placeholder="192.168.1.101" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="端口" prop="port">
              <el-input-number v-model="deviceForm.port" :min="1" :max="65535" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="协议">
              <el-select v-model="deviceForm.protocol" style="width: 100%">
                <el-option label="HTTP" value="HTTP" />
                <el-option label="HTTPS" value="HTTPS" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="登录账号">
              <el-input v-model="deviceForm.accessUser" maxlength="50" placeholder="可选" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="登录口令">
          <el-input v-model="deviceForm.accessSecret" type="password" show-password placeholder="不修改请留空；后端需配置 AES_KEY" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="deviceForm.remark" type="textarea" :rows="2" maxlength="200" show-word-limit placeholder="可选" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="deviceVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitDevice">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="channelVisible" :title="channelMode === 'create' ? '新增通道' : '编辑通道'" width="580px" append-to-body>
      <el-form ref="channelFormRef" :model="channelForm" :rules="channelRules" label-width="94px">
        <el-form-item label="归属边缘" prop="edgeId">
          <el-select v-model="channelForm.edgeId" placeholder="请选择边缘节点" style="width: 100%">
            <el-option v-for="item in edgeDevices" :key="item.deviceId" :label="item.deviceName" :value="item.deviceId" />
          </el-select>
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="通道编号" prop="channelNo">
              <el-input v-model="channelForm.channelNo" maxlength="50" placeholder="例如：1" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="通道名称" prop="channelName">
              <el-input v-model="channelForm.channelName" maxlength="100" placeholder="例如：东门人脸通道" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="绑定摄像头">
          <el-select v-model="channelForm.cameraId" clearable placeholder="可选" style="width: 100%">
            <el-option v-for="item in cameraDevices" :key="item.deviceId" :label="item.deviceName" :value="item.deviceId" />
          </el-select>
        </el-form-item>
        <el-form-item label="绑定人脸库">
          <el-select v-model="channelForm.faceLibraryId" clearable placeholder="可选" style="width: 100%">
            <el-option v-for="item in libraryOptions" :key="item.libraryId" :label="item.libraryName" :value="item.libraryId" />
          </el-select>
        </el-form-item>
        <el-form-item label="视频流地址">
          <el-input v-model="channelForm.streamUrl" maxlength="500" placeholder="例如：rtsp://... 可选，内部运维使用" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="channelForm.status" :active-value="1" :inactive-value="0" active-text="启用" inactive-text="停用" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="channelVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitChannel">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { deviceApi, libraryApi } from '@/api'
import { formatDateTime } from '@/utils/format'
import { DEVICE_TYPE_OPTIONS } from '@/utils/dict'

const activeTab = ref('devices')
const devices = ref([])
const channels = ref([])
const libraryOptions = ref([])
const loading = ref(false)
const saving = ref(false)

const edgeDevices = computed(() => devices.value.filter((item) => item.deviceType === 'EDGE_NODE'))
const cameraDevices = computed(() => devices.value.filter((item) => item.deviceType === 'CAMERA'))

const deviceVisible = ref(false)
const deviceMode = ref('create')
const deviceFormRef = ref()
const deviceForm = reactive({
  deviceId: null,
  deviceCode: '',
  deviceName: '',
  deviceType: 'CAMERA',
  model: '',
  ipAddress: '',
  port: 80,
  protocol: 'HTTP',
  accessUser: '',
  accessSecret: '',
  remark: '',
})
const deviceRules = {
  deviceCode: [{ required: true, message: '请输入设备编码', trigger: 'blur' }],
  deviceName: [{ required: true, message: '请输入设备名称', trigger: 'blur' }],
  deviceType: [{ required: true, message: '请选择设备类型', trigger: 'change' }],
  ipAddress: [{ required: true, message: '请输入设备 IP', trigger: 'blur' }],
  port: [{ required: true, message: '请输入端口', trigger: 'blur' }],
}

const channelVisible = ref(false)
const channelMode = ref('create')
const channelFormRef = ref()
const channelForm = reactive({
  channelId: null,
  edgeId: null,
  cameraId: null,
  channelNo: '',
  channelName: '',
  faceLibraryId: null,
  streamUrl: '',
  status: 1,
})
const channelRules = {
  edgeId: [{ required: true, message: '请选择归属边缘节点', trigger: 'change' }],
  channelNo: [{ required: true, message: '请输入通道编号', trigger: 'blur' }],
  channelName: [{ required: true, message: '请输入通道名称', trigger: 'blur' }],
}

function deviceName(id) {
  return devices.value.find((item) => item.deviceId === id)?.deviceName
}

function libraryName(id) {
  return libraryOptions.value.find((item) => item.libraryId === id)?.libraryName
}

async function load() {
  loading.value = true
  try {
    const [devicesData, channelsData, librariesData] = await Promise.all([
      deviceApi.devices(),
      deviceApi.channels(),
      libraryApi.options(),
    ])
    devices.value = devicesData || []
    channels.value = channelsData || []
    libraryOptions.value = librariesData || []
  } catch (e) {
    // 错误提示由拦截器统一处理。
  } finally {
    loading.value = false
  }
}

function openDeviceCreate() {
  Object.assign(deviceForm, {
    deviceId: null,
    deviceCode: '',
    deviceName: '',
    deviceType: 'CAMERA',
    model: '',
    ipAddress: '',
    port: 80,
    protocol: 'HTTP',
    accessUser: '',
    accessSecret: '',
    remark: '',
  })
  deviceMode.value = 'create'
  deviceVisible.value = true
}

function openDeviceEdit(row) {
  Object.assign(deviceForm, {
    deviceId: row.deviceId,
    deviceCode: row.deviceCode,
    deviceName: row.deviceName,
    deviceType: row.deviceType,
    model: row.model || '',
    ipAddress: row.ipAddress,
    port: row.port,
    protocol: row.protocol || 'HTTP',
    accessUser: row.accessUser || '',
    accessSecret: '',
    remark: row.remark || '',
  })
  deviceMode.value = 'edit'
  deviceVisible.value = true
}

async function submitDevice() {
  if (!deviceFormRef.value) return
  const valid = await deviceFormRef.value.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload = {
      deviceCode: deviceForm.deviceCode,
      deviceName: deviceForm.deviceName,
      deviceType: deviceForm.deviceType,
      model: deviceForm.model,
      ipAddress: deviceForm.ipAddress,
      port: deviceForm.port,
      protocol: deviceForm.protocol,
      accessUser: deviceForm.accessUser,
      accessSecret: deviceForm.accessSecret,
      remark: deviceForm.remark,
    }
    if (deviceMode.value === 'create') {
      await deviceApi.createDevice(payload)
      ElMessage.success('设备已创建')
    } else {
      await deviceApi.updateDevice(deviceForm.deviceId, payload)
      ElMessage.success('设备已更新')
    }
    deviceVisible.value = false
    await load()
  } finally {
    saving.value = false
  }
}

function openChannelCreate() {
  Object.assign(channelForm, {
    channelId: null,
    edgeId: edgeDevices.value[0]?.deviceId || null,
    cameraId: null,
    channelNo: '',
    channelName: '',
    faceLibraryId: null,
    streamUrl: '',
    status: 1,
  })
  channelMode.value = 'create'
  channelVisible.value = true
}

function openChannelEdit(row) {
  Object.assign(channelForm, {
    channelId: row.channelId,
    edgeId: row.edgeId,
    cameraId: row.cameraId || null,
    channelNo: row.channelNo,
    channelName: row.channelName,
    faceLibraryId: row.faceLibraryId || null,
    streamUrl: row.streamUrl || '',
    status: row.status,
  })
  channelMode.value = 'edit'
  channelVisible.value = true
}

async function submitChannel() {
  if (!channelFormRef.value) return
  const valid = await channelFormRef.value.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload = {
      edgeId: channelForm.edgeId,
      cameraId: channelForm.cameraId || null,
      channelNo: channelForm.channelNo,
      channelName: channelForm.channelName,
      faceLibraryId: channelForm.faceLibraryId || null,
      streamUrl: channelForm.streamUrl,
      status: channelForm.status,
    }
    if (channelMode.value === 'create') {
      await deviceApi.createChannel(payload)
      ElMessage.success('通道已创建')
    } else {
      await deviceApi.updateChannel(channelForm.channelId, payload)
      ElMessage.success('通道已更新')
    }
    channelVisible.value = false
    await load()
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.device-tip {
  margin-bottom: 16px;
}

.device-tabs :deep(.el-tabs__header) {
  margin-bottom: 16px;
  padding: 0 4px;
  border-radius: 10px;
  background: #fff;
}

.device-tabs :deep(.el-tabs__nav-wrap::after) {
  height: 0;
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
