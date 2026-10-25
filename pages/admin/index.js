const store = require('../../services/store')
const format = require('../../utils/format')

Page({
  data: {
    dashboard: {
      businessDate: '',
      intervalLabel: '',
      orderCount: 0,
      revenueText: '0.00',
      pendingCount: 0,
      topSkus: []
    },
    settings: {},
    counts: { pendingAccept: 0, preparing: 0, delivering: 0, readyPickup: 0 },
    recentOrders: [],
    templates: []
  },

  onShow() {
    store.sweepExpiredOrders()
    this.refresh()
  },

  refresh() {
    const dashboard = store.getDashboard()
    const orders = store.getAllOrders()
    const counts = {
      pendingAccept: orders.filter((o) => o.status === 'pending_accept').length,
      preparing: orders.filter((o) => o.status === 'preparing').length,
      delivering: orders.filter((o) => o.status === 'delivering').length,
      readyPickup: orders.filter((o) => o.status === 'ready_pickup').length
    }
    const recentOrders = orders
      .filter((o) => ['pending_accept', 'preparing', 'delivering', 'ready_pickup'].includes(o.status))
      .slice(0, 3)
      .map((o) => this.decorate(o))

    const templates = store.getCouponTemplates().map((tpl) => ({
      id: tpl.id,
      name: tpl.name,
      ruleText: this.ruleText(tpl)
    }))

    this.setData({
      dashboard: Object.assign({}, dashboard, { revenueText: format.money(dashboard.revenue) }),
      settings: store.getSettings(),
      counts,
      recentOrders,
      templates
    })
  },

  decorate(order) {
    const meta = format.statusMeta(order.status)
    const first = order.items[0]
    return Object.assign({}, order, {
      statusLabel: meta.label,
      statusTone: meta.tone,
      typeLabel: order.type === 'delivery' ? '配送' : '自提',
      timeText: format.dateTime(order.createdAt),
      amountText: format.money(order.payAmount),
      summary: first ? first.name + ' ' + first.skuName + (order.items.length > 1 ? ' 等' + order.items.length + '件' : '') : '',
      totalQty: order.items.reduce((s, i) => s + i.qty, 0)
    })
  },

  ruleText(tpl) {
    if (tpl.type === 'delivery') return '免配送费'
    const scopeText = tpl.scope === 'selfpickup' ? '（限自提）' : ''
    if (tpl.threshold > 0) return '满 ¥' + format.moneyShort(tpl.threshold) + ' 减 ¥' + format.moneyShort(tpl.amount) + scopeText
    return '立减 ¥' + format.moneyShort(tpl.amount) + scopeText
  },

  onTogglePaused(e) {
    const paused = e.detail.value
    store.updateSettings({ paused })
    this.setData({ 'settings.paused': paused })
    wx.showToast({ title: paused ? '已暂停接单' : '已恢复接单', icon: 'none' })
  },

  onTapOrders() { wx.navigateTo({ url: '/pages/admin/orders/index' }) },
  onTapProducts() { wx.navigateTo({ url: '/pages/admin/products/index' }) },
  onTapSettings() { wx.navigateTo({ url: '/pages/admin/settings/index' }) },

  onTapOrder(e) {
    wx.navigateTo({ url: '/pages/admin/orders/detail/index?id=' + e.currentTarget.dataset.id })
  },

  onAccept(e) {
    const id = e.currentTarget.dataset.id
    const result = store.acceptOrder(id)
    if (!result.success) {
      wx.showToast({ title: result.reason || '操作失败', icon: 'none' })
      return
    }
    this.refresh()
    wx.showToast({ title: '已接单，开始备货', icon: 'none' })
  },

  onIssueCoupon(e) {
    const id = e.currentTarget.dataset.id
    const result = store.issueCoupon(id)
    if (!result.success) {
      wx.showToast({ title: result.reason || '发放失败', icon: 'none' })
      return
    }
    wx.showToast({ title: '已发放到用户券包', icon: 'none' })
  }
})
