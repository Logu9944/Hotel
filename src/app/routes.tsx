import { createBrowserRouter } from 'react-router';
import { Layout, NotFound } from './components/Layout';
import { AdminPage } from './pages/AdminPage';
import { BookingPage, Confirmation } from './pages/BookingPage';
import { Contact, ContentDetail, ContentIndex, Gallery, PolicyPage } from './pages/ContentPages';
import { Home } from './pages/Home';
import { LookupPage } from './pages/LookupPage';
import { RoomDetail, Rooms } from './pages/Rooms';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home },
      { path: 'rooms', Component: Rooms },
      { path: 'rooms/:slug', Component: RoomDetail },
      { path: 'story', element: <ContentIndex type="story" /> },
      { path: 'story/:slug', element: <ContentDetail type="story" /> },
      { path: 'experience', element: <ContentIndex type="experience" /> },
      { path: 'experience/:slug', element: <ContentDetail type="experience" /> },
      { path: 'booking', Component: BookingPage },
      { path: 'booking/confirmation', Component: Confirmation },
      { path: 'lookup', Component: LookupPage },
      { path: 'gallery', Component: Gallery },
      { path: 'contact', Component: Contact },
      { path: 'policies/:type', Component: PolicyPage },
      { path: '*', Component: NotFound },
    ],
  },
  { path: '/admin', Component: AdminPage },
]);
