const store = require('../../services/store')
Page({
  data: {
    keyword: '',
    results: [],
    history: [],
    searched: false
  },
  onShow() {
    try { this.setData({ history: wx.getStorageSync('search_history') || [] }) } catch (e) { }
  },
  onInput(e) { this.setData({ keyword: e.detail.value }) },
  onSearch() {
    const kw = this.data.keyword.trim()
    if (!kw) return
    const history = this.data.history.slice()
    history.unshift(kw)
    const uniq = [...new Set(history)].slice(0, 10)
    this.setData({ history: uniq })
    wx.setStorageSync('search_history', uniq)
    const list = store.getProducts().filter((p) => {
      return p.name.includes(kw) || p.brand.includes(kw) || p.subtitle.includes(kw) || p.categoryId.includes(kw)
    })
    this.setData({ results: list, searched: true })
  },
  onClearHistory() {
    this.setData({ history: [] })
    wx.setStorageSync('search_history', [])
  },
  onTapHistory(e) {
    this.setData({ keyword: e.currentTarget.dataset.text }, () => { this.onSearch() })
  }
})
