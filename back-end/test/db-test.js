const { Client } = require('pg');

async function testForeignKeys() {
  const client = new Client({
    user: 'postgres',
    host: 'localhost',
    database: 'auto-code',
    password: '123456',
    port: 5432,
  });

  try {
    await client.connect();
    
    // 检查所有表
    const tables = await client.query(`
      SELECT tablename FROM pg_tables WHERE schemaname = 'public'
    `);
    
    console.log('Tables in database:', tables.rows);
    
    // 测试查询 sys_users 表的外键信息
    const res = await client.query(`
      SELECT
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name
      FROM 
        information_schema.table_constraints AS tc 
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_name = 'sys_users'
    `);
    
    console.log('Foreign keys for sys_users:', res.rows);
    
    // 检查所有约束类型
    const constraints = await client.query(`
      SELECT constraint_name, constraint_type 
      FROM information_schema.table_constraints 
      WHERE table_name = 'sys_users'
    `);
    
    console.log('All constraints for sys_users:', constraints.rows);
    
    // 检查 sys_users 表结构
    const tableInfo = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'sys_users' 
      ORDER BY ordinal_position
    `);
    
    console.log('sys_users table structure:', tableInfo.rows);
    
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await client.end();
  }
}

testForeignKeys();