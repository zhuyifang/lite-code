import { defineStore } from 'pinia'

interface UserState {
  userInfo: any | null
  accessToken: string | null
  refreshToken: string | null
  isLoggedIn: boolean
}

export const useUserStore = defineStore('user', {
  state: (): UserState => ({
    userInfo: null,
    accessToken: localStorage.getItem('access_token'),
    refreshToken: localStorage.getItem('refresh_token'),
    isLoggedIn: false
  }),

  getters: {
    getUserInfo: (state) => state.userInfo,
    getAccessToken: (state) => state.accessToken,
    isAuthenticated: (state) => state.isLoggedIn
  },

  actions: {
    // 设置用户信息
    setUserInfo(userInfo: any) {
      this.userInfo = userInfo
      this.isLoggedIn = true
    },

    // 设置访问令牌
    setAccessToken(token: string | null) {
      this.accessToken = token
      if (token) {
        localStorage.setItem('access_token', token)
      } else {
        localStorage.removeItem('access_token')
      }
    },

    // 设置刷新令牌
    setRefreshToken(token: string | null) {
      this.refreshToken = token
      if (token) {
        localStorage.setItem('refresh_token', token)
      } else {
        localStorage.removeItem('refresh_token')
      }
    },

    // 清除用户信息
    clearUserInfo() {
      this.userInfo = null
      this.setAccessToken(null)
      this.setRefreshToken(null)
      this.isLoggedIn = false
    },

    // 刷新访问令牌
    async refreshAccessToken(): Promise<boolean> {
      // 这个方法将在 axios 拦截器中被调用
      // 此处留空，实际逻辑在 axios 拦截器中处理
      return false;
    },

    // 自动刷新令牌（定时任务）
    setupAutoRefresh() {
      // 每15分钟尝试刷新一次令牌
      setInterval(async () => {
        if (this.refreshToken) {
          await this.refreshAccessToken()
        }
      }, 15 * 60 * 1000) // 15分钟
    },

    // 初始化用户状态
    initUserState() {
      const accessToken = localStorage.getItem('access_token')
      const refreshToken = localStorage.getItem('refresh_token')
      
      if (accessToken && refreshToken) {
        this.accessToken = accessToken
        this.refreshToken = refreshToken
        this.isLoggedIn = true
      }
    }
  }
})