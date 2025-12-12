-- ==============================
-- 数据库重置脚本
-- 注意：此脚本会删除所有数据和表结构
-- ==============================

-- 禁用所有触发器和外键约束检查
SET session_replication_role = replica;

-- 删除所有表
DO $$ 
DECLARE 
    r RECORD;
BEGIN
    -- 删除所有用户定义的表
    FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
        EXECUTE 'DROP TABLE IF EXISTS ' || quote_ident(r.tablename) || ' CASCADE';
    END LOOP;
    
    -- 删除所有用户定义的类型
    FOR r IN (SELECT typname FROM pg_type WHERE typtype = 'e' AND typnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')) LOOP
        EXECUTE 'DROP TYPE IF EXISTS ' || quote_ident(r.typname) || ' CASCADE';
    END LOOP;
END $$;

-- 重新启用触发器和外键约束检查
SET session_replication_role = DEFAULT;
