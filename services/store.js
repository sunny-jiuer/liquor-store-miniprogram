const config = require('../config/index')
const seed = require('../data/seed')
const pricing = require('../utils/pricing')
const biz = require('../utils/business-time')
const format = require('../utils/format')

const DB_KEY = 'xiangli_store_v1'
const DB_VERSION = 1

let _db = null
let _saveTimer = 0

function scheduleSave() {
  clearTimeout(_saveTimer)
  _saveTimer = setTimeout(flush, 200)
}

function flush() {
  if (!_db) return
  try { wx.setStorageSync(DB_KEY, _db) } catch (ex) { /* quota exceeded */ }
}

function load() {
  try {
    const raw = wx.getStorageSync(DB_KEY)
    if (raw && raw.version === DB_VERSION) {
      _db = raw
      return
    }
  } catch (ex) { /* ignore */ }
  _db = null
}

function resetToSeed() {
  _db = {
    version: DB_VERSION,
    settings: JSON.parse(JSON.stringify(seed.settings)),
    categories: JSON.parse(JSON.stringify(seed.categories)),
    products: JSON.parse(JSON.stringify(seed.products)),
    banners: JSON.parse(JSON.stringify(seed.banners)),
    coupons: seed.buildCoupons(),
    addresses: JSON.parse(JSON.stringify(seed.addresses)),
    cart: [],
    orders: [],
    invoices: [],
    user: { nickname: '酒友', phone: '' },
    seededAt: Date.now()
  }
  if (config.seedDemoOrders) {
    _db.orders = seed.buildDemoOrders()
  }
  flush()
}

function init() {
  load()
  if (!_db || !_db.version) {
    resetToSeed()
  }
}

function getSettings() {
  return _db ? JSON.parse(JSON.stringify(_db.settings)) : null
}

function updateSettings(values) {
  if (!_db) return
  Object.assign(_db.settings, values)
  scheduleSave()
}

function getProducts() {
  if (!_db) return []
  return _db.products.map((p) => {
    const availableTotal = p.specs.reduce((s, sku) => s + Math.max(0, sku.stockTotal - sku.stockSold - sku.stockLocked), 0)
    const minPrice = Math.min(...p.specs.map((s) => s.price))
    const maxPrice = Math.max(...p.specs.map((s) => s.price))
    return Object.assign({}, p, {
      isSoldOut: availableTotal <= 0,
      stockText: availableTotal <= 0 ? '已售罄' : (availableTotal <= 5 ? '仅剩' + availableTotal + '件' : ''),
      minPrice,
      maxPrice,
      defaultSku: p.specs[0] || null
    })
  })
}

function getProduct(id) {
  const list = getProducts()
  return list.find((p) => p.id === id) || null
}

function findSku(productId, skuId) {
  const prod = _db.products.find((p) => p.id === productId)
  if (!prod) return null
  return prod.specs.find((s) => s.id === skuId) || null
}

function availableStock(sku) {
  if (!sku) return 0
  return Math.max(0, sku.stockTotal - sku.stockSold - sku.stockLocked)
}

function getCategories() {
  return _db ? JSON.parse(JSON.stringify(_db.categories)) : []
}

function getBanners() {
  return _db ? JSON.parse(JSON.stringify(_db.banners)) : []
}

function getCart() {
  if (!_db) return { items: [], totalCount: 0, totalAmount: 0, selectedCount: 0, selectedAmount: 0 }
  const items = _db.cart.map((entry) => {
    const prod = _db.products.find((p) => p.id === entry.productId)
    if (!prod) return Object.assign({}, entry, { invalid: true, reason: '商品已下架' })
    const sku = prod.specs.find((s) => s.id === entry.skuId)
    if (!sku) return Object.assign({}, entry, { invalid: true, reason: '规格已下架' })
    const available = availableStock(sku)
    const valid = available > 0 && prod.status !== 'off'
    return Object.assign({}, entry, {
      product: prod, sku, available,
      invalid: !valid,
      reason: !valid ? (available <= 0 ? '已售罄' : '已下架') : ''
    })
  })
  const totalCount = items.reduce((s, i) => s + i.qty, 0)
  const selectedCount = items.filter((i) => i.selected).reduce((s, i) => s + i.qty, 0)
  const selectedAmount = items.filter((i) => i.selected && !i.invalid)
    .reduce((s, i) => s + i.sku.price * i.qty, 0)
  return { items, totalCount, totalAmount: selectedAmount, selectedCount, selectedAmount: pricing.roundMoney(selectedAmount) }
}

