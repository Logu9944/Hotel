import { RouterProvider } from 'react-router';
import { ToastProvider } from './components/Toast';
import { router } from './routes';
import { HotelProvider } from './store';

export default function App() {
  return (
    <ToastProvider>
      <HotelProvider>
        <RouterProvider router={router} />
      </HotelProvider>
    </ToastProvider>
  );
}
