import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useState, type FormEvent } from 'react';
import './Layout.css';

export default function Layout() {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/contacts?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  }

  return (
    <div className="app-shell" data-testid="app-shell">
      <header className="app-header" data-testid="app-header">
        <span className="app-brand">ContactBook</span>
        <form className="search-form" onSubmit={handleSearch} role="search">
          <input
            type="search"
            className="search-input"
            placeholder="Search contacts…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search contacts"
            data-testid="search-input"
          />
          <button type="submit" className="search-btn" aria-label="Submit search">
            Search
          </button>
        </form>
      </header>

      <div className="app-body">
        <nav
          className="group-sidebar"
          aria-label="Group navigation"
          data-testid="group-sidebar"
        >
          <ul className="nav-list">
            <li>
              <NavLink
                to="/contacts"
                className={({ isActive }) =>
                  isActive ? 'nav-link active' : 'nav-link'
                }
              >
                All Contacts
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/contacts/new"
                className={({ isActive }) =>
                  isActive ? 'nav-link active' : 'nav-link'
                }
              >
                Add Contact
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/groups"
                className={({ isActive }) =>
                  isActive ? 'nav-link active' : 'nav-link'
                }
              >
                Groups
              </NavLink>
            </li>
          </ul>
        </nav>

        <main className="app-content" data-testid="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
