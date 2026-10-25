const store = require('../../../../services/store')
const format = require('../../../../utils/format')

Page({
  data: {
    order: null,
    codeInput: '',
    flags: {}
  },

  onLoad(options) {
    this.orderId = options.id
  },

  onShow() {
    store.sweepExpiredOrders()
    this.refresh()
  },

  refresh() {
    const order = store.getOrder(this.orderId)
    if (!order) {
      wx.showToast({ title: '订单不存在', icon: 'none' })
      return
    }
    const meta = format.statusMeta(order.status)
    const decorated = Object.assign({}, order, {
      statusLabel: meta.label,
      statusTone: meta.tone,
      typeLabel: order.type === 'delivery' ? '外卖配送' : '到店自提',
      createdText: format.dateTime(order.createdAt),
      paidText: format.dateTime(order.paidAt),
      amountText: format.money(order.payAmount),
      goodsText: format.money(order.goodsAmount),
      discountText: format.money(order.discountAmount),
      freightText: format.money(order.freightAmount),
      nightFeeText: format.money(order.nightFee),
      distanceText: order.distanceKm || 0,
      totalQty: order.items.reduce((s, i) => s + i.qty, 0),
      pickupTimeText: order.pickupTime ? format.dateTime(Number(order.pickupTime)) : '',
      items: order.items.map((item) => Object.assign({}, item, {
        amountText: format.money(item.price * item.qty)
      })),
      timeline: order.timeline.map((step) => Object.assign({}, step, {
        timeText: format.dateTime(step.time)
      }))
    })

    this.setData({
      order: decorated,
      flags: {
        canAccept: order.status === 'pending_accept',
        canReject: order.status === 'pending_accept',
        canMarkReady: order.status === 'preparing' && order.type === 'selfpickup',
        canPickedUp: order.status === 'preparing' && order.type === 'delivery',
        canDeliver: order.status === 'delivering',
        canCompletePickup: order.type === 'selfpickup' && ['preparing', 'ready_pickup'].includes(order.status),
        canRefund: order.payStatus === 'paid' && !['refunded', 'cancelled', 'closed'].includes(order.status)
      }
    })
  },

  onCodeInput(e) {
    this.setData({ codeInput: e.detail.value })
  },

  onCopyOrderNo() {
    wx.setClipboardData({ data: this.data.order.orderNo })
  },

  onCall() {
    const phone = this.data.order.address ? this.data.order.address.phone : ''
    if (!phone) {
      wx.showToast({ title: '自提订单无配送电话', icon: 'none' })
      return
    }
    wx.makePhoneCall({ phoneNumber: phone })
  },

  onAccept() {
    this.afterAction(store.acceptOrder(this.orderId), '已接单，开始备货')
  },

  onReject() {
    const reasons = ['商品售罄', '门店打烊', '超出配送范围', '无法联系到顾客']
    wx.showActionSheet({
      itemList: reasons,
      success: (res) => {
        this.afterAction(store.rejectOrder(this.orderId, reasons[res.tapIndex]), '已拒单并退款')
      }
    })
  },

  onMarkReady() {
    this.afterAction(store.markReady(this.orderId), '已备货完成')
  },

  onPickedUp() {
    this.afterAction(store.markPickedUp(this.orderId), '骑手已取货')
  },

  onDelivered() {
    wx.showModal({
      title: '确认送达',
      content: '确认骑手已将商品送达顾客？',
      success: (res) => {
        if (res.confirm) this.afterAction(store.markDelivered(this.orderId), '订单已完成')
      }
    })
  },

  onCompletePickup() {
    const code = (this.data.codeInput || '').trim()
    if (!code) {
      wx.showToast({ title: '请输入顾客取货码', icon: 'none' })
      return
    }
    this.afterAction(store.completePickup(this.orderId, code), '核销成功，订单已完成')
  },

  onRefund() {
    const reasons = ['顾客申请退款', '商品破损', '商品错发/漏发', '配送超时', '商家主动退款']
    wx.showActionSheet({
      itemList: reasons,
      success: (res) => {
        wx.showModal({
          title: '整单退款',
          content: '确认按整单退款 ¥' + this.data.order.amountText + ' 并回滚库存？',
          success: (modal) => {
            if (modal.confirm) this.afterAction(store.refundOrder(this.orderId, reasons[res.tapIndex]), '已退款')
          }
        })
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
