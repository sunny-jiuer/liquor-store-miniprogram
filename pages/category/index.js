const store = require('../../services/store')
Page({
  data: {
    categories: [],
    activeCategory: '',
    products: [],
    cartCount: 0
  },
  onLoad(options) {
    const categories = store.getCategories()
    const active = options.categoryId || (categories.length ? categories[0].id : '')
    this.setData({ categories, activeCategory: active })
    this.filterProducts()
  },
  onShow() {
    this.setData({ cartCount: store.getCart().totalCount })
    if (typeof this.getTabBar === 'function') {
      this.getTabBar().setData({ selected: 1, cartCount: store.getCart().totalCount })
    }
    // 接收首页 switchTab 带来的分类 id
    const app = getApp()
    const pending = app.globalData.pendingCategoryId
    if (pending) {
      app.globalData.pendingCategoryId = ''
      this.setData({ activeCategory: pending })
      this.filterProducts()
    }
  },
  filterProducts() {
    const list = store.getProducts().filter((p) => p.categoryId === this.data.activeCategory && p.status !== 'off')
    this.setData({ products: list })
  },
  onTapCategory(e) {
    const id = e.currentTarget.dataset.id
    this.setData({ activeCategory: id })
    this.filterProducts()
  },
  onCartChange() {
    const count = store.getCart().totalCount
    this.setData({ cartCount: count })
    if (typeof this.getTabBar === 'function') {
      this.getTabBar().setData({ cartCount: count })
    }
  },
  onSearch() {
    wx.navigateTo({ url: '/pages/search/index' })
  }
})
