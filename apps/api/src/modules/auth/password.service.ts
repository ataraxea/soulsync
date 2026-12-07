import { Injectable } from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import { PASSWORD_HASH_OPTIONS } from './auth.constants.js';

@Injectable()
export class PasswordService {
  async hash(password: string): Promise<string> {
    return hash(password, PASSWORD_HASH_OPTIONS);
  }

  async verify(
    passwordHash: string,
    password: string,
  ): Promise<boolean> {
    return verify(passwordHash, password);
  }
}