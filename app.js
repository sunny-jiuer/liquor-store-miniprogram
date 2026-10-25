const store = require('./services/store')

App({
  onLaunch() {
    store.init()
    store.sweepExpiredOrders()
  },

  onShow() {
    store.sweepExpiredOrders()
  },

  globalData: {
    demoMode: true,
    // 首页跳转分类 tab 时携带的分类 id（switchTab 不支持参数）
    pendingCategoryId: ''
  }
})
