import { IsNumberString, IsOptional, IsString, MinLength } from 'class-validator';

export class SubmitGiftCardDto {
  @IsString()
  @MinLength(2)
  vendor: string;

  @IsString()
  @MinLength(2)
  brand: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsNumberString()
  faceValue: string;

  @IsString()
  @MinLength(2)
  faceCurrency: string;

  @IsString()
  @MinLength(2)
  payoutCurrency: string;

  @IsOptional()
  @IsString()
  codeMasked?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}