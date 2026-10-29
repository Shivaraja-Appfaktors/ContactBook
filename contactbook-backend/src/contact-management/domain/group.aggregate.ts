export interface GroupProps {
  id: string;
  name: string;
  createdAt: Date;
}

export class GroupAggregate {
  readonly id: string;
  readonly name: string;
  readonly createdAt: Date;

  private constructor(props: GroupProps) {
    this.id = props.id;
    this.name = props.name;
    this.createdAt = props.createdAt;
  }

  static create(props: { id: string; name: string }): GroupAggregate {
    if (!props.name || props.name.trim() === '') {
      throw new Error('Group name must not be empty');
    }
    return new GroupAggregate({ id: props.id, name: props.name.trim(), createdAt: new Date() });
  }

  static reconstruct(props: GroupProps): GroupAggregate {
    return new GroupAggregate(props);
  }

  rename(newName: string): GroupAggregate {
    if (!newName || newName.trim() === '') {
      throw new Error('Group name must not be empty');
    }
    return new GroupAggregate({ id: this.id, name: newName.trim(), createdAt: this.createdAt });
  }
}
