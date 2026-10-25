const now = Date.now()
const DAY = 24 * 60 * 60 * 1000

const categories = [
  { id: 'baijiu', name: '白酒', icon: '白', color: '#F7E9D2', bgColor: '#EADAC4' },
  { id: 'beer', name: '啤酒', icon: '啤', color: '#F5ECD7', bgColor: '#E5D9B8' },
  { id: 'wine', name: '红酒', icon: '红', color: '#EDD7D4', bgColor: '#DABEB8' },
  { id: 'whisky', name: '洋酒', icon: '洋', color: '#EBDFD4', bgColor: '#D9C9B8' },
  { id: 'beverage', name: '饮料', icon: '饮', color: '#DCEAE8', bgColor: '#C5DCD8' },
  { id: 'snack', name: '零食', icon: '零', color: '#F5EDDE', bgColor: '#E5DABF' },
  { id: 'gift', name: '礼盒', icon: '礼', color: '#F1DBD6', bgColor: '#DDBFB8' }
]

const products = [
  {
    id: 'p-nls', name: '牛栏山 陈酿白酒', subtitle: '42度 500ml', brand: '牛栏山', categoryId: 'baijiu',
    image: '/assets/images/baijiu-niu.svg', accent: '#F4E4C8',
    invoiceEnabled: true, monthlySales: 286, hotRank: 1, tags: ['42度', '清香型'],
    badges: ['正品保证', '可开发票'], detail: { origin: '北京', degree: '42%vol', ingredient: '水、高粱、小麦', scene: '日常小酌、朋友聚会' },
    specs: [
      { id: 'sku-nls-1', name: '单瓶 500ml', price: 18, linePrice: 22, stockTotal: 60, stockSold: 12, stockLocked: 0, limit: 0 },
      { id: 'sku-nls-6', name: '整箱 6瓶', price: 98, linePrice: 132, stockTotal: 12, stockSold: 2, stockLocked: 0, limit: 0 }
    ]
  },
  {
    id: 'p-fen', name: '汾酒 玻汾', subtitle: '53度 475ml', brand: '汾酒', categoryId: 'baijiu',
    image: '/assets/images/baijiu-niu.svg', accent: '#F0E8D8',
    invoiceEnabled: true, monthlySales: 174, hotRank: 2, tags: ['53度', '清香型'],
    badges: ['正品保证', '可开发票'], detail: { origin: '山西汾阳', degree: '53%vol', ingredient: '水、高粱、大麦、豌豆', scene: '老酒客最爱' },
    specs: [
      { id: 'sku-fen-1', name: '单瓶 475ml', price: 58, linePrice: 68, stockTotal: 40, stockSold: 6, stockLocked: 0, limit: 0 },
      { id: 'sku-fen-6', name: '整箱 6瓶', price: 338, linePrice: 408, stockTotal: 8, stockSold: 1, stockLocked: 0, limit: 0 }
    ]
  },
  {
    id: 'p-wly', name: '五粮液 第八代', subtitle: '52度 500ml', brand: '五粮液', categoryId: 'baijiu',
    image: '/assets/images/baijiu-wuliangye.svg', accent: '#F2E0D0',
    invoiceEnabled: true, monthlySales: 26, hotRank: 6, tags: ['52度', '浓香型'],
    badges: ['正品保证', '可开发票'], detail: { origin: '四川宜宾', degree: '52%vol', ingredient: '水、高粱、大米、糯米、小麦、玉米', scene: '宴请贵宾、送礼首选' },
    specs: [
      { id: 'sku-wly-1', name: '单瓶 500ml', price: 1099, linePrice: 1199, stockTotal: 5, stockSold: 1, stockLocked: 0, limit: 1 }
    ]
  },
  {
    id: 'p-mt', name: '飞天茅台', subtitle: '53度 500ml', brand: '茅台', categoryId: 'baijiu',
    image: '/assets/images/baijiu-maotai.svg', accent: '#F5E2D5',
    invoiceEnabled: true, monthlySales: 8, hotRank: 8, tags: ['53度', '酱香型'],
    badges: ['正品保证', '可开发票', '限购'], detail: { origin: '贵州茅台镇', degree: '53%vol', ingredient: '高粱、小麦、水', scene: '顶级宴请、收藏送礼' },
    specs: [
      { id: 'sku-mt-1', name: '单瓶 500ml', price: 2699, linePrice: 2899, stockTotal: 3, stockSold: 0, stockLocked: 0, limit: 1 }
    ]
  },
  {
    id: 'p-qd', name: '青岛啤酒 经典', subtitle: '500ml 罐装', brand: '青岛啤酒', categoryId: 'beer',
    image: '/assets/images/beer-can.svg', accent: '#EEDFBE',
    invoiceEnabled: false, monthlySales: 342, hotRank: 3, tags: ['≥4.3%vol', '清爽'],
    badges: ['冰镇发货'], detail: { origin: '青岛', degree: '≥4.3%vol', ingredient: '水、麦芽、大米、啤酒花', scene: '撸串配酒、冰镇畅饮' },
    specs: [
      { id: 'sku-qd-1', name: '单罐 500ml', price: 6, linePrice: 8, stockTotal: 120, stockSold: 24, stockLocked: 0, limit: 0 },
      { id: 'sku-qd-12', name: '整箱 12罐', price: 65, linePrice: 96, stockTotal: 15, stockSold: 3, stockLocked: 0, limit: 0 }
    ]
  },
  {
    id: 'p-craft', name: '精酿白啤', subtitle: '500ml 瓶装', brand: '精酿工坊', categoryId: 'beer',
    image: '/assets/images/beer-craft.svg', accent: '#E8D5B0',
    invoiceEnabled: false, monthlySales: 96, hotRank: 4, tags: ['≥5.0%vol', '精酿'],
    badges: ['新品尝鲜'], detail: { origin: '北京', degree: '≥5.0%vol', ingredient: '水、大麦芽、小麦芽、啤酒花、酵母', scene: '懂酒人的选择' },
    specs: [
      { id: 'sku-craft-1', name: '单瓶 500ml', price: 15, linePrice: 18, stockTotal: 50, stockSold: 8, stockLocked: 0, limit: 0 },
      { id: 'sku-craft-6', name: '整箱 6瓶', price: 82, linePrice: 108, stockTotal: 10, stockSold: 1, stockLocked: 0, limit: 0 }
    ]
  },
  {
    id: 'p-zhangyu', name: '张裕 解百纳', subtitle: '干红葡萄酒 750ml', brand: '张裕', categoryId: 'wine',
    image: '/assets/images/wine-red.svg', accent: '#DAB5B2',
    invoiceEnabled: true, monthlySales: 64, hotRank: 5, tags: ['12.5%vol', '干红'],
    badges: ['正品保证', '佐餐佳选'], detail: { origin: '烟台', degree: '12.5%vol', ingredient: '葡萄、食品添加剂（二氧化硫）', scene: '家庭聚餐、佐餐红酒' },
    specs: [
      { id: 'sku-zhangyu-1', name: '单瓶 750ml', price: 78, linePrice: 98, stockTotal: 24, stockSold: 3, stockLocked: 0, limit: 0 },
      { id: 'sku-zhangyu-6', name: '整箱 6瓶', price: 438, linePrice: 588, stockTotal: 5, stockSold: 1, stockLocked: 0, limit: 0 }
    ]
  },
  {
    id: 'p-penfolds', name: '奔富 Bin 389', subtitle: '赤霞珠设拉子 750ml', brand: 'Penfolds', categoryId: 'wine',
    image: '/assets/images/wine-red.svg', accent: '#C9A89D',
    invoiceEnabled: true, monthlySales: 21, hotRank: 7, tags: ['14.5%vol', '澳洲名庄'],
    badges: ['正品保证', '可开发票'], detail: { origin: '澳大利亚', degree: '14.5%vol', ingredient: '葡萄、食品添加剂（二氧化硫）', scene: '宴请西餐、品质生活' },
    specs: [
      { id: 'sku-penfolds-1', name: '单瓶 750ml', price: 498, linePrice: 568, stockTotal: 8, stockSold: 1, stockLocked: 0, limit: 0 }
    ]
  },
  {
    id: 'p-jw', name: '尊尼获加 黑牌', subtitle: '苏格兰威士忌 700ml', brand: 'Johnnie Walker', categoryId: 'whisky',
    image: '/assets/images/whisky.svg', accent: '#D5C4A8',
    invoiceEnabled: true, monthlySales: 33, hotRank: 9, tags: ['40%vol', '调和威士忌'],
    badges: ['正品保证', '礼盒装'], detail: { origin: '苏格兰', degree: '40%vol', ingredient: '水、大麦芽、谷物', scene: '派对调酒、商务赠礼' },
    specs: [
      { id: 'sku-jw-1', name: '单瓶 700ml', price: 258, linePrice: 298, stockTotal: 12, stockSold: 2, stockLocked: 0, limit: 0 }
    ]
  },
  {
    id: 'p-genki', name: '元气森林 气泡水', subtitle: '480ml', brand: '元气森林', categoryId: 'beverage',
    image: '/assets/images/soda.svg', accent: '#D3E3DD',
    invoiceEnabled: false, monthlySales: 188, hotRank: 10, tags: ['0糖', '0脂'],
    badges: ['搭配推荐'], detail: { origin: '安徽', degree: '', ingredient: '水、赤藓糖醇、碳酸氢钠、食用香精', scene: '清爽解腻、配酒伴侣' },
    specs: [
      { id: 'sku-genki-1', name: '单瓶 480ml', price: 5, linePrice: 6, stockTotal: 80, stockSold: 16, stockLocked: 0, limit: 0 },
      { id: 'sku-genki-12', name: '整箱 12瓶', price: 54, linePrice: 72, stockTotal: 10, stockSold: 1, stockLocked: 0, limit: 0 }
    ]
  },
  {
    id: 'p-nuts', name: '混合坚果 每日一袋', subtitle: '25gx7袋', brand: '坚果时光', categoryId: 'snack',
    image: '/assets/images/snack.svg', accent: '#E5DBC6',
    invoiceEnabled: false, monthlySales: 112, hotRank: 11, tags: ['原味', '无添加'],
    badges: ['解馋小食'], detail: { origin: '浙江', degree: '', ingredient: '腰果、巴旦木、核桃仁、蔓越莓干', scene: '看球追剧零嘴' },
    specs: [
      { id: 'sku-nuts-1', name: '单袋 25g', price: 9.9, linePrice: 12, stockTotal: 40, stockSold: 7, stockLocked: 0, limit: 0 },
      { id: 'sku-nuts-10', name: '礼盒装 10袋', price: 89, linePrice: 120, stockTotal: 8, stockSold: 1, stockLocked: 0, limit: 0 }
    ]
  },
  {
    id: 'p-gift', name: '中秋臻选礼盒', subtitle: '白酒+水晶杯套装', brand: '礼盒精选', categoryId: 'gift',
    image: '/assets/images/gift-box.svg', accent: '#E0C4BC',
    invoiceEnabled: true, monthlySales: 18, hotRank: 12, tags: ['含酒杯', '送礼体面'],
    badges: ['正品保证', '可开发票', '配礼袋'], detail: { origin: '国内', degree: '', ingredient: '详见内附', scene: '中秋、春节送礼首选' },
    specs: [
      { id: 'sku-gift-1', name: '白酒经典款礼盒', price: 399, linePrice: 458, stockTotal: 6, stockSold: 1, stockLocked: 0, limit: 2 }
    ]
  }
]

