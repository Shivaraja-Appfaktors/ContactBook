import { IsString, IsNotEmpty, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddTagDto {
  @ApiProperty({ example: 'vip' })
  @IsString()
  @IsNotEmpty({ message: 'tagRequired' })
  @MaxLength(50, { message: 'tagTooLong' })
  tag: string;
}
