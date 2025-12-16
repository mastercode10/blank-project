import { Controller, Get, Query, Request, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ActivityService } from './activity.service';

@ApiTags('Activity')
@ApiBearerAuth('access-token')
@Controller('activity')
@UseGuards(AuthGuard('jwt'))
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Get('my')
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Max items' })
  async getMyActivity(@Request() req: any, @Query('limit') limit?: string) {
    const userId = req.user.userId;
    const parsedLimit = limit ? parseInt(limit, 10) : 50;
    const items = await this.activityService.getActivityForUser(userId, parsedLimit);
    return { items };
  }
}