import { RouterProvider } from 'react-router-dom';
import { AgencyProvider } from './context/AgencyContext.jsx';
import { ToastContainer } from './components/ui/ToastContainer.jsx';
import { router } from './app/router.jsx';

export default function App() {
  return (
    <AgencyProvider>
      <RouterProvider router={router} />
      <ToastContainer />
    </AgencyProvider>
  );
}