function addToCart(productId, skuId, qty) {
  if (!_db) return
  const prod = _db.products.find((p) => p.id === productId)
  if (!prod || prod.status === 'off') return { success: false, reason: '商品已下架' }
  const sku = prod.specs.find((s) => s.id === skuId)
  if (!sku) return { success: false, reason: '规格不存在' }
  const avail = availableStock(sku)
  if (avail <= 0) return { success: false, reason: '库存不足' }
  const existing = _db.cart.find((c) => c.productId === productId && c.skuId === skuId)
  const currentQty = existing ? existing.qty : 0
  const targetQty = currentQty + (qty || 1)
  if (sku.limit && targetQty > sku.limit) return { success: false, reason: '每人限购 ' + sku.limit + ' 件' }
  if (targetQty > avail) return { success: false, reason: '库存不足，仅剩 ' + avail + ' 件' }
  if (existing) {
    existing.qty = targetQty
    existing.selected = true
  } else {
    _db.cart.push({ productId, skuId, qty: qty || 1, selected: true })
  }
  scheduleSave()
  return { success: true }
}

function updateCartQty(productId, skuId, qty) {
  if (!_db) return
  const prod = _db.products.find((p) => p.id === productId)
  if (!prod) return
  const sku = prod.specs.find((s) => s.id === skuId)
  if (!sku) return
  const avail = availableStock(sku)
  const entry = _db.cart.find((c) => c.productId === productId && c.skuId === skuId)
  if (!entry) return
  const newQty = Math.max(0, Math.round(qty))
  if (newQty === 0) {
    _db.cart = _db.cart.filter((c) => c !== entry)
    scheduleSave()
    return
  }
  if (newQty > avail) return { success: false, reason: '库存不足' }
  if (sku.limit && newQty > sku.limit) return { success: false, reason: '限购 ' + sku.limit + ' 件' }
  entry.qty = newQty
  scheduleSave()
}

function toggleCartItem(productId, skuId) {
  const entry = _db.cart.find((c) => c.productId === productId && c.skuId === skuId)
  if (entry) entry.selected = !entry.selected
  scheduleSave()
}

function toggleAllCart(selected) {
  _db.cart.forEach((c) => { c.selected = selected })
  scheduleSave()
}

function removeCartItem(productId, skuId) {
  _db.cart = _db.cart.filter((c) => !(c.productId === productId && c.skuId === skuId))
  scheduleSave()
}

function clearSelectedCart() {
  _db.cart = _db.cart.filter((c) => !c.selected)
  scheduleSave()
}

function getAddresses() {
  return _db ? JSON.parse(JSON.stringify(_db.addresses)) : []
}

function saveAddress(data) {
  if (!_db) return
  if (data.id) {
    const addr = _db.addresses.find((a) => a.id === data.id)
    if (addr) Object.assign(addr, data)
  } else {
    data.id = 'addr-' + Date.now()
    _db.addresses.push(data)
  }
  if (data.isDefault) {
    _db.addresses.forEach((a) => { if (a.id !== data.id) a.isDefault = false })
  }
  scheduleSave()
}

function deleteAddress(id) {
  _db.addresses = _db.addresses.filter((a) => a.id !== id)
  scheduleSave()
}

function getCoupons() {
  return _db ? JSON.parse(JSON.stringify(_db.coupons)) : []
}

function getCouponTemplates() {
  return JSON.parse(JSON.stringify(seed.couponTemplates))
}

function issueCoupon(templateId) {
  if (!_db) return { success: false, reason: '数据未初始化' }
  const tpl = seed.couponTemplates.find((t) => t.id === templateId)
  if (!tpl) return { success: false, reason: '券模板不存在' }
  const now = Date.now()
  _db.coupons.push({
    id: 'coupon-' + now + '-' + Math.random().toString(36).slice(2, 6),
    templateId: tpl.id,
    name: tpl.name,
    type: tpl.type,
    amount: tpl.amount,
    threshold: tpl.threshold,
    scope: tpl.scope,
    expiresAt: now + tpl.durationDays * 24 * 60 * 60 * 1000,
    createdAt: now,
    used: false
  })
  scheduleSave()
  return { success: true }
}

