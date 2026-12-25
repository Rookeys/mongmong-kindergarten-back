import { ApiProperty } from '@nestjs/swagger';

/**
 * 푸시 설정 응답 DTO
 */
export class GetPushConfigResponseDto {
  @ApiProperty({
    description: 'VAPID 공개키. 서버에 푸시가 설정되지 않았으면 null',
    type: String,
    nullable: true,
  })
  publicKey!: string | null;
}
