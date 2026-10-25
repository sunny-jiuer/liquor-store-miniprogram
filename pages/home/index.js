const store = require('../../services/store')
const biz = require('../../utils/business-time')
const format = require('../../utils/format')

Page({
  data: {
    bizStatus: null,
    products: [],
    hotProducts: [],
    banners: [],
    categories: [],
    cartCount: 0
  },

  onShow() {
    this.refresh()
    if (typeof this.getTabBar === 'function') {
      this.getTabBar().setData({ selected: 0, cartCount: store.getCart().totalCount })
    }
  },

  onPullDownRefresh() {
    this.refresh()
    wx.stopPullDownRefresh()
  },

  refresh() {
    store.sweepExpiredOrders()
    const settings = store.getSettings()
    const bizStatus = biz.getBusinessState(new Date(), settings)
    if (bizStatus.isOpen) {
      const dist = 1.5
      bizStatus.estimateMinutes = biz.estimateDeliveryMinutes(dist)
    }
    const products = store.getProducts().filter((p) => p.status !== 'off')
    // WXML 不支持 slice 等函数调用，热销名称截断在 JS 侧完成
    const hotProducts = products
      .slice()
      .sort((a, b) => (b.hotRank || 99) - (a.hotRank || 99))
      .slice(0, 10)
      .map((p) => Object.assign({}, p, {
        shortName: p.name.length > 6 ? p.name.slice(0, 6) + '...' : p.name
      }))
    const banners = store.getBanners()
    const categories = store.getCategories()
    const cartCount = store.getCart().totalCount

    this.setData({ bizStatus, products, hotProducts, banners, categories, cartCount })
  },

  onTapAddress() {
    wx.navigateTo({ url: '/pages/address/index' })
  },

  onTapSearch() {
    wx.navigateTo({ url: '/pages/search/index' })
  },

  onTapCategory(e) {
    this.switchToCategory(e.currentTarget.dataset.id)
  },

  onTapProduct(e) {
    const id = e.currentTarget.dataset.id
    if (id) wx.navigateTo({ url: '/pages/product/index?id=' + id })
  },

  // 分类页为 tabBar 页面，switchTab 不支持参数，先存入 globalData
  switchToCategory(id) {
    if (!id) return
    getApp().globalData.pendingCategoryId = id
    wx.switchTab({ url: '/pages/category/index' })
  },

  onTapBanner(e) {
    this.switchToCategory(e.currentTarget.dataset.category)
  },

  onCartChange() {
    this.setData({ cartCount: store.getCart().totalCount })
    if (typeof this.getTabBar === 'function') {
      this.getTabBar().setData({ cartCount: store.getCart().totalCount })
    }
  }
})
