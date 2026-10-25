const store = require('../../services/store')
const biz = require('../../utils/business-time')
const format = require('../../utils/format')
const config = require('../../config/index')

Page({
  data: {
    user: { nickname: '酒友', phone: '' },
    phoneMasked: '',
    greeting: '',
    bizStatus: null,
    counts: { pendingPayment: 0, pendingAccept: 0, preparing: 0, delivering: 0, readyPickup: 0 },
    couponCount: 0,
    addressCount: 0,
    invoiceCount: 0,
    settings: {},
    serviceTimeText: '',
    editing: false,
    draft: { nickname: '', phone: '' }
  },

  onShow() {
    this.refresh()
    if (typeof this.getTabBar === 'function') {
      this.getTabBar().setData({ selected: 3, cartCount: store.getCart().totalCount })
    }
  },

  refresh() {
    store.sweepExpiredOrders()
    const user = store.getUser()
    const orders = store.getAllOrders()
    const counts = {
      pendingPayment: orders.filter((o) => o.status === 'pending_payment').length,
      pendingAccept: orders.filter((o) => o.status === 'pending_accept').length,
      preparing: orders.filter((o) => o.status === 'preparing').length,
      delivering: orders.filter((o) => o.status === 'delivering').length,
      readyPickup: orders.filter((o) => o.status === 'ready_pickup').length
    }
    const settings = store.getSettings()
    const bizStatus = biz.getBusinessState(new Date(), settings)
    this.setData({
      user,
      phoneMasked: user.phone ? format.maskPhone(user.phone) : '未绑定手机号',
      greeting: format.greeting(),
      bizStatus,
      counts,
      couponCount: store.getCoupons().filter((c) => !c.used && c.expiresAt > Date.now()).length,
      addressCount: store.getAddresses().length,
      invoiceCount: store.getInvoices().filter((i) => i.status === 'pending').length,
      settings,
      serviceTimeText: biz.formatClockRange(settings.customerServiceStartMin, settings.customerServiceEndMin)
    })
  },

  onTapOrders(e) {
    const status = e.currentTarget.dataset.status || ''
    wx.navigateTo({ url: '/pages/orders/index' + (status ? '?status=' + status : '') })
  },

  onTapCoupons() { wx.navigateTo({ url: '/pages/coupons/index' }) },
  onTapAddress() { wx.navigateTo({ url: '/pages/address/index' }) },
  onTapInvoices() { wx.navigateTo({ url: '/pages/invoices/index' }) },
  onTapAbout() { wx.navigateTo({ url: '/pages/about/index' }) },
  onTapAgreement() { wx.navigateTo({ url: '/pages/agreement/index' }) },
  onTapPrivacy() { wx.navigateTo({ url: '/pages/privacy/index' }) },
  onTapAdmin() { wx.navigateTo({ url: '/pages/admin/index' }) },

  onCallStore() {
    wx.makePhoneCall({ phoneNumber: this.data.settings.phone || config.supportPhone })
  },

  onEditProfile() {
    this.setData({
      editing: true,
      draft: { nickname: this.data.user.nickname || '', phone: this.data.user.phone || '' }
    })
  },

  onDraftInput(e) {
    const field = e.currentTarget.dataset.field
    const draft = Object.assign({}, this.data.draft, { [field]: e.detail.value })
    this.setData({ draft })
  },

  onCancelEdit() { this.setData({ editing: false }) },

  onSaveProfile() {
    const nickname = (this.data.draft.nickname || '').trim()
    if (!nickname) {
      wx.showToast({ title: '请填写昵称', icon: 'none' })
      return
    }
    store.updateUser({ nickname, phone: (this.data.draft.phone || '').trim() })
    this.setData({ editing: false })
    this.refresh()
    wx.showToast({ title: '已保存', icon: 'success' })
  },

  onResetData() {
    wx.showModal({
      title: '重置演示数据',
      content: '将恢复商品、优惠券、地址与演示订单，当前购物车和订单会被清空。',
      success: (res) => {
        if (!res.confirm) return
        store.resetDatabase()
        this.refresh()
        wx.showToast({ title: '已重置', icon: 'success' })
      }
    })
  }
})
