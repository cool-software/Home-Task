import { InternalServerErrorException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { RecordCategory, RecordFormat } from '../schemas/record.enum';
import { RecordService } from './record.service';

describe('RecordService', () => {
  let recordService: RecordService;
  let recordModel: {
    create: jest.Mock;
    find: jest.Mock;
    findById: jest.Mock;
    updateOne: jest.Mock;
  };

  beforeEach(async () => {
    recordModel = {
      create: jest.fn(),
      find: jest.fn(),
      findById: jest.fn(),
      updateOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecordService,
        {
          provide: getModelToken('Record'),
          useValue: recordModel,
        },
      ],
    }).compile();

    recordService = module.get<RecordService>(RecordService);
  });

  it('should create a new record', async () => {
    const createRecordDto = {
      artist: 'Test',
      album: 'Test Record',
      price: 100,
      qty: 10,
      format: RecordFormat.VINYL,
      category: RecordCategory.ALTERNATIVE,
    };
    const savedRecord = { _id: '1', ...createRecordDto };
    recordModel.create.mockResolvedValue(savedRecord);

    const result = await recordService.create(createRecordDto);

    expect(result).toEqual(savedRecord);
    expect(recordModel.create).toHaveBeenCalledWith({
      ...createRecordDto,
      mbid: undefined,
    });
  });

  it('should update an existing record', async () => {
    const record = {
      artist: 'Old Artist',
      album: 'Old Album',
      updateOne: jest.fn(),
    };
    const updateRecordDto = { artist: 'New Artist' };
    recordModel.findById.mockResolvedValue(record);
    recordModel.updateOne.mockResolvedValue({ modifiedCount: 1 });

    const result = await recordService.update('record-id', updateRecordDto);

    expect(result).toEqual({ ...record, artist: 'New Artist' });
    expect(recordModel.findById).toHaveBeenCalledWith('record-id');
    expect(recordModel.updateOne).toHaveBeenCalledWith(record);
  });

  it('should throw when updating a missing record', async () => {
    recordModel.findById.mockResolvedValue(null);

    await expect(recordService.update('missing-id', {})).rejects.toThrow(
      InternalServerErrorException,
    );
  });

  it('should query records using provided filters', async () => {
    const records = [
      {
        artist: 'The Fake Band',
        album: 'Fake Album',
        category: RecordCategory.ROCK,
        format: RecordFormat.VINYL,
      },
      {
        artist: 'Other Band',
        album: 'Other Album',
        category: RecordCategory.JAZZ,
        format: RecordFormat.CD,
      },
    ];
    const exec = jest.fn().mockResolvedValue(records);
    recordModel.find.mockReturnValue({
      exec,
    });

    const result = await recordService.findAll({
      q: 'Fake',
      artist: 'Fake',
      album: 'Album',
      format: RecordFormat.VINYL,
      category: RecordCategory.ROCK,
    });

    expect(result).toEqual(records);
    expect(recordModel.find).toHaveBeenCalledWith({
      $or: [
        { artist: /Fake/i },
        { album: /Fake/i },
        { category: /Fake/i },
      ],
      artist: /Fake/i,
      album: /Album/i,
      format: RecordFormat.VINYL,
      category: RecordCategory.ROCK,
    });
    expect(exec).toHaveBeenCalled();
  });

  it('should escape search filters before building regex queries', async () => {
    const exec = jest.fn().mockResolvedValue([]);
    recordModel.find.mockReturnValue({ exec });

    await recordService.findAll({
      artist: 'AC/DC (Live)',
    });

    expect(recordModel.find).toHaveBeenCalledWith({
      artist: /AC\/DC \(Live\)/i,
    });
  });
});
