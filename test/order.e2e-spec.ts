import { INestApplication, ValidationPipe } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { OrderController } from '../src/api/controllers/order.controller';
import { OrderService } from '../src/api/services/order.service';

describe('OrderController (e2e)', () => {
  let app: INestApplication;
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

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [OrderController],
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

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
      }),
    );
    await app.init();
  });

  it('should create an order through the API', async () => {
    const recordId = '65f1f5f1f5f1f5f1f5f1f5f1';
    const record = {
      _id: recordId,
      price: 25,
      qty: 3,
    };
    const savedOrder = {
      _id: '65f1f5f1f5f1f5f1f5f1f5f2',
      recordId,
      qty: 2,
      unitPrice: 25,
      total: 50,
    };
    recordModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(record),
    });
    orderModel.create.mockResolvedValue(savedOrder);

    const orderResponse = await request(app.getHttpServer())
      .post('/orders')
      .send({
        recordId,
        qty: 2,
      })
      .expect(201);

    expect(orderResponse.body).toEqual(savedOrder);
    expect(recordModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: recordId, qty: { $gte: 2 } },
      { $inc: { qty: -2 } },
      { new: true },
    );
    expect(orderModel.create).toHaveBeenCalledWith({
      recordId,
      qty: 2,
      unitPrice: 25,
      total: 50,
    });
  });

  it('should reject an order when stock is insufficient', async () => {
    const recordId = '65f1f5f1f5f1f5f1f5f1f5f1';
    recordModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await request(app.getHttpServer())
      .post('/orders')
      .send({
        recordId,
        qty: 2,
      })
      .expect(400);

    expect(orderModel.create).not.toHaveBeenCalled();
  });

  it('should reject invalid order payloads', async () => {
    await request(app.getHttpServer())
      .post('/orders')
      .send({
        recordId: 'not-a-record-id',
        qty: 0,
      })
      .expect(400);

    expect(recordModel.findOneAndUpdate).not.toHaveBeenCalled();
    expect(orderModel.create).not.toHaveBeenCalled();
  });

  afterEach(async () => {
    await app.close();
  });
});
