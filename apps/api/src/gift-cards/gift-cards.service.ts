import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GiftCardSubmission, GiftCardStatus } from './gift-card-submission.entity';
import { QuoteGiftCardDto } from './dto/quote-gift-card.dto';
import { SubmitGiftCardDto } from './dto/submit-gift-card.dto';
import { User } from '../users/user.entity';

const DEFAULT_DISCOUNT_RATE = 0.1; // 10% fee/discount for MVP

@Injectable()
export class GiftCardsService {
  constructor(
    @InjectRepository(GiftCardSubmission)
    private readonly submissionsRepository: Repository<GiftCardSubmission>
  ) {}

  quote(dto: QuoteGiftCardDto) {
    const faceValue = Number(dto.faceValue);
    const discountRate = DEFAULT_DISCOUNT_RATE;
    const payoutAmount = faceValue * (1 - discountRate);

    return {
      vendor: dto.vendor,
      brand: dto.brand,
      country: dto.country,
      faceValue,
      faceCurrency: dto.faceCurrency,
      payoutCurrency: dto.payoutCurrency,
      discountRate,
      payoutAmount
    };
  }

  async submit(user: User, dto: SubmitGiftCardDto) {
    const quote = this.quote({
      vendor: dto.vendor,
      brand: dto.brand,
      country: dto.country,
      faceValue: dto.faceValue,
      faceCurrency: dto.faceCurrency,
      payoutCurrency: dto.payoutCurrency
    });

    const submission = this.submissionsRepository.create({
      user,
      vendor: dto.vendor,
      brand: dto.brand,
      country: dto.country,
      faceValue: dto.faceValue,
      faceCurrency: dto.faceCurrency,
      payoutCurrency: dto.payoutCurrency,
      payoutAmount: quote.payoutAmount.toFixed(2),
      discountRate: (quote.discountRate * 100).toFixed(2),
      codeMasked: dto.codeMasked,
      notes: dto.notes,
      status: GiftCardStatus.PENDING
    });

    const saved = await this.submissionsRepository.save(submission);

    return saved;
  }

  async listUserSubmissions(userId: string) {
    return this.submissionsRepository.find({
      where: { user: { id: userId } },
      order: { createdAt: 'DESC' }
    });
  }
}