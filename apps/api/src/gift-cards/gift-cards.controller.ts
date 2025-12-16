import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { GiftCardsService } from './gift-cards.service';
import { QuoteGiftCardDto } from './dto/quote-gift-card.dto';
import { SubmitGiftCardDto } from './dto/submit-gift-card.dto';
import { UsersService } from '../users/users.service';

@ApiTags('Gift Cards')
@ApiBearerAuth('access-token')
@Controller('gift-cards')
@UseGuards(AuthGuard('jwt'))
export class GiftCardsController {
  constructor(
    private readonly giftCardsService: GiftCardsService,
    private readonly usersService: UsersService
  ) {}

  @Post('quote')
  quote(@Body() dto: QuoteGiftCardDto) {
    return this.giftCardsService.quote(dto);
  }

  @Post('submit')
  async submit(@Request() req: any, @Body() dto: SubmitGiftCardDto) {
    const userId = req.user.userId;
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const submission = await this.giftCardsService.submit(user, dto);
    return { submission };
  }

  @Get('my-submissions')
  async mySubmissions(@Request() req: any) {
    const userId = req.user.userId;
    const submissions = await this.giftCardsService.listUserSubmissions(userId);
    return { submissions };
  }
}