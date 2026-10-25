Component({
  properties: {
    title: { type: String, value: '巷里酒仓' },
    showBack: { type: Boolean, value: false },
    theme: { type: String, value: 'dark' }
  },
  data: {
    statusBarHeight: 20,
    navHeight: 44,
    totalHeight: 64
  },
  lifetimes: {
    attached() {
      const sys = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
      const menu = wx.getMenuButtonBoundingClientRect()
      const statusBarHeight = sys.statusBarHeight || 20
      const navHeight = (menu.top - statusBarHeight) * 2 + menu.height
      const totalHeight = statusBarHeight + navHeight
      this.setData({ statusBarHeight, navHeight, totalHeight })
    }
  },
  methods: {
    onBack() {
      const pages = getCurrentPages()
      if (pages.length > 1) { wx.navigateBack({ delta: 1 }) } else { wx.switchTab({ url: '/pages/home/index' }) }
    }
  }
})
