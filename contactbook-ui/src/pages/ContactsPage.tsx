import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { searchContacts, type Contact, type ContactSearchParams } from '../lib/contacts';
import { getGroups, type Group } from '../lib/groups';
import { useDebounce } from '../hooks/useDebounce';
import './ContactsPage.css';

type SortOption = 'name' | 'email' | 'created';

export default function ContactsPage() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('search') ?? '');
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [sort, setSort] = useState<SortOption>('name');

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [contactsError, setContactsError] = useState<string | null>(null);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [groupsError, setGroupsError] = useState<string | null>(null);

  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    setGroupsLoading(true);
    getGroups()
      .then((data) => setGroups(data))
      .catch(() => setGroupsError('Failed to load groups.'))
      .finally(() => setGroupsLoading(false));
  }, []);

  useEffect(() => {
    setIsLoading(true);
    setContactsError(null);
    const params: ContactSearchParams = {};
    if (debouncedQuery) params.query = debouncedQuery;
    if (selectedGroupId) params.groupId = selectedGroupId;
    if (sort) params.sort = sort;
    searchContacts(params)
      .then((data) => setContacts(data))
      .catch((err: Error & { status?: number }) => {
        if (err.status === 400) {
          setContactsError('Invalid search parameters.');
        } else {
          setContactsError('Failed to load contacts. Please try again.');
        }
        setContacts([]);
      })
      .finally(() => setIsLoading(false));
  }, [debouncedQuery, selectedGroupId, sort]);

  return (
    <div className="contacts-layout" data-testid="contacts-page">
      <aside className="contacts-group-sidebar" data-testid="contacts-group-sidebar">
        <h2 className="sidebar-title">Groups</h2>
        {groupsLoading && (
          <p className="sidebar-loading" data-testid="groups-loading">
            Loading groups…
          </p>
        )}
        {groupsError && (
          <p role="alert" className="sidebar-error" data-testid="groups-error">
            {groupsError}
          </p>
        )}
        {!groupsLoading && !groupsError && (
          <ul className="group-filter-list" data-testid="group-filter-list">
            <li>
              <button
                type="button"
                className={`group-filter-btn${selectedGroupId === '' ? ' active' : ''}`}
                onClick={() => setSelectedGroupId('')}
                data-testid="group-filter-all"
              >
                All Contacts
              </button>
            </li>
            {groups.length === 0 && (
              <li className="groups-empty" data-testid="groups-empty">
                No groups yet.
              </li>
            )}
            {groups.map((group) => (
              <li key={group.id}>
                <button
                  type="button"
                  className={`group-filter-btn${selectedGroupId === group.id ? ' active' : ''}`}
                  onClick={() => setSelectedGroupId(group.id)}
                  data-testid={`group-filter-${group.id}`}
                >
                  {group.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      <div className="contacts-main" data-testid="contacts-main">
        <div className="contacts-toolbar">
          <input
            type="search"
            className="contacts-search-input"
            placeholder="Search contacts…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search contacts"
            data-testid="contacts-search"
          />
          <select
            className="contacts-sort-select"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            aria-label="Sort by"
            data-testid="contacts-sort"
          >
            <option value="name">Name</option>
            <option value="email">Email</option>
            <option value="created">Newest</option>
          </select>
        </div>

        {isLoading && (
          <p className="contacts-loading" data-testid="contacts-loading">
            Loading contacts…
          </p>
        )}

        {!isLoading && contactsError && (
          <p role="alert" className="contacts-error" data-testid="contacts-error">
            {contactsError}
          </p>
        )}

        {!isLoading && !contactsError && contacts.length === 0 && (
          <p className="contacts-empty" data-testid="contacts-empty">
            No contacts found.
          </p>
        )}

        {!isLoading && !contactsError && contacts.length > 0 && (
          <ul className="contacts-list" data-testid="contacts-list">
            {contacts.map((contact) => (
              <li key={contact.id} className="contact-row" data-testid={`contact-row-${contact.id}`}>
                <Link
                  to={`/contacts/${contact.id}`}
                  className="contact-link"
                  data-testid={`contact-link-${contact.id}`}
                >
                  <span className="contact-name">{contact.name}</span>
                  <span className="contact-details">
                    {contact.email && (
                      <span className="contact-email">{contact.email}</span>
                    )}
                    {contact.phone && (
                      <span className="contact-phone">{contact.phone}</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