function updateCoupon(id, changes) {
  const c = _db.coupons.find((c) => c.id === id)
  if (c) Object.assign(c, changes)
  scheduleSave()
}

function getAllOrders() {
  if (!_db) return []
  return _db.orders.slice().sort((a, b) => b.createdAt - a.createdAt)
}

function getOrder(id) {
  if (!_db) return null
  const order = _db.orders.find((o) => o.id === id)
  if (!order) return null
  return JSON.parse(JSON.stringify(order))
}

function lockStock(items) {
  // 下单前已校验可用库存，这里直接锁定即可
  items.forEach((line) => {
    const sku = findSku(line.productId, line.skuId)
    if (sku) sku.stockLocked += line.qty
  })
}

function releaseStock(items) {
  items.forEach((line) => {
    const sku = findSku(line.productId, line.skuId)
    if (sku) sku.stockLocked = Math.max(0, sku.stockLocked - line.qty)
  })
}

function deductStock(items) {
  items.forEach((line) => {
    const sku = findSku(line.productId, line.skuId)
    if (sku) {
      sku.stockSold += line.qty
      sku.stockLocked = Math.max(0, sku.stockLocked - line.qty)
    }
  })
}

function rollbackStock(items) {
  items.forEach((line) => {
    const sku = findSku(line.productId, line.skuId)
    if (sku) {
      sku.stockSold = Math.max(0, sku.stockSold - line.qty)
    }
  })
}

function createOrder(payload) {
  if (!_db) return { success: false, reason: '数据未初始化' }
  const settings = getSettings()
  const bizState = biz.getBusinessState(new Date(), settings)
  const businessDate = bizState.businessDate

  const orderId = 'ORD-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase()
  const orderNo = new Date().toISOString().slice(0, 10).replace(/-/g, '') + String(Math.floor(Math.random() * 90000 + 10000))
  const now = Date.now()

  let goodsAmount = 0
  const items = payload.items.map((line) => {
    const prod = _db.products.find((p) => p.id === line.productId)
    if (!prod) throw new Error('商品不存在')
    const sku = prod.specs.find((s) => s.id === line.skuId)
    if (!sku) throw new Error('规格不存在')
    const avail = availableStock(sku)
    if (avail < line.qty) throw new Error(sku.name + ' 库存不足')
    if (sku.limit && line.qty > sku.limit) throw new Error(sku.name + ' 限购 ' + sku.limit + ' 件')
    const amount = pricing.roundMoney(sku.price * line.qty)
    goodsAmount += amount
    return { productId: line.productId, skuId: line.skuId, name: prod.name, skuName: sku.name, price: sku.price, qty: line.qty, image: prod.image, discountShare: 0 }
  })
  goodsAmount = pricing.roundMoney(goodsAmount)

  const isNight = biz.isNightTime(new Date(), settings)
  const distanceKm = payload.type === 'delivery' && payload.address ? payload.address.distanceKm : 0
  const coupon = payload.couponId ? _db.coupons.find((c) => c.id === payload.couponId) : null

  const calc = pricing.calculateAmounts({ goodsAmount, deliveryType: payload.type, distanceKm, coupon, isNight, settings, now })
  if (!calc.payAmount && !calc.goodsAmount) return { success: false, reason: '订单金额有误' }

  if (payload.type === 'delivery' && goodsAmount < settings.minOrder) {
    return { success: false, reason: '配送单需满 ¥' + settings.minOrder + ' 起送' }
  }

  const allocatedItems = pricing.allocateDiscount(items, calc.discountAmount)

  if (coupon) {
    coupon.used = true
  }

  lockStock(allocatedItems)

  const order = {
    id: orderId, orderNo, userId: 'local-user', type: payload.type,
    status: 'pending_payment', payStatus: 'unpaid', businessDate,
    goodsAmount: calc.goodsAmount, discountAmount: calc.discountAmount,
    freightAmount: calc.freightAmount, nightFee: calc.nightFee,
    payAmount: calc.payAmount, distanceKm,
    createdAt: now, paidAt: null, acceptedAt: null, readyAt: null,
    pickedUpAt: null, deliveredAt: null, completedAt: null, cancelledAt: null,
    pickupCode: payload.type === 'selfpickup' ? String(Math.floor(100000 + Math.random() * 900000)) : null,
    items: allocatedItems,
    address: payload.address || null,
    pickupTime: payload.pickupTime || null,
    remark: payload.remark || '',
    couponTitle: coupon ? coupon.name : null,
    couponId: coupon ? coupon.id : null,
    invoice: payload.invoice || null,
    timeline: [{ status: 'created', label: '下单成功', time: now }]
  }

  _db.orders.push(order)

  // 开票申请：先生成记录，由店主线下开具电子普票
  if (payload.invoice && payload.invoice.title) {
    _db.invoices.push({
      id: 'inv-' + now + '-' + Math.random().toString(36).slice(2, 6),
      orderId, orderNo,
      title: payload.invoice.title,
      taxNo: payload.invoice.taxNo || '',
      email: payload.invoice.email || '',
      amount: calc.payAmount,
      status: 'pending',
      createdAt: now
    })
  }

  scheduleSave()
  return { success: true, orderId, order }
}

