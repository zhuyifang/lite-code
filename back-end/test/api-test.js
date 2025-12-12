const https = require('https');
const http = require('http');

// 解析命令行参数
function parseArgs() {
  const args = {};
  for (let i = 2; i < process.argv.length; i++) {
    const arg = process.argv[i];
    
    if (arg === '-X' || arg === '--method') {
      args.method = process.argv[++i];
    } else if (arg === '-H' || arg === '--header') {
      if (!args.headers) args.headers = {};
      const header = process.argv[++i];
      const [key, value] = header.split(':');
      if (key && value) {
        args.headers[key.trim()] = value.trim();
      }
    } else if (arg === '-d' || arg === '--data') {
      args.data = process.argv[++i];
    } else if (arg.startsWith('http://') || arg.startsWith('https://')) {
      args.url = arg;
    } else if (!args.url && (arg.includes('localhost') || arg.includes('127.0.0.1'))) {
      args.url = arg;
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
  if (process.argv.length <= 2) {
    console.log('用法示例:');
    console.log('  node api-test.js -X POST http://localhost:3000/auth/register \\');
    console.log('    -H "Content-Type: application/json" \\');
    console.log('    -d \'{"email":"test@example.com","password":"123456","nickname":"测试用户"}\'');
    console.log('');
    console.log('  node api-test.js -X POST http://localhost:3000/auth/login \\');
    console.log('    -H "Content-Type: application/json" \\');
    console.log('    -d \'{"email":"test@example.com","password":"123456"}\'');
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