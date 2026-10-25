const store = require('../../services/store')
const format = require('../../utils/format')

Page({
  data: {
    product: null,
    activeSku: null,
    specs: [],
    qty: 1,
    cartCount: 0
  },
  onLoad(options) {
    const product = store.getProduct(options.id)
    if (!product) {
      wx.showToast({ title: '商品不存在', icon: 'none' })
      wx.navigateBack()
      return
    }
    // WXML 不支持函数调用，库存与价格拆分在 JS 侧预计算
    const specs = product.specs.map((sku) => {
      const available = store.availableStock(sku)
      const parts = format.priceParts(sku.price)
      return Object.assign({}, sku, {
        available,
        soldOut: available <= 0,
        lowStock: available > 0 && available <= 5,
        priceInt: parts.integer,
        priceDecimal: parts.decimal,
        hasDecimal: parts.decimal !== '00'
      })
    })
    this.setData({ product, activeSku: specs[0], specs, qty: 1 })
  },
  onShow() {
    this.setData({ cartCount: store.getCart().totalCount })
    if (typeof this.getTabBar === 'function') {
      this.getTabBar().setData({ cartCount: store.getCart().totalCount })
    }
  },
  onSelectSku(e) {
    const skuId = e.currentTarget.dataset.id
    if (this.data.activeSku.id === skuId) return
    const sku = this.data.specs.find((s) => s.id === skuId)
    if (sku) this.setData({ activeSku: sku, qty: 1 })
  },
  onQtyChange(e) {
    const v = Math.max(1, Math.round(Number(e.detail.value) || 1))
    this.setData({ qty: v })
  },
  onPlus() {
    const sku = this.data.activeSku
    const avail = store.availableStock(sku)
    const newQty = this.data.qty + 1
    if (sku.limit && newQty > sku.limit) {
      wx.showToast({ title: '限购 ' + sku.limit + ' 件', icon: 'none' })
      return
    }
    if (newQty > avail) {
      wx.showToast({ title: '库存不足', icon: 'none' })
      return
    }
    this.setData({ qty: newQty })
  },
  onMinus() {
    if (this.data.qty > 1) this.setData({ qty: this.data.qty - 1 })
  },
  onAddToCart() {
    const { product, activeSku, qty } = this.data
    const result = store.addToCart(product.id, activeSku.id, qty)
    if (result.success) {
      wx.showToast({ title: '已加入购物车', icon: 'success', duration: 1200 })
      this.setData({ cartCount: store.getCart().totalCount })
      if (typeof this.getTabBar === 'function') {
        this.getTabBar().setData({ cartCount: store.getCart().totalCount })
      }
    } else {
      wx.showToast({ title: result.reason || '加入失败', icon: 'none' })
    }
  },
  onBuyNow() {
    const { product, activeSku, qty } = this.data
    store.addToCart(product.id, activeSku.id, qty)
    wx.switchTab({ url: '/pages/cart/index' })
  },
  formatMoney(v) { return format.money(v) },
  onShareAppMessage() {
    const p = this.data.product
    return { title: p ? p.name + ' - ' + p.subtitle : '好酒推荐', path: '/pages/product/index?id=' + (p ? p.id : '') }
  }
})
