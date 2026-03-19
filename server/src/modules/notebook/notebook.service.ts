import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class NotebookService {
  constructor(private prisma: PrismaService) {}

  async findAll(userId: string) {
    return this.prisma.notebook.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { shares: { some: { sharedWithId: userId } } },
        ],
      },
      include: {
        owner: { select: { id: true, username: true } },
        sections: {
          orderBy: { order: 'asc' },
          include: { _count: { select: { pages: true } } },
        },
        _count: { select: { sections: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findOne(id: string, userId: string) {
    const notebook = await this.prisma.notebook.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, username: true } },
        sections: {
          orderBy: { order: 'asc' },
          include: {
            pages: {
              select: { id: true, title: true, updatedAt: true },
              orderBy: { updatedAt: 'desc' },
            },
          },
        },
        shares: {
          include: { sharedWith: { select: { id: true, username: true } } },
        },
      },
    });

    if (!notebook) throw new NotFoundException('Notebook not found');

    const hasAccess = notebook.ownerId === userId || notebook.shares.some(s => s.sharedWithId === userId);
    if (!hasAccess) throw new ForbiddenException('Access denied');

    return notebook;
  }

  async create(title: string, description: string | null, userId: string) {
    const notebook = await this.prisma.notebook.create({
      data: {
        title,
        description,
        ownerId: userId,
        sections: {
          create: { title: 'Getting Started', order: 0 },
        },
      },
      include: {
        sections: true,
      },
    });
    return notebook;
  }

  async update(id: string, title: string, description: string | null, userId: string) {
    const notebook = await this.prisma.notebook.findUnique({ where: { id } });
    if (!notebook) throw new NotFoundException('Notebook not found');
    if (notebook.ownerId !== userId) throw new ForbiddenException('Only owner can update');

    return this.prisma.notebook.update({
      where: { id },
      data: { title, description },
    });
  }

  async delete(id: string, userId: string) {
    const notebook = await this.prisma.notebook.findUnique({ where: { id } });
    if (!notebook) throw new NotFoundException('Notebook not found');
    if (notebook.ownerId !== userId) throw new ForbiddenException('Only owner can delete');

    await this.prisma.notebook.delete({ where: { id } });
    return { success: true };
  }
}
