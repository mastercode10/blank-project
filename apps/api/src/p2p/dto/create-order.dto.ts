import { IsEnum, IsNumberString, IsOptional, IsString, MinLength } from 'class-validator';
import { P2POrderSide } from '../p2p-order.entity';

export class CreateP2POrderDto {
  @IsEnum(P2POrderSide)
  side: P2POrderSide;

  @IsString()
  @MinLength(2)
  baseCurrency: string;

  @IsString()
  @MinLength(2)
  quoteCurrency: string;

  @IsNumberString()
  price: string;

  @IsNumberString()
  minAmount: string;

  @IsNumberString()
  maxAmount: string;

  @IsOptional()
  @IsString()
  paymentMethods?: string;
}