import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { PageService } from './page.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IsString, IsOptional, IsObject } from 'class-validator';

class CreatePageDto {
  @IsString()
  title: string;
}

class UpdatePageDto {
  @IsString()
  title: string;

  @IsObject()
  content: object;
}

@Controller('pages')
@UseGuards(JwtAuthGuard)
export class PageController {
  constructor(private pageService: PageService) {}

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req) {
    return this.pageService.findOne(id, req.user.id);
  }

  @Post('section/:sectionId')
  create(@Param('sectionId') sectionId: string, @Body() dto: CreatePageDto, @Request() req) {
    return this.pageService.create(sectionId, dto.title, req.user.id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePageDto, @Request() req) {
    return this.pageService.update(id, dto.title, dto.content, req.user.id);
  }

  @Delete(':id')
  delete(@Param('id') id: string, @Request() req) {
    return this.pageService.delete(id, req.user.id);
  }
}
