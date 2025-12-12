import { TableMetadata } from '../services/metadata.service';

/**
 * 解析字段参数
 * @param fields 字段参数数组
 * @returns 解析后的字段对象
 */
export function parseFields(fields: string[] | undefined): ParsedFields {
  if (!fields || fields.length === 0) {
    return { baseFields: ['*'], relatedFields: {} };
  }

  const baseFields: string[] = [];
  const relatedFields: Record<string, RelatedField> = {};

  for (const field of fields) {
    if (field.includes('.')) {
      // 关联字段，如 role.*, role.name, role.permissions.*
      const parts = field.split('.');
      const fieldName = parts[0];
      
      if (!relatedFields[fieldName]) {
        relatedFields[fieldName] = {
          fields: [],
          nested: {}
        };
      }
      
      // 如果是通配符或具体字段
      if (parts.length === 2) {
        if (parts[1] === '*') {
          relatedFields[fieldName].fields = ['*'];
        } else {
          relatedFields[fieldName].fields.push(parts[1]);
        }
      } 
      // 如果是嵌套关联，如 role.permissions.*
      else if (parts.length > 2) {
        // 递归构建嵌套结构
        buildNestedStructure(relatedFields[fieldName].nested, parts.slice(1));
      }
    } else {
      // 基础字段
      baseFields.push(field);
    }
  }

  return { 
    baseFields: baseFields.length > 0 ? baseFields : ['*'],
    relatedFields 
  };
}

/**
 * 递归构建嵌套结构
 * @param nested 当前嵌套对象
 * @param parts 剩余的部分
 */
function buildNestedStructure(nested: Record<string, RelatedField>, parts: string[]): void {
  const fieldName = parts[0];
  
  if (!nested[fieldName]) {
    nested[fieldName] = {
      fields: [],
      nested: {}
    };
  }
  
  // 如果只剩最后一个部分
  if (parts.length === 1) {
    nested[fieldName].fields = ['*'];
  } else if (parts.length === 2) {
    if (parts[1] === '*') {
      nested[fieldName].fields = ['*'];
    } else {
      nested[fieldName].fields.push(parts[1]);
    }
  } else {
    // 继续递归
    buildNestedStructure(nested[fieldName].nested, parts.slice(1));
  }
}

/**
 * 根据字段名查找外键信息
 * @param metadata 表元数据
 * @param fieldName 字段名
 * @returns 外键信息
 */
export function findForeignKey(metadata: TableMetadata, fieldName: string) {
  // 查找外键信息
  return metadata.foreignKeys.find(fk => 
    // 直接匹配字段名
    fk.column_name === fieldName ||  
    // 匹配常见的外键命名模式（如 role -> role_id）
    fk.column_name === `${fieldName}_id` ||
    // 匹配系统表前缀的情况（如 role -> sys_role）
    fk.foreign_table_name === `sys_${fieldName}` ||
    fk.foreign_table_name === `sys_${fieldName}s` ||
    // 处理逻辑字段名到物理列名的映射（如 role -> role_id，其中外键列名为 role_id）
    (fk.foreign_table_name.includes(fieldName) && fk.column_name.endsWith('_id'))
  );
}

/**
 * 标准化表名（处理系统表前缀）
 * @param tableName 表名
 * @returns 标准化后的表名
 */
export function normalizeTableName(tableName: string): string {
  // 如果已经是标准系统表名（以sys_开头），直接返回
  if (tableName.startsWith('sys_')) {
    return tableName;
  }
  
  // 否则加上sys_前缀
  return `sys_${tableName}`;
}

/**
 * 处理嵌套关联字段
 * @param fields 字段列表
 * @param fieldName 字段名
 * @returns 嵌套字段
 */
export function extractNestedFields(fields: string[], fieldName: string): string[] {
  return fields
    .filter(f => f.startsWith(fieldName + '.') && f.split('.').length > 2)
    .map(f => f.split('.').slice(1).join('.'));
}

/**
 * 检查是否有深层嵌套字段
 * @param relatedField 关联字段配置
 * @returns 是否有深层嵌套
 */
export function hasDeepNesting(relatedField: RelatedField): boolean {
  // 检查当前层是否有字段
  if (Object.keys(relatedField.nested).length > 0) {
    return true;
  }
  
  // 递归检查更深层
  for (const key in relatedField.nested) {
    if (hasDeepNesting(relatedField.nested[key])) {
      return true;
    }
  }
  
  return false;
}

export interface RelatedField {
  fields: string[];
  nested: Record<string, RelatedField>;
}

export interface ParsedFields {
  baseFields: string[];
  relatedFields: Record<string, RelatedField>;
}