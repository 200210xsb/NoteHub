import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class PageService {
  constructor(private prisma: PrismaService) {}

  async findOne(id: string, userId: string) {
    const page = await this.prisma.page.findUnique({
      where: { id },
      include: {
        section: {
          include: { notebook: true },
        },
        comments: {
          include: { author: { select: { id: true, username: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!page) throw new NotFoundException('Page not found');

    const hasAccess = page.section.notebook.ownerId === userId ||
      await this.prisma.share.findFirst({
        where: { notebookId: page.section.notebookId, sharedWithId: userId },
      });
    if (!hasAccess) throw new ForbiddenException('Access denied');

    return page;
  }

  async create(sectionId: string, title: string, userId: string) {
    const section = await this.prisma.section.findUnique({
      where: { id: sectionId },
      include: { notebook: true },
    });
    if (!section) throw new NotFoundException('Section not found');

    const hasAccess = section.notebook.ownerId === userId || await this.prisma.share.findFirst({
      where: { notebookId: section.notebookId, sharedWithId: userId, permission: 'edit' },
    });
    if (!hasAccess) throw new ForbiddenException('Access denied');

    return this.prisma.page.create({
      data: { title, sectionId },
    });
  }

  async update(id: string, title: string, content: Prisma.InputJsonValue, userId: string) {
    const page = await this.prisma.page.findUnique({
      where: { id },
      include: { section: { include: { notebook: true } } },
    });
    if (!page) throw new NotFoundException('Page not found');

    const hasAccess = page.section.notebook.ownerId === userId || await this.prisma.share.findFirst({
      where: { notebookId: page.section.notebookId, sharedWithId: userId, permission: 'edit' },
    });
    if (!hasAccess) throw new ForbiddenException('Access denied');

    return this.prisma.page.update({
      where: { id },
      data: { title, content },
    });
  }

  async delete(id: string, userId: string) {
    const page = await this.prisma.page.findUnique({
      where: { id },
      include: { section: { include: { notebook: true } } },
    });
    if (!page) throw new NotFoundException('Page not found');

    const hasAccess = page.section.notebook.ownerId === userId;
    if (!hasAccess) throw new ForbiddenException('Only owner can delete pages');

    await this.prisma.page.delete({ where: { id } });
    return { success: true };
  }
}
