'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CheckCircle2,
  Droplets,
  Package,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react';
import { db, isFirebaseConfigured } from '@/lib/firebase';
import { CATALOG_PRODUCTS } from '@/lib/catalog';
import { sendEmailAlert, sendSmsAlert } from '@/lib/notifications';
import type {
  AppUser,
  DealerApprovalStatus,
  Order,
  OrderStatus,
  Product,
  ServiceBooking,
  ServiceStatus,
} from '@/lib/types';

type Tab = 'orders' | 'dealers' | 'services' | 'catalog';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const SERVICE_STATUSES: ServiceStatus[] = [
  'Requested',
  'Scheduled',
  'In Progress',
  'Completed',
  'Cancelled',
];

function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<Tab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [dealers, setDealers] = useState<AppUser[]>([]);
  const [services, setServices] = useState<ServiceBooking[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [techDrafts, setTechDrafts] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [orderFilter, setOrderFilter] = useState<'ALL' | 'Customer' | 'Dealer'>('ALL');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (!db) return;

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders'), orderBy('createdAt', 'desc')),
      (snap) => {
        const list: Order[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<Order, 'id'>),
          id: d.id,
        }));
        setOrders(list);
      }
    );

    const unsubDealers = onSnapshot(
      query(collection(db, 'users'), where('role', '==', 'Dealer')),
      (snap) => {
        const list: AppUser[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<AppUser, 'uid'>),
          uid: d.id,
        }));
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setDealers(list);
      }
    );

    const unsubServices = onSnapshot(
      query(collection(db, 'serviceBookings'), orderBy('createdAt', 'desc')),
      (snap) => {
        const list: ServiceBooking[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<ServiceBooking, 'id'>),
          id: d.id,
        }));
        setServices(list);
      }
    );

    const unsubProducts = onSnapshot(collection(db, 'products'), (snap) => {
      const list: Product[] = snap.docs.map((d) => ({
        ...(d.data() as Omit<Product, 'id'>),
        id: d.id,
      }));
      setProducts(list);
    });

    return () => {
      unsubOrders();
      unsubDealers();
      unsubServices();
      unsubProducts();
    };
  }, []);

  const stats = useMemo(() => {
    const revenue = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const pendingDealers = dealers.filter((d) => d.approvalStatus === 'pending').length;
    const openServices = services.filter(
      (s) => s.status !== 'Completed' && s.status !== 'Cancelled'
    ).length;
    return {
      totalOrders: orders.length,
      revenue,
      pendingDealers,
      openServices,
    };
  }, [orders, dealers, services]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'ALL') return orders;
    return orders.filter((o) => o.userRole === orderFilter);
  }, [orders, orderFilter]);

  async function handleOrderStatusChange(order: Order, nextStatus: OrderStatus) {
    if (!db) return;
    await updateDoc(doc(db, 'orders', order.id), {
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    });
    showToast(`Order ${order.orderNumber} updated to ${nextStatus}`);

    const msg = `Hi ${order.userName}, your Califnco AquaPure order ${order.orderNumber} is now ${nextStatus}.`;
    await Promise.allSettled([
      sendEmailAlert({
        toEmail: order.userEmail,
        toName: order.userName,
        subject: `Order ${order.orderNumber} — ${nextStatus}`,
        message: msg,
      }),
      sendSmsAlert({ phone: order.userPhone, message: msg }),
    ]);
  }

  async function handleDealerApproval(dealer: AppUser, status: DealerApprovalStatus) {
    if (!db) return;
    await updateDoc(doc(db, 'users', dealer.uid), {
      approvalStatus: status,
    });
    showToast(`Dealer ${dealer.name} marked as ${status}`);

    const msg =
      status === 'approved'
        ? `Congratulations ${dealer.name}! Your Califnco Dealer account is APPROVED. Log in to access wholesale pricing.`
        : `Hi ${dealer.name}, your Califnco Dealer application status was updated to: ${status}.`;

    await Promise.allSettled([
      sendEmailAlert({
        toEmail: dealer.email,
        toName: dealer.name,
        subject: `Califnco Dealer Account ${status.toUpperCase()}`,
        message: msg,
      }),
      sendSmsAlert({ phone: dealer.phone, message: msg }),
    ]);
  }

  async function handleServiceUpdate(
    booking: ServiceBooking,
    nextStatus: ServiceStatus,
    technician?: string
  ) {
    if (!db) return;
    await updateDoc(doc(db, 'serviceBookings', booking.id), {
      status: nextStatus,
      assignedTechnician: technician ?? booking.assignedTechnician ?? '',
      updatedAt: new Date().toISOString(),
    });
    showToast(`Service ${booking.bookingNumber} updated to ${nextStatus}`);
  }

  async function handleSeedCatalog() {
    if (!db) return;
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      for (const product of CATALOG_PRODUCTS) {
        batch.set(doc(db, 'products', product.id), product);
      }
      await batch.commit();
      showToast(`Seeded ${CATALOG_PRODUCTS.length} products into Firestore!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to seed catalog');
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
              <Droplets className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                Califnco AquaPure Admin
              </h1>
              <p className="text-xs text-slate-500">
                Real-Time Orders, Dealer Approvals &amp; Service Desk
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
                isFirebaseConfigured
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isFirebaseConfigured ? 'animate-pulse bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {isFirebaseConfigured ? 'Firestore Live Sync' : 'Firebase Env Missing'}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {!isFirebaseConfigured && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div className="text-sm">
              <p className="font-semibold">Firebase environment variables are not configured.</p>
              <p className="mt-1 text-amber-800">
                Copy <code className="rounded bg-amber-100 px-1 py-0.5">.env.example</code> to{' '}
                <code className="rounded bg-amber-100 px-1 py-0.5">.env.local</code> (or set them
                in Vercel Project Settings) with your Firebase Spark project keys to enable live
                Firestore sync.
              </p>
            </div>
          </div>
        )}

        {toast && (
          <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg">
            {toast}
          </div>
        )}

        {/* Stats Cards */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Orders"
            value={String(stats.totalOrders)}
            sub="Live Firestore stream"
            icon={<ShoppingBag className="h-5 w-5 text-sky-600" />}
          />
          <StatCard
            title="Gross Revenue"
            value={formatINR(stats.revenue)}
            sub="Customer + Dealer bulk"
            icon={<Package className="h-5 w-5 text-emerald-600" />}
          />
          <StatCard
            title="Pending Dealers"
            value={String(stats.pendingDealers)}
            sub={`${dealers.length} total registered`}
            icon={<Users className="h-5 w-5 text-amber-600" />}
          />
          <StatCard
            title="Open Service Tickets"
            value={String(stats.openServices)}
            sub={`${services.length} total bookings`}
            icon={<Wrench className="h-5 w-5 text-indigo-600" />}
          />
        </div>

        {/* Navigation Tabs */}
        <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {(
            [
              { id: 'orders', label: `Orders (${orders.length})` },
              { id: 'dealers', label: `Dealers (${dealers.length})` },
              { id: 'services', label: `Service Desk (${services.length})` },
              { id: 'catalog', label: `Catalog (${products.length})` },
            ] as { id: Tab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === t.id
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Live Orders</h2>
                <p className="text-xs text-slate-500">
                  Orders placed from the Mobile App appear here automatically without refresh.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {(['ALL', 'Customer', 'Dealer'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setOrderFilter(f)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                      orderFilter === f
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <EmptyState text="No orders yet. Place an order from the Mobile App to see real-time sync!" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Order ID</th>
                      <th className="px-5 py-3">Customer / Role</th>
                      <th className="px-5 py-3">Items</th>
                      <th className="px-5 py-3">Amount</th>
                      <th className="px-5 py-3">Payment</th>
                      <th className="px-5 py-3">Address</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4 align-top">
                          <div className="font-semibold text-slate-900">{order.orderNumber}</div>
                          <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                            doc: {order.id}
                          </div>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <div className="font-medium text-slate-900">{order.userName}</div>
                          <div className="text-xs text-slate-500">{order.userPhone}</div>
                          <span
                            className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              order.userRole === 'Dealer'
                                ? 'bg-purple-100 text-purple-700'
                                : 'bg-sky-100 text-sky-700'
                            }`}
                          >
                            {order.userRole}
                          </span>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <ul className="space-y-1 text-xs text-slate-700">
                            {order.items?.map((it, idx) => (
                              <li key={idx}>
                                {it.quantity}× {it.name}
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className="px-5 py-4 align-top font-semibold text-slate-900">
                          {formatINR(order.totalAmount)}
                        </td>
                        <td className="px-5 py-4 align-top">
                          <span className="inline-block rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                            {order.paymentStatus}
                          </span>
                          <div className="mt-1 font-mono text-[11px] text-slate-400">
                            {order.paymentId}
                          </div>
                        </td>
                        <td className="max-w-xs px-5 py-4 align-top text-xs text-slate-600">
                          {order.deliveryAddress?.fullAddress}
                        </td>
                        <td className="px-5 py-4 align-top">
                          <select
                            value={order.status}
                            onChange={(e) =>
                              handleOrderStatusChange(order, e.target.value as OrderStatus)
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-sky-500 focus:outline-none"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* DEALERS TAB */}
        {activeTab === 'dealers' && (
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">Dealer Approvals</h2>
              <p className="text-xs text-slate-500">
                Approve dealers to unlock wholesale pricing and bulk ordering in the Mobile App.
              </p>
            </div>
            {dealers.length === 0 ? (
              <EmptyState text="No dealer registrations yet. Register a Dealer in the Mobile App." />
            ) : (
              <div className="divide-y divide-slate-100">
                {dealers.map((dealer) => (
                  <div
                    key={dealer.uid}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{dealer.name}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            dealer.approvalStatus === 'approved'
                              ? 'bg-emerald-100 text-emerald-700'
                              : dealer.approvalStatus === 'rejected'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {dealer.approvalStatus || 'pending'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {dealer.businessName || 'Water Tech Partner'} • GST:{' '}
                        {dealer.gstNumber || 'N/A'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {dealer.email} • {dealer.phone}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleDealerApproval(dealer, 'approved')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve
                      </button>
                      <button
                        onClick={() => handleDealerApproval(dealer, 'rejected')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="h-4 w-4" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* SERVICE DESK TAB */}
        {activeTab === 'services' && (
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">Service Desk</h2>
              <p className="text-xs text-slate-500">
                Manage RO installations, filter replacements, and AMC requests.
              </p>
            </div>
            {services.length === 0 ? (
              <EmptyState text="No service bookings yet." />
            ) : (
              <div className="divide-y divide-slate-100">
                {services.map((srv) => {
                  const draftTech =
                    techDrafts[srv.id] ?? srv.assignedTechnician ?? '';
                  return (
                    <div
                      key={srv.id}
                      className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {srv.bookingNumber}
                          </span>
                          <span className="rounded bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700">
                            {srv.serviceType}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700">
                          {srv.userName} ({srv.userPhone}) • Product: {srv.productName}
                        </p>
                        <p className="text-xs text-slate-500">
                          Slot: {srv.preferredDate} ({srv.timeSlot}) •{' '}
                          {srv.address?.fullAddress}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          placeholder="Assign technician..."
                          value={draftTech}
                          onChange={(e) =>
                            setTechDrafts((prev) => ({
                              ...prev,
                              [srv.id]: e.target.value,
                            }))
                          }
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-sky-500 focus:outline-none"
                        />
                        <select
                          value={srv.status}
                          onChange={(e) =>
                            handleServiceUpdate(
                              srv,
                              e.target.value as ServiceStatus,
                              draftTech
                            )
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                        >
                          {SERVICE_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() =>
                            handleServiceUpdate(srv, srv.status, draftTech)
                          }
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* CATALOG TAB */}
        {activeTab === 'catalog' && (
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Product Catalog ({products.length} in Firestore)
                </h2>
                <p className="text-xs text-slate-500">
                  55 water purifiers, dispensers, pumps, filters &amp; spares with retail and
                  dealer wholesale pricing.
                </p>
              </div>
              <button
                onClick={handleSeedCatalog}
                disabled={seeding || !isFirebaseConfigured}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${seeding ? 'animate-spin' : ''}`} />
                {seeding ? 'Seeding 55 Products...' : 'Seed 55 Products to Firestore'}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
              {(products.length > 0 ? products : CATALOG_PRODUCTS).map((p) => (
                <div
                  key={p.id}
                  className="flex gap-3 rounded-xl border border-slate-200 p-3"
                >
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    className="h-16 w-16 shrink-0 rounded-lg object-cover bg-slate-100"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-semibold uppercase text-sky-600">
                      {p.category}
                    </span>
                    <h3 className="truncate text-sm font-semibold text-slate-900">
                      {p.name}
                    </h3>
                    <div className="mt-1 flex items-center gap-2 text-xs">
                      <span className="font-bold text-slate-900">
                        {formatINR(p.price)}
                      </span>
                      <span className="text-purple-700 font-medium">
                        Dealer: {formatINR(p.wholesalePrice)} (MOQ {p.minBulkQty})
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function StatCard({
  title,
  value,
  sub,
  icon,
}: {
  title: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{title}</span>
        <div className="rounded-lg bg-slate-50 p-2">{icon}</div>
      </div>
      <div className="mt-2 text-2xl font-bold text-slate-900">{value}</div>
      <div className="mt-0.5 text-xs text-slate-500">{sub}</div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="px-6 py-12 text-center text-sm text-slate-500">{text}</div>
  );
}
