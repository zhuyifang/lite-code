// global.d.ts
export {};

declare global {
  interface Window {
    apiClient: import('axios').AxiosInstance;
  }
}