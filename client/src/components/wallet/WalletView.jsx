import { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowUpRight, BadgeCheck, Coins, CreditCard, Crown, History, Wallet as WalletIcon } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Button, Card, CardBody, CardHeader } from '../ui';
import './wallet.css';

const money = (n) => `${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} EGP`;
const date = (d) => new Date(d).toLocaleString();

export default function WalletView({ currentUser, onRefresh, showToast }) {
  const [wallet, setWallet] = useState({ walletBalance: 0, credits: currentUser.credits || 20, totalEarnings: 0, transactions: [], premiumUntil: null, platformRevenue: 0 });
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const load = async () => { try { setWallet(await api.getWallet()); setError(''); } catch (e) { setError(e.message); } };
  useEffect(() => { load(); }, []);
  const run = async (key, action) => {
    setBusy(key); setError('');
    try { const result = await action(); showToast(result.message || 'Wallet updated successfully.', 'success'); await load(); await onRefresh(); }
    catch (e) { setError(e.message); showToast(e.message, 'error'); }
    finally { setBusy(''); }
  };
  return <div className="wallet-page">
    <div className="wallet-heading"><div><p className="wallet-eyebrow">SKILL SWAP FINANCE</p><h2>Wallet & Business</h2><p>Track your money, Credits, teaching income and Premium membership.</p></div><Badge tone="warning" appearance="soft">Demo payment mode</Badge></div>
    <div className="wallet-summary-grid">
      <Card className="wallet-balance-card"><CardBody><span className="wallet-icon"><WalletIcon size={20}/></span><p>Available wallet balance</p><strong>{money(wallet.walletBalance)}</strong><small>Used for paid session bookings and add-ons</small></CardBody></Card>
      <Card><CardBody><span className="wallet-icon credits"><Coins size={20}/></span><p>Skill Credits</p><strong>{Number(wallet.credits || 0).toLocaleString()}</strong><small>Spend 10 Credits to request a Credits session</small></CardBody></Card>
      <Card><CardBody><span className="wallet-icon earnings"><ArrowDownToLine size={20}/></span><p>Your teaching earnings</p><strong>{money(wallet.totalEarnings)}</strong><small>90% provider payout from completed paid sessions</small></CardBody></Card>
      <Card><CardBody><span className="wallet-icon earnings"><BadgeCheck size={20}/></span><p>Platform revenue (demo)</p><strong>{money(wallet.platformRevenue)}</strong><small>10% session fees + Premium subscriptions</small></CardBody></Card>
    </div>
    {error && <div className="wallet-error" role="alert">{error}</div>}
    <div className="wallet-columns">
      <div className="wallet-main-column">
        <Card><CardHeader title="Add wallet funds" description="Test top-ups only. No real card is charged."/><CardBody><div className="wallet-action-grid">{[100,250,500,1000].map(amount => <Button key={amount} variant="secondary" disabled={!!busy} onClick={() => run(`fund${amount}`, () => api.addDemoFunds(amount))}>{busy === `fund${amount}` ? 'Adding…' : `+ ${amount} EGP`}</Button>)}</div><p className="wallet-footnote">In production, these buttons will be replaced with a verified Visa / Mastercard checkout through a payment gateway.</p></CardBody></Card>
        <Card><CardHeader title="Buy Skill Credits" description="Credits let you learn from other members without paying per session."/><CardBody><div className="wallet-product-grid">{[{credits:50,price:50},{credits:120,price:100},{credits:300,price:200}].map(x=><div className="wallet-product" key={x.credits}><Coins size={20}/><strong>{x.credits} Credits</strong><span>{money(x.price)}</span><Button size="sm" disabled={!!busy} onClick={() => run(`credits${x.credits}`, () => api.buyCredits(x.credits))}>{busy === `credits${x.credits}` ? 'Processing…' : 'Buy bundle'}</Button></div>)}</div></CardBody></Card>
        <Card><CardHeader title="Skill Swap Premium" description="Support the platform and unlock a Premium membership." action={<Badge tone="brand">99 EGP / 30 days</Badge>}/><CardBody className="wallet-premium"><div><Crown size={25}/><div><strong>{wallet.premiumUntil && new Date(wallet.premiumUntil) > new Date() ? 'Premium is active' : 'Become a Premium member'}</strong><p>{wallet.premiumUntil ? `Membership until ${new Date(wallet.premiumUntil).toLocaleDateString()}` : 'A demo subscription can be activated using your wallet balance.'}</p></div></div><Button disabled={!!busy} onClick={() => run('premium', () => api.activatePremium())}>{busy === 'premium' ? 'Activating…' : 'Activate Premium — 99 EGP'}</Button></CardBody></Card>
      </div>
      <Card className="wallet-transactions"><CardHeader title="Transaction history" description="Your latest wallet and Credits activity." action={<History size={18}/>}/><CardBody>{wallet.transactions.length ? <div className="wallet-tx-list">{wallet.transactions.map(t=><div className="wallet-tx" key={t.id}><span className={`wallet-tx-icon ${Number(t.amount)<0?'out':'in'}`}>{Number(t.amount)<0?<ArrowUpRight size={16}/>:<ArrowDownToLine size={16}/>}</span><div className="wallet-tx-copy"><strong>{t.description}</strong><small>{date(t.createdAt)} · {t.status.replaceAll('_',' ')}</small></div><b className={Number(t.amount)<0?'negative':'positive'}>{t.currency === 'Credits' ? `${t.amount} Credits` : money(t.amount)}</b></div>)}</div> : <div className="wallet-empty"><CreditCard size={25}/><strong>No transactions yet</strong><span>Your payments, purchases and teaching payouts will appear here.</span></div>}</CardBody></Card>
    </div>
    <div className="wallet-business-note"><BadgeCheck size={18}/><span><strong>How Skill Swap earns:</strong> 10% commission on completed Paid Sessions + Premium subscriptions + Credits bundles. For a 100 EGP session, the provider receives 90 EGP and the platform earns 10 EGP.</span></div>
  </div>;
}
