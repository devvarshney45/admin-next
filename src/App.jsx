import { RouterProvider, createBrowserRouter, Link } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext.jsx';
import { ToastProvider } from './components/Toast.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import { ComponentsList, PageDetail, PagesList } from './pages/Pages.jsx';
import SectionEditor from './pages/SectionEditor.jsx';
import { CollectionList, CollectionNew } from './pages/CollectionList.jsx';
import CollectionEditor from './pages/CollectionEditor.jsx';
import MediaLibrary from './pages/MediaLibrary.jsx';
import { OpsOverview, OpsTable } from './pages/Operations.jsx';
import { PageHeader } from './components/ui.jsx';

const NotFound = () => <PageHeader title="Page not found" subtitle={<Link to="/">Back to the dashboard</Link>} />;

// Data router so editors can block navigation while there are unsaved changes.
const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'pages', element: <PagesList /> },
      { path: 'pages/:pageId', element: <PageDetail /> },
      { path: 'pages/:pageId/:key', element: <SectionEditor /> },
      { path: 'components', element: <ComponentsList /> },
      { path: 'components/:key', element: <SectionEditor /> },
      { path: 'collections/:collection', element: <CollectionList /> },
      { path: 'collections/:collection/new', element: <CollectionNew /> },
      { path: 'collections/:collection/:id', element: <CollectionEditor /> },
      { path: 'media', element: <MediaLibrary /> },
      { path: 'ops/overview', element: <OpsOverview /> },
      { path: 'ops/requests', element: <OpsTable title="Report Requests" subtitle="Customer report requests and workflow status." endpoint="/api/admin/requests" /> },
      { path: 'ops/reports', element: <OpsTable title="Reports & Delivery" subtitle="Generated reports and delivery status." endpoint="/api/admin/reports" /> },
      { path: 'ops/enquiries', element: <OpsTable title="Enquiries" subtitle="Customer and developer enquiries." endpoint="/api/admin/enquiries" /> },
      { path: 'ops/payments', element: <OpsTable title="Payments" subtitle="Transactions and receipts." endpoint="/api/admin/payments" /> },
      { path: 'ops/audit-logs', element: <OpsTable title="Audit Logs" subtitle="Administrative action history." endpoint="/api/admin/audit-logs" /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </AuthProvider>
  );
}
