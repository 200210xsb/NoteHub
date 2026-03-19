import { Controller, Get, Post, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { CommentService } from './comment.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IsString } from 'class-validator';

class CreateCommentDto {
  @IsString()
  content: string;
}

@Controller('pages/:pageId/comments')
@UseGuards(JwtAuthGuard)
export class CommentController {
  constructor(private commentService: CommentService) {}

  @Get()
  findByPage(@Param('pageId') pageId: string, @Request() req) {
    return this.commentService.findByPage(pageId, req.user.id);
  }

  @Post()
  create(@Param('pageId') pageId: string, @Body() dto: CreateCommentDto, @Request() req) {
    return this.commentService.create(pageId, dto.content, req.user.id);
  }
}

@Controller('comments')
@UseGuards(JwtAuthGuard)
export class CommentDeleteController {
  constructor(private commentService: CommentService) {}

  @Delete(':id')
  delete(@Param('id') id: string, @Request() req) {
    return this.commentService.delete(id, req.user.id);
  }
}
