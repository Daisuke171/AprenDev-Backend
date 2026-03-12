import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { nanoid } from 'nanoid';
import * as fs from 'fs/promises';
import * as path from 'path';

@Injectable()
export class UsersService {
  constructor(private readonly redisService: RedisService) {}

  async uploadAvatarFromFile(username: string, file: any) {
    if (!file || !file.buffer) {
      return { ok: false, message: 'No image provided' };
    }

    const mime = file.mimetype;
    if (!mime.startsWith('image/')) {
      return { ok: false, message: 'Invalid image type' };
    }

    const ext = mime.split('/')[1];
    const filename = `${username}_${nanoid()}.${ext}`;
    const uploadsDir = path.join(process.cwd(), 'uploads');
    await fs.mkdir(uploadsDir, { recursive: true });
    const filePath = path.join(uploadsDir, filename);
    await fs.writeFile(filePath, file.buffer);

    const redis = this.redisService.getClient();

    // Obtener el usuario actual para no perder otros datos
    const userData = await redis.hGetAll(`user:${username}`);

    // eliminar avatar anterior si existe
    const previous = userData?.avatar;
    if (previous && previous !== filename) {
      try {
        await fs.unlink(path.join(uploadsDir, previous));
      } catch (err) {
        console.error('Error deleting previous avatar:', err);
      }
    }

    // Guardar nuevo avatar sin sobrescribir otros datos
    await redis.hSet(`user:${username}`, 'avatar', filename);

    // Guardar nuevo avatar
    await redis.hSet(`user:${username}`, 'avatar', filename);

    console.log(`✅ Avatar guardado en Redis para ${username}:`, filename);

    // ⭐ FORZAR PERSISTENCIA
    try {
      await redis.bgsave();
      console.log(`💾 BGSAVE completado para ${username}`);
    } catch (err) {
      console.warn('BGSAVE no disponible');
    }

    return { ok: true, avatar: `/uploads/${filename}` };
  }

  async uploadAvatar(username: string, imageBase64: string) {
    if (!imageBase64) {
      return { ok: false, message: 'No image provided' };
    }

    const matches = imageBase64.match(/^data:(image\/\w+);base64,(.+)$/);
    if (!matches) {
      return { ok: false, message: 'Invalid image data' };
    }

    const mime = matches[1];
    const ext = mime.split('/')[1];
    const buffer = Buffer.from(matches[2], 'base64');

    const filename = `${username}_${nanoid()}.${ext}`;
    const uploadsDir = path.join(process.cwd(), 'uploads');
    await fs.mkdir(uploadsDir, { recursive: true });
    const filePath = path.join(uploadsDir, filename);
    await fs.writeFile(filePath, buffer);

    const redis = this.redisService.getClient();
    // eliminar avatar anterior si existe
    const previous = await redis.hGet(`user:${username}`, 'avatar');
    if (previous && previous !== filename) {
      try {
        await fs.unlink(path.join(uploadsDir, previous));
      } catch {}
    }

    await redis.hSet(`user:${username}`, { avatar: filename });

    return { ok: true, avatar: `/uploads/${filename}` };
  }
}