function payOrder(orderId) {
  const order = _db.orders.find((o) => o.id === orderId)
  if (!order) return { success: false, reason: '订单不存在' }
  if (order.status !== 'pending_payment') return { success: false, reason: '订单状态异常' }

  const now = Date.now()
  deductStock(order.items)
  order.status = 'pending_accept'
  order.payStatus = 'paid'
  order.paidAt = now
  order.timeline.push({ status: 'paid', label: '已支付', time: now })
  scheduleSave()
  return { success: true, order }
}

function cancelOrder(orderId, reason) {
  const order = _db.orders.find((o) => o.id === orderId)
  if (!order) return { success: false, reason: '订单不存在' }
  if (order.status === 'cancelled' || order.status === 'closed') return { success: false, reason: '订单已取消' }

  const now = Date.now()
  const needRefund = order.status !== 'pending_payment'
  if (order.status === 'pending_payment') {
    releaseStock(order.items)
    order.status = 'closed'
  } else {
    rollbackStock(order.items)
    order.status = 'cancelled'
    order.payStatus = 'refunded'
    order.refundedAt = now
  }
  order.cancelledAt = now
  order.timeline.push({ status: order.status === 'closed' ? 'closed' : 'cancelled', label: reason || '订单已取消', time: now })
  if (needRefund) {
    order.timeline.push({ status: 'refunded', label: '已原路退款', time: now + 1 })
  }
  if (order.couponId) {
    const coupon = _db.coupons.find((c) => c.id === order.couponId)
    if (coupon) coupon.used = false
  }
  scheduleSave()
  return { success: true }
}

function acceptOrder(orderId) {
  const order = _db.orders.find((o) => o.id === orderId)
  if (!order) return { success: false, reason: '订单不存在' }
  if (order.status !== 'pending_accept') return { success: false, reason: '状态异常' }
  const now = Date.now()
  order.status = 'preparing'
  order.acceptedAt = now
  order.timeline.push({ status: 'accepted', label: '店家已接单，备货中', time: now })
  scheduleSave()
  return { success: true }
}

function rejectOrder(orderId, reason) {
  const order = _db.orders.find((o) => o.id === orderId)
  if (!order) return { success: false, reason: '订单不存在' }
  if (order.status !== 'pending_accept') return { success: false, reason: '状态异常' }
  rollbackStock(order.items)
  const now = Date.now()
  order.status = 'cancelled'
  order.payStatus = 'refunded'
  order.cancelledAt = now
  order.refundedAt = now
  order.timeline.push({ status: 'cancelled', label: '店家拒单并退款：' + (reason || '抱歉，无法接单'), time: now })
  if (order.couponId) {
    const coupon = _db.coupons.find((c) => c.id === order.couponId)
    if (coupon) {
      coupon.used = false
      coupon.expiresAt = now + 7 * 24 * 60 * 60 * 1000
    }
  }
  scheduleSave()
  return { success: true }
}

function markReady(orderId) {
  const order = _db.orders.find((o) => o.id === orderId)
  if (!order) return { success: false, reason: '订单不存在' }
  if (order.status !== 'preparing') return { success: false, reason: '状态异常' }
  const now = Date.now()
  order.status = 'ready_pickup'
  order.readyAt = now
  order.timeline.push({ status: 'ready', label: '备货完成，到店取货', time: now })
  scheduleSave()
  return { success: true }
}

function markPickedUp(orderId) {
  const order = _db.orders.find((o) => o.id === orderId)
  if (!order) return { success: false, reason: '订单不存在' }
  if (order.status !== 'preparing') return { success: false, reason: '状态异常' }
  const now = Date.now()
  order.status = 'delivering'
  order.pickedUpAt = now
  order.timeline.push({ status: 'picked_up', label: '骑手已取货，配送中', time: now })
  scheduleSave()
  return { success: true }
}

