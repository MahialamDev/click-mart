'use client';

import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Image from 'next/image';
import { 
  MapPin, 
  Plus, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  CreditCard, 
  Truck, 
  Phone, 
  User, 
  ShieldCheck, 
  ArrowRight,
  X,
  ShoppingBag
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import axiosInstance from '@/Hooks/axiosInstance';
import { notifyCartUpdated } from '@/lib/cart-events';
import {
  clearGuestCart,
  fetchGuestCartProducts,
  readGuestCart,
} from '@/lib/guest-cart';
import type { RootState } from '@/redux/store';

interface Address {
  id: string;
  title: string;
  name: string;
  phone: string;
  city: string;
  fullAddress: string;
}

interface CartItem {
  id: string;
  source: 'account' | 'device';
  cartItemId: string | null;
  productId: string;
  name: string;
  price: number;
  originalPrice: number | null;
  quantity: number;
  image: string | null;
  color?: string;
  storeId: string | null;
  sku: string;
  stock: number;
  available: boolean;
}

interface ApiCartItem {
  id: string;
  quantity: number;
  color: string | null,
  product: {
    id: string;
    title: string;
    price: number;
    originalPrice: number | null;
    storeId: string | null;
    sku: string;
    stock: number;
    images?: {
      url: string;
    }[];
  };
}

function getOrderErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || 'Order could not be placed. Please try again.';
  }
  return error instanceof Error
    ? error.message
    : 'Order could not be placed. Please try again.';
}

