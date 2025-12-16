import { IsNumberString } from 'class-validator';

export class MatchOrderDto {
  @IsNumberString()
  amount: string;
}