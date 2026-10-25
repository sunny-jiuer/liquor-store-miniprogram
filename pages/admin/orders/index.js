const store = require('../../../services/store')
const format = require('../../../utils/format')

const TABS = [
  { key: 'all', label: '全部' },
  { key: 'pending_accept', label: '待接单' },
  { key: 'preparing', label: '备货中' },
  { key: 'delivering', label: '配送中' },
  { key: 'ready_pickup', label: '待自提' },
  { key: 'completed', label: '已完成' },
  { key: 'cancelled', label: '已取消' },
  { key: 'refunded', label: '已退款' }
]

Page({
  data: {
    tabs: TABS,
    activeTab: 'all',
    dateFilter: '',
    today: '',
    orders: []
  },

  onShow() {
    store.sweepExpiredOrders()
    this.setData({ today: store.getDashboard().businessDate })
    this.refresh()
  },

  refresh() {
    let all = store.getAdminOrders()
    if (this.data.dateFilter) {
      all = all.filter((o) => o.businessDate === this.data.dateFilter)
    }
    const tabs = TABS.map((tab) => Object.assign({}, tab, {
      count: this.filter(all, tab.key).length
    }))
    const orders = this.filter(all, this.data.activeTab).map((o) => this.decorate(o))
    this.setData({ tabs, orders })
  },

  onDateChange(e) {
    this.setData({ dateFilter: e.detail.value })
    this.refresh()
  },

  onClearDate() {
    this.setData({ dateFilter: '' })
    this.refresh()
  },

  onPickToday() {
    if (!this.data.today) return
    this.setData({ dateFilter: this.data.today })
    this.refresh()
  },

  filter(list, key) {
    if (key === 'all') return list
    if (key === 'cancelled') return list.filter((o) => o.status === 'cancelled' || o.status === 'closed')
    return list.filter((o) => o.status === key)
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
      summary: first ? first.name + ' ' + first.skuName : '',
      totalQty: order.items.reduce((s, i) => s + i.qty, 0),
      customerPhone: order.address ? order.address.phone : ''
    })
  },

  onSwitchTab(e) {
    this.setData({ activeTab: e.currentTarget.dataset.key })
    this.refresh()
  },

  onTapOrder(e) {
    wx.navigateTo({ url: '/pages/admin/orders/detail/index?id=' + e.currentTarget.dataset.id })
  },

  onCall(e) {
    const phone = e.currentTarget.dataset.phone
    if (phone) wx.makePhoneCall({ phoneNumber: phone })
  },

  onAccept(e) {
    const id = e.currentTarget.dataset.id
    const result = store.acceptOrder(id)
    this.afterAction(result, '已接单，开始备货')
  },

  onReject(e) {
    const id = e.currentTarget.dataset.id
    wx.showActionSheet({
      itemList: ['商品售罄', '门店打烊', '超出配送范围', '无法联系到顾客'],
      success: (res) => {
        const reason = ['商品售罄', '门店打烊', '超出配送范围', '无法联系到顾客'][res.tapIndex]
        const result = store.rejectOrder(id, reason)
        this.afterAction(result, '已拒单并退款')
      }
    })
  },

  onMarkReady(e) {
    const result = store.markReady(e.currentTarget.dataset.id)
    this.afterAction(result, '已备货完成')
  },

  onPickedUp(e) {
    const result = store.markPickedUp(e.currentTarget.dataset.id)
    this.afterAction(result, '骑手已取货')
  },

  onDelivered(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认送达',
      content: '确认骑手已将商品送达顾客？',
      success: (res) => {
        if (!res.confirm) return
        const result = store.markDelivered(id)
        this.afterAction(result, '订单已完成')
      }
    })
  },

  afterAction(result, successText) {
    if (!result.success) {
      wx.showToast({ title: result.reason || '操作失败', icon: 'none' })
      return
    }
    this.refresh()
    wx.showToast({ title: successText, icon: 'none' })
  }
})
