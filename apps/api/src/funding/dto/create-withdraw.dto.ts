import { IsNumberString, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateWithdrawDto {
  @IsString()
  @MinLength(2)
  currency: string;

  @IsNumberString()
  amount: string;

  @IsString()
  @MinLength(2)
  method: string;

  @IsOptional()
  @IsString()
  externalReference?: string;
}