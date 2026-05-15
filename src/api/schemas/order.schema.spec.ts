import { OrderSchema } from './order.schema';

describe('OrderSchema', () => {
  it('should define order fields and record lookup index', () => {
    expect(OrderSchema.path('recordId')).toBeDefined();
    expect(OrderSchema.path('recordId').options.ref).toBe('Record');
    expect(OrderSchema.path('recordId').isRequired).toBe(true);
    expect(OrderSchema.path('qty').isRequired).toBe(true);
    expect(OrderSchema.path('unitPrice').isRequired).toBe(true);
    expect(OrderSchema.path('total').isRequired).toBe(true);
    expect(OrderSchema.indexes()).toEqual(
      expect.arrayContaining([[{ recordId: 1 }, expect.any(Object)]]),
    );
  });
});
