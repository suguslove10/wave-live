import { Module } from '@nestjs/common';
import { SongRequestsService } from './song-requests.service';
import { SongRequestsController } from './song-requests.controller';
import { ChatModule } from '../chat/chat.module';

@Module({
  imports: [ChatModule],
  controllers: [SongRequestsController],
  providers: [SongRequestsService],
  exports: [SongRequestsService],
})
export class SongRequestsModule {}
