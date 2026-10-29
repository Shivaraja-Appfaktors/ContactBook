import { IsString, IsNotEmpty, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RenameGroupDto {
  @ApiProperty({ example: 'Partners' })
  @IsString()
  @IsNotEmpty({ message: 'groupNameRequired' })
  @MaxLength(255, { message: 'groupNameTooLong' })
  name: string;
}
