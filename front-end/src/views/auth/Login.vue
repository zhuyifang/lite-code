<template>
  <div class="login-container">
    <div class="login-box">
      <div class="login-header">
        <div class="logo">
          <span class="logo-icon">🔒</span>
        </div>
        <h2>LiteCode 系统登录</h2>
        <p class="subtitle">欢迎使用管理系统</p>
      </div>
      
      <a-form
        :model="formState"
        :rules="rules"
        @finish="handleLogin"
        layout="vertical"
      >
        <a-form-item label="公司编码" name="companyCode" v-if="!hasCompanyCodeInUrl">
          <a-input 
            v-model:value="formState.companyCode" 
            placeholder="请输入公司编码"
            size="large"
          >
            <template #prefix>
              <BankOutlined />
            </template>
          </a-input>
        </a-form-item>

        <a-form-item label="邮箱" name="email">
          <a-input 
            v-model:value="formState.email" 
            placeholder="请输入邮箱"
            size="large"
          >
            <template #prefix>
              <UserOutlined />
            </template>
          </a-input>
        </a-form-item>

        <a-form-item label="密码" name="password">
          <a-input-password
            v-model:value="formState.password"
            placeholder="请输入密码"
            size="large"
          >
            <template #prefix>
              <LockOutlined />
            </template>
          </a-input-password>
        </a-form-item>

        <a-form-item class="actions">
          <a-row justify="space-between">
            <a-col>
              <a-checkbox v-model:checked="rememberMe">记住我</a-checkbox>
            </a-col>
          </a-row>
        </a-form-item>

        <a-form-item>
          <a-button
            type="primary"
            html-type="submit"
            :loading="loading"
            size="large"
            block
            class="login-button"
          >
            登录
          </a-button>
        </a-form-item>
        
        <div class="divider">
          <span>或</span>
        </div>
        
        <div class="social-login">
          <a-button shape="circle" class="social-btn">
            <template #icon>
              <WechatOutlined />
            </template>
          </a-button>
          <a-button shape="circle" class="social-btn">
            <template #icon>
              <QqOutlined />
            </template>
          </a-button>
          <a-button shape="circle" class="social-btn">
            <template #icon>
              <GithubOutlined />
            </template>
          </a-button>
        </div>
      </a-form>
      
      <div class="footer">
        <p>© 2025 LiteCode. All rights reserved.</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { UserOutlined, LockOutlined, BankOutlined, WechatOutlined, QqOutlined, GithubOutlined } from '@ant-design/icons-vue';
import { message } from 'ant-design-vue';
import { useRouter } from 'vue-router';
import apiClient from '../../utils/axios';
import { useUserStore } from '../../stores/userStore';

interface FormState {
  companyCode: string;
  email: string;
  password: string;
}

const router = useRouter();
const userStore = useUserStore();
const loading = ref(false);
const rememberMe = ref<boolean>(false);
const hasCompanyCodeInUrl = ref<boolean>(false);

const formState = reactive<FormState>({
  companyCode: 'PLATFORM_ADMIN',
  email: 'admin@admin.com',
  password: '123456'
});

// 检查URL参数中是否包含公司编码
onMounted(() => {
  const urlParams = new URLSearchParams(window.location.search);
  const companyCode = urlParams.get('companyCode');
  if (companyCode) {
    hasCompanyCodeInUrl.value = true;
    formState.companyCode = companyCode;
  }
});

const rules = {
  companyCode: [
    { required: true, message: '请输入公司编码!' }
  ],
  email: [
    { required: true, message: '请输入邮箱!' },
    { type: 'email', message: '请输入有效的邮箱地址!' }
  ],
  password: [
    { required: true, message: '请输入密码!' },
    { min: 6, message: '密码至少6位字符!' }
  ]
};

const handleLogin = async (values: FormState) => {
  try {
    loading.value = true;
    // 直接调用后端登录接口
    const response = await apiClient.post('/auth/login', {
      companyCode: values.companyCode,
      email: values.email,
      password: values.password
    });
    
    // 登录成功后保存token等信息
    const { access_token, refresh_token } = response.data.data;
    userStore.setAccessToken(access_token);
    userStore.setRefreshToken(refresh_token);
    
    // 获取当前用户详细信息
    try {
      const userResponse = await apiClient.get('/auth/me');
      userStore.setUserInfo(userResponse.data.data);
    } catch (userError) {
      console.error('获取用户信息失败:', userError);
      message.warning('获取用户详细信息失败');
    }
    
    message.success('登录成功');
    router.push('/');
  } catch (error: any) {
    console.error('登录失败:', error);
    message.error(error.response?.data?.message || '登录失败，请检查用户名和密码');
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  position: relative;
  overflow: hidden;
}

.login-container::before {
  content: "";
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0) 70%);
  transform: rotate(30deg);
}

.login-box {
  width: 100%;
  max-width: 400px;
  padding: 40px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  box-shadow: 0 15px 35px rgba(0, 0, 0, 0.2);
  backdrop-filter: blur(10px);
  position: relative;
  z-index: 1;
}

.login-header {
  text-align: center;
  margin-bottom: 30px;
}

.logo {
  width: 60px;
  height: 60px;
  margin: 0 auto 15px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.logo-icon {
  font-size: 28px;
  color: white;
}

.login-header h2 {
  font-size: 24px;
  color: #333;
  margin: 0 0 8px 0;
  font-weight: 600;
}

.subtitle {
  color: #666;
  margin: 0;
  font-size: 14px;
}

.actions {
  margin-bottom: 20px !important;
}

.actions :deep(.ant-row) {
  width: 100%;
}

.actions :deep(.ant-col) {
  flex: none;
}

.actions :deep(.ant-col:first-child) {
  flex: 1;
}

.login-button {
  margin-top: 10px;
  height: 42px;
  font-weight: 500;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
}

.divider {
  text-align: center;
  margin: 25px 0;
  position: relative;
  color: #999;
}

.divider::before {
  content: "";
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  height: 1px;
  background: #e8e8e8;
  z-index: 1;
}

.divider span {
  display: inline-block;
  padding: 0 15px;
  background: rgba(255, 255, 255, 0.95);
  position: relative;
  z-index: 2;
}

.social-login {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-top: 20px;
}

.social-btn {
  border: 1px solid #d9d9d9;
  color: #666;
  transition: all 0.3s;
}

.social-btn:hover {
  border-color: #1890ff;
  color: #1890ff;
  transform: translateY(-2px);
}

.footer {
  text-align: center;
  margin-top: 30px;
  color: #999;
  font-size: 12px;
}

@media (max-width: 480px) {
  .login-box {
    padding: 30px 20px;
    margin: 0 15px;
  }
}
</style>