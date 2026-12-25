import { ApiProperty } from '@nestjs/swagger';
import { UserStatus } from '../../../user/enums/user-status.enum';
import { GetLetterReportResponseDto } from './get-letter-report-response.dto';

/**
 * 신고 응답 DTO (관리자). 처리에 필요한 일지 내용과 작성자를 함께 담는다.
 */
export class GetAdminLetterReportResponseDto extends GetLetterReportResponseDto {
  @ApiProperty({ description: '신고된 일지 내용', example: '오늘은...' })
  answer!: string;

  @ApiProperty({ description: '일지를 쓴 사용자 ID', example: '1' })
  authorUserId!: string;

  @ApiProperty({
    description: '일지를 쓴 사용자 이름',
    example: '진주',
    nullable: true,
    type: String,
  })
  authorNickname!: string | null;

  @ApiProperty({
    description: '일지를 쓴 사용자 상태',
    enum: UserStatus,
    enumName: 'UserStatus',
    example: UserStatus.ACTIVE,
  })
  authorStatus!: UserStatus;
}
