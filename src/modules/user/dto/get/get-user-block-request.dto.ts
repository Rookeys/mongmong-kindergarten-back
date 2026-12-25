import { ApiProperty } from '@nestjs/swagger';
import { IsNumberString } from 'class-validator';

/**
 * 차단 해제 경로 파라미터 DTO
 */
export class GetUserBlockRequestDto {
  @ApiProperty({ description: '차단 ID', example: '1' })
  @IsNumberString({ no_symbols: true })
  id!: string;
}
