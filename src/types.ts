export type UserRole =
  | 'ADMIN'
  | 'HQ_MANAGER'
  | 'BRANCH_MANAGER'
  | 'CHEF'
  | 'CHIEF'
  | 'WAITER'
  | 'CASHIER'
  | 'HOST'
  | 'DELIVERY_GUY'
  | 'CUSTOMER';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  branchId: string | null;
  is_active: boolean;
}

export interface InventoryAsset {
  id: string;
  itemName: string;
  unit: string;
  quantity: number;
  lowStockAlertAt: number;
  branchId: string;
  branch: {
    id?: string;
    name: string;
    location: string;
  };
  _count: {
    orders: number;
  };
}

export type StaffStatus = 'ACTIVE' | 'ON_LEAVE' | 'SUSPENDED' | 'INACTIVE';

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: StaffStatus;
}

export interface ProcurementOrderPayload {
  inventoryItemId: string;
  quantityRequested: number;
}

export interface RestaurantBranch {
  id: string;
  name: string;
  city: string;
  address: string;
  location: string;
}

export interface StorefrontMenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  branchId: string | null;
  isAvailable: boolean;
  category?: string;
  imageUrl?: string;
}

export interface OrderItem {
  id: string;
  menuId: string;
  title: string;
  quantity: number;
  price: number;
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'SERVED' | 'PAID' | 'CANCELLED';
export type OrderType = 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY';

export interface Order {
  id: string;
  type: OrderType;
  status: OrderStatus;
  totalPrice: number;
  items: OrderItem[];
  branchId: string;
  createdAt: string;
  customerId?: string;
}

export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'CANCELLED' | 'ARRIVED';

export interface Reservation {
  id: string;
  tableNumber: string;
  reservationTime: string;
  timeSlot: string;
  guestsCount: number;
  status: ReservationStatus;
  branchId: string;
  guestName: string;
}

export interface AnalyticsSummary {
  revenueByBranch: Record<string, number>;
  topSellingItems: { title: string; count: number }[];
  lowStockAlerts: number;
}

export interface CartItem {
  menuId: string;
  title: string;
  quantity: number;
  price: number;
}

export interface OrderCheckoutState {
  branch: RestaurantBranch;
  items: CartItem[];
}
