-- V2: Contact Management schema
CREATE TABLE contacts (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL CHECK (name <> ''),
    email TEXT,
    phone TEXT,
    address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE contact_tags (
    contact_id UUID NOT NULL REFERENCES contacts (id) ON DELETE CASCADE,
    tag TEXT NOT NULL,
    PRIMARY KEY (contact_id, tag)
);

CREATE TABLE contact_groups (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL CHECK (name <> ''),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE contact_group_memberships (
    contact_id UUID NOT NULL REFERENCES contacts (id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES contact_groups (id) ON DELETE CASCADE,
    PRIMARY KEY (contact_id, group_id)
);
