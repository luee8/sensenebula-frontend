<template>
  <el-drawer
    :model-value="modelValue"
    title="人脸抓拍详情"
    size="720px"
    append-to-body
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <div v-loading="loading" class="detail-body">
      <el-empty v-if="!loading && !detail" description="抓拍记录不存在或已删除" />
      <template v-else-if="detail">
        <div class="image-pair">
          <div class="image-block">
            <div class="image-label">抓拍原图</div>
            <el-image
              v-if="detail.image_url"
              :src="captureImageUrl(detail.capture_id)"
              :preview-src-list="[captureImageUrl(detail.capture_id)]"
              fit="contain"
              class="big-image"
            >
              <template #error><div class="image-error">抓拍图加载失败</div></template>
            </el-image>
            <div v-else class="image-error">无抓拍图路径</div>
          </div>

          <div class="image-block">
            <div class="image-label">命中人员底图</div>
            <el-image
              v-if="detail.person_id"
              :src="personPhotoUrl(detail.person_id)"
              :preview-src-list="[personPhotoUrl(detail.person_id)]"
              fit="contain"
              class="big-image"
            >
              <template #error><div class="image-error">人员照片加载失败</div></template>
            </el-image>
            <div v-else class="image-empty">未匹配人员</div>
          </div>
        </div>

        <div class="match-strip">
          <el-tag :type="tagType(MATCH_RESULT_OPTIONS, detail.match_result)" effect="dark" round>
            {{ labelOf(MATCH_RESULT_OPTIONS, detail.match_result) }}
          </el-tag>
          <span class="match-similarity">{{ formatNumber(detail.similarity, 2) }}<small>%</small></span>
          <span class="match-note">相似度</span>
          <span class="match-lib">{{ detail.library_name || '未关联人脸库' }}</span>
        </div>

        <div class="detail-section">
          <h4>抓拍信息</h4>
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="抓拍时间">{{ formatDateTime(detail.capture_time) }}</el-descriptions-item>
            <el-descriptions-item label="通道">{{ detail.channel_name || '--' }}</el-descriptions-item>
            <el-descriptions-item label="摄像头">{{ detail.camera_name || '--' }}</el-descriptions-item>
            <el-descriptions-item label="触发方式">{{ detail.trigger_type || '--' }}</el-descriptions-item>
            <el-descriptions-item label="来源类型">{{ detail.source_type || '--' }}</el-descriptions-item>
            <el-descriptions-item label="来源记录 ID">{{ detail.source_record_id || '--' }}</el-descriptions-item>
            <el-descriptions-item label="图片路径" :span="2">
              <span class="mono">{{ detail.image_url || '--' }}</span>
            </el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="detail-section">
          <h4>比对结果与属性</h4>
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="命中人员">{{ detail.person_name || '未匹配' }}</el-descriptions-item>
            <el-descriptions-item label="人员编号">{{ detail.person_no || '--' }}</el-descriptions-item>
            <el-descriptions-item label="命中库">{{ detail.library_name || '--' }}</el-descriptions-item>
            <el-descriptions-item label="相似度">{{ formatNumber(detail.similarity, 2) }}%</el-descriptions-item>
            <el-descriptions-item label="性别">{{ genderLabel(detail.gender) }}</el-descriptions-item>
            <el-descriptions-item label="年龄段">{{ detail.age_group || '--' }}</el-descriptions-item>
            <el-descriptions-item label="口罩">{{ booleanText(detail.has_mask) }}</el-descriptions-item>
            <el-descriptions-item label="帽子">{{ booleanText(detail.has_hat) }}</el-descriptions-item>
            <el-descriptions-item label="眼镜">{{ booleanText(detail.has_glasses) }}</el-descriptions-item>
            <el-descriptions-item label="胡须">{{ booleanText(detail.has_mustache) }}</el-descriptions-item>
            <el-descriptions-item label="表情">{{ detail.expression || '--' }}</el-descriptions-item>
            <el-descriptions-item label="质量分">{{ formatNumber(detail.quality_score, 2) }}</el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="detail-section">
          <h4>关联告警</h4>
          <el-table v-if="detail.alarms?.length" :data="detail.alarms" size="small" border>
            <el-table-column prop="alarm_id" label="告警ID" width="82" />
            <el-table-column label="类型" min-width="120">
              <template #default="{ row }">
                <el-tag :type="tagType(ALARM_TYPE_OPTIONS, row.alarm_type)" effect="plain" size="small">
                  {{ labelOf(ALARM_TYPE_OPTIONS, row.alarm_type) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="tagType(ALARM_STATUS_OPTIONS, row.alarm_status)" effect="plain" size="small">
                  {{ labelOf(ALARM_STATUS_OPTIONS, row.alarm_status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="告警时间" min-width="160">
              <template #default="{ row }">{{ formatDateTime(row.alarm_time) }}</template>
            </el-table-column>
          </el-table>
          <el-empty v-else :image-size="54" description="暂无关联告警" />
        </div>
      </template>
    </div>
  </el-drawer>
</template>

<script setup>
import { ref, watch } from 'vue'
import { faceApi } from '@/api'
import { captureImageUrl, personPhotoUrl } from '@/utils/url'
import {
  ALARM_STATUS_OPTIONS, ALARM_TYPE_OPTIONS, MATCH_RESULT_OPTIONS,
  genderLabel, labelOf, tagType,
} from '@/utils/dict'
import { booleanText, formatDateTime, formatNumber } from '@/utils/format'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  captureId: { type: [Number, String], default: null },
})
defineEmits(['update:modelValue'])

const loading = ref(false)
const detail = ref(null)

async function load() {
  if (!props.captureId) return
  loading.value = true
  detail.value = null
  try {
    detail.value = await faceApi.captureDetail(props.captureId)
  } catch (e) {
    // 错误提示由请求拦截器统一处理。
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.modelValue, props.captureId],
  ([visible]) => {
    if (visible) load()
  },
  { immediate: true },
)
</script>

<style scoped>
.detail-body {
  min-height: 240px;
}

.image-pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.image-block {
  min-width: 0;
}

.image-label {
  margin-bottom: 7px;
  color: #7b8799;
  font-size: 11px;
}

.big-image,
.image-error,
.image-empty {
  width: 100%;
  height: 205px;
  border: 1px solid #e5eaf2;
  border-radius: 10px;
  background: #f8fafc;
}

.image-error,
.image-empty {
  display: grid;
  place-items: center;
  color: #9aa8ba;
  font-size: 12px;
}

.match-strip {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 14px 0 4px;
  padding: 11px 13px;
  border: 1px solid #e5ecf6;
  border-radius: 10px;
  background: linear-gradient(90deg, #f5f9ff, #fff);
}

.match-similarity {
  color: #1d4ed8;
  font-size: 23px;
  font-weight: 750;
}

.match-similarity small {
  font-size: 12px;
}

.match-note {
  color: #8b99aa;
  font-size: 11px;
}

.match-lib {
  margin-left: auto;
  color: #526174;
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

@media (max-width: 640px) {
  .image-pair {
    grid-template-columns: 1fr;
  }
}
</style>
