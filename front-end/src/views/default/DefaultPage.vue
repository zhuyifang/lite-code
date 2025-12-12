<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute } from 'vue-router';
import apiClient from '../../utils/axios';
import { message } from 'ant-design-vue';

// 定义响应式数据
const route = useRoute();
const tableName = ref('');
const dataList = ref<any[]>([]);
const loading = ref(false);
const searchParams = ref<Record<string, any>>({});
const columns = ref<any[]>([]);

const pagination = ref({
  current: 1,
  pageSize: 10,
  total: 0,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (total: number) => `共 ${total} 条数据`,
});

// 计算属性：构建查询参数
const queryParams = computed(() => {
  return {
    page: pagination.value.current,
    limit: pagination.value.pageSize,
    ...searchParams.value
  };
});

// 获取表名
const getTableName = () => {
  // 从路由参数中获取表名
  tableName.value = route.query.table as string || '';
  if (!tableName.value) {
    message.error('未指定表名');
    return false;
  }
  return true;
};

// 获取数据列表
const fetchDataList = async () => {
  if (!getTableName()) return;
  
  loading.value = true;
  try {
    const response = await apiClient.get(`/items/${tableName.value}`, {
      params: queryParams.value
    });
    
    if (response.data.success) {
      dataList.value = response.data.data;
      pagination.value.total = response.data.meta?.total || 0;
      
      // 如果是第一次加载数据，初始化列定义
      if (columns.value.length === 0 && dataList.value.length > 0) {
        const firstRow = dataList.value[0];
        columns.value = Object.keys(firstRow).map(key => ({
          title: key,
          dataIndex: key,
          key: key
        }));
      }
    } else {
      message.error(response.data.message || '获取数据失败');
    }
  } catch (error) {
    console.error('获取数据失败:', error);
    message.error('获取数据失败');
  } finally {
    loading.value = false;
  }
};

// 处理分页变化
const handlePageChange = (page: number, pageSize?: number) => {
  pagination.value.current = page;
  if (pageSize) {
    pagination.value.pageSize = pageSize;
  }
  fetchDataList();
};

// 处理搜索
const handleSearch = () => {
  // 重置到第一页
  pagination.value.current = 1;
  fetchDataList();
};

// 重置搜索
const resetSearch = () => {
  searchParams.value = {};
  handleSearch();
};

// 页面加载时获取数据
onMounted(() => {
  fetchDataList();
});
</script>

<template>
  <div>
    <a-card>
      <template #title>
        <h2>通用管理</h2>
      </template>
      
      <a-alert 
        :message="'当前表名: ' + tableName" 
        type="info" 
        style="margin-bottom: 20px;"
      />
      
      <!-- 搜索区域 -->
      <a-card title="搜索条件" size="small" style="margin-bottom: 20px;">
        <a-row :gutter="24">
          <a-col 
            v-for="column in columns.slice(0, 4)" 
            :key="column.key" 
            :span="6"
          >
            <a-form-item :label="column.title" labelCol="{ span: 6 }" wrapperCol="{ span: 18 }">
              <a-input 
                v-model:value="searchParams[column.dataIndex]" 
                :placeholder="'请输入' + column.title"
                allowClear
              />
            </a-form-item>
          </a-col>
        </a-row>
        
        <a-row>
          <a-col :span="24" style="text-align: right;">
            <a-button @click="resetSearch" style="margin-right: 8px;">重置</a-button>
            <a-button type="primary" @click="handleSearch">搜索</a-button>
          </a-col>
        </a-row>
      </a-card>
      
      <!-- 数据表格 -->
      <a-table 
        :dataSource="dataList" 
        :loading="loading"
        :pagination="pagination"
        @change="handlePageChange"
        :scroll="{ x: 'max-content' }"
        :columns="columns"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex">
            <span v-if="record[column.dataIndex] !== null && record[column.dataIndex] !== undefined">
              {{ record[column.dataIndex] }}
            </span>
            <span v-else>-</span>
          </template>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<style scoped>
</style>