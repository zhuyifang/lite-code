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
    
    // 检查是否是损坏的JSON（PowerShell引号问题）
    if (args.data && args.data.includes(':') && !args.data.includes('"') && !args.data.includes("'") && args.data.match(/\w+:\w+/)) {
      // 尝试修复PowerShell引号处理问题
      console.log('检测到可能的PowerShell引号处理问题，尝试修复...');
      const pairs = args.data.split(',');
      const obj = {};
      for (const pair of pairs) {
        const [key, value] = pair.split(':');
        if (key && value) {
          // 清理可能的多余字符
          const cleanKey = key.replace(/{/, '').trim();
          const cleanValue = value.replace(/}/, '').trim();
          obj[cleanKey] = cleanValue;
        }
      }
      args.data = JSON.stringify(obj);
      console.log('修复后的JSON数据:', args.data);
    }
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

// 主函数
async function main() {
  if (process.argv.length < 4) {
    console.log('用法示例:');
    console.log('  node api-test-simple.js POST "http://localhost:3000/auth/register" \'{"email":"test@example.com","password":"123456","nickname":"测试用户"}\'');
    console.log('  node api-test-simple.js GET "http://localhost:3000/collections"');
    console.log('  node api-test-simple.js POST "http://localhost:3000/auth/login" \'{"email":"test@example.com","password":"123456"}\' -H "Content-Type: application/json"');
    return;
  }
  
  try {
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
  } catch (error) {
    console.error('执行过程中发生错误:', error);
  }
}

// 执行测试
main();