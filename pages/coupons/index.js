const store = require('../../services/store')
const format = require('../../utils/format')
Page({
  data: { coupons: [] },
  onShow() {
    const coupons = store.getCoupons()
    const now = Date.now()
    this.setData({ coupons: coupons.map((c) => Object.assign({}, c, {
      expired: c.expiresAt && c.expiresAt < now,
      expiresText: c.expiresAt ? format.dateTime(c.expiresAt).slice(0, 10) + '到期' : ''
    }))})
  }
})
