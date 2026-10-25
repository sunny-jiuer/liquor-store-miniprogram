const store = require('../../services/store')
const format = require('../../utils/format')
const pricing = require('../../utils/pricing')
const biz = require('../../utils/business-time')
const config = require('../../config/index')

Page({
  data: {
    deliveryType: 'delivery',
    items: [],
    goodsAmount: 0,
    address: null,
    addressLabel: '请选择收货地址',
    addresses: [],
    freightAmount: 0,
    nightFee: 0,
    freightLabel: '',
    pickupSlots: [],
    pickupTime: '',
    pickupLabel: '尽快（约30分钟）',
    coupon: null,
    couponLabel: '暂无可用',
    couponDiscount: 0,
    coupons: [],
    invoiceEnabled: false,
    invoiceData: { title: '', taxNo: '', email: '' },
    remark: '',
    ageChecked: false,
    payAmount: 0,
    bizStatus: null,
    estimatedMinutes: 0,
    submitting: false
  },

  onShow() {
    this.initData()
  },

  initData() {
    store.sweepExpiredOrders()
    const cart = store.getCart()
    const selectedItems = cart.items.filter((i) => i.selected && !i.invalid)
    if (!selectedItems.length) {
      wx.showToast({ title: '请先选择商品', icon: 'none' })
      setTimeout(() => { wx.navigateBack() }, 1200)
      return
    }
    const goodsAmount = pricing.roundMoney(selectedItems.reduce((s, i) => s + i.sku.price * i.qty, 0))
    // WXML 不支持函数调用，行小计在 JS 侧格式化
    const items = selectedItems.map((item) => Object.assign({}, item, {
      amountText: format.money(item.sku.price * item.qty)
    }))
    const addresses = store.getAddresses()
    const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0] || null
    const address = defaultAddr
    const addressLabel = address ? (address.detail || address.name) : '请选择收货地址'
    const settings = store.getSettings()
    const bizStatus = biz.getBusinessState(new Date(), settings)
    const coupons = store.getCoupons().filter((c) => !c.used)
    const pickupSlots = biz.getPickupSlots(new Date(), settings, 8)

    let deliveryType = this.data.deliveryType || 'delivery'
    if (deliveryType === 'delivery' && !bizStatus.isOpen) {
      deliveryType = 'selfpickup'
    }

    this.setData({
      items, goodsAmount, addresses, address, addressLabel,
      coupons, pickupSlots, bizStatus, deliveryType,
      pickupTime: pickupSlots.length ? String(pickupSlots[0].value) : '',
      pickupLabel: pickupSlots.length ? pickupSlots[0].label : ''
    })
    this.recalc()
  },

  recalc() {
    const settings = store.getSettings()
    const now = Date.now()
    const isNight = biz.isNightTime(new Date(), settings)
    const distance = this.data.address ? this.data.address.distanceKm : 0

    const context = {
      goodsAmount: this.data.goodsAmount,
      deliveryType: this.data.deliveryType,
      distanceKm: this.data.deliveryType === 'delivery' ? distance : 0,
      isNight: this.data.deliveryType === 'delivery' ? isNight : false,
      coupon: this.data.coupon,
      settings,
      now
    }
    const calc = pricing.calculateAmounts(context)

    const freightLabel = this.data.deliveryType === 'delivery'
      ? (calc.freightAmount > 0 ? '配送费 ¥' + calc.freightAmount : '免配送费')
      : '自提免运费'

    let estimatedMinutes = 0
    if (this.data.deliveryType === 'delivery') {
      estimatedMinutes = biz.estimateDeliveryMinutes(distance)
    }

    const couponOptions = pricing.getCouponOptions(this.data.coupons, context)
    const best = pricing.selectBestCoupon(this.data.coupons, context)

    this.setData({
      freightAmount: calc.freightAmount,
      nightFee: calc.nightFee,
      freightLabel,
      estimatedMinutes,
      payAmount: calc.payAmount,
      couponDiscount: calc.discountAmount,
      couponLabel: best ? best.name + ' -¥' + best.discount : '暂无可用',
      coupon: best,
      coupons: couponOptions
    })
  },

  onSwitchType(e) {
    const type = e.currentTarget.dataset.type
    if (type === 'delivery' && this.data.bizStatus && !this.data.bizStatus.isOpen) {
      wx.showToast({ title: '已打烊，配送暂不可用', icon: 'none' })
      return
    }
    this.setData({ deliveryType: type, coupon: null })
    this.recalc()
  },

  onSelectAddress() {
    wx.navigateTo({ url: '/pages/address/index?mode=select' })
  },

  onPickupTimeChange(e) {
    const val = e.detail.value
    const slot = this.data.pickupSlots[val]
    this.setData({ pickupTime: slot ? slot.value : '', pickupLabel: slot ? slot.label : '' })
  },

  onSelectCoupon() {
    const ctx = {
      goodsAmount: this.data.goodsAmount,
      deliveryType: this.data.deliveryType,
      freightAmount: this.data.freightAmount,
      now: Date.now()
    }
    const options = pricing.getCouponOptions(this.data.coupons, ctx)
    const items = options.map((c) => c.usable ? c.name + ' -¥' + c.discount : c.name + '（' + c.reason + '）')
    const idx = options.findIndex((c) => this.data.coupon && c.id === this.data.coupon.id)

    wx.showActionSheet({
      itemList: items.concat(['不使用优惠券']),
      success: (res) => {
        if (res.tapIndex < options.length) {
          const sel = options[res.tapIndex]
          if (sel.usable) {
            this.setData({ coupon: sel })
          } else {
            wx.showToast({ title: sel.reason, icon: 'none' })
          }
        } else {
          this.setData({ coupon: null })
        }
        this.recalc()
      }
    })
  },

  onToggleInvoice() { this.setData({ invoiceEnabled: !this.data.invoiceEnabled }) },
  onInvoiceChange(e) {
    const field = e.currentTarget.dataset.field
    const inv = this.data.invoiceData
    inv[field] = e.detail.value
    this.setData({ invoiceData: inv })
  },

  onRemarkInput(e) { this.setData({ remark: e.detail.value }) },
  onAgeCheck() { this.setData({ ageChecked: !this.data.ageChecked }) },

  onSubmit() {
    if (this.data.submitting) return
    if (!this.data.ageChecked) {
      wx.showToast({ title: '请确认已年满18周岁', icon: 'none' })
      return
    }
    if (this.data.deliveryType === 'delivery') {
      if (!this.data.address) {
        wx.showToast({ title: '请选择收货地址', icon: 'none' })
        return
      }
      if (!this.data.address.phone) {
        wx.showToast({ title: '收货人手机号不能为空', icon: 'none' })
        return
      }
      if (this.data.address.distanceKm > store.getSettings().deliveryRadiusKm) {
        wx.showToast({ title: '超出配送范围', icon: 'none' })
        return
      }
    }

    this.setData({ submitting: true })

    const payload = {
      type: this.data.deliveryType,
      items: this.data.items.map((i) => ({ productId: i.productId, skuId: i.skuId, qty: i.qty })),
      address: this.data.deliveryType === 'delivery' ? this.data.address : null,
      pickupTime: this.data.deliveryType === 'selfpickup' ? this.data.pickupTime : null,
      couponId: this.data.coupon ? this.data.coupon.id : null,
      invoice: this.data.invoiceEnabled && this.data.invoiceData.title ? this.data.invoiceData : null,
      remark: this.data.remark
    }

    try {
      const result = store.createOrder(payload)
      if (!result.success) {
        wx.showToast({ title: result.reason, icon: 'none' })
        this.setData({ submitting: false })
        return
      }

      if (config.mockPayment) {
        const payResult = store.payOrder(result.orderId)
        if (payResult.success) {
          store.clearSelectedCart()
          wx.navigateTo({ url: '/pages/pay-result/index?orderId=' + result.orderId + '&success=true' })
        } else {
          wx.navigateTo({ url: '/pages/pay-result/index?orderId=' + result.orderId + '&success=false' })
        }
      } else {
        store.clearSelectedCart()
        wx.navigateTo({ url: '/pages/pay-result/index?orderId=' + result.orderId + '&success=pending' })
      }
    } catch (ex) {
      wx.showToast({ title: ex.message || '下单失败', icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  },

  formatMoney(v) { return format.money(v) }
})
