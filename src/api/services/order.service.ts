import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateOrderRequestDTO } from '../dtos/create-order.request.dto';
import { Order } from '../schemas/order.schema';
import { Record } from '../schemas/record.schema';

@Injectable()
export class OrderService {
  constructor(
    @InjectModel('Order') private readonly orderModel: Model<Order>,
    @InjectModel('Record') private readonly recordModel: Model<Record>,
  ) {}

  async create(request: CreateOrderRequestDTO): Promise<Order> {
    const record = await this.recordModel
      .findOneAndUpdate(
        { _id: request.recordId, qty: { $gte: request.qty } },
        { $inc: { qty: -request.qty } },
        { new: true },
      )
      .exec();

    if (!record) {
      throw new BadRequestException('Record not found or insufficient stock');
    }

    return await this.orderModel.create({
      recordId: request.recordId,
      qty: request.qty,
      unitPrice: record.price,
      total: record.price * request.qty,
    });
  }
}
