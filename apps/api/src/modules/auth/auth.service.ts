import {
  ConflictException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomBytes } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { PasswordService } from './password.service.js';
import { SessionService } from './session.service.js';
import { ACCESS_TOKEN_TTL } from './auth.constants.js';
import type { AuthResult, PublicUser } from './auth.types.js';

const publicUserSelect = {
  id: true,
  email: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  bio: true,
  isPublic: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class AuthService implements OnModuleInit {
  private dummyHash!: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly passwords: PasswordService,
    private readonly sessions: SessionService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.dummyHash = await this.passwords.hash(
      randomBytes(32).toString('hex'),
    );
  }

  async register(
    dto: RegisterDto,
    userAgent?: string,
  ): Promise<AuthResult> {
    const passwordHash = await this.passwords.hash(dto.password);

    let user: PublicUser;

    try {
      user = await this.prisma.user.create({
        data: {
          email: dto.email,
          username: dto.username,
          displayName: dto.displayName,
          passwordHash,
          isPublic: false,
          musicProfile: {
            create: {},
          },
        },
        select: publicUserSelect,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Email or username already in use',
        );
      }

      throw error;
    }

    return this.createAuthResult(
      user,
      await this.sessions.create(user.id, userAgent),
    );
  }

  async login(
    dto: LoginDto,
    userAgent?: string,
  ): Promise<AuthResult> {
    const account = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: {
        ...publicUserSelect,
        passwordHash: true,
      },
    });

    const valid = await this.passwords.verify(
      account?.passwordHash ?? this.dummyHash,
      dto.password,
    );

    if (!account || !valid) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    const { passwordHash: _, ...user } = account;

    return this.createAuthResult(
      user,
      await this.sessions.create(user.id, userAgent),
    );
  }

  async refresh(
    token: string,
    userAgent?: string,
  ): Promise<AuthResult> {
    const session = await this.sessions.rotate(token, userAgent);

    const user = await this.me(session.userId);

    return this.createAuthResult(user, session.refreshToken);
  }

  async me(userId: string): Promise<PublicUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: publicUserSelect,
    });

    if (!user) {
      throw new UnauthorizedException();
    }

    return user;
  }

  async logout(token: string): Promise<void> {
    await this.sessions.revoke(token);
  }

  async logoutAll(userId: string): Promise<void> {
    await this.sessions.revokeAll(userId);
  }

  private async createAuthResult(
    user: PublicUser,
    refreshToken: string,
  ): Promise<AuthResult> {
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: ACCESS_TOKEN_TTL,
      tokenType: 'Bearer',
      user,
    };
  }
}