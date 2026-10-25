const store = require('../../services/store')
const format = require('../../utils/format')
const config = require('../../config/index')

Page({
  data: {
    items: [],
    totalCount: 0,
    totalAmount: 0,
    selectedCount: 0,
    selectedAmount: 0,
    allSelected: false,
    showCheckAll: false,
    settings: {}
  },
  onShow() {
    this.refresh()
    if (typeof this.getTabBar === 'function') {
      const cart = store.getCart()
      this.getTabBar().setData({ selected: 2, cartCount: cart.totalCount })
    }
  },
  refresh() {
    store.sweepExpiredOrders()
    const cart = store.getCart()
    const settings = store.getSettings()
    const allSelected = cart.items.length > 0 && cart.items.every((i) => i.selected)
    // WXML 不能直接写 items.some 函数表达式，JS 预先计算
    const showCheckAll = cart.items.some((i) => !i.invalid)
    this.setData({
      items: cart.items,
      totalCount: cart.totalCount,
      totalAmount: cart.totalAmount,
      selectedCount: cart.selectedCount,
      selectedAmount: cart.selectedAmount,
      allSelected,
      settings,
      showCheckAll
    })
  },
  onToggleItem(e) {
    const { productid, skuid } = e.currentTarget.dataset
    store.toggleCartItem(productid, skuid)
    this.refresh()
  },
  onToggleAll() {
    store.toggleAllCart(!this.data.allSelected)
    this.refresh()
  },
  onQtyPlus(e) {
    const { productid, skuid } = e.currentTarget.dataset
    const entry = this.data.items.find((i) => i.productId === productid && i.skuId === skuid)
    if (!entry) return
    const result = store.addToCart(productid, skuid, 1)
    if (!result || !result.success) {
      wx.showToast({ title: (result && result.reason) || '库存不足', icon: 'none' })
    }
    this.refresh()
  },
  onQtyMinus(e) {
    const { productid, skuid } = e.currentTarget.dataset
    const entry = this.data.items.find((i) => i.productId === productid && i.skuId === skuid)
    if (!entry) return
    if (entry.qty <= 1) {
      wx.showModal({ title: '移除商品', content: '确定要移除此商品吗？', success: (res) => { if (res.confirm) { store.removeCartItem(productid, skuid); this.refresh() } } })
    } else {
      store.updateCartQty(productid, skuid, entry.qty - 1)
      this.refresh()
    }
  },
  onRemoveItem(e) {
    const { productid, skuid } = e.currentTarget.dataset
    wx.showModal({ title: '移除商品', content: '确定从购物车移除此商品吗？', success: (res) => {
      if (res.confirm) { store.removeCartItem(productid, skuid); this.refresh() }
    }})
  },
  onCheckout() {
    const selectedItems = this.data.items.filter((i) => i.selected && !i.invalid)
    if (!selectedItems.length) {
      wx.showToast({ title: '请先选择商品', icon: 'none' })
      return
    }
    wx.navigateTo({ url: '/pages/checkout/index' })
  },
  formatMoney(v) { return format.money(v) }
})
