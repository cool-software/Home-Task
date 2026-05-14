import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { RecordFormat, RecordCategory } from './record.enum';

export interface Track {
  position?: string;
  title: string;
  length?: number;
}

@Schema({ timestamps: true })
export class Record extends Document {
  @Prop({ required: true })
  artist: string;

  @Prop({ required: true })
  album: string;

  @Prop({ required: true })
  price: number;

  @Prop({ required: true })
  qty: number;

  @Prop({ enum: RecordFormat, required: true })
  format: RecordFormat;

  @Prop({ enum: RecordCategory, required: true })
  category: RecordCategory;

  @Prop({ default: Date.now })
  created: Date;

  @Prop({ default: Date.now })
  lastModified: Date;

  @Prop({ required: false })
  mbid?: string;

  @Prop({
    type: [
      {
        position: { type: String, required: false },
        title: { type: String, required: true },
        length: { type: Number, required: false },
      },
    ],
    default: [],
  })
  tracklist: Track[];
}

export const RecordSchema = SchemaFactory.createForClass(Record);

RecordSchema.index({ artist: 1, album: 1, format: 1 }, { unique: true });
RecordSchema.index({ album: 1 });
RecordSchema.index({ format: 1 });
RecordSchema.index({ category: 1 });
