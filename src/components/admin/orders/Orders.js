// src/components/admin/orders/Orders.jsx
import { useState, useMemo } from 'react';
import useFetchCollection from '../../../../src/customHooks/useFetchCollection';
import styles from './Orders.module.css';
import { FaBox, FaSearch } from 'react-icons/fa';
import axios from 'axios';

/* ---------- CONFIG ---------- */
const FUNCTIONS_URL = (process.env.REACT_APP_FUNCTIONS_URL ||
                      'https://us-central1-ecomm-f0ae6.cloudfunctions.net').trim();

const STATUS_FLOW   = ['confirmed','preparing','shipped','delivered'];
const STATUS_LABELS = {
  confirmed:  'Confirmée',
  preparing:  'En préparation',
  shipped:    'Expédiée',
  delivered:  'Livrée',
};
const STATUS_ICONS  = {
  confirmed:  '⏳',
  preparing:  '📦',
  shipped:    '🚚',
  delivered:  '✅',
};
const STATUS_COLORS = {
  confirmed:  { bg: '#FFF3CD', text: '#856404' },
  preparing:  { bg: '#CCE5FF', text: '#004085' },
  shipped:    { bg: '#D1ECF1', text: '#0C5460' },
  delivered:  { bg: '#D4EDDA', text: '#155724' },
};

/* ---------- COMPOSANT ---------- */
export default function Orders() {
  const { data: rawOrders, isLoading } = useFetchCollection('orders');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');
  const [filterStatus, setFilterStatus] = useState('all');

  /* ---------- données filtrées / triées ---------- */
  const orders = useMemo(() => {
    let list = (rawOrders || []).filter((o) => o.orderId);
    /*1. Barre de recherche */
     /* 1. barre de recherche */
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (o) =>
          o.orderId.toLowerCase().includes(q) ||
          (o.userEmail || '').toLowerCase().includes(q) ||
          (o.cartItems || []).some((i) => i.name?.toLowerCase().includes(q))
      );
    }
    if (filterStatus !== 'all') list = list.filter((o) => o.orderStatus === filterStatus);
    list.sort((a, b) => {
      const v1 = a[sortKey] ?? '';
      const v2 = b[sortKey] ?? '';
      return sortDir === 'asc' ? (v1 > v2 ? 1 : -1) : (v1 < v2 ? 1 : -1);
    });
    return list;
  }, [rawOrders, search, filterStatus, sortKey, sortDir]);

  /* ---------- KPI ---------- */
  const stats = useMemo(() => {
    const total = orders.length;
    const delivered = orders.filter((o) => o.orderStatus === 'delivered').length;
    const processing = total - delivered;
    const amount = orders.reduce((a, o) => a + (Number(o.orderAmount) || 0), 0);
    return { total, delivered, processing, amount };
  }, [orders]);

  /* ---------- changement d’étape ---------- */
  const handleStatusChange = async (order, newStatus) => {
    if (STATUS_FLOW.indexOf(newStatus) < STATUS_FLOW.indexOf(order.orderStatus)) return;
    try {
      await axios.post(`${FUNCTIONS_URL}/updateOrderStatus`, {
        orderId: order.orderId,
        newStatus,
      });
      alert(`Statut mis à jour : ${STATUS_LABELS[newStatus]}`);
    } catch (err) {
  console.error(err.response?.data || err.message);
  alert('Erreur serveur');
}
  };

  /* ---------- rendu ---------- */
  if (isLoading) return <p className={styles.loading}>Chargement…</p>;

  return (
    <div className={styles.container}>
      <div className={styles.topBar}>
         <h1><FaBox /> Gestion des commandes</h1>
        <p>{stats.total} commande(s)</p>
        <div className={styles.searchBox}>
          <FaSearch className={styles.searchIcon} />
          {/* BARRE DE RECHERCHE */}
          <input
            type="text"
            placeholder="Rechercher une commande..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        <div className={styles.chips}>
          <button
            className={`${styles.chip} ${filterStatus === 'all' ? styles.active : ''}`}
            onClick={() => setFilterStatus('all')}
          >
            Toutes
          </button>
          {STATUS_FLOW.map((s) => (
            <button
              key={s}
              className={`${styles.chip} ${filterStatus === s ? styles.active : ''}`}
              onClick={() => setFilterStatus(s)}
            >
              {STATUS_LABELS[s]}
            </button>
          ))}
        </div>

        <div className={styles.kpis}>
          <div className={styles.kpi} style={{ '--color': '#f46624' }}>
            <span className={styles.kpiVal}>{stats.processing}</span>
            <span className={styles.kpiLbl}>En cours</span>
          </div>
          <div className={styles.kpi} style={{ '--color': '#27ae60' }}>
            <span className={styles.kpiVal}>{stats.delivered}</span>
            <span className={styles.kpiLbl}>Livrées</span>
          </div>
          <div className={styles.kpi} style={{ '--color': '#004085' }}>
            <span className={styles.kpiVal}>{stats.amount.toFixed(2)} π</span>
            <span className={styles.kpiLbl}>CA</span>
          </div>
        </div>
      </div>

      <div className={styles.content}>
        <section className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th onClick={() => { setSortKey('orderId'); setSortDir((d) => (d === 'asc' ? 'desc' : 'asc')); }}>
                  Commande {sortKey === 'orderId' && (sortDir === 'asc' ? '▲' : '▼')}
                </th>
                <th>Client</th>
                <th onClick={() => { setSortKey('orderAmount'); setSortDir((d) => (d === 'asc' ? 'desc' : 'asc')); }}>
                  Montant {sortKey === 'orderAmount' && (sortDir === 'asc' ? '▲' : '▼')}
                </th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.orderId}>
                  <td>
                    <div className={styles.cellId}>#{o.orderId}</div>
                    <div className={styles.cellDate}>{new Date(o.createdAt).toLocaleDateString('fr-FR')}</div>
                  </td>
                  <td>{o.userEmail || 'anon'}</td>
                  <td>{Number(o.orderAmount || 0).toFixed(5)} π</td>
                  <td>
                    <span className={styles.statusBadge} style={STATUS_COLORS[o.orderStatus]}>
                      {STATUS_LABELS[o.orderStatus]}
                    </span>
                  </td>
                  <td>
                    <div className={styles.stepButtons}>
                      {STATUS_FLOW.map((st) => (
                        <button
                          key={st}
                          className={`${styles.stepBtn} ${o.orderStatus === st ? styles.active : ''}`}
                          onClick={() => handleStatusChange(o, st)}
                          disabled={STATUS_FLOW.indexOf(st) < STATUS_FLOW.indexOf(o.orderStatus)}
                          title={STATUS_LABELS[st]}
                        >
                          {STATUS_ICONS[st]}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!orders.length && (
            <div className={styles.empty}>
              <FaBox className={styles.emptyIcon} />
              <p>Aucune commande pour ce filtre</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}