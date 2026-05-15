import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { CreateRecordRequestDTO } from '../dtos/create-record.request.dto';
import { UpdateRecordRequestDTO } from '../dtos/update-record.request.dto';
import { RecordCategory, RecordFormat } from '../schemas/record.enum';
import { Record } from '../schemas/record.schema';
import { MusicBrainzService } from './musicbrainz.service';

export interface RecordListResult {
  data: Record[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

@Injectable()
export class RecordService {
  constructor(
    @InjectModel('Record') private readonly recordModel: Model<Record>,
    private readonly musicBrainzService: MusicBrainzService,
  ) {}

  async create(request: CreateRecordRequestDTO): Promise<Record> {
    const tracklist = await this.musicBrainzService.fetchTracklist(
      request.mbid,
    );

    return await this.recordModel.create({
      artist: request.artist,
      album: request.album,
      price: request.price,
      qty: request.qty,
      format: request.format,
      category: request.category,
      mbid: request.mbid,
      tracklist,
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

    const updates: UpdateRecordRequestDTO & {
      tracklist?: Record['tracklist'];
    } = { ...updateRecordDto };

    if (updates.mbid !== undefined && updates.mbid !== record.mbid) {
      updates.tracklist = await this.musicBrainzService.fetchTracklist(
        updates.mbid,
      );
    }

    Object.assign(record, updates);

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
    page?: number;
    limit?: number;
  }): Promise<RecordListResult> {
    const { q, artist, album, format, category, page, limit } = filters;
    const normalizedPage = this.normalizePage(page);
    const normalizedLimit = this.normalizeLimit(limit);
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

    const [data, total] = await Promise.all([
      this.recordModel
        .find(query)
        .sort({ _id: 1 })
        .skip((normalizedPage - 1) * normalizedLimit)
        .limit(normalizedLimit)
        .exec(),
      this.recordModel.countDocuments(query).exec(),
    ]);

    return {
      data,
      total,
      page: normalizedPage,
      limit: normalizedLimit,
      totalPages: Math.ceil(total / normalizedLimit),
    };
  }

  private createSearchRegex(value: string): RegExp {
    return new RegExp(this.escapeRegex(value), 'i');
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  private normalizePage(page = 1): number {
    if (!Number.isFinite(page)) {
      return 1;
    }

    return Math.max(1, Math.floor(page));
  }

  private normalizeLimit(limit = 20): number {
    if (!Number.isFinite(limit)) {
      return 20;
    }

    return Math.min(Math.max(1, Math.floor(limit)), 100);
  }
}
