const store = require('../../services/store')
Page({
  data: { addresses: [], mode: '' },
  onLoad(options) { this.setData({ mode: options.mode || '' }) },
  onShow() { this.setData({ addresses: store.getAddresses() }) },
  onAdd() { wx.navigateTo({ url: '/pages/address-edit/index' }) },
  onEdit(e) { wx.navigateTo({ url: '/pages/address-edit/index?id=' + e.currentTarget.dataset.id }) },
  onSelect(e) {
    if (this.data.mode === 'select') {
      const addr = store.getAddresses().find((a) => a.id === e.currentTarget.dataset.id)
      const pages = getCurrentPages()
      const prevPage = pages[pages.length - 2]
      if (prevPage && prevPage.setData) {
        prevPage.setData({ address: addr, addressLabel: addr.detail })
        prevPage.recalc()
      }
      wx.navigateBack()
    }
  }
})
