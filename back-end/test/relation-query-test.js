const https = require('https');
const http = require('http');

// 解析命令行参数
function parseArgs() {
  const args = {};
  
  // 第一个参数是方法
  if (process.argv.length >= 3) {
    args.method = process.argv[2];
  }
  
  // 第二个参数是URL
  if (process.argv.length >= 4) {
    args.url = process.argv[3];
  }
  
  // 第三个参数是数据（如果是POST/PUT/PATCH等）
  if (process.argv.length >= 5) {
    args.data = process.argv[4];
  }
  
  // 处理选项参数
  for (let i = 5; i < process.argv.length; i++) {
    const arg = process.argv[i];
    
    if (arg === '-H' || arg === '--header') {
      if (!args.headers) args.headers = {};
      const header = process.argv[++i];
      const [key, value] = header.split(':');
      if (key && value) {
        args.headers[key.trim()] = value.trim();
      }
    }
  }
  
  return args;
}

// 发送HTTP请求
async function sendRequest(args) {
  return new Promise((resolve, reject) => {
    try {
      const url = new URL(args.url);
      const protocol = url.protocol === 'https:' ? https : http;
      
      const options = {
        hostname: url.hostname,
        port: url.port || (url.protocol === 'https:' ? 443 : 80),
        path: url.pathname + url.search,
        method: args.method || 'GET',
        headers: args.headers || {}
      };
      
      // 如果有数据，设置Content-Length
      if (args.data) {
        options.headers['Content-Length'] = Buffer.byteLength(args.data);
        if (!options.headers['Content-Type']) {
          options.headers['Content-Type'] = 'application/json';
        }
      }
      
      const req = protocol.request(options, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          console.log(`状态码: ${res.statusCode}`);
          console.log(`响应头: ${JSON.stringify(res.headers, null, 2)}`);
          console.log(`响应数据: ${data}`);
          resolve({ statusCode: res.statusCode, headers: res.headers, data: data });
        });
      });

      req.on('error', (e) => {
        console.error('请求遇到问题:', e.message);
        reject(e);
      });

      // 如果有数据，发送数据
      if (args.data) {
        req.write(args.data);
      }
      
      req.end();
    } catch (error) {
      console.error('解析URL时出错:', error.message);
      reject(error);
    }
  });
}

// 测试关联查询功能
async function testRelationQuery() {
  console.log('开始测试关联查询功能...\n');
  
  try {
    // 1. 测试基本的用户查询
    console.log('1. 测试基本用户查询:');
    await sendRequest({
      method: 'GET',
      url: 'http://localhost:3000/items/sys_users'
    });
    
    console.log('\n' + '='.repeat(50) + '\n');
    
    // 2. 测试带有关联角色信息的用户查询 (role.*)
    console.log('2. 测试带有关联角色信息的用户查询 (role.*):');
    await sendRequest({
      method: 'GET',
      url: 'http://localhost:3000/items/sys_users?fields=id,email,nickname,role.*'
    });
    
    console.log('\n' + '='.repeat(50) + '\n');
    
    // 3. 测试单个用户的关联查询
    console.log('3. 测试单个用户的关联查询:');
    await sendRequest({
      method: 'GET',
      url: 'http://localhost:3000/items/sys_users/1?fields=id,email,nickname,role.*'
    });
    
    console.log('\n' + '='.repeat(50) + '\n');
    
    // 4. 测试更深层次的关联查询 (role.*.*)
    console.log('4. 测试更深层次的关联查询 (role.*.*):');
    await sendRequest({
      method: 'GET',
      url: 'http://localhost:3000/items/sys_users?fields=id,email,nickname,role.*.*'
    });
    
    console.log('\n' + '='.repeat(50) + '\n');
    
    // 5. 测试特定字段的关联查询
    console.log('5. 测试特定字段的关联查询:');
    await sendRequest({
      method: 'GET',
      url: 'http://localhost:3000/items/sys_users?fields=id,email,nickname,role.id,role.name'
    });
    
  } catch (error) {
    console.error('测试过程中发生错误:', error);
  }
}

// 主函数
async function main() {
  if (process.argv.length > 2) {
    // 如果提供了命令行参数，则按常规方式处理
    const args = parseArgs();
    
    if (!args.url) {
      console.error('错误: 未提供URL');
      return;
    }
    
    console.log(`正在发送请求到: ${args.url}`);
    console.log(`方法: ${args.method || 'GET'}`);
    console.log(`请求头: ${JSON.stringify(args.headers || {}, null, 2)}`);
    if (args.data) {
      console.log(`请求数据: ${args.data}`);
    }
    
    await sendRequest(args);
  } else {
    // 否则运行关联查询测试
    await testRelationQuery();
  }
}

// 执行测试
main();