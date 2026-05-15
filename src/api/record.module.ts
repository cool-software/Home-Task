import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OrderController } from './controllers/order.controller';
import { RecordController } from './controllers/record.controller';
import { MusicBrainzService } from './services/musicbrainz.service';
import { OrderService } from './services/order.service';
import { RecordService } from './services/record.service';
import { OrderSchema } from './schemas/order.schema';
import { RecordSchema } from './schemas/record.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Record', schema: RecordSchema },
      { name: 'Order', schema: OrderSchema },
    ]),
  ],
  controllers: [RecordController, OrderController],
  providers: [MusicBrainzService, RecordService, OrderService],
})
export class RecordModule {}
