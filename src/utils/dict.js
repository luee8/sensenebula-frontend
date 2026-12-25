export const MATCH_RESULT_OPTIONS = [
  { value: 'WHITE', label: '白名单命中', tag: 'success' },
  { value: 'BLACK', label: '黑名单命中', tag: 'danger' },
  { value: 'STRANGER', label: '陌生人', tag: 'warning' },
  { value: 'NO_MATCH', label: '未命中', tag: 'info' },
  { value: 'UNKNOWN', label: '未知', tag: 'info' },
]

export const ALARM_TYPE_OPTIONS = [
  { value: 'FACE_BLACKLIST', label: '名单库告警', tag: 'danger' },
  { value: 'FACE_STRANGER', label: '陌生人告警', tag: 'warning' },
  { value: 'FACE_WHITELIST', label: '白名单告警', tag: 'success' },
]

export const ALARM_STATUS_OPTIONS = [
  { value: 'PENDING', label: '待处理', tag: 'danger' },
  { value: 'PROCESSING', label: '处理中', tag: 'warning' },
  { value: 'HANDLED', label: '已处理', tag: 'success' },
  { value: 'IGNORED', label: '已忽略', tag: 'info' },
]

export const LIBRARY_TYPE_OPTIONS = [
  { value: 'WHITE', label: '白名单库', tag: 'success' },
  { value: 'BLACK', label: '黑名单库', tag: 'danger' },
  { value: 'STRANGER', label: '陌生人库', tag: 'warning' },
]

export const SYNC_STATUS_OPTIONS = [
  { value: 0, label: '未同步', tag: 'info' },
  { value: 1, label: '已同步', tag: 'success' },
  { value: 2, label: '同步失败', tag: 'danger' },
]

export const DEVICE_TYPE_OPTIONS = [
  { value: 'EDGE_NODE', label: '边缘节点', tag: 'primary' },
  { value: 'CAMERA', label: '摄像头', tag: 'info' },
]

export const ROLE_OPTIONS = [
  { value: 'ADMIN', label: '系统管理员', tag: 'danger' },
  { value: 'GUARD', label: '值班员', tag: 'warning' },
  { value: 'VIEWER', label: '保卫处管理者', tag: 'info' },
]

export function optionOf(list, value) {
  return list.find((item) => item.value === value) || { label: value || '--', tag: 'info' }
}

export function tagType(list, value) {
  return optionOf(list, value).tag || 'info'
}

export function labelOf(list, value) {
  return optionOf(list, value).label || value || '--'
}

export function genderLabel(value) {
  if (value === 'MALE') return '男'
  if (value === 'FEMALE') return '女'
  return '未知'
}
