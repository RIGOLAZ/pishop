// src/pages/order-history/OrderHistory.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FaShoppingBag, 
  FaClock, 
  FaCheck, 
  FaShippingFast, 
  FaBox,
  FaSearch,
  FaFilter,
  FaTimes,
  FaEye
} from 'react-icons/fa';
import styles from "./OrderHistory.module.css";

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = () => {
    const savedOrders = JSON.parse(localStorage.getItem('user_orders') || '[]');
    setOrders(savedOrders);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'confirmed': return <FaClock className={styles.statusIcon} />;
      case 'preparing': return <FaBox className={styles.statusIcon} />;
      case 'shipped': return <FaShippingFast className={styles.statusIcon} />;
      case 'delivered': return <FaCheck className={styles.statusIcon} />;
      default: return <FaClock className={styles.statusIcon} />;
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'confirmed': return 'Confirmée';
      case 'preparing': return 'En préparation';
      case 'shipped': return 'Expédiée';
      case 'delivered': return 'Livrée';
      default: return 'Confirmée';
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'confirmed': return styles.statusConfirmed;
      case 'preparing': return styles.statusPreparing;
      case 'shipped': return styles.statusShipped;
      case 'delivered': return styles.statusDelivered;
      default: return styles.statusConfirmed;
    }
  };

  const filteredOrders = orders.filter(order => {
    const matchesFilter = filter === 'all' || order.status === filter;
    const matchesSearch = order.orderId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         order.txid.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  if (orders.length === 0) {
    return (
      <div className={styles.emptyContainer}>
        <div className={styles.emptyContent}>
          <div className={styles.emptyIcon}>
            <FaShoppingBag />
          </div>
          <h2>Votre historique est vide</h2>
          <p>Vous n'avez pas encore passé de commande.</p>
          <Link to="/" className={styles.continueShopping}>
            <FaShoppingBag />
            Découvrir nos produits
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>
          <FaShoppingBag />
          Mes Commandes
        </h1>
        <p className={styles.subtitle}>
          Suivez l'état de vos commandes
        </p>
      </div>

      {/* Filtres et recherche */}
      <div className={styles.controls}>
        <div className={styles.searchBox}>
          <FaSearch className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Rechercher une commande..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
          {searchTerm && (
            <button 
              className={styles.clearSearch}
              onClick={() => setSearchTerm('')}
            >
              <FaTimes />
            </button>
          )}
        </div>
        
        <div className={styles.filterTabs}>
          <button 
            className={`${styles.filterTab} ${filter === 'all' ? styles.active : ''}`}
            onClick={() => setFilter('all')}
          >
            Toutes ({orders.length})
          </button>
          <button 
            className={`${styles.filterTab} ${filter === 'confirmed' ? styles.active : ''}`}
            onClick={() => setFilter('confirmed')}
          >
            Confirmées
          </button>
          <button 
            className={`${styles.filterTab} ${filter === 'preparing' ? styles.active : ''}`}
            onClick={() => setFilter('preparing')}
          >
            En préparation
          </button>
          <button 
            className={`${styles.filterTab} ${filter === 'shipped' ? styles.active : ''}`}
            onClick={() => setFilter('shipped')}
          >
            Expédiées
          </button>
          <button 
            className={`${styles.filterTab} ${filter === 'delivered' ? styles.active : ''}`}
            onClick={() => setFilter('delivered')}
          >
            Livrées
          </button>
        </div>
      </div>

      {/* Liste des commandes */}
      <div className={styles.ordersList}>
        {filteredOrders.map((order) => (
          <div key={order.orderId} className={styles.orderCard}>
            <div className={styles.orderHeader}>
              <div className={styles.orderInfo}>
                <h3 className={styles.orderId}>Commande #{order.orderId}</h3>
                <span className={styles.orderDate}>
                  {new Date(order.date).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
              </div>
              <div className={`${styles.orderStatus} ${getStatusClass(order.status)}`}>
                {getStatusIcon(order.status)}
                <span>{getStatusText(order.status)}</span>
              </div>
            </div>

            <div className={styles.orderDetails}>
              <div className={styles.detailGrid}>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Transaction:</span>
                  <code className={styles.txid}>{order.txid}</code>
                </div>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Montant:</span>
                  <strong className={styles.amount}>{parseFloat(order.amount).toFixed(5)} π</strong>
                </div>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Articles:</span>
                  <span className={styles.itemsCount}>{order.items?.length || 0} article(s)</span>
                </div>
              </div>
            </div>

            {order.trackingNumber && (
              <div className={styles.trackingInfo}>
                <FaEye className={styles.trackingIcon} />
                <div className={styles.trackingContent}>
                  <span className={styles.trackingLabel}>Numéro de suivi:</span>
                  <strong className={styles.trackingNumber}>{order.trackingNumber}</strong>
                </div>
              </div>
            )}

            <div className={styles.orderFooter}>
              <Link to="/" className={styles.continueLink}>
                <FaShoppingBag />
                Nouvel achat
              </Link>
            </div>
          </div>
        ))}
      </div>

      {filteredOrders.length === 0 && (
        <div className={styles.noResults}>
          <FaSearch className={styles.noResultsIcon} />
          <h3>Aucune commande trouvée</h3>
          <p>Aucune commande ne correspond à votre recherche.</p>
        </div>
      )}
    </div>
  );
};

export default OrderHistory;