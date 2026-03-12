import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { RedisService } from '../redis/redis.service';
import { HashService } from '../security/hash.service';
import { AuthService } from './auth.service';

@WebSocketGateway({
  cors: { origin: 'http://localhost:4321', credentials: true },
})
export class AuthGateway {
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly redisService: RedisService,
    private readonly hashService: HashService,
    private readonly authService: AuthService,
  ) {}

  @SubscribeMessage('register')
  async handleRegister(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: any,
  ) {
    try {
      const { username, password, lastname, dni, birthday } = data;

      // 1. Encriptar contraseña (usando tu HashService)
      const hashedPassword = await this.hashService.hashPassword(password);

      // 2. Guardar en Redis
      const redis = this.redisService.getClient();

      // Verificamos si ya existe
      const exists = await redis.exists(`user:${username}`);
      if (exists) {
        return client.emit('register_response', {
          status: 'error',
          message: 'El usuario ya existe',
        });
      }

      //Validar si el DNI ya existe (SET de Redis para DNIs)
      //El set se llama "indices:dnis"
      const dniExists = await redis.sIsMember('indices:dnis', dni.toString());
      if (dniExists) {
        return client.emit('register_response', {
          status: 'error',
          message: 'Este DNI ya está registrado con otra cuenta.',
        });
      }

      await redis.hSet(`user:${username}`, {
        username,
        lastname,
        dni: dni.toString(),
        birthday,
        password: hashedPassword,
      });

      console.log(`Usuario registrado: ${username}`);

      // 3. Responder éxito
      client.emit('register_response', {
        status: 'ok',
        payload: { username },
      });
    } catch (error) {
      client.emit('register_response', {
        status: 'error',
        message: 'Error interno al registrar',
      });
    }
  }

  @SubscribeMessage('login')
  async login(
    @MessageBody()
    { username, password }: { username: string; password: string },
    @ConnectedSocket() client: Socket,
  ) {
    const redis = this.redisService.getClient();
   const user = await redis.hGetAll(`user:${username}`);

    if (!user?.password)
      return client.emit('error', { message: 'Usuario no encontrado' });

    const valid = await this.hashService.comparePassword(
      password,
      user.password,
    );
    if (!valid)
      return client.emit('error', { message: 'Credenciales inválidas' });

    const token = this.authService.generateToken(username);
    await redis.set(`session:${username}`, token);

    client.emit('login', { ok: true, username, token });
  }

  @SubscribeMessage('logout')
  async logout(
    @MessageBody() { token }: { token: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const decoded = this.authService.verifyToken(token);
      const redis = this.redisService.getClient();
      await redis.del(`session:${decoded.username}`);

      console.log(`Sesión cerrada para: ${decoded.username}`);

      client.emit('logout', { ok: true, username: decoded.username });
    } catch {
      client.emit('error', { message: 'Token inválido o expirado' });
    }
  }
}
