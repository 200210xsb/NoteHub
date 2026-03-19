import { Controller, Post, Put, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { SectionService } from './section.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IsString, IsArray } from 'class-validator';

class CreateSectionDto {
  @IsString()
  title: string;
}

class UpdateSectionDto {
  @IsString()
  title: string;
}

class ReorderDto {
  @IsArray()
  @IsString({ each: true })
  sectionIds: string[];
}

@Controller('sections')
@UseGuards(JwtAuthGuard)
export class SectionController {
  constructor(private sectionService: SectionService) {}

  @Post('notebook/:notebookId')
  create(@Param('notebookId') notebookId: string, @Body() dto: CreateSectionDto, @Request() req) {
    return this.sectionService.create(notebookId, dto.title, req.user.id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateSectionDto, @Request() req) {
    return this.sectionService.update(id, dto.title, req.user.id);
  }

  @Delete(':id')
  delete(@Param('id') id: string, @Request() req) {
    return this.sectionService.delete(id, req.user.id);
  }

  @Put('reorder')
  reorder(@Body() dto: ReorderDto, @Request() req) {
    return this.sectionService.reorder(dto.sectionIds, req.user.id);
  }
}
