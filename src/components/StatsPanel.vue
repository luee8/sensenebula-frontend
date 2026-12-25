<template>
  <div v-loading="loading" class="stats-panel">
    <el-alert
      v-if="error"
      type="error"
      :closable="false"
      show-icon
      title="统计数据加载失败"
      :description="error"
      class="stats-error"
    >
      <template #default>
        <el-button size="small" @click="reload">重试</el-button>
      </template>
    </el-alert>

    <template v-else>
      <div class="stats-grid">
        <div v-for="item in cards" :key="item.key" class="metric-card panel-card" :class="`tone-${item.tone}`">
          <div class="metric-head">
            <span class="metric-label">{{ item.label }}</span>
            <span class="metric-icon"><el-icon :size="18"><component :is="item.icon" /></el-icon></span>
          </div>
          <div class="metric-value">{{ item.value }}</div>
          <div class="metric-note">{{ item.note }}</div>
        </div>
      </div>

      <div class="chart-grid">
        <div class="panel-card chart-card chart-wide">
          <div class="card-head">
            <h3 class="card-title">抓拍 / 告警趋势</h3>
            <el-tag size="small" effect="plain" round>按日聚合</el-tag>
          </div>
          <BaseChart :option="trendOption" height="290px" />
        </div>

        <div class="panel-card chart-card">
          <div class="card-head">
            <h3 class="card-title">告警类型分布</h3>
            <span class="muted chart-meta">按告警类型</span>
          </div>
          <BaseChart :option="typeOption" height="285px" />
        </div>

        <div class="panel-card chart-card">
          <div class="card-head">
            <h3 class="card-title">告警状态分布</h3>
            <span class="muted chart-meta">处置进度</span>
          </div>
          <BaseChart :option="statusOption" height="285px" />
        </div>

        <div class="panel-card chart-card chart-wide">
          <div class="card-head">
            <h3 class="card-title">通道抓拍排行</h3>
            <span class="muted chart-meta">TOP 20</span>
          </div>
          <BaseChart :option="rankOption" height="290px" />
        </div>
      </div>

      <div class="data-source-note">
        <el-icon><InfoFilled /></el-icon>
        <span>统计口径：抓拍按 capture_time、告警按 alarm_time 聚合，数据来源为本地 MySQL 已同步数据。</span>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import {
  Aim, Bell, Camera, CircleCheck, InfoFilled, Loading, Warning,
} from '@element-plus/icons-vue'
import BaseChart from './BaseChart.vue'
import { statsApi } from '@/api'
import { exportCsv } from '@/utils/csv'
import { formatNumber, formatPercent } from '@/utils/format'
import { ALARM_STATUS_OPTIONS, ALARM_TYPE_OPTIONS, labelOf } from '@/utils/dict'

const props = defineProps({
  start: { type: String, default: '' },
  end: { type: String, default: '' },
  channelId: { type: [Number, String], default: null },
})

const loading = ref(false)
const error = ref('')
const overview = ref({})
const trend = ref([])
const distribution = ref({ byType: [], byStatus: [] })
const rank = ref([])
let requestSeq = 0

function params() {
  const value = {}
  if (props.start) value.start = props.start
  if (props.end) value.end = props.end
  if (props.channelId !== null && props.channelId !== undefined && props.channelId !== '') {
    value.channelId = props.channelId
  }
  return value
}