const banners = [
  {
    id: 'b-1', title: '啤酒整箱立减 20', subtitle: '冰镇发货 · 预计30分钟送达',
    theme: 'green', accent: '#3A7050', categoryId: 'beer'
  },
  {
    id: 'b-2', title: '送礼有面 正品可开票', subtitle: '名酒礼盒 · 配礼袋 · 可开发票',
    theme: 'wine', accent: '#83433B', categoryId: 'gift'
  }
]

const settings = {
  storeName: '巷里酒仓',
  address: '朝阳区望京西园',
  phone: '010-88886666',
  lat: 39.996716,
  lng: 116.471905,
  openStartMin: 600,
  openEndMin: 1560,
  paused: false,
  deliveryRadiusKm: 3,
  minOrder: 39,
  deliveryFee: 5,
  freeDeliveryThreshold: 59,
  nightFee: 3,
  nightFeeEnabled: true,
  nightStartMin: 1320,
  customerServiceStartMin: 600,
  customerServiceEndMin: 1440
}

const addresses = [
  {
    id: 'addr-1', name: '王先生', phone: '13800138001', region: '北京朝阳区',
    detail: '望京西园三区 5号楼 1203', tag: '家', distanceKm: 1.2, isDefault: true
  },
  {
    id: 'addr-2', name: '李女士', phone: '13600136002', region: '北京朝阳区',
    detail: '望京SOHO T2 15层', tag: '公司', distanceKm: 2.6, isDefault: false
  },
  {
    id: 'addr-3', name: '张先生', phone: '13900139003', region: '北京通州区',
    detail: '万达广场B座 809室', tag: '', distanceKm: 4.8, isDefault: false
  }
]

