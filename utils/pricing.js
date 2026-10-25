function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

function evaluateCoupon(coupon, context) {
  if (!coupon) return { usable: false, reason: '暂无可用优惠券', discount: 0 }
  if (coupon.used) return { usable: false, reason: '已使用', discount: 0 }
  if (coupon.expiresAt && coupon.expiresAt < context.now) {
    return { usable: false, reason: '已过期', discount: 0 }
  }
  if (coupon.scope === 'selfpickup' && context.deliveryType !== 'selfpickup') {
    return { usable: false, reason: '仅限到店自提', discount: 0 }
  }
  if (coupon.scope === 'delivery' && context.deliveryType !== 'delivery') {
    return { usable: false, reason: '仅限同城配送', discount: 0 }
  }
  if (coupon.threshold && context.goodsAmount < coupon.threshold) {
    return {
      usable: false,
      reason: `还差 ¥${roundMoney(coupon.threshold - context.goodsAmount)} 可用`,
      discount: 0
    }
  }
  if (coupon.type === 'delivery') {
    if (context.freightAmount <= 0) {
      return { usable: false, reason: '本单已免配送费', discount: 0 }
    }
    return { usable: true, reason: '', discount: roundMoney(context.freightAmount) }
  }
  return {
    usable: true,
    reason: '',
    discount: roundMoney(Math.min(coupon.amount, context.goodsAmount))
  }
}

function getCouponOptions(coupons, context) {
  return (coupons || []).map((coupon) => {
    const result = evaluateCoupon(coupon, context)
    return Object.assign({}, coupon, {
      usable: result.usable,
      reason: result.reason,
      discount: result.discount
    })
  })
}

function selectBestCoupon(coupons, context) {
  const options = getCouponOptions(coupons, context).filter((item) => item.usable)
  return options.sort((a, b) => {
    if (b.discount !== a.discount) return b.discount - a.discount
    return (a.expiresAt || 0) - (b.expiresAt || 0)
  })[0] || null
}

function calculateAmounts(params) {
  const settings = params.settings
  const goodsAmount = roundMoney(params.goodsAmount)
  const deliveryType = params.deliveryType
  const distance = Number(params.distanceKm || 0)
  const freightAmount = deliveryType === 'delivery'
    ? (goodsAmount >= settings.freeDeliveryThreshold ? 0 : settings.deliveryFee)
    : 0
  const nightFee = deliveryType === 'delivery' && params.isNight ? Number(settings.nightFee || 0) : 0
  const coupon = params.coupon || null
  const couponResult = evaluateCoupon(coupon, {
    goodsAmount,
    deliveryType,
    freightAmount,
    now: params.now || Date.now()
  })
  const discountAmount = couponResult.usable ? couponResult.discount : 0
  const payAmount = Math.max(0, roundMoney(goodsAmount - discountAmount + freightAmount + nightFee))
  return {
    goodsAmount,
    freightAmount: roundMoney(freightAmount),
    nightFee: roundMoney(nightFee),
    discountAmount: roundMoney(discountAmount),
    payAmount,
    couponUsable: couponResult.usable,
    couponReason: couponResult.reason,
    distanceKm: distance
  }
}

function allocateDiscount(items, discountAmount) {
  const total = items.reduce((sum, item) => sum + item.price * item.qty, 0)
  if (!total || !discountAmount) {
    return items.map((item) => Object.assign({}, item, { discountShare: 0 }))
  }
  let remaining = roundMoney(discountAmount)
  return items.map((item, index) => {
    let share = index === items.length - 1
      ? remaining
      : roundMoney(discountAmount * (item.price * item.qty) / total)
    if (share > remaining) share = remaining
    remaining = roundMoney(remaining - share)
    return Object.assign({}, item, { discountShare: share })
  })
}

module.exports = {
  roundMoney,
  evaluateCoupon,
  getCouponOptions,
  selectBestCoupon,
  calculateAmounts,
  allocateDiscount
}
