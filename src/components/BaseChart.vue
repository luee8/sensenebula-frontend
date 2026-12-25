<template>
  <div ref="chartRef" class="chart-box" :style="{ height }"></div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  option: { type: Object, default: () => ({}) },
  height: { type: String, default: '300px' },
})

const chartRef = ref()
let chart = null
let observer = null

function render() {
  if (!chartRef.value) return
  if (!chart) {
    chart = echarts.init(chartRef.value)
  }
  chart.setOption(props.option || {}, true)
}

onMounted(async () => {
  await nextTick()
  render()
  if (window.ResizeObserver && chartRef.value) {
    observer = new ResizeObserver(() => chart?.resize())
    observer.observe(chartRef.value)
  }
  window.addEventListener('resize', handleResize)
})

function handleResize() {
  chart?.resize()
}

watch(() => props.option, async () => {
  await nextTick()
  render()
}, { deep: true })

onBeforeUnmount(() => {
  observer?.disconnect()
  window.removeEventListener('resize', handleResize)
  chart?.dispose()
  chart = null
})
</script>