const couponTemplates = [
  { id: 'tpl-new', name: '新人专享券', type: 'amount', amount: 3, threshold: 39, scope: 'all', durationDays: 30 },
  { id: 'tpl-59-5', name: '满减券', type: 'amount', amount: 5, threshold: 59, scope: 'all', durationDays: 7 },
  { id: 'tpl-99-15', name: '满减券', type: 'amount', amount: 15, threshold: 99, scope: 'all', durationDays: 14 },
  { id: 'tpl-free', name: '免配送费券', type: 'delivery', amount: 0, threshold: 0, scope: 'delivery', durationDays: 7 },
  { id: 'tpl-self', name: '自提专享券', type: 'amount', amount: 5, threshold: 39, scope: 'selfpickup', durationDays: 30 }
]

function buildCoupons() {
  const all = []
  couponTemplates.forEach((tpl) => {
    all.push({
      id: 'coupon-' + tpl.id,
      templateId: tpl.id,
      name: tpl.name,
      type: tpl.type,
      amount: tpl.amount,
      threshold: tpl.threshold,
      scope: tpl.scope,
      expiresAt: now + tpl.durationDays * DAY,
      createdAt: now - 3 * DAY,
      used: false
    })
  })
  return all
}

function buildDemoOrders() {
  const yesterday = now - 1 * DAY
  const twoDaysAgo = now - 2 * DAY
  return [
    {
      id: 'DEMO-001', orderNo: '2026101800012', userId: 'local-user', type: 'delivery',
      status: 'completed', payStatus: 'paid', businessDate: '2026-10-17',
      goodsAmount: 116, discountAmount: 5, freightAmount: 0, nightFee: 0, payAmount: 111,
      createdAt: twoDaysAgo, paidAt: twoDaysAgo + 120000, acceptedAt: twoDaysAgo + 300000,
      pickedUpAt: twoDaysAgo + 1200000, deliveredAt: twoDaysAgo + 2700000, completedAt: twoDaysAgo + 2800000,
      pickupCode: null,
      items: [
        { name: '汾酒 玻汾 53度 475ml', skuName: '单瓶 475ml', price: 58, qty: 2, image: '/assets/images/baijiu-niu.svg', discountShare: 5 }
      ],
      address: { name: '王先生', phone: '13800138001', detail: '望京西园三区 5号楼 1203', distanceKm: 1.2 },
      remark: '放门口', couponTitle: '满 59 减 5',
      timeline: [
        { status: 'created', label: '下单成功', time: twoDaysAgo },
        { status: 'paid', label: '已支付', time: twoDaysAgo + 120000 },
        { status: 'accepted', label: '店家已接单', time: twoDaysAgo + 300000 },
        { status: 'picked_up', label: '骑手已取货', time: twoDaysAgo + 1200000 },
        { status: 'delivered', label: '已送达', time: twoDaysAgo + 2700000 }
      ]
    },
    {
      id: 'DEMO-002', orderNo: '2026101900034', userId: 'local-user', type: 'selfpickup',
      status: 'completed', payStatus: 'paid', businessDate: '2026-10-18',
      goodsAmount: 98, discountAmount: 0, freightAmount: 0, nightFee: 0, payAmount: 98,
      createdAt: yesterday, paidAt: yesterday + 90000, acceptedAt: yesterday + 180000,
      readyAt: yesterday + 600000, completedAt: yesterday + 1800000,
      pickupCode: '385192',
      items: [
        { name: '牛栏山 陈酿白酒 42度 500ml', skuName: '整箱 6瓶', price: 98, qty: 1, image: '/assets/images/baijiu-niu.svg', discountShare: 0 }
      ],
      address: null,
      remark: '', couponTitle: null,
      timeline: [
        { status: 'created', label: '下单成功', time: yesterday },
        { status: 'paid', label: '已支付', time: yesterday + 90000 },
        { status: 'accepted', label: '店家已接单', time: yesterday + 180000 },
        { status: 'ready', label: '备货完成，待取货', time: yesterday + 600000 },
        { status: 'completed', label: '已取货', time: yesterday + 1800000 }
      ]
    }
  ]
}

module.exports = {
  categories,
  products,
  banners,
  settings,
  addresses,
  couponTemplates,
  buildCoupons,
  buildDemoOrders
}
