const store = require('../../services/store')
const format = require('../../utils/format')

Page({
  data: {
    orders: [],
    activeTab: 'all',
    tabs: [
      { key: 'all', label: '全部' },
      { key: 'pending_payment', label: '待付款' },
      { key: 'pending_accept', label: '待接单' },
      { key: 'preparing', label: '备货中' },
      { key: 'delivering', label: '配送中' },
      { key: 'ready_pickup', label: '待自提' },
      { key: 'completed', label: '已完成' },
      { key: 'refunded', label: '已退款' }
    ]
  },
  onLoad(options) {
    if (options && options.status) {
      const exists = this.data.tabs.some((t) => t.key === options.status)
      if (exists) this.setData({ activeTab: options.status })
    }
  },
  onShow() {
    store.sweepExpiredOrders()
    this.refreshList()
  },
  loadOrders() {
    let list = store.getAllOrders()
    return list.map((o) => Object.assign({}, o, {
      statusMeta: format.statusMeta(o.status),
      timeText: format.shortDateTime(o.createdAt),
      amountText: format.moneyShort(o.payAmount)
    }))
  },
  onTabTap(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ activeTab: key })
    this.refreshList()
  },
  refreshList() {
    const list = this.loadOrders()
    const filtered = this.data.activeTab === 'all' ? list : list.filter((o) => o.status === this.data.activeTab)
    this.setData({ orders: filtered })
  },
  onTapOrder(e) {
    wx.navigateTo({ url: '/pages/order-detail/index?id=' + e.currentTarget.dataset.id })
  },
  onPayOrder(e) {
    const orderId = e.currentTarget.dataset.id
    const config = require('../../config/index')
    if (config.mockPayment) {
      const result = store.payOrder(orderId)
      if (result.success) {
        wx.showToast({ title: '支付成功', icon: 'success' })
        store.sweepExpiredOrders()
        this.refreshList()
      }
    } else {
      wx.showToast({ title: '模拟支付成功', icon: 'success' })
    }
  },
  onCancelOrder(e) {
    const orderId = e.currentTarget.dataset.id
    wx.showModal({ title: '取消订单', content: '确定取消此订单吗？', success: (res) => {
      if (res.confirm) {
        store.cancelOrder(orderId, '用户取消')
        this.refreshList()
      }
    }})
  }
})
