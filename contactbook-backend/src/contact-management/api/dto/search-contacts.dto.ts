import { IsOptional, IsString, IsIn, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export const ALLOWED_SORT_FIELDS = ['name', 'email', 'phone'] as const;
export type SortField = (typeof ALLOWED_SORT_FIELDS)[number];

export class SearchContactsDto {
  @ApiPropertyOptional({ description: 'Search term matched case-insensitively against name, email and phone' })
  @IsOptional()
  @IsString()
  query?: string;

  @ApiPropertyOptional({ description: 'Filter contacts to members of this group (UUID)' })
  @IsOptional()
  @IsUUID(4, { message: 'groupIdValidWhenProvided' })
  groupId?: string;

  @ApiPropertyOptional({
    description: 'Sort field — one of: name, email, phone',
    enum: ALLOWED_SORT_FIELDS,
  })
  @IsOptional()
  @IsIn(ALLOWED_SORT_FIELDS, { message: 'sortFieldAllowed' })
  sort?: SortField;
}
