import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';

/**
 * 웹 푸시 구독 엔티티 (PUSH_SUBSCRIPTION). 기기(브라우저) 하나가 한 줄이다.
 */
@Entity('push_subscription')
@Index(['userId'])
export class PushSubscription {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'push_subscription_id' })
  id!: string;

  @Column({ name: 'user_id', type: 'bigint' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  /** 브라우저 회사의 알림 서버 주소. 기기마다 다르다 */
  @Column({ type: 'varchar', length: 1000, unique: true })
  endpoint!: string;

  @Column({ type: 'varchar', length: 255 })
  p256dh!: string;

  @Column({ type: 'varchar', length: 255 })
  auth!: string;

  @CreateDateColumn({ name: 'created_date', type: 'timestamptz' })
  createdDate!: Date;
}
