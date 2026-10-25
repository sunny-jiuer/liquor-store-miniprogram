const store = require('../../services/store')
const format = require('../../utils/format')

Component({
  properties: {
    product: { type: Object, value: null },
    mode: { type: String, value: 'grid' }
  },
  data: {
    imageLoaded: false,
    priceInt: '0',
    priceDecimal: '00',
    hasDecimal: false
  },
  observers: {
    // WXML 不支持函数调用，价格拆分在 JS 侧完成
    product(product) {
      if (!product) return
      const parts = format.priceParts(product.minPrice)
      this.setData({
        priceInt: parts.integer,
        priceDecimal: parts.decimal,
        hasDecimal: parts.decimal !== '00'
      })
    }
  },
  methods: {
    onTap() {
      if (this.data.product) {
        wx.navigateTo({ url: '/pages/product/index?id=' + this.data.product.id })
      }
    },
    onQuickAdd() {
      const p = this.data.product
      if (!p || p.isSoldOut) return
      const store = require('../../services/store')
      const sku = p.defaultSku || p.specs[0]
      if (!sku) return
      const result = store.addToCart(p.id, sku.id, 1)
      if (result.success) {
        wx.showToast({ title: '已加入购物车', icon: 'success', duration: 1200 })
        this.triggerEvent('cartchange')
      } else {
        wx.showToast({ title: result.reason || '加入失败', icon: 'none', duration: 1500 })
      }
    },
    onImageLoad() { this.setData({ imageLoaded: true }) }
  }
})
