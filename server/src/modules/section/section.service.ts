import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class SectionService {
  constructor(private prisma: PrismaService) {}

  async create(notebookId: string, title: string, userId: string) {
    const notebook = await this.prisma.notebook.findUnique({ where: { id: notebookId } });
    if (!notebook) throw new NotFoundException('Notebook not found');

    const hasAccess = notebook.ownerId === userId || await this.prisma.share.findFirst({
      where: { notebookId, sharedWithId: userId, permission: 'edit' },
    });
    if (!hasAccess) throw new ForbiddenException('Access denied');

    const lastSection = await this.prisma.section.findFirst({
      where: { notebookId },
      orderBy: { order: 'desc' },
    });

    return this.prisma.section.create({
      data: {
        title,
        notebookId,
        order: lastSection ? lastSection.order + 1 : 0,
      },
    });
  }

  async update(id: string, title: string, userId: string) {
    const section = await this.prisma.section.findUnique({
      where: { id },
      include: { notebook: true },
    });
    if (!section) throw new NotFoundException('Section not found');

    const hasAccess = section.notebook.ownerId === userId || await this.prisma.share.findFirst({
      where: { notebookId: section.notebookId, sharedWithId: userId, permission: 'edit' },
    });
    if (!hasAccess) throw new ForbiddenException('Access denied');

    return this.prisma.section.update({
      where: { id },
      data: { title },
    });
  }

  async delete(id: string, userId: string) {
    const section = await this.prisma.section.findUnique({
      where: { id },
      include: { notebook: true },
    });
    if (!section) throw new NotFoundException('Section not found');

    const hasAccess = section.notebook.ownerId === userId;
    if (!hasAccess) throw new ForbiddenException('Only owner can delete sections');

    await this.prisma.section.delete({ where: { id } });
    return { success: true };
  }

  async reorder(sectionIds: string[], userId: string) {
    for (const sectionId of sectionIds) {
      const section = await this.prisma.section.findUnique({
        where: { id: sectionId },
        include: { notebook: true },
      });
      if (!section) throw new NotFoundException(`Section ${sectionId} not found`);
      if (section.notebook.ownerId !== userId) throw new ForbiddenException('Only owner can reorder');
    }

    await Promise.all(sectionIds.map((id, index) =>
      this.prisma.section.update({ where: { id }, data: { order: index } }),
    ));

    return { success: true };
  }
}
