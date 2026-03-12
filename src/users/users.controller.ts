import {
  Controller,
  Post,
  Req,
  UnauthorizedException,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UsersService } from './users.service';
import { AuthService } from '../auth/auth.service';
import { RedisService } from '../redis/redis.service';
import type { Request } from 'express';
import type { Multer } from 'multer';

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly authService: AuthService,
    private readonly redisService: RedisService,
  ) {}

  @Post('me/avatar')
  @UseInterceptors(FileInterceptor('avatar'))
  async uploadAvatar(
    @Req() req: Request,
    @UploadedFile() file: Express.Multer.File,
  ) {
    let token = req.cookies['session_id'];
    if (!token) {
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
    }
    if (!token) throw new UnauthorizedException('No hay sesión activa');

    const payload: any = this.authService.verifyToken(token);
    const username = payload?.username;
    if (!username) throw new UnauthorizedException('Token inválido');

    const redis = this.redisService.getClient();
    const stored = await redis.get(`session:${username}`);
    if (stored !== token) throw new UnauthorizedException('Sesión inválida');

    if (!file) return { ok: false, message: 'No image provided' };

    const result = await this.usersService.uploadAvatarFromFile(username, file);
    return { ok: true, avatar: result.avatar };
  }
}
