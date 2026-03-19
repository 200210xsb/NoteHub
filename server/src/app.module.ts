import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { NotebookModule } from './modules/notebook/notebook.module';
import { SectionModule } from './modules/section/section.module';
import { PageModule } from './modules/page/page.module';
import { ShareModule } from './modules/share/share.module';
import { CommentModule } from './modules/comment/comment.module';
import { CollabModule } from './modules/collab/collab.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    NotebookModule,
    SectionModule,
    PageModule,
    ShareModule,
    CommentModule,
    CollabModule,
  ],
})
export class AppModule {}
