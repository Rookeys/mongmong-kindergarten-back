import { ApiProperty } from '@nestjs/swagger';

/**
 * 차단 응답 DTO. 휴게실이 익명이라 차단한 상대가 누구인지는 담지 않는다.
 */
export class GetUserBlockResponseDto {
  @ApiProperty({ description: '차단 ID', example: '1' })
  id!: string;

  @ApiProperty({
    description: '차단한 일시',
    type: String,
    format: 'date-time',
    example: '2026-11-29T12:00:00.000Z',
  })
  createdDate!: Date;
}