async function load() {
  const seq = ++requestSeq
  loading.value = true
  error.value = ''
  try {
    const [overviewData, trendData, distributionData, rankData] = await Promise.all([
      statsApi.overview(params()),
      statsApi.trend(params()),
      statsApi.distribution(params()),
      statsApi.rank(params()),
    ])
    if (seq !== requestSeq) return
    overview.value = overviewData || {}
    trend.value = Array.isArray(trendData) ? trendData : []
    distribution.value = {
      byType: Array.isArray(distributionData?.byType) ? distributionData.byType : [],
      byStatus: Array.isArray(distributionData?.byStatus) ? distributionData.byStatus : [],
    }
    rank.value = Array.isArray(rankData) ? rankData : []
  } catch (e) {
    if (seq === requestSeq) error.value = e.message || '请稍后重试'
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

const cards = computed(() => [
  {
    key: 'capture',
    label: '抓拍总数',
    value: formatNumber(overview.value.captureCount, 0),
    note: '所选范围累计抓拍',
    icon: Camera,
    tone: 'blue',
  },
  {
    key: 'alarm',
    label: '告警总数',
    value: formatNumber(overview.value.alarmCount, 0),
    note: '含待处理与已处置',
    icon: Bell,
    tone: 'red',
  },
  {
    key: 'pending',
    label: '待处理告警',
    value: formatNumber(overview.value.pendingCount, 0),
    note: '等待值班员响应',
    icon: Warning,
    tone: 'amber',
  },
  {
    key: 'processing',
    label: '处理中告警',
    value: formatNumber(overview.value.processingCount, 0),
    note: '已进入处置流程',
    icon: Loading,
    tone: 'violet',
  },
  {
    key: 'hit',
    label: '人脸命中率',
    value: formatPercent(overview.value.faceHitRate),
    note: '白名单 / 黑名单命中占比',
    icon: Aim,
    tone: 'teal',
  },
  {
    key: 'close',
    label: '告警办结率',
    value: formatPercent(overview.value.alarmCloseRate),
    note: '已处理 + 已忽略 ÷ 告警总数',
    icon: CircleCheck,
    tone: 'green',
  },
])

function emptyGraphic(hasData) {
  if (hasData) return []
  return [{
    type: 'text',
    left: 'center',
    top: 'middle',
    style: { text: '暂无数据', fill: '#9aa8ba', fontSize: 14 },
  }]
}

const trendOption = computed(() => {
  const dates = trend.value.map((item) => String(item.date || '').slice(5))
  const capture = trend.value.map((item) => Number(item.captureCount || 0))
  const alarms = trend.value.map((item) => Number(item.alarmCount || 0))
  const hasData = trend.value.length > 0
  return {
    color: ['#2563eb', '#ef6b6b'],
    tooltip: { trigger: 'axis', axisPointer: { type: 'line' } },
    legend: { top: 2, right: 6, itemWidth: 12, itemHeight: 8, textStyle: { color: '#64748b' } },
    grid: { left: 48, right: 20, top: 42, bottom: 28 },
    xAxis: {
      type: 'category',
      data: dates,
      boundaryGap: false,
      axisLine: { lineStyle: { color: '#dbe3ee' } },
      axisLabel: { color: '#7b8799', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      splitLine: { lineStyle: { color: '#eef2f7' } },
      axisLabel: { color: '#7b8799', fontSize: 11 },
    },
    series: [
      {
        name: '抓拍',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        data: capture,
        areaStyle: { color: 'rgba(37, 99, 235, 0.08)' },
      },
      {
        name: '告警',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        data: alarms,
      },
    ],
    graphic: emptyGraphic(hasData),
  }
})

const typeOption = computed(() => {
  const data = distribution.value.byType.map((item) => ({
    name: labelOf(ALARM_TYPE_OPTIONS, item.alarm_type),
    value: Number(item.count || 0),
  }))
  return {
    color: ['#ef6b6b', '#f3b24d', '#60a5fa', '#a78bfa'],
    tooltip: { trigger: 'item', formatter: '{b}<br/>{c} 条（{d}%）' },
    legend: { bottom: 4, left: 'center', itemWidth: 10, itemHeight: 8, textStyle: { color: '#64748b', fontSize: 11 } },
    series: [{
      type: 'pie',
      radius: ['44%', '67%'],
      center: ['50%', '43%'],
      padAngle: 2,
      itemStyle: { borderRadius: 5 },
      label: { show: data.length > 0, formatter: '{b}\n{d}%', color: '#64748b', fontSize: 11 },
      data,
    }],
    graphic: emptyGraphic(data.length > 0),
  }
})

const statusOption = computed(() => {
  const data = distribution.value.byStatus.map((item) => ({
    name: labelOf(ALARM_STATUS_OPTIONS, item.status),
    value: Number(item.count || 0),
  }))
  return {
    color: ['#ef6b6b', '#f3b24d', '#34b37e', '#94a3b8'],
    tooltip: { trigger: 'item', formatter: '{b}<br/>{c} 条（{d}%）' },
    legend: { bottom: 4, left: 'center', itemWidth: 10, itemHeight: 8, textStyle: { color: '#64748b', fontSize: 11 } },
    series: [{
      type: 'pie',
      radius: ['44%', '67%'],
      center: ['50%', '43%'],
      padAngle: 2,
      itemStyle: { borderRadius: 5 },
      label: { show: data.length > 0, formatter: '{b}\n{d}%', color: '#64748b', fontSize: 11 },
      data,
    }],
    graphic: emptyGraphic(data.length > 0),
  }
})

const rankOption = computed(() => {
  const items = [...rank.value].reverse()
  const names = items.map((item) => item.channel_name || `通道 ${item.channel_id}`)
  const values = items.map((item) => Number(item.capture_count || 0))
  return {
    color: ['#4f8df7'],
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 110, right: 34, top: 18, bottom: 22 },
    xAxis: {
      type: 'value',
      minInterval: 1,
      splitLine: { lineStyle: { color: '#eef2f7' } },
      axisLabel: { color: '#7b8799', fontSize: 11 },
    },
    yAxis: {
      type: 'category',
      data: names,
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { color: '#526174', fontSize: 11, width: 95, overflow: 'truncate' },
    },
    series: [{
      name: '抓拍数',
      type: 'bar',
      data: values,
      barWidth: 14,
      itemStyle: { borderRadius: [0, 6, 6, 0] },
      label: { show: true, position: 'right', color: '#64748b', fontSize: 11 },
    }],
    graphic: emptyGraphic(items.length > 0),
  }
})

function exportOverview() {
  const o = overview.value
  exportCsv(
    `统计概览_${props.start || '全部'}_${props.end || '全部'}.csv`,
    [
      { label: '开始日期', value: 'startDate' },
      { label: '结束日期', value: 'endDate' },
      { label: '抓拍总数', value: 'captureCount' },
      { label: '告警总数', value: 'alarmCount' },
      { label: '待处理', value: 'pendingCount' },
      { label: '处理中', value: 'processingCount' },
      { label: '已处理', value: 'handledCount' },
      { label: '已忽略', value: 'ignoredCount' },
      { label: '人脸命中率(%)', value: 'faceHitRate' },
      { label: '告警办结率(%)', value: 'alarmCloseRate' },
    ],
    [o],
  )
}

watch(() => [props.start, props.end, props.channelId], load, { immediate: true })

defineExpose({ reload: load, exportOverview })
</script>

<style scoped>
.stats-panel {
  min-height: 320px;
}

.stats-error {
  margin-bottom: 16px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 16px;
}

.metric-card {
  position: relative;
  min-height: 122px;
  padding: 16px 17px;
  overflow: hidden;
}

.metric-card::after {
  position: absolute;
  right: -22px;
  bottom: -28px;
  width: 92px;
  height: 92px;
  border-radius: 50%;
  background: currentColor;
  content: "";
  opacity: 0.08;
}

.metric-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.metric-label {
  color: #7b8799;
  font-size: 12px;
}

.metric-icon {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  color: currentColor;
  border-radius: 9px;
  background: currentColor;
  background: color-mix(in srgb, currentColor 10%, #fff);
}

.metric-value {
  margin-top: 9px;
  color: #172033;
  font-size: 27px;
  font-weight: 750;
  line-height: 1;
  letter-spacing: -0.5px;
}

.metric-note {
  margin-top: 9px;
  color: #9aa6b6;
  font-size: 10px;
}

.tone-blue { color: #2563eb; }
.tone-red { color: #ef6b6b; }
.tone-amber { color: #e79a26; }
.tone-violet { color: #8b6ee8; }
.tone-teal { color: #1c9c9a; }
.tone-green { color: #28a56b; }

.chart-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.chart-card {
  min-width: 0;
  padding: 8px 16px 16px;
}

.chart-wide {
  grid-column: span 2;
}

.chart-meta {
  font-size: 11px;
}

.data-source-note {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 16px;
  color: #8d99aa;
  font-size: 11px;
}

@media (max-width: 1200px) {
  .stats-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .chart-grid {
    grid-template-columns: 1fr;
  }

  .chart-wide {
    grid-column: auto;
  }
}
</style>
