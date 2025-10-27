import { useMemo } from 'react';
import useFetchCollection from '../../../src/customHooks/useFetchCollection';
import { usePiAuth } from '../../hooks/usePiAuth';
import styles from './OrderHistory.module.css';
import { FaBox, FaEye } from 'react-icons/fa';
import { Link } from 'react-router-dom';

const STATUS_FLOW   = ['confirmed','preparing','shipped','delivered'];
const STATUS_ICONS  = { confirmed:'⏳', preparing:'📦', shipped:'🚚', delivered:'✅' };
const STATUS_LABELS = { confirmed:'Confirmée', preparing:'En préparation', shipped:'Expédiée', delivered:'Livrée' };
// ❗️Ajoutez ce bloc
const STATUS_COLORS = {
  confirmed:  { bg: '#FFF3CD', text: '#856404' },
  preparing:  { bg: '#CCE5FF', text: '#004085' },
  shipped:    { bg: '#D1ECF1', text: '#0C5460' },
  delivered:  { bg: '#D4EDDA', text: '#155724' },
  };
export default function OrderHistory() {
  const { piUser } = usePiAuth();
  const userId = piUser?.uid ? `user_${piUser.uid}` : 'anon';
  const { data: rawOrders, isLoading } = useFetchCollection('orders');

  const orders = useMemo(() => {
    if (!Array.isArray(rawOrders)) return [];
    return rawOrders
      .map((o) => ({
        ...o,
        userId:      String(o.userId || 'anon').trim(),
        orderAmount: Number(o.orderAmount || 0),
        cartItems:   Array.isArray(o.cartItems)   ? o.cartItems   : [],
        createdAt:   o.createdAt ?? new Date().toISOString(),
        orderStatus: o.orderStatus ?? 'confirmed',
        txid:        o.txid ?? '',
      }))
      .filter((o) => o.userId === userId);
  }, [rawOrders, userId]);

  const stepClass = (step, current) =>
    STATUS_FLOW.indexOf(step) <= STATUS_FLOW.indexOf(current) ? styles.active : '';

  if (isLoading) return <p className={styles.loading}>Chargement…</p>;

  return (
    <div className={styles.container}>
      <h1><FaBox /> Mes commandes</h1>
      <p className={styles.itemsCount}>{orders.length} commande(s)</p>
      <div className={styles.content}>       <section className={styles.list}>
          {orders.map((o) => (
            <article key={o.orderId} className={styles.orderCard}>
              <div className={styles.left}>
                <img src={o.cartItems[0]?.imageURL} alt={o.cartItems[0]?.name} />
                <div className={styles.info}>
                  <h3>#{o.orderId}</h3>
                  <p>{new Date(o.createdAt).toLocaleDateString('fr-FR')}</p>
                  <p>{Number(o.orderAmount).toFixed(5)} π</p>
                </div>
              </div>

              <div className={styles.middle}>
                <div className={styles.stepBar}>
                  {STATUS_FLOW.map((s) => (
                    <div
                      key={s}
                      className={`${styles.step} ${stepClass(s, o.orderStatus)}`}
                      title={STATUS_LABELS[s]}
                      >
                      {STATUS_ICONS[s]}
                    </div>
                  ))}
                </div>
              </div>

              <div className={styles.right}>
                <Link to={`/order-details/${o.id}`} className={styles.detailLink}>
                  <FaEye /> Voir détails
                </Link>
                <span className={styles.statusBadge} style={{ background: STATUS_COLORS[o.orderStatus]?.bg, color: STATUS_COLORS[o.orderStatus]?.text }}>
                  {STATUS_LABELS[o.orderStatus]}
                </span>
              </div>
            </article>
          ))}

          {!orders.length && (
            <div className={styles.empty}>
              <FaBox className={styles.emptyIcon} />
              <h2>Votre historique est vide</h2>
              <Link to="/">Découvrir les produits</Link>
            </div>
          )}
        </section>

        <aside className={styles.summary}>
          <div className={styles.summaryCard}>
            <h2>Résumé</h2>
            <div className={styles.summaryDetails}>
              <div className={styles.summaryRow}>
                <span>Total commandes</span>
                <span>{orders.length}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Montant total</span>
                <span>{orders.reduce((a, o) => a + o.orderAmount, 0).toFixed(5)} π</span>
              </div>
            </div>
            <Link to="/" className={styles.continueLink}>
              Continuer mes achats
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}