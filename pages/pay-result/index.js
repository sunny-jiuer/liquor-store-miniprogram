const store = require('../../services/store')
const format = require('../../utils/format')

Page({
  data: {
    order: null,
    success: true
  },
  onLoad(options) {
    const order = store.getOrder(options.orderId)
    if (order) {
      // WXML 不支持函数调用，小计金额在 JS 侧格式化
      const items = order.items.map((item) => Object.assign({}, item, {
        amountText: format.money(item.price * item.qty)
      }))
      this.setData({ order: Object.assign({}, order, { items }), success: options.success === 'true' })
    } else {
      wx.showToast({ title: '订单不存在', icon: 'none' })
      setTimeout(() => { wx.switchTab({ url: '/pages/home/index' }) }, 1200)
    }
  },
  onCheckOrder() {
    wx.navigateTo({ url: '/pages/order-detail/index?id=' + this.data.order.id })
  },
  onBackHome() {
    wx.switchTab({ url: '/pages/home/index' })
  }
})
