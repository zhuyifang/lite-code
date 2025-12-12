import { Test, TestingModule } from '@nestjs/testing';
import { DefaultValidationService } from './default-validation.service';
import { MetadataService } from '../../common/services/metadata.service';
import { DataSource } from 'typeorm';

describe('DefaultValidationService', () => {
  let service: DefaultValidationService;
  let metadataService: MetadataService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DefaultValidationService,
        {
          provide: MetadataService,
          useValue: {
            getTableMetadata: jest.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<DefaultValidationService>(DefaultValidationService);
    metadataService = module.get<MetadataService>(MetadataService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateData', () => {
    it('should return error for unknown fields', async () => {
      jest.spyOn(metadataService, 'getTableMetadata').mockResolvedValue({
        tableName: 'test_table',
        fields: [
          {
            name: 'id',
            type: 'integer',
            nullable: false,
            defaultValue: null,
            isPrimary: true,
            isUnique: true,
          },
          {
            name: 'name',
            type: 'character varying',
            nullable: false,
            defaultValue: null,
            isPrimary: false,
            isUnique: false,
          }
        ],
        primaryKey: ['id'],
        foreignKeys: [],
        indexes: [],
      });

      const data = { unknown_field: 'test' };
      const errors = await service.validateData('test_table', data);

      // 应该至少有一个错误：未知字段错误
      expect(errors.length).toBeGreaterThanOrEqual(1);
      expect(errors[0].constraints.unknownField).toEqual("Unknown field 'unknown_field' for table 'test_table'");
    });

    it('should return error for missing required fields', async () => {
      jest.spyOn(metadataService, 'getTableMetadata').mockResolvedValue({
        tableName: 'test_table',
        fields: [
          {
            name: 'id',
            type: 'integer',
            nullable: false,
            defaultValue: null,
            isPrimary: true,
            isUnique: true,
          },
          {
            name: 'name',
            type: 'character varying',
            nullable: false,
            defaultValue: null,
            isPrimary: false,
            isUnique: false,
          }
        ],
        primaryKey: ['id'],
        foreignKeys: [],
        indexes: [],
      });

      const data = { id: 1 }; // Missing required 'name' field
      const errors = await service.validateData('test_table', data);

      expect(errors).toHaveLength(1);
      expect(errors[0].constraints.required).toEqual("Field 'name' is required for table 'test_table'");
    });

    it('should validate field types correctly', async () => {
      jest.spyOn(metadataService, 'getTableMetadata').mockResolvedValue({
        tableName: 'test_table',
        fields: [
          {
            name: 'id',
            type: 'integer',
            nullable: false,
            defaultValue: null,
            isPrimary: true,
            isUnique: true,
          },
          {
            name: 'age',
            type: 'integer',
            nullable: true,
            defaultValue: null,
            isPrimary: false,
            isUnique: false,
          }
        ],
        primaryKey: ['id'],
        foreignKeys: [],
        indexes: [],
      });

      const data = { id: 'not_a_number', age: 25 };
      const errors = await service.validateData('test_table', data);

      expect(errors).toHaveLength(1);
      expect(errors[0].constraints.type).toEqual("Field 'id' must be an integer");
    });

    it('should pass validation for correct data', async () => {
      jest.spyOn(metadataService, 'getTableMetadata').mockResolvedValue({
        tableName: 'test_table',
        fields: [
          {
            name: 'id',
            type: 'integer',
            nullable: false,
            defaultValue: null,
            isPrimary: true,
            isUnique: true,
          },
          {
            name: 'name',
            type: 'character varying',
            nullable: false,
            defaultValue: null,
            isPrimary: false,
            isUnique: false,
          },
          {
            name: 'age',
            type: 'integer',
            nullable: true,
            defaultValue: null,
            isPrimary: false,
            isUnique: false,
          }
        ],
        primaryKey: ['id'],
        foreignKeys: [],
        indexes: [],
      });

      const data = { id: 1, name: 'John Doe', age: 25 };
      const errors = await service.validateData('test_table', data);

      expect(errors).toHaveLength(0);
    });
  });
});