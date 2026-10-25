const DAY_MS = 24 * 60 * 60 * 1000

function pad(value) {
  return String(value).padStart(2, '0')
}

function startOfLocalDay(date) {
  const next = new Date(date.getTime())
  next.setHours(0, 0, 0, 0)
  return next
}

function addDays(date, days) {
  return new Date(date.getTime() + days * DAY_MS)
}

function dateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function shortDate(date) {
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function formatClock(minutes) {
  const normalized = ((minutes % 1440) + 1440) % 1440
  return `${pad(Math.floor(normalized / 60))}:${pad(normalized % 60)}`
}

// 展示营业/客服时间段，跨天结束时间标记次日
function formatClockRange(startMin, endMin) {
  let endText
  if (endMin === 1440) endText = '24:00'
  else if (endMin > 1440) endText = formatClock(endMin) + '（次日）'
  else endText = formatClock(endMin)
  return formatClock(startMin) + ' - ' + endText
}

function localMinutes(date) {
  return date.getHours() * 60 + date.getMinutes()
}

function dateAtMinutes(day, minutes) {
  const next = startOfLocalDay(day)
  next.setMinutes(minutes)
  return next
}

function dayLabel(date, now) {
  const target = dateKey(date)
  const today = dateKey(now)
  const tomorrow = dateKey(addDays(now, 1))
  if (target === today) return '今天'
  if (target === tomorrow) return '明天'
  return `${pad(date.getMonth() + 1)}月${pad(date.getDate())}日`
}

function getBusinessState(now, settings) {
  const current = now || new Date()
  const startMin = settings.openStartMin
  const endMin = settings.openEndMin
  const nowMinutes = localMinutes(current)
  const today = startOfLocalDay(current)
  let isOpen = false
  let businessDay = today
  let windowStart = dateAtMinutes(today, startMin)
  let windowEnd = dateAtMinutes(today, endMin)

  if (endMin > 1440) {
    const overflow = endMin - 1440
    if (nowMinutes <= overflow) {
      businessDay = addDays(today, -1)
      windowStart = dateAtMinutes(businessDay, startMin)
      windowEnd = dateAtMinutes(businessDay, endMin)
      isOpen = nowMinutes < overflow
    } else if (nowMinutes >= startMin) {
      businessDay = today
      windowStart = dateAtMinutes(today, startMin)
      windowEnd = dateAtMinutes(today, endMin)
      isOpen = true
    } else {
      businessDay = today
      windowStart = dateAtMinutes(today, startMin)
      windowEnd = dateAtMinutes(today, endMin)
    }
  } else {
    isOpen = nowMinutes >= startMin && nowMinutes < endMin
    windowStart = dateAtMinutes(today, startMin)
    windowEnd = dateAtMinutes(today, endMin)
  }

  if (settings.paused) isOpen = false

  let nextOpen
  if (isOpen) {
    nextOpen = windowStart
  } else if (nowMinutes < startMin) {
    nextOpen = dateAtMinutes(today, startMin)
  } else if (endMin > 1440 && nowMinutes > (endMin - 1440)) {
    nextOpen = dateAtMinutes(today, startMin)
  } else if (endMin <= 1440 && nowMinutes >= endMin) {
    nextOpen = dateAtMinutes(addDays(today, 1), startMin)
  } else if (endMin > 1440 && nowMinutes >= startMin) {
    nextOpen = dateAtMinutes(today, startMin)
  } else {
    nextOpen = dateAtMinutes(addDays(today, 1), startMin)
  }

  const isoEnd = new Date(windowEnd.getTime())
  if (endMin > 1440) {
    isoEnd.setDate(isoEnd.getDate())
  }

  return {
    isOpen,
    paused: Boolean(settings.paused),
    statusText: settings.paused ? '已暂停接单' : (isOpen ? '营业中' : '已打烊'),
    nextOpenText: `${dayLabel(nextOpen, current)} ${formatClock(startMin)}`,
    businessDate: dateKey(businessDay),
    windowStart,
    windowEnd: isoEnd,
    intervalLabel: `${shortDate(windowStart)} ${formatClock(startMin)} ～ ${shortDate(windowEnd)} ${formatClock(endMin)}`,
    nowMinutes
  }
}

function isNightTime(now, settings) {
  if (!settings.nightFeeEnabled) return false
  const minutes = localMinutes(now || new Date())
  const nightStart = settings.nightStartMin || 1320
  return minutes >= nightStart || minutes < 360
}

function estimateDeliveryMinutes(distanceKm) {
  if (distanceKm <= 1.5) return 30
  if (distanceKm <= 3) return 45
  return 55
}

function nextPickupWindow(now, settings) {
  const current = now || new Date()
  const state = getBusinessState(current, settings)
  if (state.isOpen) {
    return { start: state.windowStart, end: state.windowEnd }
  }
  const today = startOfLocalDay(current)
  let start = dateAtMinutes(today, settings.openStartMin)
  if (current >= start) {
    start = dateAtMinutes(addDays(today, 1), settings.openStartMin)
  }
  const end = new Date(start.getTime() + (settings.openEndMin - settings.openStartMin) * 60000)
  return { start, end }
}

function getPickupSlots(now, settings, limit) {
  const current = now || new Date()
  const max = limit || 8
  const windowInfo = nextPickupWindow(current, settings)
  const state = getBusinessState(current, settings)
  let cursor = Math.max(windowInfo.start.getTime(), current.getTime() + 30 * 60000)
  const halfHour = 30 * 60000
  cursor = Math.ceil(cursor / halfHour) * halfHour
  const slots = []
  while (cursor < windowInfo.end.getTime() && slots.length < max) {
    const date = new Date(cursor)
    slots.push({
      timestamp: cursor,
      value: String(cursor),
      label: `${dayLabel(date, current)} ${pad(date.getHours())}:${pad(date.getMinutes())}`,
      shortLabel: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
      isTomorrow: dateKey(date) !== dateKey(current)
    })
    cursor += halfHour
  }
  if (!slots.length) {
    const fallback = state.isOpen ? addDays(windowInfo.start, 1) : windowInfo.start
    const date = new Date(fallback)
    slots.push({
      timestamp: fallback.getTime(),
      value: String(fallback.getTime()),
      label: `${dayLabel(date, current)} ${pad(date.getHours())}:${pad(date.getMinutes())}`,
      shortLabel: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
      isTomorrow: dateKey(date) !== dateKey(current)
    })
  }
  return slots
}

function distanceKm(from, to) {
  const earth = 6371
  const radians = (value) => value * Math.PI / 180
  const dLat = radians(to.latitude - from.latitude)
  const dLng = radians(to.longitude - from.longitude)
  const lat1 = radians(from.latitude)
  const lat2 = radians(to.latitude)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return Math.round(earth * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 1.25 * 10) / 10
}

module.exports = {
  DAY_MS,
  pad,
  startOfLocalDay,
  addDays,
  dateKey,
  shortDate,
  formatClock,
  formatClockRange,
  localMinutes,
  getBusinessState,
  isNightTime,
  estimateDeliveryMinutes,
  getPickupSlots,
  nextPickupWindow,
  distanceKm,
  dayLabel
}
