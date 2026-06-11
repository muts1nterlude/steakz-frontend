import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { UserRole } from './types';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import BranchSelector from './components/BranchSelector';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CheckoutPage from './pages/CheckoutPage';
import InventoryPage from './pages/InventoryPage';
import StockDetailPage from './pages/StockDetailPage';
import DashboardPage from './pages/DashboardPage';
import BranchStaffPage from './pages/BranchStaffPage';
import ChefPage from './pages/ChefPage';
import WaiterPage from './pages/WaiterPage';
import HostPage from './pages/HostPage';
import CashierPage from './pages/CashierPage';
import DeliveryPage from './pages/DeliveryPage';
import BranchManagerPage from './pages/BranchManagerPage';
import HQManagerPage from './pages/HQManagerPage';
import AdminPage from './pages/AdminPage';
import ReservationsPage from './pages/ReservationsPage';
import { StaffProfilePage } from './pages/StaffProfilePage';
import MenuPage from './pages/MenuPage';
import InactivePage from './pages/InactivePage';
import NotFoundPage from './pages/NotFoundPage';

const authenticatedRoles: UserRole[] = [
  'ADMIN',
  'HQ_MANAGER',
  'BRANCH_MANAGER',
  'CHEF',
  'CHIEF',
  'WAITER',
  'CASHIER',
  'HOST',
  'DELIVERY_GUY',
  'CUSTOMER',
];

// Staff-only roles — CUSTOMER excluded from management pages
const staffRoles: UserRole[] = authenticatedRoles.filter((r) => r !== 'CUSTOMER');

// nav-link is defined in styles.css as a utility class for sidebar nav items

function getRoleWorkspaceLabel(role: UserRole): string {
  switch (role) {
    case 'ADMIN':         return 'Admin Panel';
    case 'HQ_MANAGER':   return 'HQ Overview';
    case 'BRANCH_MANAGER': return 'Branch Dashboard';
    case 'CHEF':
    case 'CHIEF':         return 'Kitchen Display';
    case 'WAITER':       return 'Tableside Service';
    case 'CASHIER':      return 'Cashier Desk';
    case 'HOST':         return 'Front of House';
    case 'DELIVERY_GUY': return 'My Deliveries';
    default:             return 'My Workspace';
  }
}

function getRolePath(role: UserRole) {
  switch (role) {
    case 'ADMIN':
      return '/admin';
    case 'HQ_MANAGER':
      return '/hq-manager';
    case 'BRANCH_MANAGER':
      return '/branch-manager';
    case 'CHEF':
    case 'CHIEF':
      return '/chef';
    case 'WAITER':
      return '/waiter';
    case 'CASHIER':
      return '/cashier';
    case 'HOST':
      return '/host';
    case 'DELIVERY_GUY':
      return '/delivery';
    case 'CUSTOMER':
      return '/';
    default:
      return '/dashboard';
  }
}

