import axios from 'axios';

// 扩展 Window 接口
declare global {
  interface Window {
    apiClient: typeof apiClient;
  }
}

// 创建 axios 实例
const apiClient = axios.create({
  baseURL: 'http://localhost:3000',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器
apiClient.interceptors.request.use(
  (config) => {
    // 在发送请求之前做些什么
    // 注意：不能直接导入 userStore，会造成循环依赖
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    // 对请求错误做些什么
    return Promise.reject(error);
  }
);

// 响应拦截器
apiClient.interceptors.response.use(
  (response) => {
    // 对响应数据做点什么
    return response;
  },
  async (error) => {
    // 对响应错误做点什么
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      // 尝试刷新令牌
      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }
        
        const response = await apiClient.post('/auth/refresh', {
          refresh_token: refreshToken
        });
        
        const { access_token } = response.data.data;
        localStorage.setItem('access_token', access_token);
        
        // 更新当前请求的 Authorization 头部
        originalRequest.headers.Authorization = `Bearer ${access_token}`;
        
        // 重新发送原始请求
        return apiClient(originalRequest);
      } catch (refreshError) {
        // 如果刷新失败，清除令牌并重定向到登录页
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
      }
    }
    
    return Promise.reject(error);
  }
);

// 将 apiClient 挂载到 window 对象上
window.apiClient = apiClient;

export default apiClient;