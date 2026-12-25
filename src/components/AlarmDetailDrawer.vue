<template>
  <el-drawer
    :model-value="modelValue"
    title="告警详情"
    size="720px"
    append-to-body
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <div v-loading="loading" class="detail-body">
      <el-empty v-if="!loading && !detail" description="告警不存在或已删除" />
      <template v-else-if="detail">
        <div class="alarm-banner">
          <div>
            <div class="banner-label">告警记录</div>
            <div class="banner-id">#{{ detail.alarm_id }}</div>
          </div>
          <div class="banner-tags">
            <el-tag :type="tagType(ALARM_TYPE_OPTIONS, detail.alarm_type)" effect="dark" round>
              {{ labelOf(ALARM_TYPE_OPTIONS, detail.alarm_type) }}
            </el-tag>
            <el-tag :type="tagType(ALARM_STATUS_OPTIONS, detail.alarm_status)" effect="plain" round>
              {{ labelOf(ALARM_STATUS_OPTIONS, detail.alarm_status) }}
            </el-tag>
            <el-tag type="info" effect="plain" round>等级 {{ detail.alarm_level }}</el-tag>
          </div>
        </div>

        <div class="image-block">
          <div class="image-label">抓拍原图</div>
          <el-image
            v-if="detail.image_url"
            :src="captureImageUrl(detail.capture_id)"
            :preview-src-list="[captureImageUrl(detail.capture_id)]"
            fit="contain"
            class="alarm-image"
          >
            <template #error><div class="image-error">抓拍图加载失败</div></template>
          </el-image>
          <div v-else class="image-error">无抓拍图路径</div>
        </div>

        <div class="detail-section">
          <h4>告警信息</h4>
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="告警时间">{{ formatDateTime(detail.alarm_time) }}</el-descriptions-item>
            <el-descriptions-item label="抓拍时间">{{ formatDateTime(detail.capture_time) }}</el-descriptions-item>
            <el-descriptions-item label="通道">{{ detail.channel_name || '--' }}</el-descriptions-item>
            <el-descriptions-item label="摄像头">{{ detail.camera_name || '--' }}</el-descriptions-item>
            <el-descriptions-item label="命中人员">{{ detail.person_name || '未匹配' }}</el-descriptions-item>
            <el-descriptions-item label="相似度">{{ formatNumber(detail.similarity, 2) }}%</el-descriptions-item>
            <el-descriptions-item label="比对结果">{{ labelOf(MATCH_RESULT_OPTIONS, detail.match_result) }}</el-descriptions-item>
            <el-descriptions-item label="处置人">{{ detail.handler_name || '--' }}</el-descriptions-item>
            <el-descriptions-item label="处置时间">{{ formatDateTime(detail.handled_at) }}</el-descriptions-item>
            <el-descriptions-item label="处置备注">{{ detail.handle_remark || '--' }}</el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="detail-section">
          <h4>人脸属性</h4>
          <el-descriptions :column="3" border size="small">
            <el-descriptions-item label="性别">{{ genderLabel(detail.gender) }}</el-descriptions-item>
            <el-descriptions-item label="年龄段">{{ detail.age_group || '--' }}</el-descriptions-item>
            <el-descriptions-item label="口罩">{{ booleanText(detail.has_mask) }}</el-descriptions-item>
            <el-descriptions-item label="帽子">{{ booleanText(detail.has_hat) }}</el-descriptions-item>
            <el-descriptions-item label="眼镜">{{ booleanText(detail.has_glasses) }}</el-descriptions-item>
            <el-descriptions-item label="胡须">{{ booleanText(detail.has_mustache) }}</el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="detail-section">
          <h4>处置记录</h4>
          <el-timeline v-if="detail.logs?.length" class="timeline">
            <el-timeline-item
              v-for="log in detail.logs"
              :key="log.log_id"
              :timestamp="formatDateTime(log.created_at)"
              placement="top"
              :type="timelineType(log.action)"
            >
              <div class="log-title">{{ actionLabel(log.action) }}</div>
              <div class="log-content">
                <span v-if="log.from_status || log.to_status">
                  {{ labelOf(ALARM_STATUS_OPTIONS, log.from_status) }} →
                  {{ labelOf(ALARM_STATUS_OPTIONS, log.to_status) }}
                </span>
                <span v-if="log.operator_name"> · {{ log.operator_name }}</span>
                <div v-if="log.remark" class="log-remark">{{ log.remark }}</div>
              </div>
            </el-timeline-item>
          </el-timeline>
          <el-empty v-else :image-size="54" description="暂无处置记录" />
        </div>
      </template>
    </div>
  </el-drawer>
</template>

<script setup>
import { ref, watch } from 'vue'
import { faceApi } from '@/api'
import { captureImageUrl } from '@/utils/url'
import {
  ALARM_STATUS_OPTIONS, ALARM_TYPE_OPTIONS, MATCH_RESULT_OPTIONS,
  genderLabel, labelOf, tagType,
} from '@/utils/dict'
import { booleanText, formatDateTime, formatNumber } from '@/utils/format'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  alarmId: { type: [Number, String], default: null },
})
defineEmits(['update:modelValue'])

const loading = ref(false)
const detail = ref(null)

function actionLabel(action) {
  const map = {
    CREATE: '创建告警',
    PROCESSING: '开始处理',
    HANDLED: '处理完成',
    IGNORED: '忽略告警',
    REOPEN: '重新打开',
    STATUS_CHANGE: '状态变更',
  }
  return map[action] || action || '状态变更'
}

function timelineType(action) {
  if (action === 'CREATE') return 'danger'
  if (action === 'HANDLED') return 'success'
  if (action === 'IGNORED') return 'info'
  if (action === 'REOPEN') return 'warning'
  return 'primary'
}

async function reload() {
  if (!props.alarmId) return
  loading.value = true
  try {
    detail.value = await faceApi.alarmDetail(props.alarmId)
  } catch (e) {
    detail.value = null
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.modelValue, props.alarmId],
  ([visible]) => {
    if (visible) reload()
  },
  { immediate: true },
)

defineExpose({ reload })
</script>

<style scoped>
.detail-body {
  min-height: 240px;
}

.alarm-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 15px;
  padding: 13px 15px;
  border: 1px solid #f1e2e2;
  border-radius: 11px;
  background: linear-gradient(90deg, #fff8f8, #fff);
}

.banner-label {
  color: #9aa6b6;
  font-size: 10px;
}

.banner-id {
  margin-top: 3px;
  color: #26364d;
  font-size: 19px;
  font-weight: 700;
}

.banner-tags {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}

.image-label {
  margin-bottom: 7px;
  color: #7b8799;
  font-size: 11px;
}

.alarm-image,
.image-error {
  width: 100%;
  height: 230px;
  border: 1px solid #e5eaf2;
  border-radius: 10px;
  background: #f8fafc;
}

.image-error {
  display: grid;
  place-items: center;
  color: #9aa8ba;
  font-size: 12px;
}

.detail-section {
  margin-top: 19px;
}

.detail-section h4 {
  margin: 0 0 9px;
  color: #35445a;
  font-size: 13px;
}

.timeline {
  padding: 4px 0 0 2px;
}

.log-title {
  color: #37465b;
  font-size: 12px;
  font-weight: 600;
}

.log-content {
  margin-top: 4px;
  color: #7d8a9c;
  font-size: 11px;
  line-height: 1.7;
}

.log-remark {
  margin-top: 3px;
  color: #58687c;
}
</style>