export default function CheckoutPage() {
  const reduxUser = useSelector((state: RootState) => state.auth.user);
  const authLoading = useSelector((state: RootState) => state.auth.loading);
  const userId = reduxUser?.id;
  const [guestEmail, setGuestEmail] = useState('');

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [addressesError, setAddressesError] = useState(false);
  const [addressSaving, setAddressSaving] = useState(false);
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);

  const [orderItems, setOrderItems] = useState<CartItem[]>([]);
  const [cartLoading, setCartLoading] = useState(true);
  const [cartError, setCartError] = useState(false);
  const [cartReloadCount, setCartReloadCount] = useState(0);

  const router = useRouter();
  
  const [addressForm, setAddressForm] = useState({
    title: 'Home',
    name: '',
    phone: '',
    city: 'Dhaka',
    fullAddress: '',
  });

  useEffect(() => {
    let active = true;

    const getCart = async () => {
      try {
        setCartLoading(true);
        setCartError(false);
        const deviceLines = readGuestCart();
        const [deviceProducts, accountResponse] = await Promise.all([
          fetchGuestCartProducts(deviceLines),
          userId
            ? axiosInstance.get('/cart')
            : Promise.resolve({ data: { success: true, data: { items: [] } } }),
        ]);
        if (!accountResponse.data?.success) {
          throw new Error(accountResponse.data?.message || 'Unable to load account cart.');
        }

        const accountItems: ApiCartItem[] = accountResponse.data.data?.items || [];
        const formattedAccountItems: CartItem[] = accountItems.map((item) => ({
          id: `account:${item.id}`,
          source: 'account',
          cartItemId: item.id,
          productId: item.product.id,
          name: item.product.title,
          price: item.product.price,
          originalPrice: item.product.originalPrice,
          quantity: item.quantity,
          image: item.product.images?.[0]?.url || null,
          color: item.color || undefined,
          storeId: item.product.storeId,
          sku: item.product.sku,
          stock: item.product.stock,
          available: item.product.stock > 0,
        }));
        const deviceProductMap = new Map(
          deviceProducts.map((product) => [product.id, product]),
        );
        const formattedDeviceItems: CartItem[] = deviceLines.map((item) => {
          const product = deviceProductMap.get(item.productId);
          return {
            id: `device:${item.productId}`,
            source: 'device',
            cartItemId: null,
            productId: item.productId,
            name: product?.title || 'Product no longer available',
            price: product?.price ?? 0,
            originalPrice: product?.originalPrice ?? null,
            quantity: item.quantity,
            image: product?.images[0]?.url || null,
            color: item.color || undefined,
            storeId: product?.storeId ?? null,
            sku: product?.sku || '',
            stock: product?.stock ?? 0,
            available: Boolean(product && product.stock > 0),
          };
        });

        if (active) setOrderItems([...formattedAccountItems, ...formattedDeviceItems]);
      } catch (error) {
        console.error('Failed to load checkout carts:', error);
        if (active) {
          setCartError(true);
          setOrderItems([]);
        }
      } finally {
        if (active) setCartLoading(false);
      }
    };

    if (authLoading) return () => {
      active = false;
    };
    void getCart();
    return () => {
      active = false;
    };
  }, [authLoading, cartReloadCount, userId]);

  useEffect(() => {
    const reload = () => setCartReloadCount((count) => count + 1);
    window.addEventListener('clickmart:cart-updated', reload);
    window.addEventListener('storage', reload);
    return () => {
      window.removeEventListener('clickmart:cart-updated', reload);
      window.removeEventListener('storage', reload);
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (authLoading || !userId) return () => {
      active = false;
    };

    const loadAddresses = async () => {
      try {
        setAddressesLoading(true);
        setAddressesError(false);
        const response = await axiosInstance.get<{
          success: boolean;
          data?: Address[];
        }>('/addresses');
        if (!response.data.success || !Array.isArray(response.data.data)) {
          throw new Error('Address response was invalid.');
        }
        if (active) {
          setAddresses(response.data.data);
          setSelectedAddressId((current) =>
            current && response.data.data?.some((address) => address.id === current)
              ? current
              : response.data.data?.[0]?.id || '',
          );
        }
      } catch {
        console.error('Failed to load saved addresses.');
        if (active) setAddressesError(true);
      } finally {
        if (active) setAddressesLoading(false);
      }
    };
    void loadAddresses();
    return () => {
      active = false;
    };
  }, [authLoading, userId]);

  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'online'>('cod');
  const subtotal = orderItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const storeCount = new Set(orderItems.map((item) => item.storeId || 'platform')).size;
  const selectedAddress = addresses.find((address) => address.id === selectedAddressId);
  const shippingCity = selectedAddress?.city || addressForm.city;
  const deliveryZone =
    shippingCity.toLowerCase().includes('dhaka') ? 'inside' : 'outside';
  const deliveryCharge =
    (storeCount || 1) * (deliveryZone === 'inside' ? 70 : 130);
  const grandTotal = subtotal + deliveryCharge;
  const guestDetailsValid =
    Boolean(addressForm.name.trim()) &&
    /^\+?[0-9\s().-]{6,40}$/.test(addressForm.phone.trim()) &&
    Boolean(addressForm.city.trim()) &&
    Boolean(addressForm.fullAddress.trim());

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addressForm.name || !addressForm.phone || !addressForm.fullAddress) {
      toast.error('Please fill out all required address fields.');
      return;
    }

    setAddressSaving(true);
    try {
      const response = editingAddressId
        ? await axiosInstance.patch<{
            success: boolean;
            message?: string;
            data?: Address;
          }>(`/addresses/${editingAddressId}`, addressForm)
        : await axiosInstance.post<{
            success: boolean;
            message?: string;
            data?: Address;
          }>('/addresses', addressForm);
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.message || 'Address could not be saved.');
      }
      const savedAddress = response.data.data;
      setAddresses((current) =>
        editingAddressId
          ? current.map((address) =>
              address.id === savedAddress.id ? savedAddress : address,
            )
          : [...current, savedAddress],
      );
      setSelectedAddressId(savedAddress.id);
      toast.success('Address saved.');
      closeModal();
    } catch {
      console.error('Failed to save delivery address.');
      toast.error('Address could not be saved. Please check the details.');
    } finally {
      setAddressSaving(false);
    }
  };

  const openAddModal = () => {
    setEditingAddressId(null);
    setAddressForm({
      title: 'Home',
      name: reduxUser?.name || '',
      phone: reduxUser?.phone || '',
      city: 'Dhaka',
      fullAddress: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (addr: Address, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingAddressId(addr.id);
    setAddressForm({
      title: addr.title,
      name: addr.name,
      phone: addr.phone,
      city: addr.city,
      fullAddress: addr.fullAddress,
    });
    setIsModalOpen(true);
  };

  const handleDeleteAddress = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (addresses.length <= 1) {
      toast.error('Add another address before deleting this one.');
      return;
    }
    if (!window.confirm('Delete this saved address?')) return;
    try {
      const response = await axiosInstance.delete(`/addresses/${id}`);
      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Address could not be deleted.');
      }
      const filtered = addresses.filter((address) => address.id !== id);
      setAddresses(filtered);
      if (selectedAddressId === id) setSelectedAddressId(filtered[0]?.id || '');
      toast.success('Address deleted.');
    } catch {
      console.error('Failed to delete saved address.');
      toast.error('Address could not be deleted. It may be linked to an order.');
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingAddressId(null);
  };

  const handlePlaceOrder = async () => {
    if (authLoading) {
      toast.error('Please wait while account status is checked.');
      return;
    }
    if (cartLoading || cartError) {
      toast.error('Please wait for your cart to load.');
      return;
    }

    if (orderItems.length === 0) {
      toast.error('Your cart is empty.');
      return;
    }
    if (orderItems.some((item) => !item.available)) {
      toast.error('Remove unavailable products from your cart before ordering.');
      return;
    }

    const activeAddress = reduxUser ? selectedAddress : null;
    if (reduxUser && !activeAddress) {
      toast.error('Please select a valid saved address.');
      return;
    }
    if (!reduxUser && !guestDetailsValid) {
      toast.error('Enter your name, a valid phone number, city, and delivery address.');
      return;
    }
    setOrderSubmitting(true);
    try {
      const guestItems = readGuestCart();
      const response = await axiosInstance.post<{
        success: boolean;
        message?: string;
        data?: Array<{ id: string }>;
      }>('/orders', {
        guestCheckout: !reduxUser,
        paymentMethod: paymentMethod === 'cod' ? 'COD' : 'ONLINE',
        guestItems,
        ...(activeAddress
          ? { addressId: activeAddress.id }
          : {
              guestDelivery: {
                name: addressForm.name.trim(),
                email: guestEmail.trim(),
                phone: addressForm.phone.trim(),
                city: addressForm.city.trim(),
                fullAddress: addressForm.fullAddress.trim(),
              },
            }),
      });
      if (
        !response.data.success ||
        !Array.isArray(response.data.data) ||
        response.data.data.length === 0
      ) {
        throw new Error(response.data.message || 'Order could not be placed.');
      }
      clearGuestCart();
      notifyCartUpdated();
      toast.success('Your order has been placed.');
      router.push(
        `/checkout/order-confirm/${encodeURIComponent(
          response.data.data.map((order) => order.id).join(','),
        )}`,
      );
    } catch (error) {
      console.error('Failed to place order.');
      toast.error(getOrderErrorMessage(error));
    } finally {
      setOrderSubmitting(false);
    }
  };

  return (
    <div className="bg-base-200 min-h-screen py-8 text-base-content font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        {/* Header */}
        <div className="border-b border-base-300 pb-4">
          <h1 className="text-2xl sm:text-3xl font-black">Checkout</h1>
          <p className="text-xs text-base-content/70 mt-1">Review your ordered items, address, and payment options.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Main Content Area */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* 1. Customer Info */}
            <div className="bg-base-100 border border-base-300 p-5 rounded-2xl space-y-4 shadow-sm">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <User className="w-4 h-4 text-base-content/70" />
                {reduxUser ? 'Account Details' : 'Guest Contact Details'}
              </h3>
              {authLoading ? (
                <p role="status" className="text-sm text-base-content/60">Checking account status...</p>
              ) : reduxUser ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-base-200 border border-base-300 rounded-xl space-y-1">
                    <span className="text-base-content/60 block text-[10px]">Name</span>
                    <p className="font-bold">{reduxUser.name || 'Signed-in customer'}</p>
                  </div>
                  <div className="p-3 bg-base-200 border border-base-300 rounded-xl space-y-1">
                    <span className="text-base-content/60 block text-[10px]">Email</span>
                    <p className="font-bold">{reduxUser.email}</p>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-xs text-base-content/70">
                    No account needed. Enter contact details to place your order.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="form-control">
                      <span className="label-text text-xs mb-1">Full name *</span>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        autoComplete="name"
                        value={addressForm.name}
                        onChange={(event) =>
                          setAddressForm({ ...addressForm, name: event.target.value })
                        }
                        className="input input-bordered input-sm bg-base-200"
                      />
                    </label>
                    <label className="form-control">
                      <span className="label-text text-xs mb-1">Phone *</span>
                      <input
                        type="tel"
                        required
                        maxLength={40}
                        autoComplete="tel"
                        value={addressForm.phone}
                        onChange={(event) =>
                          setAddressForm({ ...addressForm, phone: event.target.value })
                        }
                        className="input input-bordered input-sm bg-base-200"
                      />
                    </label>
                    <label className="form-control">
                      <span className="label-text text-xs mb-1">Email (optional)</span>
                      <input
                        type="email"
                        maxLength={254}
                        autoComplete="email"
                        value={guestEmail}
                        onChange={(event) => setGuestEmail(event.target.value)}
                        className="input input-bordered input-sm bg-base-200"
                      />
                    </label>
                  </div>
                </>
              )}
            </div>

            {/* 2. Shipping Address Selection */}
            <div className="bg-base-100 border border-base-300 p-5 rounded-2xl space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-base-content/70" /> Shipping Address
                </h3>
                {reduxUser && (
                  <button
                    type="button"
                    onClick={openAddModal}
                    className="text-xs font-bold text-base-content hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add New
                  </button>
                )}
              </div>

              {authLoading || (reduxUser && addressesLoading) ? (
                <p role="status" className="text-sm text-base-content/60">
                  {authLoading ? 'Checking account status...' : 'Loading saved addresses...'}
                </p>
              ) : reduxUser && addressesError ? (
                <p role="alert" className="text-sm text-error">
                  Saved addresses could not be loaded. Refresh and try again.
                </p>
              ) : !reduxUser ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="form-control">
                    <span className="label-text text-xs mb-1">City *</span>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      autoComplete="address-level2"
                      value={addressForm.city}
                      onChange={(event) =>
                        setAddressForm({ ...addressForm, city: event.target.value })
                      }
                      className="input input-bordered input-sm bg-base-200"
                    />
                  </label>
                  <label className="form-control sm:col-span-1">
                    <span className="label-text text-xs mb-1">Full delivery address *</span>
                    <textarea
                      required
                      maxLength={300}
                      autoComplete="street-address"
                      value={addressForm.fullAddress}
                      onChange={(event) =>
                        setAddressForm({ ...addressForm, fullAddress: event.target.value })
                      }
                      className="textarea textarea-bordered textarea-sm bg-base-200"
                    />
                  </label>
                </div>
              ) : addresses.length === 0 ? (
                <p className="text-sm text-base-content/60">
                  Add a delivery address to continue.
                </p>
              ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((addr) => {
                  const isSelected = selectedAddressId === addr.id;
                  return (
                    <div
                      key={addr.id}
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`relative p-4 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-primary/10 border-primary text-base-content'
                          : 'bg-base-200 border-base-300 text-base-content/80 hover:border-base-content/30'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="px-2 py-0.5 text-[10px] font-black uppercase bg-secondary text-secondary-content rounded-md">
                          {addr.title}
                        </span>
                        <div className="flex items-center gap-2">
                          <button onClick={(e) => openEditModal(addr, e)} className="hover:text-base-content p-1">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={(e) => handleDeleteAddress(addr.id, e)} className="hover:text-error p-1">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs font-bold mb-1">{addr.name}</p>
                      <p className="text-[11px] text-base-content/70 flex items-center gap-1 mb-1">
                        <Phone className="w-3 h-3 text-base-content/70 shrink-0" /> {addr.phone}
                      </p>
                      <p className="text-[11px] text-base-content/70 line-clamp-2 leading-relaxed">
                        {addr.fullAddress}, {addr.city}
                      </p>

                      {isSelected && (
                        <CheckCircle2 className="absolute bottom-3 right-3 w-4 h-4 text-base-content" />
                      )}
                    </div>
                  );
                })}
              </div>
              )}
            </div>

            {/* 3. Payment Method */}
            <div className="bg-base-100 border border-base-300 p-5 rounded-2xl space-y-4 shadow-sm">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-base-content/70" /> Payment Method
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-4 rounded-xl border cursor-pointer flex items-center gap-3 transition-all ${
                    paymentMethod === 'cod'
                      ? 'bg-primary/10 border-primary'
                      : 'bg-base-200 border-base-300 text-base-content/70'
                  }`}
                >
                  <Truck className="w-5 h-5 text-base-content/70 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-base-content">Cash on Delivery</p>
                    <p className="text-[10px] text-base-content/60">Pay cash when product arrives</p>
                  </div>
                </label>

                <label
                  onClick={() => setPaymentMethod('online')}
                  className={`p-4 rounded-xl border cursor-pointer flex items-center gap-3 transition-all ${
                    paymentMethod === 'online'
                      ? 'bg-primary/10 border-primary'
                      : 'bg-base-200 border-base-300 text-base-content/70'
                  }`}
                >
                  <CreditCard className="w-5 h-5 text-base-content/70 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-base-content">Online Payment</p>
                    <p className="text-[10px] text-base-content/60">bKash, Nagad, Rocket, Card</p>
                  </div>
                </label>
              </div>

              {paymentMethod === 'online' && (
                <div className="pt-3 border-t border-base-300 space-y-2">
                  <p className="text-xs text-warning">
                    Online payment is not connected yet. This order will remain unpaid and cannot be dispatched until payment is confirmed.
                  </p>
                </div>
              )}
            </div>

          </div>

          {/* Right Sidebar: Product Items + Order Summary */}
          <div className="lg:col-span-5 space-y-4">
            
            {/* Ordered Items Preview List */}
            <div className="bg-base-100 border border-base-300 p-5 rounded-2xl space-y-4 shadow-sm">
              <h3 className="font-bold text-sm border-b border-base-300 pb-3 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-base-content/70" /> Items in Order ({orderItems.reduce((total, item) => total + item.quantity, 0)})
              </h3>

              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {cartLoading ? (
                  <p role="status" className="text-sm text-base-content/60">Loading cart items...</p>
                ) : cartError ? (
                  <div role="alert" className="space-y-2">
                    <p className="text-sm text-error">Cart items could not be loaded.</p>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      onClick={() => setCartReloadCount((count) => count + 1)}
                    >
                      Retry
                    </button>
                  </div>
                ) : orderItems.length === 0 ? (
                  <p className="text-sm text-base-content/60">Your cart is empty.</p>
                ) : orderItems.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 p-2 bg-base-200/50 rounded-xl border border-base-300">
                    <div className="relative w-14 h-14 bg-base-100 rounded-lg overflow-hidden shrink-0 border border-base-300">
                      <Image src={item.image || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80'} alt={item.name} fill className="object-contain p-1" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-xs truncate text-base-content">{item.name}</h4>
                      <p className="text-[10px] text-base-content/60">
                        Qty: {item.quantity} | Color: {item.color || 'Default'}
                        {item.source === 'device' ? ' | Saved on this device' : ''}
                      </p>
                      {!item.available && (
                        <p className="text-[10px] text-error">No longer available</p>
                      )}
                      <p className="text-xs font-extrabold text-base-content pt-0.5">৳{item.price.toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Price Calculations */}
            <div className="bg-base-100 border border-base-300 p-5 rounded-2xl space-y-4 shadow-sm sticky top-6">
              <h3 className="font-bold text-sm border-b border-base-300 pb-3">Order Summary</h3>

              <div className="space-y-2 text-xs text-base-content/80">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-bold text-base-content">৳{subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Charge</span>
                  <span className="font-bold text-base-content">৳{deliveryCharge}</span>
                </div>
                <div className="flex justify-between border-t border-base-300 pt-3 text-sm font-black text-base-content">
                  <span>Grand Total</span>
                  <span className="text-base-content text-base">৳{grandTotal.toLocaleString()}</span>
                </div>
              </div>

              <button
                onClick={handlePlaceOrder}
                disabled={
                  authLoading ||
                  cartLoading ||
                  cartError ||
                  orderItems.length === 0 ||
                  orderItems.some((item) => !item.available) ||
                  Boolean(reduxUser && (addressesLoading || addressesError || !selectedAddressId)) ||
                  Boolean(!reduxUser && !guestDetailsValid) ||
                  orderSubmitting
                }
                className="btn btn-primary w-full text-primary-content font-black rounded-xl uppercase tracking-wider text-xs flex items-center justify-center gap-2"
              >
                {orderSubmitting ? (
                  <span className="loading loading-spinner loading-sm" />
                ) : null}
                Confirm Order <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-2 text-[10px] text-base-content/60 space-y-1 border-t border-base-300">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-base-content/70 shrink-0" />
                  <span>Encrypted 100% Safe Checkout</span>
                </div>
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* Add / Edit Address Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-neutral/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-base-100 border border-base-300 rounded-2xl w-full max-w-lg p-6 space-y-5 relative text-base-content shadow-2xl">
            <div className="flex items-center justify-between border-b border-base-300 pb-3">
              <h3 className="text-sm font-bold">
                {editingAddressId ? 'Edit Address' : 'Add New Address'}
              </h3>
              <button type="button" onClick={closeModal} className="hover:text-base-content">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-semibold text-base-content/70">Tag</label>
                  <select
                    value={addressForm.title}
                    onChange={(e) => setAddressForm({ ...addressForm, title: e.target.value })}
                    className="select select-sm select-bordered w-full rounded-xl bg-base-200"
                  >
                    <option value="Home">Home</option>
                    <option value="Office">Office</option>
                    <option value="Mess">Mess</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-base-content/70">City</label>
                  <input
                    type="text"
                    required
                    value={addressForm.city}
                    onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    className="input input-sm input-bordered w-full rounded-xl bg-base-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-semibold text-base-content/70">Name</label>
                  <input
                    type="text"
                    required
                    value={addressForm.name}
                    onChange={(e) => setAddressForm({ ...addressForm, name: e.target.value })}
                    className="input input-sm input-bordered w-full rounded-xl bg-base-200"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-base-content/70">Phone</label>
                  <input
                    type="text"
                    required
                    value={addressForm.phone}
                    onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                    className="input input-sm input-bordered w-full rounded-xl bg-base-200"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 font-semibold text-base-content/70">Full Address</label>
                <textarea
                  rows={3}
                  required
                  value={addressForm.fullAddress}
                  onChange={(e) => setAddressForm({ ...addressForm, fullAddress: e.target.value })}
                  className="textarea textarea-bordered w-full rounded-xl bg-base-200"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={closeModal} className="btn btn-sm btn-ghost w-1/2 rounded-xl">
                  Cancel
                </button>
                <button type="submit" disabled={addressSaving} className="btn btn-sm btn-primary w-1/2 rounded-xl font-bold">
                  {addressSaving ? 'Saving...' : editingAddressId ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}