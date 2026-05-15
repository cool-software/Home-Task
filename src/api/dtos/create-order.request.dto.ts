import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsMongoId, Min } from 'class-validator';

export class CreateOrderRequestDTO {
  @ApiProperty({
    description: 'Record identifier being ordered',
    type: String,
    example: '65f1f5f1f5f1f5f1f5f1f5f1',
  })
  @IsMongoId()
  recordId: string;

  @ApiProperty({
    description: 'Quantity of records to order',
    type: Number,
    example: 2,
  })
  @IsInt()
  @Min(1)
  qty: number;
}
