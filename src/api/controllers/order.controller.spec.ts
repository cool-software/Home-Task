import { Test, TestingModule } from '@nestjs/testing';
import { CreateOrderRequestDTO } from '../dtos/create-order.request.dto';
import { OrderService } from '../services/order.service';
import { OrderController } from './order.controller';

describe('OrderController', () => {
  let orderController: OrderController;
  let orderService: OrderService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrderController],
      providers: [
        {
          provide: OrderService,
          useValue: {
            create: jest.fn(),
          },
        },
      ],
    }).compile();

    orderController = module.get<OrderController>(OrderController);
    orderService = module.get<OrderService>(OrderService);
  });

  it('should create a new order', async () => {
    const createOrderDto: CreateOrderRequestDTO = {
      recordId: '65f1f5f1f5f1f5f1f5f1f5f1',
      qty: 2,
    };
    const savedOrder = {
      _id: 'order-id',
      ...createOrderDto,
      unitPrice: 25,
      total: 50,
    };

    jest.spyOn(orderService, 'create').mockResolvedValue(savedOrder as any);

    const result = await orderController.create(createOrderDto);

    expect(result).toEqual(savedOrder);
    expect(orderService.create).toHaveBeenCalledWith(createOrderDto);
  });
});
