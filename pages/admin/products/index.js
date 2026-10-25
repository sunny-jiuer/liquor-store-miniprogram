const store = require('../../../services/store')
const format = require('../../../utils/format')

// 新增商品时按分类自动匹配预置商品图与主题色
const CATEGORY_VISUALS = {
  baijiu: { image: '/assets/images/baijiu-niu.svg', accent: '#F4E4C8' },
  beer: { image: '/assets/images/beer-can.svg', accent: '#EEDFBE' },
  wine: { image: '/assets/images/wine-red.svg', accent: '#DAB5B2' },
  whisky: { image: '/assets/images/whisky.svg', accent: '#EBDCD0' },
  beverage: { image: '/assets/images/soda.svg', accent: '#D9E9E4' },
  snack: { image: '/assets/images/snack.svg', accent: '#F2E6CB' },
  gift: { image: '/assets/images/gift-box.svg', accent: '#F0DCD7' }
}

function emptyForm() {
  return { name: '', brand: '', subtitle: '', specName: '', price: '', linePrice: '', stockTotal: '' }
}

Page({
  data: {
    products: [],
    keywords: '',
    adding: false,
    categories: [],
    categoryNames: [],
    categoryIndex: 0,
    form: emptyForm()
  },

  onShow() {
    const categories = store.getCategories()
    this.setData({ categories, categoryNames: categories.map((c) => c.name) })
    this.refresh()
  },

  refresh() {
    const keyword = (this.data.keywords || '').trim()
    const products = store.getProducts()
      .filter((p) => !keyword || p.name.indexOf(keyword) > -1 || p.brand.indexOf(keyword) > -1)
      .map((p) => Object.assign({}, p, {
        onSale: p.status !== 'off',
        statusLabel: p.status === 'off' ? '已下架' : (p.isSoldOut ? '已售罄' : '在售'),
        priceRangeText: '¥' + format.moneyShort(p.minPrice) + (p.maxPrice !== p.minPrice ? ' - ¥' + format.moneyShort(p.maxPrice) : ''),
        specs: p.specs.map((sku) => {
          const available = Math.max(0, sku.stockTotal - sku.stockSold - sku.stockLocked)
          return Object.assign({}, sku, {
            available,
            low: available <= 5,
            priceText: format.moneyShort(sku.price)
          })
        })
      }))
    this.setData({ products })
  },

  onKeywordInput(e) {
    this.setData({ keywords: e.detail.value.trim() })
    this.refresh()
  },

  onToggleSale(e) {
    const productId = e.currentTarget.dataset.id
    store.updateProduct(productId, { status: e.detail.value ? 'on' : 'off' })
    this.refresh()
    wx.showToast({ title: e.detail.value ? '已上架' : '已下架', icon: 'none' })
  },

  onSkuBlur(e) {
    const { product, sku, field } = e.currentTarget.dataset
    const value = Number(e.detail.value)
    const target = this.findSku(product, sku)
    if (!target) return

    if (field === 'price') {
      if (!(value > 0)) {
        wx.showToast({ title: '价格需大于 0', icon: 'none' })
        this.refresh()
        return
      }
      store.updateSku(product, sku, { price: value })
      this.refresh()
      wx.showToast({ title: '价格已更新', icon: 'none' })
      return
    }

    const minTotal = target.stockSold + target.stockLocked
    if (!(value >= minTotal)) {
      wx.showToast({ title: '库存不能低于已售+锁定 ' + minTotal, icon: 'none' })
      store.updateSku(product, sku, { stockTotal: minTotal })
      this.refresh()
      return
    }
    store.updateSku(product, sku, { stockTotal: Math.floor(value) })
    this.refresh()
    wx.showToast({ title: '库存已更新', icon: 'none' })
  },

  findSku(productId, skuId) {
    const product = store.getProduct(productId)
    if (!product) return null
    return product.specs.find((s) => s.id === skuId) || null
  },

  onTapProduct(e) {
    wx.navigateTo({ url: '/pages/product/index?id=' + e.currentTarget.dataset.id })
  },

  onOpenAdd() {
    this.setData({ adding: true })
  },

  onCloseAdd() {
    this.setData({ adding: false, form: emptyForm() })
  },

  onFormInput(e) {
    this.setData({ ['form.' + e.currentTarget.dataset.field]: e.detail.value })
  },

  onCategoryChange(e) {
    this.setData({ categoryIndex: Number(e.detail.value) })
  },

  onSaveProduct() {
    const form = this.data.form
    const name = (form.name || '').trim()
    const specName = (form.specName || '').trim()
    const price = Number(form.price)
    const stockTotal = Number(form.stockTotal)
    if (!name) {
      wx.showToast({ title: '请填写商品名称', icon: 'none' })
      return
    }
    if (!specName) {
      wx.showToast({ title: '请填写规格名称', icon: 'none' })
      return
    }
    if (!(price > 0)) {
      wx.showToast({ title: '售价需大于 0', icon: 'none' })
      return
    }
    if (!(stockTotal > 0)) {
      wx.showToast({ title: '初始库存需大于 0', icon: 'none' })
      return
    }
    const category = this.data.categories[this.data.categoryIndex]
    if (!category) {
      wx.showToast({ title: '请选择分类', icon: 'none' })
      return
    }
    const visual = CATEGORY_VISUALS[category.id] || CATEGORY_VISUALS.baijiu
    const linePrice = Number(form.linePrice) > price ? Number(form.linePrice) : price

    store.addProduct({
      name,
      brand: (form.brand || '').trim(),
      subtitle: (form.subtitle || '').trim(),
      categoryId: category.id,
      specName,
      price,
      linePrice,
      stockTotal: Math.floor(stockTotal),
      image: visual.image,
      accent: visual.accent
    })
    this.setData({ adding: false, form: emptyForm(), keywords: '' })
    this.refresh()
    wx.showToast({ title: '已上架', icon: 'success' })
  }
})
