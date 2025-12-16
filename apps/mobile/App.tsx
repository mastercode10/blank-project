import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  ScrollView
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:3001/api';
// 10.0.2.2 is Android emulator -> host machine
// On a real device, replace with your machine IP, e.g. http://192.168.0.10:3001/api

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

export default function App() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [country, setCountry] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<any | null>(null);

  const [wallet, setWallet] = useState<WalletAccount[]>([]);
  const [txCurrency, setTxCurrency] = useState('USD');
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [deposits, setDeposits] = useState<FundingRequest[]>([]);
  const [withdrawals, setWithdrawals] = useState<FundingRequest[]>([]);

  const [depositCurrency, setDepositCurrency] = useState('NGN');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositMethod, setDepositMethod] = useState('BANK_TRANSFER');
  const [withdrawCurrency, setWithdrawCurrency] = useState('NGN');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState('BANK_TRANSFER');

  const [orderSide, setOrderSide] = useState<'BUY' | 'SELL'>('SELL');
  const [orderBaseCurrency, setOrderBaseCurrency] = useState('USDT');
  const [orderQuoteCurrency, setOrderQuoteCurrency] = useState('NGN');
  const [orderPrice, setOrderPrice] = useState('1500');
  const [orderMin, setOrderMin] = useState('10');
  const [orderMax, setOrderMax] = useState('100');
  const [orders, setOrders] = useState<P2POrder[]>([]);
  const [matchOrderId, setMatchOrderId] = useState('');
  const [matchAmount, setMatchAmount] = useState('');

  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function fetchMe(accessToken: string) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${accessToken}` }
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
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (!res.ok) return;
      const data = await res.json();
      setWallet(data.accounts || []);
    } catch {
      // ignore
    }
  }

  async function fetchTransactions(accessToken: string, currency?: string) {
    try {
      const url = new URL(`${API_BASE_URL}/wallet/transactions`);
      if (currency) {
        url.searchParams.set('currency', currency);
      }
      const res = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${accessToken}` }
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

  async function handleAuth() {
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const path = mode === 'login' ? 'login' : 'register';
      const body: any = { email, password };
      if (mode === 'register' && country) {
        body.country = country;
      }

      const res = await fetch(`${API_BASE_URL}/auth/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Auth failed');
      }

      const data: AuthResponse = await res.json();
      setToken(data.accessToken);
      setMe(data.user);
      setInfo('Authenticated.');
      await Promise.all([
        fetchWallet(data.accessToken),
        fetchTransactions(data.accessToken, txCurrency),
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
    setInfo('Logged out.');
  }

  async function handleDeposit() {
    if (!token) return;
    setLoading(true);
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
      setInfo('Deposit simulated.');
      setDepositAmount('');
      await Promise.all([
        fetchWallet(token),
        fetchTransactions(token, txCurrency),
        fetchFunding(token)
      ]);
    } catch (err: any) {
      setError(err.message || 'Unexpected error');
    } finally {
      setLoading(false);
    }
  }

  async function handleWithdraw() {
    if (!token) return;
    setLoading(true);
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
      setInfo('Withdrawal simulated.');
      setWithdrawAmount('');
      await Promise.all([
        fetchWallet(token),
        fetchTransactions(token, txCurrency),
        fetchFunding(token)
      ]);
    } catch (err: any) {
      setError(err.message || 'Unexpected error');
    } finally {
      setLoading(false);
    }
  }

  async function handleLoadTransactions() {
    if (!token) return;
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      await fetchTransactions(token, txCurrency);
      setInfo('Transactions loaded.');
    } catch (err: any) {
      setError(err.message || 'Unexpected error');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateOrder() {
    if (!token) return;
    setLoading(true);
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
          paymentMethods: 'mobile app'
        })
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Create order failed');
      }
      setInfo('P2P order created.');
      await fetchOrders(token);
    } catch (err: any) {
      setError(err.message || 'Unexpected error');
    } finally {
      setLoading(false);
    }
  }

  async function handleMatchOrder() {
    if (!token) return;
    setLoading(true);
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
        throw new Error(text || 'Match order failed');
      }
      setInfo('P2P trade completed.');
      setMatchOrderId('');
      setMatchAmount('');
      await Promise.all([
        fetchWallet(token),
        fetchTransactions(token, txCurrency),
        fetchOrders(token)
      ]);
    } catch (err: any) {
      setError(err.message || 'Unexpected error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={styles.badge}>Pan-African Wallet</Text>
          <Text style={styles.title}>Fintech Wallet (Mobile)</Text>
          <Text style={styles.subtitle}>
            Multi-currency balances, deposits/withdrawals and P2P trading.
          </Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Auth</Text>
            <View style={styles.row}>
              <Button
                title="Login"
                color={mode === 'login' ? '#22c55e' : '#4b5563'}
                onPress={() => setMode('login')}
              />
              <View style={{ width: 8 }} />
              <Button
                title="Register"
                color={mode === 'register' ? '#22c55e' : '#4b5563'}
                onPress={() => setMode('register')}
              />
            </View>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.africa"
              placeholderTextColor="#6b7280"
            />
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              placeholderTextColor="#6b7280"
            />
            {mode === 'register' && (
              <>
                <Text style={styles.label}>Country</Text>
                <TextInput
                  style={styles.input}
                  value={country}
                  onChangeText={setCountry}
                  placeholder="Nigeria, Kenya, Ghana..."
                  placeholderTextColor="#6b7280"
                />
              </>
            )}
            <View style={{ marginTop: 8 }}>
              <Button
                title={loading ? 'Working...' : mode === 'login' ? 'Login' : 'Register'}
                color="#22c55e"
                onPress={handleAuth}
                disabled={loading}
              />
            </View>
            {token && (
              <View style={{ marginTop: 8 }}>
                <Button title="Logout" color="#f97316" onPress={handleLogout} />
              </View>
            )}
          </View>

          {error && <Text style={styles.error}>{error}</Text>}
          {info && <Text style={styles.info}>{info}</Text>}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Profile</Text>
            {me ? (
              <View style={styles.box}>
                <Text style={styles.profileEmail}>{me.email}</Text>
                {me.country && (
                  <Text style={styles.profileLine}>Country: {me.country}</Text>
                )}
                <Text style={styles.profileLine}>Role: {me.role}</Text>
                <Text style={styles.profileLine}>
                  Created: {new Date(me.createdAt).toLocaleString()}
                </Text>
              </View>
            ) : (
              <Text style={styles.muted}>Login to see profile.</Text>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Wallet</Text>
            {wallet.length === 0 ? (
              <Text style={styles.muted}>No wallet accounts yet.</Text>
            ) : (
              wallet.map((acc) => (
                <View key={acc.id} style={styles.walletRow}>
                  <Text style={styles.walletCurrency}>{acc.currency}</Text>
                  <Text style={styles.walletBalance}>{acc.balance}</Text>
                </View>
              ))
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Funding</Text>
            {!token ? (
              <Text style={styles.muted}>Login to simulate deposits and withdrawals.</Text>
            ) : (
              <>
                <Text style={styles.small}>Deposit</Text>
                <TextInput
                  style={styles.input}
                  value={depositCurrency}
                  onChangeText={(v) => setDepositCurrency(v.toUpperCase())}
                  placeholder="Currency (e.g. NGN)"
                  placeholderTextColor="#6b7280"
                />
                <TextInput
                  style={styles.input}
                  value={depositAmount}
                  onChangeText={setDepositAmount}
                  placeholder="Amount"
                  placeholderTextColor="#6b7280"
                />
                <TextInput
                  style={styles.input}
                  value={depositMethod}
                  onChangeText={setDepositMethod}
                  placeholder="Method"
                  placeholderTextColor="#6b7280"
                />
                <Button
                  title="Deposit"
                  onPress={handleDeposit}
                  color="#22c55e"
                  disabled={loading}
                />

                <Text style={[styles.small, { marginTop: 12 }]}>Withdraw</Text>
                <TextInput
                  style={styles.input}
                  value={withdrawCurrency}
                  onChangeText={(v) => setWithdrawCurrency(v.toUpperCase())}
                  placeholder="Currency"
                  placeholderTextColor="#6b7280"
                />
                <TextInput
                  style={styles.input}
                  value={withdrawAmount}
                  onChangeText={setWithdrawAmount}
                  placeholder="Amount"
                  placeholderTextColor="#6b7280"
                />
                <TextInput
                  style={styles.input}
                  value={withdrawMethod}
                  onChangeText={setWithdrawMethod}
                  placeholder="Method"
                  placeholderTextColor="#6b7280"
                />
                <Button
                  title="Withdraw"
                  onPress={handleWithdraw}
                  color="#22c55e"
                  disabled={loading}
                />
              </>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ledger</Text>
            {!token ? (
              <Text style={styles.muted}>Login to view transaction history.</Text>
            ) : (
              <>
                <TextInput
                  style={styles.input}
                  value={txCurrency}
                  onChangeText={setTxCurrency}
                  placeholder="Currency (e.g. USD)"
                  placeholderTextColor="#6b7280"
                />
                <Button
                  title="Load transactions"
                  onPress={handleLoadTransactions}
                  color="#22c55e"
                  disabled={loading}
                />
                {transactions.length === 0 ? (
                  <Text style={styles.muted}>No transactions.</Text>
                ) : (
                  transactions.map((tx) => (
                    <View key={tx.id} style={styles.txRow}>
                      <Text style={styles.txLine}>
                        {tx.type} {tx.amount} {tx.account?.currency}
                      </Text>
                      <Text style={styles.txSub}>
                        {new Date(tx.createdAt).toLocaleString()} — {tx.reference}
                      </Text>
                    </View>
                  ))
                )}
              </>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>P2P</Text>
            {!token ? (
              <Text style={styles.muted}>Login and fund wallets to use P2P.</Text>
            ) : (
              <>
                <Text style={styles.small}>Create order</Text>
                <TextInput
                  style={styles.input}
                  value={orderSide}
                  onChangeText={(v) =>
                    setOrderSide(v.toUpperCase() === 'BUY' ? 'BUY' : 'SELL')
                  }
                  placeholder="Side (BUY or SELL)"
                  placeholderTextColor="#6b7280"
                />
                <TextInput
                  style={styles.input}
                  value={orderBaseCurrency}
                  onChangeText={setOrderBaseCurrency}
                  placeholder="Base currency (e.g. USDT)"
                  placeholderTextColor="#6b7280"
                />
                <TextInput
                  style={styles.input}
                  value={orderQuoteCurrency}
                  onChangeText={setOrderQuoteCurrency}
                  placeholder="Quote currency (e.g. NGN)"
                  placeholderTextColor="#6b7280"
                />
                <TextInput
                  style={styles.input}
                  value={orderPrice}
                  onChangeText={setOrderPrice}
                  placeholder="Price"
                  placeholderTextColor="#6b7280"
                />
                <TextInput
                  style={styles.input}
                  value={orderMin}
                  onChangeText={setOrderMin}
                  placeholder="Min amount"
                  placeholderTextColor="#6b7280"
                />
                <TextInput
                  style={styles.input}
                  value={orderMax}
                  onChangeText={setOrderMax}
                  placeholder="Max amount"
                  placeholderTextColor="#6b7280"
                />
                <Button
                  title="Create P2P order"
                  onPress={handleCreateOrder}
                  color="#22c55e"
                  disabled={loading}
                />

                <Text style={[styles.small, { marginTop: 12 }]}>Match order</Text>
                <TextInput
                  style={styles.input}
                  value={matchOrderId}
                  onChangeText={setMatchOrderId}
                  placeholder="Order ID"
                  placeholderTextColor="#6b7280"
                />
                <TextInput
                  style={styles.input}
                  value={matchAmount}
                  onChangeText={setMatchAmount}
                  placeholder="Amount (base)"
                  placeholderTextColor="#6b7280"
                />
                <Button
                  title="Match order"
                  onPress={handleMatchOrder}
                  color="#22c55e"
                  disabled={loading}
                />

                <Text style={[styles.small, { marginTop: 12 }]}>Open orders</Text>
                {orders.length === 0 ? (
                  <Text style={styles.muted}>No open orders.</Text>
                ) : (
                  orders.map((o) => (
                    <View key={o.id} style={styles.txRow}>
                      <Text style={styles.txLine}>
                        {o.side} {o.baseCurrency}/{o.quoteCurrency} @ {o.price}
                      </Text>
                      <Text style={styles.txSub}>
                        {o.minAmount}–{o.maxAmount} base — {o.id.slice(0, 6)}…
                      </Text>
                    </View>
                  ))
                )}
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617'
  },
  scroll: {
    padding: 16
  },
  card: {
    backgroundColor: '#020617',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    padding: 16
  },
  badge: {
    color: '#bbf7d0',
    fontSize: 12,
    marginBottom: 4
  },
  title: {
    color: '#e5e7eb',
    fontSize: 22,
    fontWeight: '600'
  },
  subtitle: {
    color: '#9ca3af',
    fontSize: 13,
    marginBottom: 12
  },
  section: {
    marginTop: 16
  },
  sectionTitle: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6
  },
  row: {
    flexDirection: 'row',
    marginBottom: 8
  },
  label: {
    color: '#9ca3af',
    fontSize: 12,
    marginTop: 6,
    marginBottom: 4
  },
  input: {
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: '#e5e7eb',
    fontSize: 14,
    marginBottom: 6
  },
  error: {
    color: '#fecaca',
    fontSize: 12,
    marginTop: 8
  },
  info: {
    color: '#bbf7d0',
    fontSize: 12,
    marginTop: 8
  },
  muted: {
    color: '#6b7280',
    fontSize: 12
  },
  box: {
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 12,
    padding: 10
  },
  profileEmail: {
    color: '#e5e7eb',
    fontSize: 14,
    fontWeight: '600'
  },
  profileLine: {
    color: '#9ca3af',
    fontSize: 12,
    marginTop: 2
  },
  walletRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#111827'
  },
  walletCurrency: {
    color: '#9ca3af',
    fontSize: 13
  },
  walletBalance: {
    color: '#e5e7eb',
    fontSize: 13
  },
  small: {
    color: '#9ca3af',
    fontSize: 12,
    marginBottom: 4
  },
  txRow: {
    marginTop: 6
  },
  txLine: {
    color: '#e5e7eb',
    fontSize: 13
  },
  txSub: {
    color: '#6b7280',
    fontSize: 11
  }
});