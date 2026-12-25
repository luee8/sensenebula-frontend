<template>
  <div class="page-shell">
    <div class="page-header">
      <div>
        <h1 class="page-title">人像库 / 人员</h1>
        <p class="page-subtitle">维护本地人像库和人员底图，并与边缘节点人像库接口同步。</p>
      </div>
    </div>

    <el-alert
      class="library-tip"
      type="info"
      :closable="false"
      show-icon
      title="同步说明"
      description="本地修改库/人员后，可尝试推送到边缘；边缘 Web 维护的库和人员可通过“从边缘镜像”拉回。同步失败时本地数据保留并标记 sync_status=2。"
    />

    <el-tabs v-model="activeTab" class="library-tabs" @tab-change="onTabChange">
      <el-tab-pane label="人像库" name="libraries">
        <LibraryPanel ref="libraryRef" @changed="onLibraryChanged" />
      </el-tab-pane>
      <el-tab-pane label="人员档案" name="persons">
        <PersonPanel ref="personRef" @changed="onPersonChanged" />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import LibraryPanel from '@/components/LibraryPanel.vue'
import PersonPanel from '@/components/PersonPanel.vue'

const activeTab = ref('libraries')
const libraryRef = ref()
const personRef = ref()

function onLibraryChanged() {
  // 人像库变化时，人员页签的人脸库选项也需要刷新。
  personRef.value?.reload?.()
}

function onPersonChanged() {
  // 人员变化不会影响库列表，但保持两边数据一致。
  libraryRef.value?.reload?.()
}

function onTabChange(name) {
  if (name === 'persons') {
    personRef.value?.reload?.()
  } else {
    libraryRef.value?.reload?.()
  }
}
</script>

<style scoped>
.library-tip {
  margin-bottom: 16px;
}

.library-tabs :deep(.el-tabs__header) {
  margin-bottom: 16px;
  padding: 0 4px;
  border-radius: 10px;
  background: #fff;
}

.library-tabs :deep(.el-tabs__nav-wrap::after) {
  height: 0;
}

.library-tabs :deep(.el-tabs__item) {
  height: 48px;
  color: #7e8ca0;
  font-weight: 600;
}

.library-tabs :deep(.el-tabs__item.is-active) {
  color: var(--sb-brand);
}
</style>
