import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { RedisModule } from '../redis/redis.module';
import { AuthModule } from '../auth/auth.module';
import { ProgressService } from 'src/users/progress/progress.service';


@Module({
  imports: [
    RedisModule,
    AuthModule,
    MulterModule.register({
      storage: memoryStorage(), // 👈 aquí
      limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
    }),
  ],
  controllers: [UsersController],
  providers: [UsersService, ProgressService],
  exports:[ProgressService],
})
export class UsersModule {}
