const store = require('../../../services/store')
const biz = require('../../../utils/business-time')

function parseClock(text) {
  const parts = String(text || '00:00').split(':')
  return Number(parts[0]) * 60 + Number(parts[1] || 0)
}

Page({
  data: {
    form: {},
    openStartText: '',
    openEndText: '',
    openEndNextDay: false,
    serviceStartText: '',
    serviceEndText: '',
    nightStartText: '',
    saving: false
  },

  onShow() {
    this.loadForm()
  },

  loadForm() {
    const settings = store.getSettings()
    this.setData({
      form: JSON.parse(JSON.stringify(settings)),
      openStartText: biz.formatClock(settings.openStartMin),
      openEndText: biz.formatClock(settings.openEndMin),
      openEndNextDay: settings.openEndMin >= 1440,
      serviceStartText: biz.formatClock(settings.customerServiceStartMin),
      serviceEndText: biz.formatClock(settings.customerServiceEndMin),
      nightStartText: biz.formatClock(settings.nightStartMin)
    })
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ ['form.' + field]: e.detail.value })
  },

  onNumberInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ ['form.' + field]: e.detail.value })
  },

  onTimeChange(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [field]: e.detail.value })
    if (field === 'openEndText') {
      this.setData({ openEndNextDay: parseClock(e.detail.value) <= parseClock(this.data.openStartText) })
    }
    if (field === 'openStartText') {
      this.setData({ openEndNextDay: parseClock(this.data.openEndText) <= parseClock(e.detail.value) })
    }
  },

  onTogglePaused(e) {
    this.setData({ 'form.paused': e.detail.value })
  },

  onToggleNightFee(e) {
    this.setData({ 'form.nightFeeEnabled': e.detail.value })
  },

  onSave() {
    const form = this.data.form
    const storeName = String(form.storeName || '').trim()
    const address = String(form.address || '').trim()
    const phone = String(form.phone || '').trim()
    if (!storeName || !address || !phone) {
      wx.showToast({ title: '请填写完整的门店信息', icon: 'none' })
      return
    }

    const openStartMin = parseClock(this.data.openStartText)
    let openEndMin = parseClock(this.data.openEndText)
    if (openEndMin <= openStartMin) openEndMin += 1440

    const serviceStartMin = parseClock(this.data.serviceStartText)
    let serviceEndMin = parseClock(this.data.serviceEndText)
    if (serviceEndMin <= serviceStartMin) serviceEndMin += 1440

    const deliveryRadiusKm = Number(form.deliveryRadiusKm)
    const minOrder = Number(form.minOrder)
    const deliveryFee = Number(form.deliveryFee)
    const freeDeliveryThreshold = Number(form.freeDeliveryThreshold)
    const nightFee = Number(form.nightFee)

    if (!(deliveryRadiusKm > 0 && deliveryRadiusKm <= 10)) {
      wx.showToast({ title: '配送半径需在 0-10 公里', icon: 'none' })
      return
    }
    if (!(minOrder >= 0) || !(deliveryFee >= 0) || !(freeDeliveryThreshold >= minOrder) || !(nightFee >= 0)) {
      wx.showToast({ title: '配送价格设置不合理', icon: 'none' })
      return
    }

    this.setData({ saving: true })
    store.updateSettings({
      storeName,
      address,
      phone,
      paused: Boolean(form.paused),
      openStartMin,
      openEndMin,
      deliveryRadiusKm,
      minOrder,
      deliveryFee,
      freeDeliveryThreshold,
      nightFee,
      nightFeeEnabled: Boolean(form.nightFeeEnabled),
      nightStartMin: parseClock(this.data.nightStartText),
      customerServiceStartMin: serviceStartMin,
      customerServiceEndMin: serviceEndMin
    })
    this.setData({ saving: false })
    this.loadForm()
    wx.showToast({ title: '设置已保存', icon: 'success' })
  },

  onResetData() {
    wx.showModal({
      title: '重置演示数据',
      content: '将恢复商品、优惠券、地址与演示订单，门店设置也会还原为默认值。',
      success: (res) => {
        if (!res.confirm) return
        store.resetDatabase()
        this.loadForm()
        wx.showToast({ title: '已重置', icon: 'success' })
      }
    })
  }
})
