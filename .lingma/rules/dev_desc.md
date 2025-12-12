---
trigger: always_on
---

## 编码注意事项
- 使用pnpm管理包
- 使用 node "const axios = require('axios');axios.request" 的方式发送接口测试请求
- 这是windows系统,使用PowerShell支持的命令
- 在运行npm run dev之前应该检查是否有命令行窗口正在运行此命令,不要重复运行,因为我们的命令支持watch diamagnetic修改后会自动重新运行
- 日志,注释使用中文
- 编码完成后 应该立即开始测试,通过测试的才算完成
- 创建临时的测试文件,测试完成后删除