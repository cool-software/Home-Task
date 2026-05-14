import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { CreateRecordRequestDTO } from '../dtos/create-record.request.dto';
import { UpdateRecordRequestDTO } from '../dtos/update-record.request.dto';
import { RecordCategory, RecordFormat } from '../schemas/record.enum';
import { Record } from '../schemas/record.schema';

@Injectable()
export class RecordService {
  constructor(
    @InjectModel('Record') private readonly recordModel: Model<Record>,
  ) {}

  async create(request: CreateRecordRequestDTO): Promise<Record> {
    return await this.recordModel.create({
      artist: request.artist,
      album: request.album,
      price: request.price,
      qty: request.qty,
      format: request.format,
      category: request.category,
      mbid: request.mbid,
    });
  }

  async update(
    id: string,
    updateRecordDto: UpdateRecordRequestDTO,
  ): Promise<Record> {
    const record = await this.recordModel.findById(id);
    if (!record) {
      throw new InternalServerErrorException('Record not found');
    }

    Object.assign(record, updateRecordDto);

    const updated = await this.recordModel.updateOne(record);
    if (!updated) {
      throw new InternalServerErrorException('Failed to update record');
    }

    return record;
  }

  async findAll(filters: {
    q?: string;
    artist?: string;
    album?: string;
    format?: RecordFormat;
    category?: RecordCategory;
  }): Promise<Record[]> {
    const { q, artist, album, format, category } = filters;
    const query: FilterQuery<Record> = {};

    if (q) {
      const searchRegex = this.createSearchRegex(q);
      query.$or = [
        { artist: searchRegex },
        { album: searchRegex },
        { category: searchRegex },
      ];
    }

    if (artist) {
      query.artist = this.createSearchRegex(artist);
    }

    if (album) {
      query.album = this.createSearchRegex(album);
    }

    if (format) {
      query.format = format;
    }

    if (category) {
      query.category = category;
    }

    return await this.recordModel.find(query).exec();
  }

  private createSearchRegex(value: string): RegExp {
    return new RegExp(this.escapeRegex(value), 'i');
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
