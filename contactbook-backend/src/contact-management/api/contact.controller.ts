import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { ContactService } from '../application/contact.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { ContactResponseDto } from './dto/contact-response.dto';
import { SearchContactsDto, ALLOWED_SORT_FIELDS } from './dto/search-contacts.dto';

@ApiTags('contacts')
@Controller('contacts')
@Public()
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Get()
  @ApiOperation({ summary: 'Search contacts by query, group filter and sort' })
  @ApiQuery({ name: 'query', required: false, type: String, description: 'Search term (name, email or phone)' })
  @ApiQuery({ name: 'groupId', required: false, type: String, description: 'Filter by group UUID' })
  @ApiQuery({ name: 'sort', required: false, enum: ALLOWED_SORT_FIELDS, description: 'Sort field' })
  @ApiResponse({ status: 200, type: [ContactResponseDto] })
  @ApiResponse({ status: 400, description: 'Invalid sort field or unknown group ID' })
  searchContacts(@Query() dto: SearchContactsDto): Promise<ContactResponseDto[]> {
    return this.contactService.searchContacts(dto);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a contact' })
  @ApiResponse({ status: 201, type: ContactResponseDto })
  @ApiResponse({ status: 400, description: 'Validation error' })
  createContact(@Body() dto: CreateContactDto): Promise<ContactResponseDto> {
    return this.contactService.createContact(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a contact by ID' })
  @ApiResponse({ status: 200, type: ContactResponseDto })
  @ApiResponse({ status: 404, description: 'Not found' })
  getContact(@Param('id') id: string): Promise<ContactResponseDto> {
    return this.contactService.getContactById(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a contact' })
  @ApiResponse({ status: 200, type: ContactResponseDto })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 404, description: 'Not found' })
  updateContact(
    @Param('id') id: string,
    @Body() dto: UpdateContactDto,
  ): Promise<ContactResponseDto> {
    return this.contactService.updateContact(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a contact' })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'Not found' })
  deleteContact(@Param('id') id: string): Promise<void> {
    return this.contactService.deleteContact(id);
  }
}
