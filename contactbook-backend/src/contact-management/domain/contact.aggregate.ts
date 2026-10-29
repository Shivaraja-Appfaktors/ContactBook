export interface ContactProps {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export class ContactAggregate {
  readonly id: string;
  readonly name: string;
  readonly email: string | undefined;
  readonly phone: string | undefined;
  readonly address: string | undefined;
  readonly tags: string[];
  readonly createdAt: Date;
  readonly updatedAt: Date;

  private constructor(props: ContactProps) {
    this.id = props.id;
    this.name = props.name;
    this.email = props.email;
    this.phone = props.phone;
    this.address = props.address;
    this.tags = [...new Set(props.tags)]; // deduplicate
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static create(props: Omit<ContactProps, 'createdAt' | 'updatedAt'>): ContactAggregate {
    if (!props.name || props.name.trim() === '') {
      throw new Error('Contact name must not be empty');
    }
    const now = new Date();
    return new ContactAggregate({ ...props, createdAt: now, updatedAt: now });
  }

  static reconstruct(props: ContactProps): ContactAggregate {
    return new ContactAggregate(props);
  }

  update(fields: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    tags?: string[];
  }): ContactAggregate {
    const newName = fields.name !== undefined ? fields.name : this.name;
    if (!newName || newName.trim() === '') {
      throw new Error('Contact name must not be empty');
    }
    return new ContactAggregate({
      id: this.id,
      name: newName,
      email: fields.email !== undefined ? fields.email : this.email,
      phone: fields.phone !== undefined ? fields.phone : this.phone,
      address: fields.address !== undefined ? fields.address : this.address,
      tags: fields.tags !== undefined ? [...new Set(fields.tags)] : this.tags,
      createdAt: this.createdAt,
      updatedAt: new Date(),
    });
  }
}
