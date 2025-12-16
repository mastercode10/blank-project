'use client';

import React, { useEffect, useState } from 'react';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001/api';

type WalletAccount = {
  id: string;
  currency: string;
  balance: string;
};

type WalletTransaction = {
  id: string;
  account: { id: string; currency: string };
  type: 'CREDIT' | 'DEBIT';
  amount: string;
  reference?: string;
  description?: string;
  createdAt: string;
};

type FundingRequest = {
  id: string;
  type: 'DEPOSIT' | 'WITHDRAWAL';
  currency: string;
  amount: string;
  method: string;
  status: string;
  createdAt: string;
};

type P2POrder = {
  id: string;
  side: 'BUY' | 'SELL';
  baseCurrency: string;
  quoteCurrency: string;
  price: string;
  minAmount: string;
  maxAmount: string;
  paymentMethods?: string;
  status: 'OPEN' | 'CLOSED' | 'CANCELLED';
  createdAt: string;
};

type P2PTrade = {
  id: string;
  baseCurrency: string;
  quoteCurrency: string;
  baseAmount: string;
  quoteAmount: string;
  status: string;
  createdAt: string;
};

type AuthResponse = {
  accessToken: string;
  user: {
    id: string;
    email: string;
    country?: string;
    role: string;
    createdAt: string;
  };
};

