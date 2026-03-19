import { Controller, Post, Delete, Get, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ShareService } from './share.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IsString, IsIn } from 'class-validator';

class ShareDto {
  @IsString()
  username: string;

  @IsIn(['view', 'edit'])
  permission: 'view' | 'edit';
}

@Controller('notebooks/:notebookId/shares')
@UseGuards(JwtAuthGuard)
export class ShareController {
  constructor(private shareService: ShareService) {}

  @Post()
  share(@Param('notebookId') notebookId: string, @Body() dto: ShareDto, @Request() req) {
    return this.shareService.share(notebookId, dto.username, dto.permission, req.user.id);
  }

  @Get()
  listShares(@Param('notebookId') notebookId: string, @Request() req) {
    return this.shareService.listShares(notebookId, req.user.id);
  }

  @Delete(':userId')
  unshare(@Param('notebookId') notebookId: string, @Param('userId') userId: string, @Request() req) {
    return this.shareService.unshare(notebookId, userId, req.user.id);
  }
}
