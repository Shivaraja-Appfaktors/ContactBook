import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.tsx';
import Layout from './components/Layout.tsx';
import ContactsPage from './pages/ContactsPage.tsx';
import ContactCreatePage from './pages/ContactCreatePage.tsx';
import ContactDetailPage from './pages/ContactDetailPage.tsx';
import ContactEditPage from './pages/ContactEditPage.tsx';
import GroupsPage from './pages/GroupsPage.tsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Navigate to="/contacts" replace />} />
            <Route path="/contacts" element={<ContactsPage />} />
            <Route path="/contacts/new" element={<ContactCreatePage />} />
            <Route path="/contacts/:id" element={<ContactDetailPage />} />
            <Route path="/contacts/:id/edit" element={<ContactEditPage />} />
            <Route path="/groups" element={<GroupsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
