const store = require('../../services/store')
const format = require('../../utils/format')

Page({
  data: { invoices: [] },
  onShow() {
    const invoices = store.getInvoices().map((item) => Object.assign({}, item, {
      amountText: format.money(item.amount),
      timeText: format.dateTime(item.createdAt),
      statusText: item.status === 'pending' ? '待开具' : '已开具'
    }))
    this.setData({ invoices })
  },
  onTapInvoice(e) {
    wx.navigateTo({ url: '/pages/order-detail/index?id=' + e.currentTarget.dataset.id })
  }
})
