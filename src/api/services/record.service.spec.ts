import { InternalServerErrorException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { RecordCategory, RecordFormat } from '../schemas/record.enum';
import { MusicBrainzService } from './musicbrainz.service';
import { RecordService } from './record.service';

describe('RecordService', () => {
  let recordService: RecordService;
  let recordModel: {
    create: jest.Mock;
    countDocuments: jest.Mock;
    find: jest.Mock;
    findById: jest.Mock;
    updateOne: jest.Mock;
  };
  let musicBrainzService: {
    fetchTracklist: jest.Mock;
  };

  beforeEach(async () => {
    recordModel = {
      create: jest.fn(),
      countDocuments: jest.fn(),
      find: jest.fn(),
      findById: jest.fn(),
      updateOne: jest.fn(),
    };
    musicBrainzService = {
      fetchTracklist: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecordService,
        {
          provide: MusicBrainzService,
          useValue: musicBrainzService,
        },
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
      tracklist: [],
    });
    expect(musicBrainzService.fetchTracklist).toHaveBeenCalledWith(undefined);
  });

  it('should fetch tracklist when creating a record with an mbid', async () => {
    const createRecordDto = {
      artist: 'The Beatles',
      album: 'Abbey Road',
      price: 100,
      qty: 10,
      format: RecordFormat.VINYL,
      category: RecordCategory.ROCK,
      mbid: 'b10bbbfc-cf9e-42e0-be17-e2c3e1d2600d',
    };
    const tracklist = [
      {
        position: '1',
        title: 'Come Together',
        length: 259000,
      },
    ];
    const savedRecord = { _id: '1', ...createRecordDto, tracklist };
    musicBrainzService.fetchTracklist.mockResolvedValue(tracklist);
    recordModel.create.mockResolvedValue(savedRecord);

    const result = await recordService.create(createRecordDto);

    expect(result).toEqual(savedRecord);
    expect(musicBrainzService.fetchTracklist).toHaveBeenCalledWith(
      createRecordDto.mbid,
    );
    expect(recordModel.create).toHaveBeenCalledWith({
      ...createRecordDto,
      tracklist,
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
    expect(musicBrainzService.fetchTracklist).not.toHaveBeenCalled();
  });

  it('should refresh tracklist when updating a record with a different mbid', async () => {
    const record = {
      artist: 'The Beatles',
      album: 'Abbey Road',
      mbid: 'old-mbid',
      tracklist: [
        {
          position: '1',
          title: 'Old Track',
          length: 120000,
        },
      ],
    };
    const tracklist = [
      {
        position: '1',
        title: 'Come Together',
        length: 259000,
      },
    ];
    const updateRecordDto = { mbid: 'new-mbid' };
    recordModel.findById.mockResolvedValue(record);
    recordModel.updateOne.mockResolvedValue({ modifiedCount: 1 });
    musicBrainzService.fetchTracklist.mockResolvedValue(tracklist);

    const result = await recordService.update('record-id', updateRecordDto);

    expect(result).toEqual({
      ...record,
      mbid: 'new-mbid',
      tracklist,
    });
    expect(musicBrainzService.fetchTracklist).toHaveBeenCalledWith('new-mbid');
    expect(recordModel.updateOne).toHaveBeenCalledWith(record);
  });

  it('should not refresh tracklist when updating a record with the same mbid', async () => {
    const record = {
      artist: 'The Beatles',
      album: 'Abbey Road',
      mbid: 'same-mbid',
      tracklist: [
        {
          position: '1',
          title: 'Come Together',
          length: 259000,
        },
      ],
    };
    const updateRecordDto = { mbid: 'same-mbid', artist: 'The Beatles' };
    recordModel.findById.mockResolvedValue(record);
    recordModel.updateOne.mockResolvedValue({ modifiedCount: 1 });

    const result = await recordService.update('record-id', updateRecordDto);

    expect(result).toEqual({
      ...record,
      ...updateRecordDto,
    });
    expect(musicBrainzService.fetchTracklist).not.toHaveBeenCalled();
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
    const limit = jest.fn().mockReturnValue({ exec });
    const skip = jest.fn().mockReturnValue({ limit });
    const sort = jest.fn().mockReturnValue({ skip });
    recordModel.find.mockReturnValue({
      sort,
    });
    recordModel.countDocuments.mockReturnValue({
      exec: jest.fn().mockResolvedValue(2),
    });

    const result = await recordService.findAll({
      q: 'Fake',
      artist: 'Fake',
      album: 'Album',
      format: RecordFormat.VINYL,
      category: RecordCategory.ROCK,
      page: 2,
      limit: 10,
    });

    const expectedQuery = {
      $or: [
        { artist: /Fake/i },
        { album: /Fake/i },
        { category: /Fake/i },
      ],
      artist: /Fake/i,
      album: /Album/i,
      format: RecordFormat.VINYL,
      category: RecordCategory.ROCK,
    };

    expect(result).toEqual({
      data: records,
      total: 2,
      page: 2,
      limit: 10,
      totalPages: 1,
    });
    expect(recordModel.find).toHaveBeenCalledWith(expectedQuery);
    expect(recordModel.countDocuments).toHaveBeenCalledWith(expectedQuery);
    expect(sort).toHaveBeenCalledWith({ _id: 1 });
    expect(skip).toHaveBeenCalledWith(10);
    expect(limit).toHaveBeenCalledWith(10);
    expect(exec).toHaveBeenCalled();
  });

  it('should use default pagination values', async () => {
    const records = [];
    const exec = jest.fn().mockResolvedValue(records);
    const limit = jest.fn().mockReturnValue({ exec });
    const skip = jest.fn().mockReturnValue({ limit });
    const sort = jest.fn().mockReturnValue({ skip });
    recordModel.find.mockReturnValue({
      sort,
    });
    recordModel.countDocuments.mockReturnValue({
      exec: jest.fn().mockResolvedValue(0),
    });

    const result = await recordService.findAll({});

    expect(result).toEqual({
      data: records,
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 0,
    });
    expect(recordModel.find).toHaveBeenCalledWith({});
    expect(sort).toHaveBeenCalledWith({ _id: 1 });
    expect(skip).toHaveBeenCalledWith(0);
    expect(limit).toHaveBeenCalledWith(20);
  });

  it('should escape search filters before building regex queries', async () => {
    const exec = jest.fn().mockResolvedValue([]);
    const limit = jest.fn().mockReturnValue({ exec });
    const skip = jest.fn().mockReturnValue({ limit });
    const sort = jest.fn().mockReturnValue({ skip });
    recordModel.find.mockReturnValue({
      sort,
    });
    recordModel.countDocuments.mockReturnValue({
      exec,
    });

    await recordService.findAll({
      artist: 'AC/DC (Live)',
    });

    expect(recordModel.find).toHaveBeenCalledWith({
      artist: /AC\/DC \(Live\)/i,
    });
  });

  it('should constrain pagination values to supported bounds', async () => {
    const exec = jest.fn().mockResolvedValue([]);
    const limit = jest.fn().mockReturnValue({ exec });
    const skip = jest.fn().mockReturnValue({ limit });
    const sort = jest.fn().mockReturnValue({ skip });
    recordModel.find.mockReturnValue({
      sort,
    });
    recordModel.countDocuments.mockReturnValue({
      exec: jest.fn().mockResolvedValue(0),
    });

    await recordService.findAll({
      page: 0,
      limit: 200,
    });

    expect(skip).toHaveBeenCalledWith(0);
    expect(limit).toHaveBeenCalledWith(100);
  });
});
