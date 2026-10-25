const ORDER_STATUS = {
  pending_payment: { label: '待付款', tone: 'amber' },
  pending_accept: { label: '待接单', tone: 'amber' },
  preparing: { label: '备货中', tone: 'green' },
  delivering: { label: '配送中', tone: 'green' },
  ready_pickup: { label: '待自提', tone: 'green' },
  completed: { label: '已完成', tone: 'muted' },
  cancelled: { label: '已取消', tone: 'muted' },
  closed: { label: '已关闭', tone: 'muted' },
  refunding: { label: '退款中', tone: 'wine' },
  refund_failed: { label: '退款失败', tone: 'wine' },
  refunded: { label: '已退款', tone: 'muted' },
  delivery_exception: { label: '配送异常', tone: 'wine' },
  pending_manual: { label: '待人工确认', tone: 'wine' }
}

function money(value) {
  return (Math.round((Number(value) || 0) * 100) / 100).toFixed(2)
}

function moneyShort(value) {
  const amount = Math.round((Number(value) || 0) * 100) / 100
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2)
}

function priceParts(value) {
  const text = money(value)
  const parts = text.split('.')
  return { integer: parts[0], decimal: parts[1] }
}

function pad(value) {
  return String(value).padStart(2, '0')
}

function dateTime(timestamp) {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function shortDateTime(timestamp) {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function maskPhone(phone) {
  const text = String(phone || '')
  if (text.length < 7) return text
  return `${text.slice(0, 3)}****${text.slice(-4)}`
}

function statusMeta(status) {
  return ORDER_STATUS[status] || { label: status || '未知状态', tone: 'muted' }
}

function greeting() {
  const hour = new Date().getHours()
  if (hour < 6) return '夜深了'
  if (hour < 11) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
}

module.exports = {
  ORDER_STATUS,
  money,
  moneyShort,
  priceParts,
  dateTime,
  shortDateTime,
  maskPhone,
  statusMeta,
  greeting,
  pad
}
