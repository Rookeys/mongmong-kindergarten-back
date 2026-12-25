import { CanActivate, Injectable } from '@nestjs/common';
import { AppException } from './app-exception';
import { ErrorCode } from './error-code';

/**
 * 개발·테스트에서만 쓰는 API를 운영에서 막는다(404).
 */
@Injectable()
export class NonProductionGuard implements CanActivate {
  canActivate(): boolean {
    if (process.env.NODE_ENV === 'production') {
      throw new AppException(ErrorCode.NOT_FOUND);
    }
    return true;
  }
}
