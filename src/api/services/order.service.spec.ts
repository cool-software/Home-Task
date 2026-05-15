import { BadRequestException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { OrderService } from './order.service';

describe('OrderService', () => {
  let orderService: OrderService;
  let orderModel: {
    create: jest.Mock;
  };
  let recordModel: {
    findOneAndUpdate: jest.Mock;
  };

  beforeEach(async () => {
    orderModel = {
      create: jest.fn(),
    };
    recordModel = {
      findOneAndUpdate: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        {
          provide: getModelToken('Order'),
          useValue: orderModel,
        },
        {
          provide: getModelToken('Record'),
          useValue: recordModel,
        },
      ],
    }).compile();

    orderService = module.get<OrderService>(OrderService);
  });

  it('should create an order and reserve stock atomically', async () => {
    const request = {
      recordId: '65f1f5f1f5f1f5f1f5f1f5f1',
      qty: 2,
    };
    const record = {
      _id: request.recordId,
      price: 25,
      qty: 3,
    };
    const savedOrder = {
      _id: 'order-id',
      recordId: request.recordId,
      qty: request.qty,
      unitPrice: 25,
      total: 50,
    };
    const exec = jest.fn().mockResolvedValue(record);
    recordModel.findOneAndUpdate.mockReturnValue({ exec });
    orderModel.create.mockResolvedValue(savedOrder);

    const result = await orderService.create(request);

    expect(result).toEqual(savedOrder);
    expect(recordModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: request.recordId, qty: { $gte: request.qty } },
      { $inc: { qty: -request.qty } },
      { new: true },
    );
    expect(orderModel.create).toHaveBeenCalledWith({
      recordId: request.recordId,
      qty: request.qty,
      unitPrice: record.price,
      total: record.price * request.qty,
    });
  });

  it('should throw when record is missing or stock is insufficient', async () => {
    const exec = jest.fn().mockResolvedValue(null);
    recordModel.findOneAndUpdate.mockReturnValue({ exec });

    await expect(
      orderService.create({
        recordId: '65f1f5f1f5f1f5f1f5f1f5f1',
        qty: 10,
      }),
    ).rejects.toThrow(BadRequestException);
    expect(orderModel.create).not.toHaveBeenCalled();
  });
});
