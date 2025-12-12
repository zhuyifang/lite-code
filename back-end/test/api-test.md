# API 测试文档

本文档列出了系统中所有可用的API接口，方便进行测试和验证。

## 测试方式

您可以使用以下方式测试API接口：

**Node.js 测试脚本**: 运行 `node api.js` 使用简化的参数格式

## 目录
- [认证接口](#认证接口)
- [集合管理接口](#集合管理接口)
- [字段管理接口](#字段管理接口)
- [关系管理接口](#关系管理接口)
- [权限管理接口](#权限管理接口)
- [文件管理接口](#文件管理接口)
- [动态数据接口](#动态数据接口)

## 认证接口

### 用户注册
**POST** `/auth/register`

使用 Node.js 脚本:
```bash
node api.js POST "http://localhost:3000/auth/register" '{"email":"test@example.com","password":"123456","nickname":"测试用户"}'
```

### 用户登录
**POST** `/auth/login`

使用简化版 Node.js 脚本:
```bash
node api.js POST "http://localhost:3000/auth/login" '{"email":"test@example.com","password":"123456"}'
```

### 生成2FA密钥
**POST** `/auth/2fa/generate`

使用简化版 Node.js 脚本:
```bash
node api.js POST "http://localhost:3000/auth/2fa/generate" '{"email":"test@example.com"}'
```

### 验证2FA令牌
**POST** `/auth/2fa/verify`
```bash
curl -X POST http://localhost:3000/auth/2fa/verify \
  -H "Content-Type: application/json" \
  -d '{"secret":"YOUR_SECRET","token":"123456"}'
```

### 启用2FA
**POST** `/auth/2fa/enable`
```bash
curl -X POST http://localhost:3000/auth/2fa/enable \
  -H "Content-Type: application/json" \
  -d '{"userId":1,"secret":"YOUR_SECRET","token":"123456"}'
```

### 禁用2FA
**POST** `/auth/2fa/disable`
```bash
curl -X POST http://localhost:3000/auth/2fa/disable \
  -H "Content-Type: application/json" \
  -d '{"userId":1}'
```

## 集合管理接口

### 获取所有集合
**GET** `/collections`

使用简化版 Node.js 脚本:
```bash
node api.js GET "http://localhost:3000/collections"
```

带分页和搜索参数:
```bash
node api.js GET "http://localhost:3000/collections?page=1&limit=10&search=product"
```

### 获取指定集合
**GET** `/collections/{id}`

使用简化版 Node.js 脚本:
```bash
node api.js GET "http://localhost:3000/collections/1"
```

### 根据名称获取集合
**GET** `/collections/name/{name}`
```bash
curl -X GET http://localhost:3000/collections/name/users
```

### 创建集合
**POST** `/collections`

使用简化版 Node.js 脚本:
```bash
node api.js POST "http://localhost:3000/collections" '{"name":"products","meta":{"note":"产品表"}}' -H "Content-Type: application/json"
```

### 更新集合
**PATCH** `/collections/{id}`
```bash
curl -X PATCH http://localhost:3000/collections/1 \
  -H "Content-Type: application/json" \
  -d '{"meta":{"note":"更新后的产品表"}}'
```

### 删除集合
**DELETE** `/collections/{id}`
```bash
curl -X DELETE http://localhost:3000/collections/1
```

## 字段管理接口

### 获取所有字段
**GET** `/fields`

使用简化版 Node.js 脚本:
```bash
node api.js GET "http://localhost:3000/fields"
```

### 获取指定字段
**GET** `/fields/{id}`
```bash
curl -X GET http://localhost:3000/fields/1
```

### 根据集合ID获取字段
**GET** `/fields/collection/{collectionId}`
```bash
curl -X GET http://localhost:3000/fields/collection/1
```

### 创建字段
**POST** `/fields`

使用简化版 Node.js 脚本:
```bash
node api.js POST "http://localhost:3000/fields" '{"collectionId":1,"field":"name","type":"string","meta":{"note":"名称字段"}}' -H "Content-Type: application/json"
```

### 更新字段
**PATCH** `/fields/{id}`
```bash
curl -X PATCH http://localhost:3000/fields/1 \
  -H "Content-Type: application/json" \
  -d '{"meta":{"note":"更新后的名称字段"}}'
```

### 删除字段
**DELETE** `/fields/{id}`
```bash
curl -X DELETE http://localhost:3000/fields/1
```

## 关系管理接口

### 获取所有关系
**GET** `/relations`

使用简化版 Node.js 脚本:
```bash
node api.js GET "http://localhost:3000/relations"
```

### 获取指定关系
**GET** `/relations/{id}`
```bash
curl -X GET http://localhost:3000/relations/1
```

### 根据集合ID获取关系
**GET** `/relations/collection/{collectionId}`
```bash
curl -X GET http://localhost:3000/relations/collection/1
```

### 创建关系
**POST** `/relations`

使用简化版 Node.js 脚本:
```bash
node api.js POST "http://localhost:3000/relations" '{"manyCollectionId":1,"manyField":"author_id","oneCollectionId":2,"oneField":"id"}' -H "Content-Type: application/json"
```

### 更新关系
**PATCH** `/relations/{id}`
```bash
curl -X PATCH http://localhost:3000/relations/1 \
  -H "Content-Type: application/json" \
  -d '{"junctionField":"updated_junction"}'
```

### 删除关系
**DELETE** `/relations/{id}`
```bash
curl -X DELETE http://localhost:3000/relations/1
```

## 权限管理接口

### 获取所有权限
**GET** `/permissions`

使用简化版 Node.js 脚本:
```bash
node api.js GET "http://localhost:3000/permissions"
```

### 获取指定权限
**GET** `/permissions/{id}`
```bash
curl -X GET http://localhost:3000/permissions/1
```

### 根据角色ID获取权限
**GET** `/permissions/role/{roleId}`
```bash
curl -X GET http://localhost:3000/permissions/role/1
```

### 创建权限
**POST** `/permissions`

使用简化版 Node.js 脚本:
```bash
node api.js POST "http://localhost:3000/permissions" '{"roleId":1,"collection":"users","action":"read","fields":"*"}' -H "Content-Type: application/json"
```

### 更新权限
**PATCH** `/permissions/{id}`
```bash
curl -X PATCH http://localhost:3000/permissions/1 \
  -H "Content-Type: application/json" \
  -d '{"fields":"id,name,email"}'
```

### 删除权限
**DELETE** `/permissions/{id}`
```bash
curl -X DELETE http://localhost:3000/permissions/1
```

## 角色管理接口

### 获取所有角色
**GET** `/permissions/roles`

使用简化版 Node.js 脚本:
```bash
node api.js GET "http://localhost:3000/permissions/roles"
```

### 获取指定角色
**GET** `/permissions/roles/{id}`
```bash
curl -X GET http://localhost:3000/permissions/roles/1
```

### 创建角色
**POST** `/permissions/roles`

使用简化版 Node.js 脚本:
```bash
node api.js POST "http://localhost:3000/permissions/roles" '{"name":"editor","description":"内容编辑员"}' -H "Content-Type: application/json"
```

### 更新角色
**PATCH** `/permissions/roles/{id}`
```bash
curl -X PATCH http://localhost:3000/permissions/roles/1 \
  -H "Content-Type: application/json" \
  -d '{"description":"更新后的描述"}'
```

### 删除角色
**DELETE** `/permissions/roles/{id}`
```bash
curl -X DELETE http://localhost:3000/permissions/roles/1
```

## 文件管理接口

### 获取所有文件
**GET** `/files`

使用简化版 Node.js 脚本:
```bash
node api.js GET "http://localhost:3000/files"
```

### 获取指定文件
**GET** `/files/{id}`
```bash
curl -X GET http://localhost:3000/files/1
```

### 根据文件夹ID获取文件
**GET** `/files/folder/{folderId}`
```bash
curl -X GET http://localhost:3000/files/folder/1
```

### 获取文件元信息
**GET** `/files/{id}/meta`
```bash
curl -X GET http://localhost:3000/files/1/meta
```

### 创建文件记录
**POST** `/files`

使用简化版 Node.js 脚本:
```bash
node api.js POST "http://localhost:3000/files" '{"filenameDownload":"test.txt","storage":"local","filesize":1024}' -H "Content-Type: application/json"
```

### 上传文件
**POST** `/files/upload`
```bash
curl -X POST http://localhost:3000/files/upload \
  -H "Content-Type: application/json" \
  -d '{"filenameDownload":"test.txt","storage":"local","filesize":1024}'
```

### 更新文件
**POST** `/files/{id}`
```bash
curl -X POST http://localhost:3000/files/1 \
  -H "Content-Type: application/json" \
  -d '{"title":"更新后的标题"}'
```

### 删除文件
**DELETE** `/files/{id}`
```bash
curl -X DELETE http://localhost:3000/files/1
```

## 文件夹管理接口

### 获取所有文件夹
**GET** `/files/folders`

使用简化版 Node.js 脚本:
```bash
node api.js GET "http://localhost:3000/files/folders"
```

### 获取指定文件夹
**GET** `/files/folders/{id}`
```bash
curl -X GET http://localhost:3000/files/folders/1
```

### 获取子文件夹
**GET** `/files/folders/subfolders/{parentFolderId}`
```bash
curl -X GET http://localhost:3000/files/folders/subfolders/1
```

### 创建文件夹
**POST** `/files/folders`

使用简化版 Node.js 脚本:
```bash
node api.js POST "http://localhost:3000/files/folders" '{"name":"documents","parentFolderId":null}' -H "Content-Type: application/json"
```

### 更新文件夹
**POST** `/files/folders/{id}`
```bash
curl -X POST http://localhost:3000/files/folders/1 \
  -H "Content-Type: application/json" \
  -d '{"name":"updated_documents"}'
```

### 删除文件夹
**DELETE** `/files/folders/{id}`
```bash
curl -X DELETE http://localhost:3000/files/folders/1
```

## 动态数据接口

系统提供了一个通用的动态数据操作接口，可以根据数据库中的表结构动态处理数据。

### 获取指定表的所有数据
**GET** `/items/{table}`

使用简化版 Node.js 脚本:
```bash
node api.js GET "http://localhost:3000/items/products"
```

带分页和搜索参数:
```bash
node api.js GET "http://localhost:3000/items/products?page=1&limit=10&name=笔记本电脑"
```

### 获取指定表的单条记录
**GET** `/items/{table}/{id}`

使用简化版 Node.js 脚本:
```bash
node api.js GET "http://localhost:3000/items/products/1"
```

### 创建指定表的新记录
**POST** `/items/{table}`

使用简化版 Node.js 脚本:
```bash
node api.js POST "http://localhost:3000/items/products" '{"name":"新产品","price":99.99}' -H "Content-Type: application/json"
```

### 更新指定表的记录
**PATCH** `/items/{table}/{id}`

使用简化版 Node.js 脚本:
```bash
node api.js PATCH "http://localhost:3000/items/products/1" '{"price":79.99}' -H "Content-Type: application/json"
```

### 删除指定表的记录
**DELETE** `/items/{table}/{id}`

使用简化版 Node.js 脚本:
```bash
node api.js DELETE "http://localhost:3000/items/products/1"
```

### 刷新元数据缓存
当数据库表结构发生变化时，可以通过以下接口刷新系统中的元数据缓存：

**POST** `/items/refresh-metadata`

使用简化版 Node.js 脚本:
```bash
node api.js POST "http://localhost:3000/items/refresh-metadata"
```