import {
  Controller,
  Get,
  Req,
  UnauthorizedException,
  Post,
  Body,
  Res,
} from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { AuthService } from './auth.service';
import { HashService } from '../security/hash.service';
import type { Request, Response } from 'express';
import { nanoid } from 'nanoid';
import * as fs from 'fs/promises';
import * as path from 'path';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly redisService: RedisService,
    private readonly authService: AuthService,
    private readonly hashService: HashService,
  ) {}

  @Get('session')
  async getSession(@Req() req: Request) {
    // 1. Extraer la cookie 'session_id' de la petición
    const token = req.cookies['session_id'];

    if (!token) {
      throw new UnauthorizedException('No hay sesión activa');
    }

    try {
      // 2. Verificar token y extraer username
      const payload: any = this.authService.verifyToken(token);
      const username = payload?.username;

      if (!username) throw new Error('Token inválido');

      // 3. Verificar que la sesión esté activa en Redis
      const redis = this.redisService.getClient();
      const stored = await redis.get(`session:${username}`);

      if (stored !== token) {
        throw new UnauthorizedException('Sesión inválida');
      }

      // 4. Adjuntar avatar si existe
      const avatar = await redis.hGet(`user:${username}`, 'avatar');
      const avatarUrl = avatar
        ? `${process.env.ASSET_BASE || 'http://localhost:3010'}/uploads/${avatar}`
        : null;

      // 5. Responder con el username y avatar para el Navbar
      return { ok: true, username, avatar: avatarUrl };
    } catch (err) {
      throw new UnauthorizedException('Sesión inválida');
    }
  }

  @Post('login')
  async httpLogin(
    @Body() body: { username: string; password: string },
    @Res() res: Response,
  ) {
    const { username, password } = body;
    const redis = this.redisService.getClient();
    const user = await redis.hGetAll(`user:${username}`);

    if (!user?.password) {
      return res
        .status(401)
        .json({ ok: false, message: 'Usuario no encontrado' });
    }

    const valid = await this.hashService.comparePassword(
      password,
      user.password,
    );
    if (!valid) {
      return res
        .status(401)
        .json({ ok: false, message: 'Credenciales inválidas' });
    }

    const token = this.authService.generateToken(username);
    await redis.set(`session:${username}`, token);

    // Set cookie http-only para que el navegador lo envíe automáticamente
    res.cookie('session_id', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
      // maxAge opcional: 1h (ms)
      maxAge: 60 * 60 * 1000,
    });

    return res.json({ ok: true, username, redirectUrl: '/' });
  }

  @Post('logout')
  async httpLogout(@Req() req: Request, @Res() res: Response) {
    const token = req.cookies['session_id'];

    if (!token) {
      return res.status(400).json({ ok: false });
    }

    try {
      const decoded: any = this.authService.verifyToken(token);
      const redis = this.redisService.getClient();
      await redis.del(`session:${decoded.username}`);

      // Clear cookie
      res.clearCookie('session_id');

      return res.json({ ok: true });
    } catch (err) {
      return res.status(400).json({ ok: false });
    }
  }

  @Post('avatar')
  async uploadAvatar(
    @Req() req: Request,
    @Body() body: { imageBase64: string },
  ) {
    const token = req.cookies['session_id'];
    if (!token) throw new UnauthorizedException('No hay sesión activa');

    try {
      const payload: any = this.authService.verifyToken(token);
      const username = payload?.username;
      if (!username) throw new UnauthorizedException('Token inválido');

      const { imageBase64 } = body;
      if (!imageBase64) return { ok: false, message: 'No image provided' };

      const matches = imageBase64.match(/^data:(image\/\w+);base64,(.+)$/);
      if (!matches) return { ok: false, message: 'Invalid image data' };

      const mime = matches[1];
      const ext = mime.split('/')[1];
      const buffer = Buffer.from(matches[2], 'base64');

      const filename = `${username}_${nanoid()}.${ext}`;
      const uploadsDir = path.join(process.cwd(), 'uploads');
      await fs.mkdir(uploadsDir, { recursive: true });
      const filePath = path.join(uploadsDir, filename);
      await fs.writeFile(filePath, buffer);

      const redis = this.redisService.getClient();
      const previous = await redis.hGet(`user:${username}`, 'avatar');
      if (previous && previous !== filename) {
        try {
          await fs.unlink(path.join(uploadsDir, previous));
        } catch {}
      }

      await redis.hSet(`user:${username}`, { avatar: filename });

      // 🔑 Devuelve siempre "avatar"
      return { ok: true, avatar: `/uploads/${filename}` };
    } catch (err) {
      return { ok: false, message: 'Upload failed' };
    }
  }
}
