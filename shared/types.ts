export type UserRole = 'Customer' | 'Dealer' | 'Admin';

export type DealerApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface SavedAddress {
  id: string;
  label: string;
  fullAddress: string;
  city: string;
  pincode: string;
  latitude: number;
  longitude: number;
}

export interface AppUser {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  approvalStatus?: DealerApprovalStatus;
  businessName?: string;
  gstNumber?: string;
  referralCode: string;
  referredBy?: string;
  referralCredits: number;
  fcmToken?: string;
  addresses?: SavedAddress[];
  createdAt: string;
}

export type ProductCategory =
  | 'Purifiers'
  | 'Dispensers'
  | 'Pumps'
  | 'Filters'
  | 'Spares';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  description: string;
  specs: string[];
  price: number;
  wholesalePrice: number;
  minBulkQty: number;
  stock: number;
  rating: number;
  imageUrl: string;
  isFeatured?: boolean;
}

export interface OrderItem {
  productId: string;
  name: string;
  sku: string;
  imageUrl: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  userRole: UserRole;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  paymentId: string;
  paymentMethod: 'Razorpay';
  paymentStatus: 'Paid' | 'Pending' | 'Failed';
  status: OrderStatus;
  deliveryAddress: SavedAddress;
  referralCodeUsed?: string;
  createdAt: string;
  updatedAt: string;
}

export type ServiceType =
  | 'New Installation'
  | 'RO Membrane Replacement'
  | 'Filter & Sediment Service'
  | 'Annual Maintenance (AMC)'
  | 'Emergency Repair';

export type ServiceStatus =
  | 'Requested'
  | 'Scheduled'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export interface ServiceBooking {
  id: string;
  bookingNumber: string;
  userId: string;
  userName: string;
  userPhone: string;
  userEmail: string;
  productName: string;
  serviceType: ServiceType;
  preferredDate: string;
  timeSlot: string;
  notes: string;
  address: SavedAddress;
  status: ServiceStatus;
  assignedTechnician?: string;
  createdAt: string;
  updatedAt: string;
}
