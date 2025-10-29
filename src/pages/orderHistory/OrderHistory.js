// src/pages/orderHistory/OrderHistory.jsx
import { useMemo, useState } from 'react';
import { FaBox, FaSearch, FaEye } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import useFetchCollection from '../../customHooks/useFetchCollection';
import { usePiAuth } from '../../hooks/usePiAuth';
import styles from './OrderHistory.module.css';

const STATUS_FLOW   = ['confirmed','preparing','shipped','delivered'];
const STATUS_ICONS  = { confirmed:'⏳', preparing:'📦', shipped:'🚚', delivered:'✅' };
const STATUS_LABELS = { confirmed:'Confirmée', preparing:'En préparation', shipped:'Expédiée', delivered:'Livrée' };
const STATUS_COLORS = {
  confirmed:  { bg:'#FFF3CD', text:'#856404' },
  preparing:  { bg:'#CCE5FF', text:'#004085' },
  shipped:    { bg:'#D1ECF1', text:'#0C5460' },
  delivered:  { bg:'#D4EDDA', text:'#155724' },
};

export default function OrderHistory() {
  const { piUser } = usePiAuth();
  const { data: rawOrders, isLoading } = useFetchCollection('orders');
  const [search, setSearch] = useState('');

  /* ----- débogage : à retirer en production ----- */
  console.log('🔍 piUser brut', piUser);
  console.log('📦 rawOrders (tous les docs)', rawOrders);

  /* ----- identifiant unique = username ----- */
  const userId   = piUser?.username || 'anon';
  const userMail = piUser?.username?.toLowerCase() || '';

  const orders = useMemo(() => {
    if (!Array.isArray(rawOrders)) return [];

    let list = rawOrders
      .map((o) => ({
        ...o,
        id:          o.id ?? o.orderId,
        orderAmount: Number(o.orderAmount || 0),
        cartItems:   Array.isArray(o.cartItems) ? o.cartItems : [],
        createdAt:   o.createdAt ?? new Date().toISOString(),
        orderStatus: o.orderStatus ?? 'confirmed',
      }))
      /* filtre principal : username (nouveau) ou userEmail (ancien) */
      .filter((o) => {
        if (o.userId === userId) return true;                       // nouveau format
        if (userMail && (o.userEmail || '').toLowerCase() === userMail) return true; // ancien
        return false;
      });

    /* barre de recherche */
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (o) =>
          o.orderId.toLowerCase().includes(q) ||
          (o.cartItems || []).some((i) => i.name?.toLowerCase().includes(q))
      );
    }
    return list;
  }, [rawOrders, search, userId, userMail]);

  const stepClass = (step, current) =>
    STATUS_FLOW.indexOf(step) <= STATUS_FLOW.indexOf(current) ? styles.active : '';

  if (isLoading) return <p className={styles.loading}>Chargement…</p>;

  if (!orders.length && !search) {
    return (
      <div className={styles.emptyCart}>
        <div className={styles.emptyContent}>
          <div className={styles.emptyIcon}><FaBox /></div>
          <h2>Votre historique est vide</h2>
          <p>Vous n'avez pas encore passé de commande.</p>
          <Link to="/" className={styles.continueShopping}>
            <FaBox /> Découvrir nos produits
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.topBar}>
        <h1><FaBox /> Mes commandes</h1>
        <p className={styles.itemsCount}>{orders.length} commande(s)</p>
        <div className={styles.searchBox}>
          <FaSearch className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Rechercher une commande..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.searchInput}
          />
        </div>
      </div>

      <div className={styles.content}>
        <section className={styles.list}>
          {orders.map((o) => (
            <article key={o.id} className={styles.orderCard}>
              <div className={styles.left}>
                <img src={o.cartItems[0]?.imageURL} alt={o.cartItems[0]?.name} />
                <div className={styles.info}>
                  <h3>#{o.orderId}</h3>
                  <p>{new Date(o.createdAt).toLocaleDateString('fr-FR')}</p>
                  <p>{o.orderAmount.toFixed(5)} π</p>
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
                <span
                  className={styles.statusBadge}
                  style={{
                    backgroundColor: STATUS_COLORS[o.orderStatus]?.bg,
                    color: STATUS_COLORS[o.orderStatus]?.text,
                  }}
                >
                  {STATUS_LABELS[o.orderStatus]}
                </span>
              </div>
            </article>
          ))}

          {!orders.length && search && (
            <div className={styles.empty}>
              <FaBox className={styles.emptyIcon} />
              <h2>Aucun résultat</h2>
              <p>Aucune commande ne correspond à votre recherche.</p>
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