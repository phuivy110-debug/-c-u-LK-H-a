import React, { useEffect, useState } from 'react';
import { getProductDetailData } from '../data/productVariants';
import type { CartItem, Product } from '../types';
import { formatPrice } from '../utils/catalog';
import type { CheckoutTotals } from '../utils/cartStore';

interface TestAccount {
  id: string;
  name: string;
}

interface TestOrder {
  orderCode: string;
  item: CartItem;
  paymentMethod: 'cod' | 'vietqr';
  province: string;
  totals: CheckoutTotals;
  estimatedDelivery: string;
  account: TestAccount;
}

const fieldClass = 'mt-1 block w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white';
const buttonClass = 'rounded-lg bg-yellow-400 px-4 py-2 font-bold text-slate-950 disabled:opacity-50';

export function OrderTestingPanel({ adminToken }: { adminToken: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [catalogError, setCatalogError] = useState('');
  const [accounts, setAccounts] = useState<TestAccount[]>([]);
  const [accountName, setAccountName] = useState('');
  const [accountId, setAccountId] = useState('');
  const [productId, setProductId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [province, setProvince] = useState('TP. Hồ Chí Minh');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [couponCode, setCouponCode] = useState('');
  const [orders, setOrders] = useState<TestOrder[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    async function loadCatalog() {
      try {
        const response = await fetch('/api/products', { signal: controller.signal });
        const data = await response.json();
        if (!response.ok || !Array.isArray(data.products)) throw new Error();
        setProducts(data.products.filter((product: Product) => product.status === 'active'));
      } catch {
        if (!controller.signal.aborted) setCatalogError('Chưa tải được danh mục. Hãy tải lại trang để thử lại.');
      }
    }
    void loadCatalog();
    return () => controller.abort();
  }, []);

  const account = accounts.find((item) => item.id === accountId);
  const product = products.find((item) => item.id === productId);
  const variants = product ? getProductDetailData(product).variants : [];
  const selectedVariant = variantId || variants[0]?.id || '';

  function createAccount(event: React.FormEvent) {
    event.preventDefault();
    const name = accountName.trim();
    if (!name) return;
    const id = `TEST-KH-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    setAccounts((previous) => [...previous, { id, name }]);
    setAccountId(id);
    setAccountName('');
  }

  async function createOrder(event: React.FormEvent) {
    event.preventDefault();
    if (pending || !account || !product || !selectedVariant) return;
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/admin/test-orders', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, variantId: selectedVariant, quantity: Number(quantity), couponCode, paymentMethod, province }),
      });
      const data = await response.json();
      if (!response.ok || !data.orderCode) {
        setError(data.error || 'Máy chủ chưa ghi nhận kết quả kiểm thử.');
        return;
      }
      setOrders((previous) => [{ ...data, account }, ...previous]);
    } catch {
      setError('Không thể kết nối máy chủ để tạo đơn thử.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4 pt-4 text-sm text-slate-200">
      <p className="text-slate-400">Tài khoản thử và kết quả chỉ có trong phiên này. Đơn thử không thu tiền, tạo vận đơn, gửi thông báo hay tính vào doanh thu.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <form onSubmit={createAccount} className="space-y-3 rounded-xl border border-slate-800 p-4">
          <h2 className="font-bold text-white">Tài khoản khách thử</h2>
          <label className="block">
            Tên khách thử
            <input className={fieldClass} required maxLength={60} value={accountName}
              onChange={(event) => setAccountName(event.target.value)} placeholder="Ví dụ Khách thử 01" />
          </label>
          <button className={buttonClass} disabled={!accountName.trim()}>Tạo tài khoản thử</button>
        </form>

        <form onSubmit={createOrder} className="space-y-3 rounded-xl border border-slate-800 p-4">
          <h2 className="font-bold text-white">Đơn hàng thử</h2>
          <label className="block">
            Khách thử
            <select className={fieldClass} required value={accountId} onChange={(event) => setAccountId(event.target.value)}>
              <option value="">Chọn tài khoản thử</option>
              {accounts.map(({ id, name }) => <option key={id} value={id}>{name} ({id})</option>)}
            </select>
          </label>
          <label className="block">
            Sản phẩm
            <select className={fieldClass} required value={productId} onChange={(event) => {
              setProductId(event.target.value);
              setVariantId('');
            }}>
              <option value="">{products.length ? 'Chọn sản phẩm' : 'Danh mục sản phẩm'}</option>
              {products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          {catalogError && <p role="alert" className="text-red-300">{catalogError}</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              Phân loại
              <select className={fieldClass} required value={selectedVariant} onChange={(event) => setVariantId(event.target.value)}>
                {variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.label}</option>)}
              </select>
            </label>
            <label>
              Số lượng
              <input className={fieldClass} type="number" min={1} max={99} required value={quantity}
                onChange={(event) => setQuantity(event.target.value)} />
            </label>
            <label>
              Khu vực giao
              <select className={fieldClass} value={province} onChange={(event) => setProvince(event.target.value)}>
                <option>TP. Hồ Chí Minh</option>
                <option>Hà Nội</option>
              </select>
            </label>
            <label>
              Thanh toán mô phỏng
              <select className={fieldClass} value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                <option value="cod">COD</option>
                <option value="vietqr">VietQR</option>
              </select>
            </label>
          </div>
          <label className="block">
            Mã giảm giá
            <input className={fieldClass} value={couponCode} maxLength={64} onChange={(event) => setCouponCode(event.target.value)} />
          </label>
          <button className={buttonClass} disabled={!account || !selectedVariant || pending}>
            {pending ? 'Đang tạo đơn thử…' : 'Tạo đơn thử'}
          </button>
          {error && <p role="alert" className="text-red-300">{error}</p>}
        </form>
      </div>
      <ul className="space-y-2" aria-live="polite">
        {orders.map(({ orderCode, account, item, province, paymentMethod, totals, estimatedDelivery }) => (
          <li key={orderCode} className="space-y-1 rounded-xl border border-emerald-900 p-3">
            <p className="font-bold text-emerald-300">{orderCode} · {account.name}</p>
            <p>{item.name} · {item.variantLabel} × {item.quantity}</p>
            <p>{province} · {paymentMethod === 'cod' ? 'COD' : 'VietQR'} · Dự kiến {estimatedDelivery}</p>
            <p>Tạm tính {formatPrice(totals.subtotal)} · Giảm {formatPrice(totals.discountAmount)} · Phí giao {formatPrice(totals.shippingFee)}</p>
            <p className="font-bold text-white">Tổng mô phỏng {formatPrice(totals.total)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
