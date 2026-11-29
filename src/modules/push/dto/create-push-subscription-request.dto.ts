import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, ValidateBy } from 'class-validator';
import { isPushServiceUrl } from '../utils/is-push-service-url.util';

/**
 * 웹 푸시 구독 등록 요청 DTO (브라우저 PushSubscription 값)
 */
export class CreatePushSubscriptionRequestDto {
  @ApiProperty({
    description: '알림 서버 주소',
    example: 'https://fcm.googleapis.com/fcm/send/abc',
  })
  @IsString()
  @MaxLength(1000)
  @ValidateBy({
    name: 'isPushServiceUrl',
    validator: {
      validate: isPushServiceUrl,
      defaultMessage: () => 'endpoint가 알림 서버 주소가 아닙니다.',
    },
  })
  endpoint!: string;

  @ApiProperty({ description: '암호화 공개키 (keys.p256dh)' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  p256dh!: string;

  @ApiProperty({ description: '암호화 인증 값 (keys.auth)' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  auth!: string;
}