function AppLayout({ children }: { children: ReactNode }) {
  const { user, activeBranchId, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function navClass(path: string) {
    const active = path === '/'
      ? location.pathname === '/'
      : location.pathname.startsWith(path);
    return `nav-link${active ? ' active' : ''}`;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isManager = user?.role === 'ADMIN' || user?.role === 'HQ_MANAGER' || user?.role === 'BRANCH_MANAGER';
  const isGlobalUser = user?.role === 'ADMIN' || user?.role === 'HQ_MANAGER';
  // Global users follow the branch selector; branch staff are pinned to their own branch
  const staffBranchId = isGlobalUser ? (activeBranchId ?? user?.branchId) : user?.branchId;

  return (
    <div className="h-screen flex flex-col bg-bg-nude-canvas text-text-main antialiased overflow-hidden">
      {user && (user.role === 'ADMIN' || user.role === 'HQ_MANAGER') && (
        <div className="bg-white border-b border-brand-warm px-6 py-4 shrink-0">
          <BranchSelector />
        </div>
      )}

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden min-h-0">
        <aside className="w-full md:w-64 bg-bg-nude-sidebar border-b md:border-b-0 md:border-r border-brand-warm flex flex-col p-6 space-y-8 shrink-0 overflow-y-auto">
          <div>
            <h1 className="text-2xl font-serif font-bold tracking-tight text-brand-accent">
              <Link to="/" className="text-brand-gold hover:opacity-100">STEAKZ</Link>
            </h1>
            <p className="text-[10px] uppercase tracking-widest text-text-muted font-bold mt-0.5">
              Enterprise Hub
            </p>
          </div>

          <nav className="flex-1 flex flex-col space-y-1">
            {user ? (
              user.role === 'CUSTOMER' ? (
                <>
                  <Link to="/" className={navClass('/')}>Public Storefront</Link>
                  <Link to="/menu" className={navClass('/menu')}>Order Food</Link>
                  <Link to="/reservations" className={navClass('/reservations')}>Book a Table</Link>
                  <Link to="/profile" className={navClass('/profile')}>My Profile</Link>
                </>
              ) : (
                <>
                  <Link to="/" className={navClass('/')}>Public Storefront</Link>

                  {isManager && (
                    <Link to="/dashboard" className={navClass('/dashboard')}>System Dashboard</Link>
                  )}

                  {user.role === 'ADMIN' && (
                    <Link to="/inventory" className={navClass('/inventory')}>Inventory Ledger</Link>
                  )}

                  <Link to={getRolePath(user.role)} className={navClass(getRolePath(user.role))}>
                    {getRoleWorkspaceLabel(user.role)}
                  </Link>

                  {user.role === 'HOST' && (
                    <Link to="/delivery" className={navClass('/delivery')}>My Deliveries</Link>
                  )}

                  <Link to="/profile" className={navClass('/profile')}>My Profile</Link>

                  {isManager && staffBranchId && (
                    <Link to={`/branch-staff/${staffBranchId}`} className={navClass(`/branch-staff/${staffBranchId}`)}>
                      Manage Team Staff
                    </Link>
                  )}
                </>
              )
            ) : (
              <>
                <Link to="/" className={navClass('/')}>Public Storefront</Link>
                <Link to="/menu" className={navClass('/menu')}>Our Menu</Link>
                <Link to="/login" className={navClass('/login')}>Sign In</Link>
                <Link to="/register" className={navClass('/register')}>Create Account</Link>
              </>
            )}
          </nav>

          {user && (
            <div className="pt-4 border-t border-brand-warm flex flex-col space-y-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-brand-gold/10 border border-brand-gold/20 flex items-center justify-center text-brand-gold text-sm font-bold shrink-0">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="truncate text-xs">
                  <p className="font-bold text-text-main truncate">{user.name}</p>
                  <p className="text-[10px] font-mono uppercase tracking-tight text-text-muted truncate mt-0.5">
                    {user.role} <span className="text-brand-gold font-bold">[{user.branchId ? 'TENANT' : 'GLOBAL'}]</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => void handleLogout()}
                className="w-full text-center px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white bg-brand-red hover:bg-red-900 rounded-lg cursor-pointer transition shadow-sm"
              >
                Sign Out
              </button>
            </div>
          )}
        </aside>

        <main className="flex-1 p-6 sm:p-10 max-w-7xl w-full mx-auto overflow-y-auto">
          <ErrorBoundary>
            <div className="page-enter">{children}</div>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/login" element={!user ? <LoginPage /> : <Navigate to={getRolePath(user.role)} replace />} />
        <Route path="/register" element={!user ? <RegisterPage /> : <Navigate to={getRolePath(user.role)} replace />} />
        <Route path="/inactive" element={<InactivePage />} />
        <Route path="/inventory" element={<ProtectedRoute allowedRoles={['ADMIN', 'HQ_MANAGER', 'BRANCH_MANAGER', 'CHEF']}><InventoryPage /></ProtectedRoute>} />
        <Route path="/inventory/:id" element={<ProtectedRoute allowedRoles={['ADMIN', 'HQ_MANAGER', 'BRANCH_MANAGER', 'CHEF']}><StockDetailPage /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute allowedRoles={staffRoles}><DashboardPage /></ProtectedRoute>} />
        <Route path="/chef" element={<ProtectedRoute allowedRoles={['CHEF']}><ChefPage /></ProtectedRoute>} />
        <Route path="/waiter" element={<ProtectedRoute allowedRoles={['WAITER']}><WaiterPage /></ProtectedRoute>} />
        <Route path="/host" element={<ProtectedRoute allowedRoles={['HOST']}><HostPage /></ProtectedRoute>} />
        <Route path="/cashier" element={<ProtectedRoute allowedRoles={['CASHIER']}><CashierPage /></ProtectedRoute>} />
        <Route path="/delivery" element={<ProtectedRoute allowedRoles={['DELIVERY_GUY', 'HOST']}><DeliveryPage /></ProtectedRoute>} />
        <Route path="/branch-manager" element={<ProtectedRoute allowedRoles={['BRANCH_MANAGER']}><BranchManagerPage /></ProtectedRoute>} />
        <Route path="/hq-manager" element={<ProtectedRoute allowedRoles={['HQ_MANAGER']}><HQManagerPage /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminPage /></ProtectedRoute>} />
        <Route path="/reservations" element={<ProtectedRoute allowedRoles={['ADMIN', 'HQ_MANAGER', 'BRANCH_MANAGER', 'HOST', 'CUSTOMER']}><ReservationsPage /></ProtectedRoute>} />        
        <Route path="/profile" element={<ProtectedRoute allowedRoles={authenticatedRoles}><StaffProfilePage /></ProtectedRoute>} />
        <Route path="/branch-staff/:id" element={<ProtectedRoute allowedRoles={['ADMIN', 'HQ_MANAGER', 'BRANCH_MANAGER']} branchParam="id"><BranchStaffPage /></ProtectedRoute>} />        
        <Route path="/404" element={<NotFoundPage />} />
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes>
    </AppLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}
