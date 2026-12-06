import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { inr } from '../components/PriceDisplay';
import './Account.css';

export default function Account() {
  const { user, logout, authenticatedGet } = useAuth();
  const [orders, setOrders] = useState(null);
  const [addresses, setAddresses] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  useEffect(() => {
    let active = true;
    function load(path, setResult) {
      authenticatedGet(path).then(({ items }) => {
        if (active) setResult({ items });
      }).catch(() => {
        if (active) setResult({ error: true });
      });
    }
    load('/addresses', setAddresses);
    load('/orders/my-orders', setOrders);
    return () => { active = false; };
  }, [authenticatedGet]);

  async function signOut() {
    setSigningOut(true);
    setLogoutError('');
    try {
      await logout();
    } catch {
      setLogoutError('Could not sign out. Check your connection and try again.');
      setSigningOut(false);
    }
  }

  const sizes = user.sizePreferences ?? {};
  return (
    <div className="container page">
      <h1>My account</h1>
      <button type="button" className="btn" onClick={signOut} disabled={signingOut}>
        {signingOut ? 'Signing out…' : 'Sign out'}
      </button>
      {logoutError && <p role="alert">{logoutError}</p>}
      <div className="acct">
        <section className="panel">
          <h2>Profile</h2>
          <p><b>{user.fullName || user.firstName}</b><br />{user.email}{user.phone && <><br />{user.phone}</>}</p>
        </section>
        <section className="panel">
          <h2>Size preferences</h2>
          <p>Tops: {sizes.top || '—'} · Bottoms: {sizes.bottom || '—'} · Sneakers: {sizes.footwear || '—'}</p>
        </section>
        <section className="panel">
          <h2>Saved addresses</h2>
          {!addresses && <p role="status">Loading addresses…</p>}
          {addresses?.error && <p role="alert">Could not load addresses.</p>}
          {addresses?.items?.length === 0 && <p>No saved addresses.</p>}
          {addresses?.items?.map((address) => (
            <p key={address._id}><b>{address.fullName}</b><br />
              {[address.line1, address.line2, address.city, address.state, address.pincode].filter(Boolean).join(', ')}
            </p>
          ))}
        </section>
        <section className="panel wide">
          <h2>Recent orders</h2>
          {!orders && <p role="status">Loading orders…</p>}
          {orders?.error && <p role="alert">Could not load order history.</p>}
          {orders?.items?.length === 0 && <p>No orders yet.</p>}
          {orders?.items?.length > 0 && <div className="scroll"><table className="tbl">
            <thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th></tr></thead>
            <tbody>{orders.items.map((order) => <tr key={order._id}>
              <td>{order.orderNumber}</td><td>{new Date(order.createdAt).toLocaleDateString('en-IN')}</td>
              <td>{order.status.replaceAll('_', ' ')}</td><td>{inr(order.pricing.total)}</td>
            </tr>)}</tbody>
          </table></div>}
        </section>
      </div>
    </div>
  );
}
