const store = require('../../services/store')
const biz = require('../../utils/business-time')
const config = require('../../config/index')

Page({
  data: {
    settings: {},
    businessHours: '',
    serviceTimeText: '',
    demoMode: config.demoMode,
    qualifications: [
      { name: '营业执照', note: '门店收银台公示' },
      { name: '食品经营许可证（含酒类销售）', note: '门店收银台公示' }
    ]
  },

  onShow() {
    const settings = store.getSettings()
    const bizStatus = biz.getBusinessState(new Date(), settings)
    this.setData({
      settings,
      businessHours: bizStatus.intervalLabel,
      serviceTimeText: biz.formatClockRange(settings.customerServiceStartMin, settings.customerServiceEndMin)
    })
  },

  onCall() {
    wx.makePhoneCall({ phoneNumber: this.data.settings.phone || config.supportPhone })
  },

  onNavigate() {
    const settings = this.data.settings
    wx.openLocation({
      latitude: settings.lat,
      longitude: settings.lng,
      name: settings.storeName,
      address: settings.address,
      scale: 17
    })
  },

  onTapAgreement() { wx.navigateTo({ url: '/pages/agreement/index' }) },
  onTapPrivacy() { wx.navigateTo({ url: '/pages/privacy/index' }) }
})