function markDelivered(orderId) {
  const order = _db.orders.find((o) => o.id === orderId)
  if (!order) return { success: false, reason: '订单不存在' }
  if (order.status !== 'delivering') return { success: false, reason: '状态异常' }
  const now = Date.now()
  order.status = 'completed'
  order.deliveredAt = now
  order.completedAt = now
  order.timeline.push({ status: 'delivered', label: '已送达', time: now })
  scheduleSave()
  return { success: true }
}

function completePickup(orderId, code) {
  const order = _db.orders.find((o) => o.id === orderId)
  if (!order) return { success: false, reason: '订单不存在' }
  if (order.status !== 'ready_pickup' && order.status !== 'preparing') return { success: false, reason: '状态异常' }

  const now = Date.now()
  if (order.pickupLockedUntil && now < order.pickupLockedUntil) {
    const minutes = Math.ceil((order.pickupLockedUntil - now) / 60000)
    return { success: false, reason: '取货码错误次数过多，请 ' + minutes + ' 分钟后再试' }
  }

  if (order.pickupCode && order.pickupCode !== code) {
    order.pickupFailCount = (order.pickupFailCount || 0) + 1
    if (order.pickupFailCount >= 5) {
      order.pickupFailCount = 0
      order.pickupLockedUntil = now + 10 * 60 * 1000
      scheduleSave()
      return { success: false, reason: '连续输错 5 次，已锁定 10 分钟' }
    }
    scheduleSave()
    return { success: false, reason: '取货码错误，还可尝试 ' + (5 - order.pickupFailCount) + ' 次' }
  }

  order.pickupFailCount = 0
  order.pickupLockedUntil = null
  order.status = 'completed'
  order.completedAt = now
  order.timeline.push({ status: 'completed', label: '已取货', time: now })
  scheduleSave()
  return { success: true }
}

function refundOrder(orderId, reason) {
  const order = _db.orders.find((o) => o.id === orderId)
  if (!order) return { success: false, reason: '订单不存在' }
  if (order.payStatus !== 'paid') return { success: false, reason: '订单未支付，无需退款' }
  if (order.status === 'refunded') return { success: false, reason: '订单已退款' }

  const now = Date.now()
  rollbackStock(order.items)
  order.status = 'refunded'
  order.payStatus = 'refunded'
  order.refundedAt = now
  order.refundReason = reason || '商家退款'
  order.timeline.push({ status: 'refunded', label: '已退款：' + order.refundReason, time: now })
  scheduleSave()
  return { success: true }
}

function getAdminOrders(status) {
  if (!_db) return []
  let list = _db.orders.slice().sort((a, b) => b.createdAt - a.createdAt)
  if (status) list = list.filter((o) => o.status === status)
  return list
}

function getDashboard() {
  const settings = getSettings()
  const bizState = biz.getBusinessState(new Date(), settings)
  const businessDate = bizState.businessDate
  const paidOrders = _db.orders.filter(
    (o) => o.businessDate === businessDate && o.payStatus === 'paid' && !['cancelled', 'closed', 'refunded'].includes(o.status)
  )
  const orderCount = paidOrders.length
  const revenue = pricing.roundMoney(paidOrders.reduce((s, o) => s + o.payAmount, 0))
  const refundAmount = pricing.roundMoney(
    _db.orders.filter((o) => o.businessDate === businessDate && o.status === 'refunded')
      .reduce((s, o) => s + o.payAmount, 0)
  )
  const pendingOrders = _db.orders.filter((o) =>
    ['pending_accept', 'preparing', 'delivery_exception'].includes(o.status)
  )

  const skuSales = {}
  paidOrders.forEach((o) => {
    o.items.forEach((item) => {
      const key = item.skuId
      skuSales[key] = (skuSales[key] || 0) + item.qty
    })
  })
  const topSkus = Object.entries(skuSales)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([skuId, qty]) => {
      const prod = _db.products.find((p) => p.specs.some((s) => s.id === skuId))
      const sku = prod ? prod.specs.find((s) => s.id === skuId) : null
      return { skuId, name: sku ? sku.name : skuId, qty, productName: prod ? prod.name : '' }
    })

  return {
    businessDate,
    intervalLabel: bizState.intervalLabel,
    orderCount,
    revenue,
    refundAmount,
    pendingCount: pendingOrders.length,
    topSkus
  }
}

