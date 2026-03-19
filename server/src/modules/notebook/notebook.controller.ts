import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { NotebookService } from './notebook.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IsString, IsOptional, IsUUID } from 'class-validator';

class CreateNotebookDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;
}

class UpdateNotebookDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;
}

@Controller('notebooks')
@UseGuards(JwtAuthGuard)
export class NotebookController {
  constructor(private notebookService: NotebookService) {}

  @Get()
  findAll(@Request() req) {
    return this.notebookService.findAll(req.user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req) {
    return this.notebookService.findOne(id, req.user.id);
  }

  @Post()
  create(@Body() dto: CreateNotebookDto, @Request() req) {
    return this.notebookService.create(dto.title, dto.description || null, req.user.id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateNotebookDto, @Request() req) {
    return this.notebookService.update(id, dto.title, dto.description || null, req.user.id);
  }

  @Delete(':id')
  delete(@Param('id') id: string, @Request() req) {
    return this.notebookService.delete(id, req.user.id);
  }
}
