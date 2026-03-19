import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CommentService {
  constructor(private prisma: PrismaService) {}

  async findByPage(pageId: string, userId: string) {
    const page = await this.prisma.page.findUnique({
      where: { id: pageId },
      include: { section: { include: { notebook: true } } },
    });
    if (!page) throw new NotFoundException('Page not found');

    const hasAccess = page.section.notebook.ownerId === userId ||
      await this.prisma.share.findFirst({
        where: { notebookId: page.section.notebookId, sharedWithId: userId },
      });
    if (!hasAccess) throw new ForbiddenException('Access denied');

    return this.prisma.comment.findMany({
      where: { pageId },
      include: { author: { select: { id: true, username: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(pageId: string, content: string, userId: string) {
    const page = await this.prisma.page.findUnique({
      where: { id: pageId },
      include: { section: { include: { notebook: true } } },
    });
    if (!page) throw new NotFoundException('Page not found');

    const hasAccess = page.section.notebook.ownerId === userId ||
      await this.prisma.share.findFirst({
        where: { notebookId: page.section.notebookId, sharedWithId: userId },
      });
    if (!hasAccess) throw new ForbiddenException('Access denied');

    return this.prisma.comment.create({
      data: { pageId, content, authorId: userId },
      include: { author: { select: { id: true, username: true } } },
    });
  }

  async delete(id: string, userId: string) {
    const comment = await this.prisma.comment.findUnique({ where: { id } });
    if (!comment) throw new NotFoundException('Comment not found');
    if (comment.authorId !== userId) throw new ForbiddenException('Only author can delete');

    await this.prisma.comment.delete({ where: { id } });
    return { success: true };
  }
}
