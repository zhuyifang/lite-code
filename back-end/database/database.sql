-- 创建枚举类型
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_status') THEN
    CREATE TYPE user_status AS ENUM ('active', 'inactive', 'suspended');
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'permission_action') THEN
    CREATE TYPE permission_action AS ENUM ('create', 'read', 'update', 'delete');
  END IF;
END $$;

-- ==============================
-- 数据库表结构定义
-- ==============================

-- 公司表
CREATE TABLE IF NOT EXISTS sys_companies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    parent_id INTEGER REFERENCES sys_companies(id),
    created_by INTEGER REFERENCES sys_users(id),
    updated_by INTEGER REFERENCES sys_users(id)
);

-- 部门表
CREATE TABLE IF NOT EXISTS sys_departments (
    id SERIAL PRIMARY KEY,
    company_id INTEGER NOT NULL REFERENCES sys_companies(id),
    parent_id INTEGER REFERENCES sys_departments(id),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    leader_user_id INTEGER REFERENCES sys_users(id),
    created_by INTEGER REFERENCES sys_users(id),
    updated_by INTEGER REFERENCES sys_users(id)
);

-- 角色表
CREATE TABLE IF NOT EXISTS sys_roles (
    id SERIAL PRIMARY KEY,
    company_id INTEGER NOT NULL REFERENCES sys_companies(id),
    name VARCHAR(50) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(company_id, name)
);