export default function HomePage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [country, setCountry] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<any | null>(null);

  const [wallet, setWallet] = useState<WalletAccount[]>([]);
  const [selectedCurrency, setSelectedCurrency] = useState<string>('USD');
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);

  const [depositCurrency, setDepositCurrency] = useState('NGN');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositMethod, setDepositMethod] = useState('BANK_TRANSFER');
  const [withdrawCurrency, setWithdrawCurrency] = useState('NGN');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState('BANK_TRANSFER');
  const [deposits, setDeposits] = useState<FundingRequest[]>([]);
  const [withdrawals, setWithdrawals] = useState<FundingRequest[]>([]);

  const [orderSide, setOrderSide] = useState<'BUY' | 'SELL'>('SELL');
  const [orderBaseCurrency, setOrderBaseCurrency] = useState('USDT');
  const [orderQuoteCurrency, setOrderQuoteCurrency] = useState('NGN');
  const [orderPrice, setOrderPrice] = useState('1500');
  const [orderMin, setOrderMin] = useState('10');
  const [orderMax, setOrderMax] = useState('100');
  const [orderPaymentMethods, setOrderPaymentMethods] = useState('on-platform-wallet');
  const [orders, setOrders] = useState<P2POrder[]>([]);
  const [matchOrderId, setMatchOrderId] = useState('');
  const [matchAmount, setMatchAmount] = useState('');

  const [loading, setLoading] = useState(false);
  const [fundingLoading, setFundingLoading] = useState(false);
  const [p2pLoading, setP2PLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    const stored = typeof window !== 'undefined'
      ? window.localStorage.getItem('accessToken')
      : null;
    if (stored) {
      setToken(stored);
      fetchMe(stored);
      fetchWallet(stored);
      fetchTransactionsForCurrency(stored, selectedCurrency);
      fetchFunding(stored);
      fetchOrders(stored);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (token) {
      fetchTransactionsForCurrency(token, selectedCurrency);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCurrency]);

  async function fetchMe(accessToken: string) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });
      if (!res.ok) return;
      const data = await res.json();
      setMe(data.user);
    } catch {
      // ignore
    }
  }

  async function fetchWallet(accessToken: string) {
    try {
      const res = await fetch(`${API_BASE_URL}/wallet/accounts`, {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });
      if (!res.ok) return;
      const data = await res.json();
      setWallet(data.accounts || []);
    } catch {
      // ignore
    }
  }

  async function fetchTransactionsForCurrency(accessToken: string, currency?: string) {
    try {
      const url = new URL(`${API_BASE_URL}/wallet/transactions`);
      if (currency) {
        url.searchParams.set('currency', currency);
      }
      const res = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });
      if (!res.ok) return;
      const data = await res.json();
      setTransactions(data.transactions || []);
    } catch {
      // ignore
    }
  }

  async function fetchFunding(accessToken: string) {
    try {
      const [depRes, wdrRes] = await Promise.all([
        fetch(`${API_BASE_URL}/funding/my-deposits`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        }),
        fetch(`${API_BASE_URL}/funding/my-withdrawals`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        })
      ]);
      if (depRes.ok) {
        const data = await depRes.json();
        setDeposits(data.deposits || []);
      }
      if (wdrRes.ok) {
        const data = await wdrRes.json();
        setWithdrawals(data.withdrawals || []);
      }
    } catch {
      // ignore
    }
  }

  async function fetchOrders(accessToken: string) {
    try {
      const res = await fetch(`${API_BASE_URL}/p2p/orders`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (!res.ok) return;
      const data = await res.json();
      setOrders(data.orders || []);
    } catch {
      // ignore
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      const path = mode === 'login' ? 'login' : 'register';
      const body: any = { email, password };
      if (mode === 'register' && country) {
        body.country = country;
      }

      const res = await fetch(`${API_BASE_URL}/auth/${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Request failed');
      }

      const data: AuthResponse = await res.json();
      setToken(data.accessToken);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('accessToken', data.accessToken);
      }
      setMe(data.user);
      setInfo('Authenticated successfully.');
      await Promise.all([
        fetchWallet(data.accessToken),
        fetchTransactionsForCurrency(data.accessToken, selectedCurrency),
        fetchFunding(data.accessToken),
        fetchOrders(data.accessToken)
      ]);
    } catch (err: any) {
      setError(err.message || 'Unexpected error');
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    setToken(null);
    setMe(null);
    setWallet([]);
    setTransactions([]);
    setDeposits([]);
    setWithdrawals([]);
    setOrders([]);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('accessToken');
    }
  }

  async function handleDeposit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setFundingLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = await fetch(`${API_BASE_URL}/funding/deposit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          currency: depositCurrency,
          amount: depositAmount,
          method: depositMethod
        })
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Deposit failed');
      }
      setInfo('Deposit simulated and credited to wallet.');
      setDepositAmount('');
      await Promise.all([
        fetchWallet(token),
        fetchFunding(token),
        fetchTransactionsForCurrency(token, selectedCurrency)
      ]);
    } catch (err: any) {
      setError(err.message || 'Unexpected error');
    } finally {
      setFundingLoading(false);
    }
  }

  async function handleWithdraw(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setFundingLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = await fetch(`${API_BASE_URL}/funding/withdraw`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          currency: withdrawCurrency,
          amount: withdrawAmount,
          method: withdrawMethod
        })
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Withdrawal failed');
      }
      setInfo('Withdrawal simulated and debited from wallet.');
      setWithdrawAmount('');
      await Promise.all([
        fetchWallet(token),
        fetchFunding(token),
        fetchTransactionsForCurrency(token, selectedCurrency)
      ]);
    } catch (err: any) {
      setError(err.message || 'Unexpected error');
    } finally {
      setFundingLoading(false);
    }
  }

  async function handleCreateOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setP2PLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = await fetch(`${API_BASE_URL}/p2p/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          side: orderSide,
          baseCurrency: orderBaseCurrency,
          quoteCurrency: orderQuoteCurrency,
          price: orderPrice,
          minAmount: orderMin,
          maxAmount: orderMax,
          paymentMethods: orderPaymentMethods
        })
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Failed to create order');
      }
      setInfo('P2P order created.');
      await fetchOrders(token);
    } catch (err: any) {
      setError(err.message || 'Unexpected error');
    } finally {
      setP2PLoading(false);
    }
  }

  async function handleMatchOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setP2PLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = await fetch(`${API_BASE_URL}/p2p/orders/${matchOrderId}/match`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ amount: matchAmount })
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Failed to match order');
      }
      const data = (await res.json()) as { trade: P2PTrade };
      setInfo(`Trade completed. Trade ID: ${data.trade.id}`);
      setMatchOrderId('');
      setMatchAmount('');
      await Promise.all([
        fetchWallet(token),
        fetchTransactionsForCurrency(token, selectedCurrency),
        fetchOrders(token)
      ]);
    } catch (err: any) {
      setError(err.message || 'Unexpected error');
    } finally {
      setP2PLoading(false);
    }
  }

  const currencies = Array.from(new Set(wallet.map((w) => w.currency))).sort();

  return (
    <div className="card">
      <div>
        <div className="section">
          <div className="badge">
            <span /> Live API
          </div>
          <h1>Pan-African Wallet</h1>
          <p style={{ fontSize: 14, color: '#9ca3af' }}>
            Multi-currency balances, deposits/withdrawals, P2P trades and gift card rails.
          </p>
        </div>

        <div className="section">
          <div className="section-title">Authentication</div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <button
              type="button"
              onClick={() => setMode('login')}
              style={{
                background: mode === 'login' ? '#22c55e' : '#111827',
                color: mode === 'login' ? '#022c22' : '#e5e7eb',
                flex: 1
              }}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              style={{
                background: mode === 'register' ? '#22c55e' : '#111827',
                color: mode === 'register' ? '#022c22' : '#e5e7eb',
                flex: 1
              }}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuthSubmit}>
            <div style={{ marginBottom: 8 }}>
              <label style={{ fontSize: 12, color: '#9ca3af' }}>Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.africa"
              />
            </div>
            <div style={{ marginBottom: 8 }}>
              <label style={{ fontSize: 12, color: '#9ca3af' }}>Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
            </div>
            {mode === 'register' && (
              <div style={{ marginBottom: 8 }}>
                <label style={{ fontSize: 12, color: '#9ca3af' }}>Country</label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Nigeria, Kenya, Ghana, South Africa..."
                />
              </div>
            )}
            {error && (
              <div style={{ color: '#fecaca', fontSize: 12, marginBottom: 4 }}>
                {error}
              </div>
            )}
            {info && (
              <div style={{ color: '#bbf7d0', fontSize: 12, marginBottom: 4 }}>
                {info}
              </div>
            )}
            <button type="submit" disabled={loading} style={{ width: '100%' }}>
              {loading
                ? 'Processing...'
                : mode === 'login'
                  ? 'Login'
                  : 'Create account'}
            </button>
          </form>

          {token && (
            <div style={{ marginTop: 12 }}>
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  width: '100%',
                  background: '#111827',
                  color: '#f97316'
                }}
              >
                Log out
              </button>
            </div>
          )}
        </div>

        <div className="section">
          <div className="section-title">Funding (Deposit / Withdraw)</div>
          {!token ? (
            <div className="muted">
              Authenticate to simulate deposits and withdrawals via the API.
            </div>
          ) : (
            <>
              <div className="grid-2" style={{ marginBottom: 8 }}>
                <form onSubmit={handleDeposit}>
                  <div className="small-text">Deposit</div>
                  <div style={{ marginBottom: 4 }}>
                    <input
                      value={depositCurrency}
                      onChange={(e) => setDepositCurrency(e.target.value.toUpperCase())}
                      placeholder="Currency (e.g. NGN)"
                    />
                  </div>
                  <div style={{ marginBottom: 4 }}>
                    <input
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      placeholder="Amount"
                    />
                  </div>
                  <div style={{ marginBottom: 4 }}>
                    <input
                      value={depositMethod}
                      onChange={(e) => setDepositMethod(e.target.value)}
                      placeholder="Method (BANK_TRANSFER, MOBILE_MONEY, ...)"
                    />
                  </div>
                  <button type="submit" disabled={fundingLoading} style={{ width: '100%' }}>
                    Deposit
                  </button>
                </form>

                <form onSubmit={handleWithdraw}>
                  <div className="small-text">Withdraw</div>
                  <div style={{ marginBottom: 4 }}>
                    <input
                      value={withdrawCurrency}
                      onChange={(e) => setWithdrawCurrency(e.target.value.toUpperCase())}
                      placeholder="Currency (e.g. NGN)"
                    />
                  </div>
                  <div style={{ marginBottom: 4 }}>
                    <input
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      placeholder="Amount"
                    />
                  </div>
                  <div style={{ marginBottom: 4 }}>
                    <input
                      value={withdrawMethod}
                      onChange={(e) => setWithdrawMethod(e.target.value)}
                      placeholder="Method"
                    />
                  </div>
                  <button type="submit" disabled={fundingLoading} style={{ width: '100%' }}>
                    Withdraw
                  </button>
                </form>
              </div>

              <div style={{ fontSize: 12, color: '#9ca3af' }}>
                These flows are simulated on-platform: the API automatically marks
                deposits/withdrawals as completed and updates your wallet balance.
              </div>
            </>
          )}
        </div>
      </div>

      <div>
        <div className="section">
          <div className="section-title">Profile</div>
          {me ? (
            <div
              style={{
                borderRadius: 12,
                border: '1px solid #1f2937',
                padding: 12,
                fontSize: 13
              }}
            >
              <div>
                <strong>{me.email}</strong>
              </div>
              <div style={{ color: '#9ca3af' }}>Role: {me.role}</div>
              {me.country && (
                <div style={{ color: '#9ca3af' }}>Country: {me.country}</div>
              )}
              <div style={{ color: '#6b7280' }}>
                Created: {new Date(me.createdAt).toLocaleString()}
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 13, color: '#9ca3af' }}>
              Login or register to see your profile and wallet balances.
            </div>
          )}
        </div>

        <div className="section">
          <div className="section-title">Wallet Accounts</div>
          {wallet.length === 0 ? (
            <div style={{ fontSize: 13, color: '#9ca3af' }}>
              No wallet accounts yet or not fetched.
            </div>
          ) : (
            <div className="wallet-list">
              {wallet.map((acc) => (
                <div key={acc.id} className="wallet-row">
                  <span>{acc.currency}</span>
                  <span>{acc.balance}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="section">
          <div className="section-title">Ledger (Transactions)</div>
          {wallet.length > 0 && (
            <div className="chip-row" style={{ marginBottom: 6 }}>
              {currencies.map((c) => (
                <div
                  key={c}
                  className={`chip ${selectedCurrency === c ? 'active' : ''}`}
                  onClick={() => setSelectedCurrency(c)}
                >
                  {c}
                </div>
              ))}
            </div>
          )}
          {!token ? (
            <div className="muted">
              Authenticate to see your detailed ledger by currency.
            </div>
          ) : transactions.length === 0 ? (
            <div className="muted">
              No transactions yet for {selectedCurrency || 'this currency'}.
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Ref</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td>{new Date(tx.createdAt).toLocaleString()}</td>
                    <td>{tx.type}</td>
                    <td>
                      {tx.amount} {tx.account?.currency}
                    </td>
                    <td className="muted">{tx.reference}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="section">
          <div className="section-title">P2P Orders</div>
          {!token ? (
            <div className="muted">
              Authenticate and fund your wallet to create and match P2P orders.
            </div>
          ) : (
            <>
              <form onSubmit={handleCreateOrder} style={{ marginBottom: 12 }}>
                <div className="small-text">Create order</div>
                <div className="grid-2">
                  <div>
                    <select
                      value={orderSide}
                      onChange={(e) =>
                        setOrderSide(e.target.value === 'BUY' ? 'BUY' : 'SELL')
                      }
                    >
                      <option value="SELL">Sell base</option>
                      <option value="BUY">Buy base</option>
                    </select>
                  </div>
                  <div>
                    <input
                      value={orderPrice}
                      onChange={(e) => setOrderPrice(e.target.value)}
                      placeholder="Price (quote per base)"
                    />
                  </div>
                  <div>
                    <input
                      value={orderBaseCurrency}
                      onChange={(e) =>
                        setOrderBaseCurrency(e.target.value.toUpperCase())
                      }
                      placeholder="Base currency (e.g. USDT)"
                    />
                  </div>
                  <div>
                    <input
                      value={orderQuoteCurrency}
                      onChange={(e) =>
                        setOrderQuoteCurrency(e.target.value.toUpperCase())
                      }
                      placeholder="Quote currency (e.g. NGN)"
                    />
                  </div>
                  <div>
                    <input
                      value={orderMin}
                      onChange={(e) => setOrderMin(e.target.value)}
                      placeholder="Min amount"
                    />
                  </div>
                  <div>
                    <input
                      value={orderMax}
                      onChange={(e) => setOrderMax(e.target.value)}
                      placeholder="Max amount"
                    />
                  </div>
                </div>
                <div style={{ marginTop: 6 }}>
                  <input
                    value={orderPaymentMethods}
                    onChange={(e) => setOrderPaymentMethods(e.target.value)}
                    placeholder="Payment methods description"
                  />
                </div>
                <button
                  type="submit"
                  disabled={p2pLoading}
                  style={{ width: '100%', marginTop: 6 }}
                >
                  Create order
                </button>
              </form>

              <form onSubmit={handleMatchOrder} style={{ marginBottom: 12 }}>
                <div className="small-text">Match order</div>
                <div className="grid-2">
                  <div>
                    <input
                      value={matchOrderId}
                      onChange={(e) => setMatchOrderId(e.target.value)}
                      placeholder="Order ID"
                    />
                  </div>
                  <div>
                    <input
                      value={matchAmount}
                      onChange={(e) => setMatchAmount(e.target.value)}
                      placeholder="Amount (base)"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={p2pLoading}
                  style={{ width: '100%', marginTop: 6 }}
                >
                  Match order
                </button>
              </form>

              {orders.length === 0 ? (
                <div className="muted">No open orders yet.</div>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Side</th>
                      <th>Pair</th>
                      <th>Price</th>
                      <th>Min/Max</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td className="muted">
                          {o.id.slice(0, 6)}…{o.id.slice(-4)}
                        </td>
                        <td>{o.side}</td>
                        <td>
                          {o.baseCurrency}/{o.quoteCurrency}
                        </td>
                        <td>{o.price}</td>
                        <td>
                          {o.minAmount}–{o.maxAmount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}