function getInvoices() {
  return _db ? _db.invoices.slice().sort((a, b) => b.createdAt - a.createdAt) : []
}

function createInvoice(orderId, data) {
  const invoice = Object.assign({}, data, {
    id: 'inv-' + Date.now(),
    orderId,
    status: 'pending',
    createdAt: Date.now()
  })
  _db.invoices.push(invoice)
  scheduleSave()
}

function updateProduct(productId, changes) {
  const prod = _db.products.find((p) => p.id === productId)
  if (prod) Object.assign(prod, changes)
  scheduleSave()
}

// 商家新增商品：单规格入库，库存可从商品库存页继续调整
function addProduct(data) {
  if (!_db) return null
  const stamp = Date.now()
  const product = {
    id: 'p-custom-' + stamp,
    name: data.name,
    subtitle: data.subtitle || '',
    brand: data.brand || '',
    categoryId: data.categoryId,
    image: data.image,
    accent: data.accent,
    invoiceEnabled: false,
    monthlySales: 0,
    hotRank: 0,
    tags: [],
    badges: ['新上架'],
    detail: { origin: '—', degree: '', ingredient: '—', scene: '—' },
    status: 'on',
    specs: [{
      id: 'sku-custom-' + stamp,
      name: data.specName,
      price: data.price,
      linePrice: data.linePrice || data.price,
      stockTotal: data.stockTotal,
      stockSold: 0,
      stockLocked: 0,
      limit: 0
    }]
  }
  _db.products.unshift(product)
  scheduleSave()
  return product
}

function updateSku(productId, skuId, changes) {
  const prod = _db.products.find((p) => p.id === productId)
  if (!prod) return
  const sku = prod.specs.find((s) => s.id === skuId)
  if (sku) Object.assign(sku, changes)
  scheduleSave()
}

function sweepExpiredOrders() {
  if (!_db) return
  const now = Date.now()
  const timeout = 15 * 60 * 1000
  _db.orders.forEach((order) => {
    if (order.status === 'pending_payment' && (now - order.createdAt) > timeout) {
      releaseStock(order.items)
      order.status = 'closed'
      order.cancelledAt = now
      order.timeline.push({ status: 'closed', label: '超时未支付，订单已关闭', time: now })
      if (order.couponId) {
        const coupon = _db.coupons.find((c) => c.id === order.couponId)
        if (coupon) coupon.used = false
      }
    }
    const acceptTimeout = 15 * 60 * 1000
    if (order.status === 'pending_accept' && order.paidAt && (now - order.paidAt) > acceptTimeout) {
      rollbackStock(order.items)
      order.status = 'cancelled'
      order.payStatus = 'refunded'
      order.cancelledAt = now
      order.refundedAt = now
      order.timeline.push({ status: 'cancelled', label: '超时未接单，订单已取消（已退款）', time: now })
      if (order.couponId) {
        const coupon = _db.coupons.find((c) => c.id === order.couponId)
        if (coupon) {
          coupon.used = false
          coupon.expiresAt = now + 7 * 24 * 60 * 60 * 1000
        }
      }
    }
  })
  scheduleSave()
}

function resetDatabase() {
  resetToSeed()
}

function getUser() {
  return _db ? JSON.parse(JSON.stringify(_db.user)) : { nickname: '酒友', phone: '' }
}

function updateUser(values) {
  if (!_db) return
  Object.assign(_db.user, values)
  scheduleSave()
}

module.exports = {
  init, resetDatabase, getSettings, updateSettings,
  getProducts, getProduct, findSku, availableStock,
  getCategories, getBanners,
  getCart, addToCart, updateCartQty, toggleCartItem, toggleAllCart, removeCartItem, clearSelectedCart,
  getAddresses, saveAddress, deleteAddress,
  getCoupons, getCouponTemplates, issueCoupon, updateCoupon,
  createOrder, payOrder, cancelOrder, acceptOrder, rejectOrder,
  refundOrder,
  markReady, markPickedUp, markDelivered, completePickup,
  getAllOrders, getOrder, getAdminOrders, getDashboard,
  getInvoices, createInvoice,
  updateProduct, updateSku, addProduct,
  sweepExpiredOrders,
  getUser, updateUser
}
