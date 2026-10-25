const store = require('../../services/store')
Page({
  data: {
    id: '', name: '', phone: '', region: '北京朝阳区', detail: '', tag: '', distanceKm: 1.5, isDefault: false,
    deleting: false
  },
  onLoad(options) {
    if (options.id) {
      const addr = store.getAddresses().find((a) => a.id === options.id)
      if (addr) this.setData(addr)
    }
  },
  onInput(e) { const f = e.currentTarget.dataset.field; this.setData({ [f]: e.detail.value }) },
  onToggleDefault() { this.setData({ isDefault: !this.data.isDefault }) },
  onPickTag(e) { this.setData({ tag: e.currentTarget.dataset.tag }) },
  onDistanceChange(e) { this.setData({ distanceKm: Number(e.detail.value) }) },
  onChooseLocation() {
    const that = this
    wx.chooseLocation({
      success(res) {
        const storeConfig = require('../../config/index')
        const bizTime = require('../../utils/business-time')
        const km = bizTime.distanceKm(storeConfig.storeLocation, { latitude: res.latitude, longitude: res.longitude })
        that.setData({ detail: (res.name || '') + ' ' + (res.address || ''), distanceKm: km, region: res.address || '北京' })
      },
      fail() { wx.showToast({ title: '定位失败，请手动填写', icon: 'none' }) }
    })
  },
  onSave() {
    if (!this.data.name || !this.data.phone || !this.data.detail) {
      wx.showToast({ title: '请完善地址信息', icon: 'none' })
      return
    }
    store.saveAddress({
      id: this.data.id, name: this.data.name, phone: this.data.phone,
      region: this.data.region, detail: this.data.detail, tag: this.data.tag,
      distanceKm: this.data.distanceKm, isDefault: this.data.isDefault
    })
    wx.showToast({ title: '保存成功', icon: 'success' })
    setTimeout(() => { wx.navigateBack() }, 800)
  },
  onDelete() {
    wx.showModal({ title: '删除地址', content: '确定删除吗？', success: (res) => {
      if (res.confirm) { store.deleteAddress(this.data.id); wx.navigateBack() }
    }})
  }
})
