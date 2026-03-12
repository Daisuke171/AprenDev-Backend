import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { ProgressService } from './progress.service';
import { AuthService } from 'src/auth/auth.service';
import { Request } from 'express';
import { StreakService } from '../streak/streak.service';

@Controller('progress')
export class ProgressController {
  constructor(
    private readonly progressService: ProgressService,
    private readonly authService: AuthService,
    private readonly streakService: StreakService,
  ) {}

  // Método privado para reutilizar tu lógica de verificación de token
  private getUsernameFromCookie(req: Request): string {
    const token = req.cookies['session_id'];
    if (!token) throw new UnauthorizedException('No session');

    try {
      const payload = this.authService.verifyToken(token);
      return payload.username;
    } catch {
      throw new UnauthorizedException('Invalid session');
    }
  }

  @Get()
  async getProgress(@Req() req: Request) {
    const username = this.getUsernameFromCookie(req);
    const completed =
      await this.progressService.getAllCompletedLessons(username);
    return { ok: true, completed };
  }

  @Post('complete')
  async complete(@Req() req: Request, @Body() body: { lessonId: string }) {
    const username = this.getUsernameFromCookie(req);
    await this.progressService.completeLesson(username, body.lessonId);
    return { ok: true };
  }


@Get('streak')
async getStreak(@Req() req: Request) {
  // 1. Extraemos el usuario usando lógica de cookies
  const username = this.getUsernameFromCookie(req);
  
  // 2. Pasamos el 'username' como ID para Redis
  // pero usar el username es perfectamente válido y único.
  return await this.streakService.updateAndGetStreak(username);
}
}
