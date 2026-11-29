import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrors } from '../../common/api-errors.decorator';
import { ErrorCode } from '../../common/error-code';
import { JwtPayloadDto } from '../auth/dto/jwt-payload.dto';
import { JwtGuard } from '../auth/guard/jwt.guard';
import {
  CreatePushSubscriptionRequestDto,
  GetPushConfigResponseDto,
} from './dto';
import { PushService } from './push.service';

/**
 * 웹 푸시 API 컨트롤러
 */
@ApiTags('push')
@ApiBearerAuth()
@UseGuards(JwtGuard)
@Controller('push')
export class PushController {
  constructor(private readonly pushService: PushService) {}

  /**
   * 푸시 설정 조회
   */
  @Get('config')
  @ApiOperation({
    summary: '푸시 설정 조회',
    description: '구독에 쓰는 공개키. 서버에 푸시가 설정되지 않았으면 null.',
  })
  @ApiOkResponse({ description: '조회 성공', type: GetPushConfigResponseDto })
  @ApiErrors(
    ErrorCode.AUTH_TOKEN_MISSING,
    ErrorCode.AUTH_TOKEN_EXPIRED,
    ErrorCode.AUTH_TOKEN_INVALID,
  )
  getConfig(): GetPushConfigResponseDto {
    return { publicKey: this.pushService.getPublicKey() };
  }

  /**
   * 이 기기의 구독 등록
   */
  @Post('subscriptions')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: '이 기기의 푸시 구독 등록',
    description:
      '같은 endpoint로 다시 보내면 갱신한다. 해지는 브라우저에서 하면 되고, 해지된 구독은 다음 발송 때 지운다.',
  })
  @ApiNoContentResponse({ description: '등록 성공' })
  @ApiErrors(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.AUTH_TOKEN_MISSING,
    ErrorCode.AUTH_TOKEN_EXPIRED,
    ErrorCode.AUTH_TOKEN_INVALID,
  )
  async subscribe(
    @Req() request: { user: JwtPayloadDto },
    @Body() dto: CreatePushSubscriptionRequestDto,
  ): Promise<void> {
    await this.pushService.subscribe(request.user.sub, dto);
  }
}
