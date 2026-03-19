import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ShareService {
  constructor(private prisma: PrismaService) {}

  async share(notebookId: string, username: string, permission: 'view' | 'edit', userId: string) {
    const notebook = await this.prisma.notebook.findUnique({ where: { id: notebookId } });
    if (!notebook) throw new NotFoundException('Notebook not found');
    if (notebook.ownerId !== userId) throw new ForbiddenException('Only owner can share');

    const targetUser = await this.prisma.user.findUnique({ where: { username } });
    if (!targetUser) throw new BadRequestException('User not found');
    if (targetUser.id === userId) throw new BadRequestException('Cannot share with yourself');

    const share = await this.prisma.share.upsert({
      where: {
        notebookId_sharedWithId: { notebookId, sharedWithId: targetUser.id },
      },
      update: { permission },
      create: {
        notebookId,
        sharedWithId: targetUser.id,
        permission,
      },
      include: { sharedWith: { select: { id: true, username: true } } },
    });

    return share;
  }

  async unshare(notebookId: string, sharedWithId: string, userId: string) {
    const notebook = await this.prisma.notebook.findUnique({ where: { id: notebookId } });
    if (!notebook) throw new NotFoundException('Notebook not found');
    if (notebook.ownerId !== userId) throw new ForbiddenException('Only owner can unshare');

    await this.prisma.share.delete({
      where: { notebookId_sharedWithId: { notebookId, sharedWithId } },
    });

    return { success: true };
  }

  async listShares(notebookId: string, userId: string) {
    const notebook = await this.prisma.notebook.findUnique({
      where: { id: notebookId },
      include: {
        shares: {
          include: { sharedWith: { select: { id: true, username: true } } },
        },
      },
    });

    if (!notebook) throw new NotFoundException('Notebook not found');

    const hasAccess = notebook.ownerId === userId || notebook.shares.some(s => s.sharedWithId === userId);
    if (!hasAccess) throw new ForbiddenException('Access denied');

    return notebook.shares;
  }
}
