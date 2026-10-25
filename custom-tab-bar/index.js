Component({
  data: {
    selected: 0,
    cartCount: 0,
    list: [
      { pagePath: '/pages/home/index', text: '首页', icon: '⌂' },
      { pagePath: '/pages/category/index', text: '分类', icon: '▦' },
      { pagePath: '/pages/cart/index', text: '购物车', icon: '▤' },
      { pagePath: '/pages/profile/index', text: '我的', icon: '◎' }
    ]
  },
  methods: {
    switchTab(e) {
      const index = Number(e.currentTarget.dataset.index)
      const item = this.data.list[index]
      if (index === this.data.selected) return
      wx.switchTab({ url: item.pagePath })
    }
  }
})
