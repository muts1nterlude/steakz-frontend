import { useState } from 'react';
import { Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api, { getAxiosErrorMessage } from '../api/axios';
import Alert from '../components/Alert';
import type { OrderCheckoutState } from '../types';

type OrderType = 'DINE_IN' | 'DELIVERY';

function isCheckoutState(value: unknown): value is OrderCheckoutState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<OrderCheckoutState>;
  return Boolean(candidate.branch && candidate.items);
}

export default function CheckoutPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [orderType, setOrderType] = useState<OrderType>('DINE_IN');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [guestName, setGuestName] = useState('');
  const [step, setStep] = useState<'review' | 'payment' | 'submitted' | 'receipt'>('review');
  const [orderId, setOrderId] = useState('');
  const [paymentReceipt, setPaymentReceipt] = useState<{ items: any[]; order: { id: string; totalPrice: number; type: string; branch?: { name: string } } } | null>(null);
  const [loading, setLoading] = useState(false);
  const [payLoading, setPayLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isCheckoutState(location.state)) {
    return <Navigate to="/" replace />;
  }

  const { branch, items } = location.state;
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const serviceFee = 8;
  const total = subtotal + serviceFee;

  async function handlePlaceOrder() {
    setLoading(true);
    setError('');

    if (!user && !guestName.trim()) {
      setError('Please enter your name.');
      setLoading(false);
      return;
    }

    if (orderType === 'DELIVERY' && !deliveryAddress.trim()) {
      setError('Please enter a delivery address.');
      setLoading(false);
      return;
    }
    if (orderType === 'DINE_IN' && !Number(tableNumber)) {
      setError('Please enter your table number.');
      setLoading(false);
      return;
    }

    try {
      const response = await api.post<{ success: boolean; order: { id: string } }>('/api/orders', {
        branchId: branch.id,
        type: orderType,
        items: items.map((item: any) => ({ menuItemId: item.menuId, quantity: item.quantity })),
        deliveryAddress: orderType === 'DELIVERY' ? deliveryAddress.trim() : null,
        tableNumber: orderType === 'DINE_IN' ? (Number(tableNumber) || null) : null,
        customerName: user ? user.name : guestName.trim()
      });
      setOrderId(response.data.order.id);
      window.localStorage.removeItem('STEAKZ_PUBLIC_CART');
      setStep(orderType === 'DINE_IN' ? 'submitted' : 'payment');
    } catch (err: unknown) {
      setError(getAxiosErrorMessage(err, 'Unable to place order. Please try again.'));
    } finally {
      setLoading(false);
    }
  }

  async function handlePay() {
    setPayLoading(true);
    setError('');
    try {
      const response = await api.put<any>(`/api/orders/${orderId}/pay`);
      if (response.data?.order && response.data?.receipt) {
        setPaymentReceipt({ order: response.data.order, items: response.data.receipt });
        setStep('receipt');
      } else {
        throw new Error('Invalid payment response');
      }
    } catch (err: unknown) {
      setError(getAxiosErrorMessage(err, 'Payment failed. Please try again.'));
    } finally {
      setPayLoading(false);
    }
  }

  if (step === 'submitted') {
    return (
      <div className="max-w-lg mx-auto my-10 space-y-6">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-brand-gold font-bold">Order Submitted</p>
          <h1 className="text-3xl font-serif font-semibold text-text-main mt-1">Waiting For Host Approval</h1>
          <p className="text-sm text-text-muted mt-1">
            Your dine-in order has been sent to front of house. Once the host approves it, the kitchen will begin preparation.
          </p>
        </div>

        <div className="rounded-3xl border border-brand-warm/40 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-muted">Order</span>
            <span className="font-mono font-bold text-brand-gold">#{orderId.slice(0, 8).toUpperCase()}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-muted">Branch</span>
            <span className="font-semibold">{branch.name}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-muted">Total Due</span>
            <span className="font-semibold text-brand-gold">£{total.toFixed(2)}</span>
          </div>
        </div>

        <Link
          to="/"
          className="inline-flex w-full justify-center rounded-lg bg-brand-gold px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#b08e4f]"
        >
          Back To Storefront
        </Link>
      </div>
    );
  }

  if (step === 'payment') {
    return (
      <div className="max-w-lg mx-auto my-10 space-y-6">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-brand-gold font-bold">Step 2 of 2</p>
          <h1 className="text-3xl font-serif font-semibold text-text-main mt-1">Payment</h1>
          <p className="text-sm text-text-muted mt-1">Confirm payment to complete your order.</p>
        </div>

        {error && <Alert type="error">{error}</Alert>}

        <div className="rounded-3xl border border-brand-warm/40 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-muted">Order</span>
            <span className="font-mono font-bold text-brand-gold">#{orderId.slice(0, 8).toUpperCase()}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-muted">Type</span>
            <span className="font-semibold">{orderType === 'DINE_IN' ? 'Dine In' : 'Delivery'}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-muted">Branch</span>
            <span className="font-semibold">{branch.name}</span>
          </div>
          <div className="border-t border-brand-warm/30 pt-4 flex items-center justify-between">
            <span className="text-lg font-semibold">Total Due</span>
            <span className="text-2xl font-serif font-bold text-brand-gold">£{total.toFixed(2)}</span>
          </div>
        </div>

        <div className="rounded-3xl border border-brand-warm/40 bg-bg-nude-sidebar/60 p-5 space-y-3">
          <p className="text-[10px] uppercase tracking-widest text-text-muted font-bold">Payment Method</p>
          <label className="flex items-center gap-3 cursor-pointer">
            <div className="h-4 w-4 rounded-full border-2 border-brand-gold bg-brand-gold flex-shrink-0" />
            <span className="text-sm font-medium text-text-main">Cash on {orderType === 'DINE_IN' ? 'Table' : 'Delivery'}</span>
          </label>
        </div>

        <button
          type="button"
          onClick={() => void handlePay()}
          disabled={payLoading}
          className="w-full rounded-lg bg-brand-gold px-6 py-3.5 text-sm font-semibold uppercase tracking-wider text-white hover:bg-[#b08e4f] disabled:opacity-50 transition"
        >
          {payLoading ? 'Processing Payment...' : `Pay £${total.toFixed(2)}`}
        </button>
      </div>
    );
  }

  if (step === 'receipt' && paymentReceipt) {
    return (
      <div className="max-w-lg mx-auto my-10 space-y-6">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-brand-gold font-bold">Receipt</p>
          <h1 className="text-3xl font-serif font-semibold text-text-main mt-1">Payment Complete</h1>
          <p className="text-sm text-text-muted mt-1">Your transaction is complete. Keep this receipt for your records.</p>
        </div>

        <div className="rounded-3xl border border-brand-warm/40 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-muted">Order</span>
            <span className="font-mono font-bold text-brand-gold">#{paymentReceipt.order.id.slice(0, 8).toUpperCase()}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-muted">Type</span>
            <span className="font-semibold">{paymentReceipt.order.type === 'DINE_IN' ? 'Dine In' : 'Delivery'}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-muted">Branch</span>
            <span className="font-semibold">{paymentReceipt.order.branch?.name ?? branch.name}</span>
          </div>
          <div className="border-t border-brand-warm/30 pt-4 space-y-3">
            <div className="text-xs uppercase tracking-[0.25em] text-text-muted">Items</div>
            <div className="space-y-2">
              {paymentReceipt.items.map((item: any) => (
                <div key={item.id} className="flex items-center justify-between text-sm">
                  <span>{item.quantity}× {item.menuItem?.name ?? 'Item'}</span>
                  <span>£{(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="border-t border-brand-warm/30 pt-4 flex items-center justify-between text-lg font-semibold">
            <span>Total Paid</span>
            <span className="text-brand-gold">£{Number(paymentReceipt.order.totalPrice).toFixed(2)}</span>
          </div>
        </div>

        <Link
          to="/menu"
          className="inline-flex w-full justify-center rounded-lg bg-brand-gold px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#b08e4f]"
        >
          Back To Main Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto my-10 space-y-6">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-brand-gold font-bold">Step 1 of 2</p>
        <h1 className="text-3xl font-serif font-semibold text-text-main mt-1">Checkout</h1>
        <p className="text-sm text-text-muted mt-1">Choose how you'd like to receive your order, then confirm.</p>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {/* Order type selection */}
      <div className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
        <p className="text-[10px] uppercase tracking-widest text-text-muted font-bold mb-4">Order Type</p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setOrderType('DINE_IN')}
            className={`rounded-2xl border-2 p-4 text-left transition-all ${
              orderType === 'DINE_IN'
                ? 'border-brand-gold bg-brand-gold/5'
                : 'border-brand-warm/50 hover:border-brand-warm'
            }`}
          >
            <div className="text-2xl mb-2">🍽️</div>
            <p className="font-semibold text-sm text-text-main">Dine In</p>
            <p className="text-xs text-text-muted mt-0.5">Eat at the restaurant</p>
          </button>
          <button
            type="button"
            onClick={() => setOrderType('DELIVERY')}
            className={`rounded-2xl border-2 p-4 text-left transition-all ${
              orderType === 'DELIVERY'
                ? 'border-brand-gold bg-brand-gold/5'
                : 'border-brand-warm/50 hover:border-brand-warm'
            }`}
          >
            <div className="text-2xl mb-2">🛵</div>
            <p className="font-semibold text-sm text-text-main">Delivery</p>
            <p className="text-xs text-text-muted mt-0.5">Delivered to your door</p>
          </button>
        </div>

                {orderType === 'DINE_IN' && (
          <div className="mt-4">
            <label className="text-[10px] uppercase tracking-widest text-text-muted font-bold block mb-1.5">
              Table Number (Required)
            </label>
            <input
              type="number"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              placeholder="e.g. 5"
              className="w-full px-4 py-2.5 rounded-xl border border-brand-warm bg-bg-nude-canvas/40 text-sm text-text-main focus:outline-none focus:border-brand-gold"
            />
          </div>
        )}

        {orderType === 'DELIVERY' && (
          <div className="mt-4">
            <label className="text-[10px] uppercase tracking-widest text-text-muted font-bold block mb-1.5">
              Delivery Address
            </label>
            <input
              type="text"
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Street address, suburb, city"
              className="w-full px-4 py-2.5 rounded-xl border border-brand-warm bg-bg-nude-canvas/40 text-sm text-text-main focus:outline-none focus:border-brand-gold"
            />
          </div>
        )}
      </div>

      {/* Order details */}
      <div className="grid gap-4 sm:grid-cols-2 text-sm">
        <div className="rounded-3xl border border-brand-warm/40 bg-bg-nude-sidebar/60 p-4">
          <p className="text-[10px] uppercase tracking-[0.32em] text-text-muted font-semibold">Guest</p>
          {user ? (
            <p className="mt-2 text-sm font-medium text-text-main">{user.name}</p>
          ) : (
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Your Full Name"
              className="mt-2 w-full px-3 py-1.5 rounded-lg border border-brand-warm bg-white text-xs text-text-main focus:outline-none"
            />
          )}
        </div>
        <div className="rounded-3xl border border-brand-warm/40 bg-bg-nude-sidebar/60 p-4">
          <p className="text-[10px] uppercase tracking-[0.32em] text-text-muted font-semibold">Branch</p>
          <p className="mt-2 text-sm font-medium text-text-main">{branch.name}</p>
          <p className="text-xs text-text-muted mt-1">{branch.city}</p>
        </div>
        <div className="rounded-3xl border border-brand-warm/40 bg-bg-nude-sidebar/60 p-4">
          <p className="text-[10px] uppercase tracking-[0.32em] text-text-muted font-semibold">Items</p>
          <p className="mt-2 text-sm font-medium text-text-main">{items.length} item{items.length === 1 ? '' : 's'}</p>
        </div>
      </div>

      {/* Order summary */}
      <div className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-text-main">Order Summary</h2>
        <div className="mt-4 space-y-3 text-sm">
          {items.map((item: any) => (
            <div key={item.menuId} className="flex items-center justify-between gap-3">
              <span>{item.title} × {item.quantity}</span>
              <span>£{(item.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
          <div className="border-t border-brand-warm/30 pt-3 flex items-center justify-between">
            <span>Subtotal</span>
            <span>£{subtotal.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Service Fee</span>
            <span>£{serviceFee.toFixed(2)}</span>
          </div>
          <div className="border-t border-brand-warm/30 pt-3 text-lg font-semibold flex items-center justify-between">
            <span>Total</span>
            <span className="text-brand-gold">£{total.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={() => void handlePlaceOrder()}
          disabled={loading}
          className="w-full sm:w-auto rounded-lg bg-brand-gold px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#b08e4f] disabled:opacity-50"
        >
          {loading ? 'Placing Order...' : `Confirm & Proceed to Payment`}
        </button>
        <Link
          to="/"
          className="inline-flex w-full justify-center sm:w-auto rounded-lg border border-brand-warm px-6 py-3 text-xs font-bold uppercase tracking-wider text-brand-accent hover:bg-bg-nude-canvas"
        >
          Back To Storefront
        </Link>
      </div>
    </div>
  );
}
