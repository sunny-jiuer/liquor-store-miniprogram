const store = require('../../services/store')
const format = require('../../utils/format')
const config = require('../../config/index')

Page({
  data: { order: null },
  onLoad(options) {
    store.sweepExpiredOrders()
    const order = store.getOrder(options.id)
    if (!order) { wx.showToast({ title: '订单不存在', icon: 'none' }); return }
    this.setData({ order })
    this.renderOrder(order)
  },
  renderOrder(order) {
    const meta = format.statusMeta(order.status)
    const progress = this.buildTimeline(order)
    // WXML 不支持函数调用，手机号脱敏在 JS 侧完成
    const addressPhoneMasked = order.address ? format.maskPhone(order.address.phone) : ''
    this.setData({ order: Object.assign({}, order, { statusMeta: meta, progress, addressPhoneMasked }) })
  },
  buildTimeline(order) {
    const steps = order.timeline || []
    return steps.map((s) => Object.assign({}, s, { timeText: format.shortDateTime(s.time) }))
  },
  onCallStore() {
    wx.makePhoneCall({ phoneNumber: config.supportPhone })
  },
  onCopyCode() {
    if (this.data.order && this.data.order.pickupCode) {
      wx.setClipboardData({ data: this.data.order.pickupCode })
      wx.showToast({ title: '取货码已复制', icon: 'success' })
    }
  }
})