-- 用户表
CREATE TABLE IF NOT EXISTS sys_users (
    id SERIAL PRIMARY KEY,
    company_id INTEGER NOT NULL REFERENCES sys_companies(id),
    department_id INTEGER REFERENCES sys_departments(id),
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    nickname VARCHAR(50),
    avatar VARCHAR(255),
    role_id INTEGER NOT NULL REFERENCES sys_roles(id),
    status VARCHAR(20) DEFAULT 'active',
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 权限表
CREATE TABLE IF NOT EXISTS sys_permissions (
    id SERIAL PRIMARY KEY,
    company_id INTEGER NOT NULL REFERENCES sys_companies(id),
    role_id INTEGER NOT NULL REFERENCES sys_roles(id),
    collection VARCHAR(100) NOT NULL,
    action VARCHAR(20) NOT NULL CHECK (action IN ('create', 'read', 'update', 'delete')),
    fields TEXT,
    conditions JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 菜单表
CREATE TABLE IF NOT EXISTS sys_menus (
    id SERIAL PRIMARY KEY,
    company_id INTEGER NOT NULL REFERENCES sys_companies(id),
    parent_id INTEGER REFERENCES sys_menus(id),
    name VARCHAR(100) NOT NULL,
    icon VARCHAR(50),
    path VARCHAR(255),
    component VARCHAR(255),
    redirect VARCHAR(255),
    sort_order INTEGER DEFAULT 0,
    is_visible BOOLEAN DEFAULT true,
    permission_key VARCHAR(100),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 插件表
CREATE TABLE IF NOT EXISTS sys_plugins (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    version VARCHAR(20),
    status VARCHAR(20) DEFAULT 'inactive',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 文件夹表
CREATE TABLE IF NOT EXISTS sys_folders (
    id SERIAL PRIMARY KEY,
    company_id INTEGER NOT NULL REFERENCES sys_companies(id),
    parent_folder_id INTEGER REFERENCES sys_folders(id),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by INTEGER REFERENCES sys_users(id),
    updated_by INTEGER REFERENCES sys_users(id)
);

-- 系统设置表
CREATE TABLE IF NOT EXISTS sys_settings (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES sys_companies(id),
    key VARCHAR(100) UNIQUE NOT NULL,
    value TEXT,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by INTEGER REFERENCES sys_users(id),
    updated_by INTEGER REFERENCES sys_users(id)
);

-- 会话表
CREATE TABLE IF NOT EXISTS sys_sessions (
    id SERIAL PRIMARY KEY,
    company_id INTEGER NOT NULL REFERENCES sys_companies(id),
    user_id INTEGER REFERENCES sys_users(id),
    session_token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 日志表
CREATE TABLE IF NOT EXISTS sys_logs (
    id SERIAL PRIMARY KEY,
    company_id INTEGER NOT NULL REFERENCES sys_companies(id),
    user_id INTEGER REFERENCES sys_users(id),
    action VARCHAR(100) NOT NULL,
    description TEXT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 设置表
CREATE TABLE IF NOT EXISTS sys_settings (
    id SERIAL PRIMARY KEY,
    key VARCHAR(100) UNIQUE NOT NULL,
    value TEXT,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 文件表
CREATE TABLE IF NOT EXISTS sys_files (
    id SERIAL PRIMARY KEY,
    company_id INTEGER NOT NULL REFERENCES sys_companies(id),
    user_id INTEGER REFERENCES sys_users(id),
    filename VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100),
    size BIGINT,
    path VARCHAR(500),
    url VARCHAR(500),
    storage_type VARCHAR(20) DEFAULT 'local',
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    folder_id INTEGER REFERENCES sys_folders(id)
);

-- ==============================
-- 添加所有表注释
-- ==============================

COMMENT ON TABLE sys_companies IS '公司表';
COMMENT ON COLUMN sys_companies.id IS '公司唯一标识';
COMMENT ON COLUMN sys_companies.name IS '公司名称';
COMMENT ON COLUMN sys_companies.code IS '公司编码';
COMMENT ON COLUMN sys_companies.description IS '公司描述';
COMMENT ON COLUMN sys_companies.status IS '公司状态';
COMMENT ON COLUMN sys_companies.created_at IS '创建时间';
COMMENT ON COLUMN sys_companies.updated_at IS '更新时间';

COMMENT ON TABLE sys_departments IS '部门表';
COMMENT ON COLUMN sys_departments.id IS '部门唯一标识';
COMMENT ON COLUMN sys_departments.company_id IS '所属公司ID';
COMMENT ON COLUMN sys_departments.parent_id IS '父级部门ID';
COMMENT ON COLUMN sys_departments.name IS '部门名称';
COMMENT ON COLUMN sys_departments.description IS '部门描述';
COMMENT ON COLUMN sys_departments.sort_order IS '显示顺序';
COMMENT ON COLUMN sys_departments.created_at IS '创建时间';
COMMENT ON COLUMN sys_departments.updated_at IS '更新时间';

COMMENT ON TABLE sys_roles IS '系统角色表';
COMMENT ON COLUMN sys_roles.id IS '角色唯一标识';
COMMENT ON COLUMN sys_roles.company_id IS '所属公司ID';
COMMENT ON COLUMN sys_roles.name IS '角色名称';
COMMENT ON COLUMN sys_roles.description IS '角色描述';
COMMENT ON COLUMN sys_roles.created_at IS '创建时间';
COMMENT ON COLUMN sys_roles.updated_at IS '更新时间';

COMMENT ON TABLE sys_users IS '核心用户表';
COMMENT ON COLUMN sys_users.id IS '用户唯一标识';
COMMENT ON COLUMN sys_users.company_id IS '所属公司ID';
COMMENT ON COLUMN sys_users.department_id IS '所属部门ID';
COMMENT ON COLUMN sys_users.email IS '用户邮箱地址';
COMMENT ON COLUMN sys_users.password IS '用户密码';
COMMENT ON COLUMN sys_users.nickname IS '用户昵称';
COMMENT ON COLUMN sys_users.avatar IS '用户头像链接';
COMMENT ON COLUMN sys_users.role_id IS '用户角色ID';
COMMENT ON COLUMN sys_users.status IS '用户状态';
COMMENT ON COLUMN sys_users.last_login IS '最后登录时间';
COMMENT ON COLUMN sys_users.created_at IS '创建时间';
COMMENT ON COLUMN sys_users.updated_at IS '更新时间';

COMMENT ON TABLE sys_permissions IS '权限表';
COMMENT ON COLUMN sys_permissions.id IS '权限唯一标识';
COMMENT ON COLUMN sys_permissions.company_id IS '所属公司ID';
COMMENT ON COLUMN sys_permissions.role_id IS '角色ID';
COMMENT ON COLUMN sys_permissions.collection IS '数据集合名称';
COMMENT ON COLUMN sys_permissions.action IS '操作类型(create,read,update,delete)';
COMMENT ON COLUMN sys_permissions.fields IS '允许访问的字段列表';
COMMENT ON COLUMN sys_permissions.conditions IS '权限条件';
COMMENT ON COLUMN sys_permissions.created_at IS '创建时间';
COMMENT ON COLUMN sys_permissions.updated_at IS '更新时间';

COMMENT ON TABLE sys_menus IS '菜单表';
COMMENT ON COLUMN sys_menus.id IS '菜单唯一标识';
COMMENT ON COLUMN sys_menus.company_id IS '所属公司ID';
COMMENT ON COLUMN sys_menus.parent_id IS '父级菜单ID';
COMMENT ON COLUMN sys_menus.name IS '菜单名称';
COMMENT ON COLUMN sys_menus.icon IS '菜单图标';
COMMENT ON COLUMN sys_menus.path IS '菜单路径';
COMMENT ON COLUMN sys_menus.component IS '菜单组件';
COMMENT ON COLUMN sys_menus.redirect IS '重定向路径';
COMMENT ON COLUMN sys_menus.sort_order IS '显示顺序';
COMMENT ON COLUMN sys_menus.is_visible IS '是否可见';
COMMENT ON COLUMN sys_menus.permission_key IS '权限键';
COMMENT ON COLUMN sys_menus.description IS '菜单描述';
COMMENT ON COLUMN sys_menus.created_at IS '创建时间';
COMMENT ON COLUMN sys_menus.updated_at IS '更新时间';

COMMENT ON TABLE sys_plugins IS '插件表';
COMMENT ON COLUMN sys_plugins.id IS '插件唯一标识';
COMMENT ON COLUMN sys_plugins.name IS '插件名称';
COMMENT ON COLUMN sys_plugins.code IS '插件编码';
COMMENT ON COLUMN sys_plugins.description IS '插件描述';
COMMENT ON COLUMN sys_plugins.version IS '插件版本';
COMMENT ON COLUMN sys_plugins.status IS '插件状态';
COMMENT ON COLUMN sys_plugins.created_at IS '创建时间';
COMMENT ON COLUMN sys_plugins.updated_at IS '更新时间';

COMMENT ON TABLE sys_settings IS '系统设置表';
COMMENT ON COLUMN sys_settings.id IS '设置项唯一标识';
COMMENT ON COLUMN sys_settings.key IS '设置键名';
COMMENT ON COLUMN sys_settings.value IS '设置值';
COMMENT ON COLUMN sys_settings.description IS '设置描述';
COMMENT ON COLUMN sys_settings.created_at IS '创建时间';
COMMENT ON COLUMN sys_settings.updated_at IS '更新时间';

COMMENT ON TABLE sys_files IS '文件信息表';
COMMENT ON COLUMN sys_files.id IS '文件唯一标识';
COMMENT ON COLUMN sys_files.company_id IS '所属公司ID';
COMMENT ON COLUMN sys_files.user_id IS '上传用户ID';
COMMENT ON COLUMN sys_files.filename IS '文件名';
COMMENT ON COLUMN sys_files.original_name IS '原始文件名';
COMMENT ON COLUMN sys_files.mime_type IS 'MIME类型';
COMMENT ON COLUMN sys_files.size IS '文件大小';
COMMENT ON COLUMN sys_files.path IS '文件路径';
COMMENT ON COLUMN sys_files.url IS '文件URL';
COMMENT ON COLUMN sys_files.storage_type IS '存储类型';
COMMENT ON COLUMN sys_files.status IS '文件状态';
COMMENT ON COLUMN sys_files.created_at IS '创建时间';
COMMENT ON COLUMN sys_files.updated_at IS '更新时间';

-- ==============================
-- 添加外键约束
-- ==============================

-- 为sys_companies添加外键约束
ALTER TABLE sys_companies DROP CONSTRAINT IF EXISTS fk_sys_companies_parent_id;
ALTER TABLE sys_companies ADD CONSTRAINT fk_sys_companies_parent_id 
  FOREIGN KEY (parent_id) REFERENCES sys_companies(id) ON DELETE SET NULL;

ALTER TABLE sys_companies DROP CONSTRAINT IF EXISTS fk_sys_companies_created_by;
ALTER TABLE sys_companies ADD CONSTRAINT fk_sys_companies_created_by 
  FOREIGN KEY (created_by) REFERENCES sys_users(id) ON DELETE SET NULL;

ALTER TABLE sys_companies DROP CONSTRAINT IF EXISTS fk_sys_companies_updated_by;
ALTER TABLE sys_companies ADD CONSTRAINT fk_sys_companies_updated_by 
  FOREIGN KEY (updated_by) REFERENCES sys_users(id) ON DELETE SET NULL;

-- 为sys_departments添加外键约束
ALTER TABLE sys_departments DROP CONSTRAINT IF EXISTS fk_sys_departments_company_id;
ALTER TABLE sys_departments ADD CONSTRAINT fk_sys_departments_company_id 
  FOREIGN KEY (company_id) REFERENCES sys_companies(id) ON DELETE CASCADE;

ALTER TABLE sys_departments DROP CONSTRAINT IF EXISTS fk_sys_departments_parent_id;
ALTER TABLE sys_departments ADD CONSTRAINT fk_sys_departments_parent_id 
  FOREIGN KEY (parent_id) REFERENCES sys_departments(id) ON DELETE SET NULL;

ALTER TABLE sys_departments DROP CONSTRAINT IF EXISTS fk_sys_departments_leader_user_id;
ALTER TABLE sys_departments ADD CONSTRAINT fk_sys_departments_leader_user_id 
  FOREIGN KEY (leader_user_id) REFERENCES sys_users(id) ON DELETE SET NULL;

ALTER TABLE sys_departments DROP CONSTRAINT IF EXISTS fk_sys_departments_created_by;
ALTER TABLE sys_departments ADD CONSTRAINT fk_sys_departments_created_by 
  FOREIGN KEY (created_by) REFERENCES sys_users(id) ON DELETE SET NULL;

ALTER TABLE sys_departments DROP CONSTRAINT IF EXISTS fk_sys_departments_updated_by;
ALTER TABLE sys_departments ADD CONSTRAINT fk_sys_departments_updated_by 
  FOREIGN KEY (updated_by) REFERENCES sys_users(id) ON DELETE SET NULL;

-- 为sys_roles添加外键约束
ALTER TABLE sys_roles DROP CONSTRAINT IF EXISTS fk_sys_roles_company_id;
ALTER TABLE sys_roles ADD CONSTRAINT fk_sys_roles_company_id 
  FOREIGN KEY (company_id) REFERENCES sys_companies(id) ON DELETE CASCADE;

-- 为sys_users添加外键约束
ALTER TABLE sys_users DROP CONSTRAINT IF EXISTS fk_sys_users_role_id;
ALTER TABLE sys_users ADD CONSTRAINT fk_sys_users_role_id 
  FOREIGN KEY (role_id) REFERENCES sys_roles(id) ON DELETE RESTRICT;

ALTER TABLE sys_users DROP CONSTRAINT IF EXISTS fk_sys_users_company_id;
ALTER TABLE sys_users ADD CONSTRAINT fk_sys_users_company_id 
  FOREIGN KEY (company_id) REFERENCES sys_companies(id) ON DELETE CASCADE;

ALTER TABLE sys_users DROP CONSTRAINT IF EXISTS fk_sys_users_department_id;
ALTER TABLE sys_users ADD CONSTRAINT fk_sys_users_department_id 
  FOREIGN KEY (department_id) REFERENCES sys_departments(id) ON DELETE SET NULL;

-- 为sys_permissions添加外键约束
ALTER TABLE sys_permissions DROP CONSTRAINT IF EXISTS fk_sys_permissions_company_id;
ALTER TABLE sys_permissions ADD CONSTRAINT fk_sys_permissions_company_id 
  FOREIGN KEY (company_id) REFERENCES sys_companies(id) ON DELETE CASCADE;

ALTER TABLE sys_permissions DROP CONSTRAINT IF EXISTS fk_sys_permissions_role_id;
ALTER TABLE sys_permissions ADD CONSTRAINT fk_sys_permissions_role_id 
  FOREIGN KEY (role_id) REFERENCES sys_roles(id) ON DELETE CASCADE;

-- 为sys_files添加外键约束
ALTER TABLE sys_files DROP CONSTRAINT IF EXISTS fk_sys_files_company_id;
ALTER TABLE sys_files ADD CONSTRAINT fk_sys_files_company_id 
  FOREIGN KEY (company_id) REFERENCES sys_companies(id) ON DELETE CASCADE;

ALTER TABLE sys_files DROP CONSTRAINT IF EXISTS fk_sys_files_folder_id;
ALTER TABLE sys_files ADD CONSTRAINT fk_sys_files_folder_id 
  FOREIGN KEY (folder_id) REFERENCES sys_folders(id) ON DELETE SET NULL;

ALTER TABLE sys_files DROP CONSTRAINT IF EXISTS fk_sys_files_uploaded_by;
ALTER TABLE sys_files ADD CONSTRAINT fk_sys_files_uploaded_by 
  FOREIGN KEY (uploaded_by) REFERENCES sys_users(id) ON DELETE SET NULL;

-- 为sys_folders添加外键约束
ALTER TABLE sys_folders DROP CONSTRAINT IF EXISTS fk_sys_folders_company_id;
ALTER TABLE sys_folders ADD CONSTRAINT fk_sys_folders_company_id 
  FOREIGN KEY (company_id) REFERENCES sys_companies(id) ON DELETE CASCADE;

ALTER TABLE sys_folders DROP CONSTRAINT IF EXISTS fk_sys_folders_parent_folder_id;
ALTER TABLE sys_folders ADD CONSTRAINT fk_sys_folders_parent_folder_id 
  FOREIGN KEY (parent_folder_id) REFERENCES sys_folders(id) ON DELETE SET NULL;

-- 为sys_settings添加外键约束
ALTER TABLE sys_settings DROP CONSTRAINT IF EXISTS fk_sys_settings_company_id;
ALTER TABLE sys_settings ADD CONSTRAINT fk_sys_settings_company_id 
  FOREIGN KEY (company_id) REFERENCES sys_companies(id) ON DELETE CASCADE;

-- 为sys_sessions添加外键约束
ALTER TABLE sys_sessions DROP CONSTRAINT IF EXISTS fk_sys_sessions_company_id;
ALTER TABLE sys_sessions ADD CONSTRAINT fk_sys_sessions_company_id 
  FOREIGN KEY (company_id) REFERENCES sys_companies(id) ON DELETE CASCADE;

ALTER TABLE sys_sessions DROP CONSTRAINT IF EXISTS fk_sys_sessions_user_id;
ALTER TABLE sys_sessions ADD CONSTRAINT fk_sys_sessions_user_id 
  FOREIGN KEY (user_id) REFERENCES sys_users(id) ON DELETE SET NULL;

-- 为sys_logs添加外键约束
ALTER TABLE sys_logs DROP CONSTRAINT IF EXISTS fk_sys_logs_company_id;
ALTER TABLE sys_logs ADD CONSTRAINT fk_sys_logs_company_id 
  FOREIGN KEY (company_id) REFERENCES sys_companies(id) ON DELETE CASCADE;

ALTER TABLE sys_logs DROP CONSTRAINT IF EXISTS fk_sys_logs_user_id;
ALTER TABLE sys_logs ADD CONSTRAINT fk_sys_logs_user_id 
  FOREIGN KEY (user_id) REFERENCES sys_users(id) ON DELETE SET NULL;

-- 创建更新时间戳触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 为所有表创建更新时间戳触发器
DROP TRIGGER IF EXISTS update_sys_companies_updated_at ON sys_companies;
CREATE TRIGGER update_sys_companies_updated_at BEFORE UPDATE
ON sys_companies FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

DROP TRIGGER IF EXISTS update_sys_departments_updated_at ON sys_departments;
CREATE TRIGGER update_sys_departments_updated_at BEFORE UPDATE
ON sys_departments FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

DROP TRIGGER IF EXISTS update_sys_roles_updated_at ON sys_roles;
CREATE TRIGGER update_sys_roles_updated_at BEFORE UPDATE
ON sys_roles FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

DROP TRIGGER IF EXISTS update_sys_users_updated_at ON sys_users;
CREATE TRIGGER update_sys_users_updated_at BEFORE UPDATE
ON sys_users FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

DROP TRIGGER IF EXISTS update_sys_permissions_updated_at ON sys_permissions;
CREATE TRIGGER update_sys_permissions_updated_at BEFORE UPDATE
ON sys_permissions FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

DROP TRIGGER IF EXISTS update_sys_files_updated_at ON sys_files;
CREATE TRIGGER update_sys_files_updated_at BEFORE UPDATE
ON sys_files FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

DROP TRIGGER IF EXISTS update_sys_folders_updated_at ON sys_folders;
CREATE TRIGGER update_sys_folders_updated_at BEFORE UPDATE
ON sys_folders FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

DROP TRIGGER IF EXISTS update_sys_settings_updated_at ON sys_settings;
CREATE TRIGGER update_sys_settings_updated_at BEFORE UPDATE
ON sys_settings FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

DROP TRIGGER IF EXISTS update_sys_sessions_updated_at ON sys_sessions;
CREATE TRIGGER update_sys_sessions_updated_at BEFORE UPDATE
ON sys_sessions FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

DROP TRIGGER IF EXISTS update_sys_logs_updated_at ON sys_logs;
CREATE TRIGGER update_sys_logs_updated_at BEFORE UPDATE
ON sys_logs FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- ==============================
-- 插件系统表
-- ==============================

-- 插件表
CREATE TABLE IF NOT EXISTS sys_plugins (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  code VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  version VARCHAR(50) DEFAULT '1.0.0',
  status user_status DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 为sys_folders添加注释
COMMENT ON TABLE sys_folders IS '文件夹表';
COMMENT ON COLUMN sys_folders.id IS '文件夹唯一标识';
COMMENT ON COLUMN sys_folders.company_id IS '所属公司ID';
COMMENT ON COLUMN sys_folders.parent_folder_id IS '父级文件夹ID';
COMMENT ON COLUMN sys_folders.name IS '文件夹名称';
COMMENT ON COLUMN sys_folders.description IS '文件夹描述';
COMMENT ON COLUMN sys_folders.created_at IS '创建时间';
COMMENT ON COLUMN sys_folders.updated_at IS '更新时间';
COMMENT ON COLUMN sys_folders.created_by IS '创建者ID';
COMMENT ON COLUMN sys_folders.updated_by IS '更新者ID';

-- 为sys_settings添加注释
COMMENT ON TABLE sys_settings IS '系统设置表';
COMMENT ON COLUMN sys_settings.id IS '设置项唯一标识';
COMMENT ON COLUMN sys_settings.company_id IS '所属公司ID';
COMMENT ON COLUMN sys_settings.key IS '设置键名';
COMMENT ON COLUMN sys_settings.value IS '设置值';
COMMENT ON COLUMN sys_settings.description IS '设置描述';
COMMENT ON COLUMN sys_settings.created_at IS '创建时间';
COMMENT ON COLUMN sys_settings.updated_at IS '更新时间';
COMMENT ON COLUMN sys_settings.created_by IS '创建者ID';
COMMENT ON COLUMN sys_settings.updated_by IS '更新者ID';

-- 为sys_sessions添加注释
COMMENT ON TABLE sys_sessions IS '会话表';
COMMENT ON COLUMN sys_sessions.id IS '会话唯一标识';
COMMENT ON COLUMN sys_sessions.company_id IS '所属公司ID';
COMMENT ON COLUMN sys_sessions.user_id IS '用户ID';
COMMENT ON COLUMN sys_sessions.session_token IS '会话令牌';
COMMENT ON COLUMN sys_sessions.expires_at IS '过期时间';
COMMENT ON COLUMN sys_sessions.created_at IS '创建时间';
COMMENT ON COLUMN sys_sessions.updated_at IS '更新时间';

-- 为sys_logs添加注释
COMMENT ON TABLE sys_logs IS '日志表';
COMMENT ON COLUMN sys_logs.id IS '日志唯一标识';
COMMENT ON COLUMN sys_logs.company_id IS '所属公司ID';
COMMENT ON COLUMN sys_logs.user_id IS '用户ID';
COMMENT ON COLUMN sys_logs.action IS '操作类型';
COMMENT ON COLUMN sys_logs.description IS '操作描述';
COMMENT ON COLUMN sys_logs.ip_address IS 'IP地址';
COMMENT ON COLUMN sys_logs.user_agent IS '用户代理';
COMMENT ON COLUMN sys_logs.created_at IS '创建时间';

-- 公司插件关联表
CREATE TABLE IF NOT EXISTS sys_company_plugins (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL,
  plugin_id INTEGER NOT NULL,
  enabled BOOLEAN DEFAULT TRUE,
  config JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(company_id, plugin_id)
);

-- ==============================
-- 插件系统表注释
-- ==============================

COMMENT ON TABLE sys_plugins IS '插件表';
COMMENT ON COLUMN sys_plugins.id IS '插件唯一标识';
COMMENT ON COLUMN sys_plugins.name IS '插件名称';
COMMENT ON COLUMN sys_plugins.code IS '插件编码';
COMMENT ON COLUMN sys_plugins.description IS '插件描述';
COMMENT ON COLUMN sys_plugins.version IS '插件版本';
COMMENT ON COLUMN sys_plugins.status IS '插件状态';
COMMENT ON COLUMN sys_plugins.created_at IS '创建时间';
COMMENT ON COLUMN sys_plugins.updated_at IS '更新时间';

COMMENT ON TABLE sys_company_plugins IS '公司插件关联表';
COMMENT ON COLUMN sys_company_plugins.id IS '关联唯一标识';
COMMENT ON COLUMN sys_company_plugins.company_id IS '公司ID';
COMMENT ON COLUMN sys_company_plugins.plugin_id IS '插件ID';
COMMENT ON COLUMN sys_company_plugins.enabled IS '是否启用';
COMMENT ON COLUMN sys_company_plugins.config IS '插件配置';
COMMENT ON COLUMN sys_company_plugins.created_at IS '创建时间';
COMMENT ON COLUMN sys_company_plugins.updated_at IS '更新时间';

-- ==============================
-- 插件系统外键约束
-- ==============================

-- 为sys_company_plugins添加外键约束
ALTER TABLE sys_company_plugins DROP CONSTRAINT IF EXISTS fk_sys_company_plugins_company_id;
ALTER TABLE sys_company_plugins ADD CONSTRAINT fk_sys_company_plugins_company_id 
  FOREIGN KEY (company_id) REFERENCES sys_companies(id) ON DELETE CASCADE;

ALTER TABLE sys_company_plugins DROP CONSTRAINT IF EXISTS fk_sys_company_plugins_plugin_id;
ALTER TABLE sys_company_plugins ADD CONSTRAINT fk_sys_company_plugins_plugin_id 
  FOREIGN KEY (plugin_id) REFERENCES sys_plugins(id) ON DELETE CASCADE;

-- ==============================
-- 插件系统触发器
-- ==============================

DROP TRIGGER IF EXISTS update_sys_plugins_updated_at ON sys_plugins;
CREATE TRIGGER update_sys_plugins_updated_at BEFORE UPDATE
ON sys_plugins FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

DROP TRIGGER IF EXISTS update_sys_company_plugins_updated_at ON sys_company_plugins;
CREATE TRIGGER update_sys_company_plugins_updated_at BEFORE UPDATE
ON sys_company_plugins FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- ==============================
-- 数据表设计配置表
-- 用于存储代码生成器所需的表配置信息，包括搜索、列表、表单字段配置等
-- ==============================

-- 数据表设计配置表
CREATE TABLE IF NOT EXISTS sys_data_designs (
  id SERIAL PRIMARY KEY,                         -- 主键ID
  table_name VARCHAR(255) NOT NULL,              -- 对应的数据表名
  preset_type VARCHAR(50) NOT NULL,              -- 配置类型: 'search'(搜索), 'list'(列表), 'form'(表单)
  field_name VARCHAR(255) NOT NULL,              -- 字段名
  field_label VARCHAR(255),                      -- 字段标签（用于界面显示）
  is_relation BOOLEAN DEFAULT FALSE,             -- 是否为关联字段
  relation_table VARCHAR(255),                   -- 关联的数据表名
  relation_display_field VARCHAR(255),           -- 关联表显示字段
  relation_type VARCHAR(50),                     -- 关联类型: 'o2o'(一对一), 'o2m'(一对多), 'm2o'(多对一), 'm2m'(多对多)
  sort_order INTEGER DEFAULT 0,                  -- 排序
  is_visible BOOLEAN DEFAULT TRUE,               -- 是否可见（用于软删除或条件显示）
  config JSONB,                                  -- 其他配置信息（可用于存储额外的UI配置等）
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,-- 创建时间
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP -- 更新时间
);

-- 添加唯一联合索引，确保同一表的同种配置类型中字段不重复
CREATE UNIQUE INDEX IF NOT EXISTS idx_data_design_unique 
ON sys_data_designs (table_name, preset_type, field_name);

-- 添加普通索引，提高查询性能
CREATE INDEX IF NOT EXISTS idx_data_design_table ON sys_data_designs (table_name);
CREATE INDEX IF NOT EXISTS idx_data_design_preset ON sys_data_designs (preset_type);

-- 添加表和字段注释
COMMENT ON TABLE sys_data_designs IS '数据表设计配置表';
COMMENT ON COLUMN sys_data_designs.id IS '主键ID';
COMMENT ON COLUMN sys_data_designs.table_name IS '对应的数据表名';
COMMENT ON COLUMN sys_data_designs.preset_type IS '配置类型: ''search''(搜索), ''list''(列表), ''form''(表单)';
COMMENT ON COLUMN sys_data_designs.field_name IS '字段名';
COMMENT ON COLUMN sys_data_designs.field_label IS '字段标签（用于界面显示）';
COMMENT ON COLUMN sys_data_designs.is_relation IS '是否为关联字段';
COMMENT ON COLUMN sys_data_designs.relation_table IS '关联的数据表名';
COMMENT ON COLUMN sys_data_designs.relation_display_field IS '关联表显示字段';
COMMENT ON COLUMN sys_data_designs.relation_type IS '关联类型: ''o2o''(一对一), ''o2m''(一对多), ''m2o''(多对一), ''m2m''(多对多)';
COMMENT ON COLUMN sys_data_designs.sort_order IS '排序';
COMMENT ON COLUMN sys_data_designs.is_visible IS '是否可见（用于软删除或条件显示）';
COMMENT ON COLUMN sys_data_designs.config IS '其他配置信息（可用于存储额外的UI配置等）';
COMMENT ON COLUMN sys_data_designs.created_at IS '创建时间';
COMMENT ON COLUMN sys_data_designs.updated_at IS '更新时间';

-- 为sys_data_designs表创建更新时间戳触发器
DROP TRIGGER IF EXISTS update_sys_data_designs_updated_at ON sys_data_designs;
CREATE TRIGGER update_sys_data_designs_updated_at BEFORE UPDATE
ON sys_data_designs FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();