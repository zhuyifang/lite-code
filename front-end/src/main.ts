import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { createPinia } from 'pinia';
import Antd from 'ant-design-vue';
import { 
  MenuOutlined, 
  UserOutlined, 
  TeamOutlined, 
  LockOutlined, 
  SettingOutlined,
  ArrowUpOutlined,
  CheckCircleOutlined,
  BankOutlined,
  WechatOutlined,
  QqOutlined,
  GithubOutlined
} from '@ant-design/icons-vue';

import 'ant-design-vue/dist/reset.css';

const app = createApp(App);
const pinia = createPinia();

// 注册全局图标组件
app.component('MenuOutlined', MenuOutlined);
app.component('UserOutlined', UserOutlined);
app.component('TeamOutlined', TeamOutlined);
app.component('LockOutlined', LockOutlined);
app.component('SettingOutlined', SettingOutlined);
app.component('ArrowUpOutlined', ArrowUpOutlined);
app.component('CheckCircleOutlined', CheckCircleOutlined);
app.component('BankOutlined', BankOutlined);
app.component('WechatOutlined', WechatOutlined);
app.component('QqOutlined', QqOutlined);
app.component('GithubOutlined', GithubOutlined);

app.use(Antd);
app.use(pinia);
app.use(router);
app.mount('#app');