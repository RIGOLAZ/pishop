// src/pages/admin/AdminOrders.js
import React, { useState, useEffect } from 'react';
import { 
  FaBox, 
  FaShippingFast, 
  FaCheck, 
  FaEdit,
  FaSearch,
  FaFilter
} from 'react-icons/fa';
import styles from "./AdminOrders.module.css";

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [trackingNumber, setTrackingNumber] = useState('');

  useEffect(() => {
    loadAllOrders();
  }, []);

  const loadAllOrders = () => {
    // En production, ça viendrait d'une API
    const userOrders = JSON.parse(localStorage.getItem('user_orders') || '[]');
    setOrders(userOrders);
  };

  const updateOrderStatus = (orderId, newStatus, tracking = null) => {
    const updatedOrders = orders.map(order => {
      if (order.orderId === orderId) {
        const updatedOrder = { ...order, status: newStatus };
        if (tracking) {
          updatedOrder.trackingNumber = tracking;
        }
        return updatedOrder;
      }
      return order;
    });

    setOrders(updatedOrders);
    localStorage.setItem('user_orders', JSON.stringify(updatedOrders));
    setSelectedOrder(null);
    setTrackingNumber('');
  };

  const getStatusActions = (order) => {
    switch (order.status) {
      case 'confirmed':
        return (
          <button 
            onClick={() => updateOrderStatus(order.orderId, 'preparing')}
            className={styles.actionButton}
          >
            Marquer en préparation
          </button>
        );
      case 'preparing':
        return (
          <div className={styles.shippingActions}>
            <input
              type="text"
              placeholder="Numéro de suivi"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              className={styles.trackingInput}
            />
            <button 
              onClick={() => updateOrderStatus(order.orderId, 'shipped', trackingNumber)}
              className={styles.actionButton}
              disabled={!trackingNumber}
            >
              Marquer expédiée
            </button>
          </div>
        );
      case 'shipped':
        return (
          <button 
            onClick={() => updateOrderStatus(order.orderId, 'delivered')}
            className={styles.actionButton}
          >
            Marquer livrée
          </button>
        );
      default:
        return null;
    }
  };

  const filteredOrders = orders.filter(order => 
    filter === 'all' || order.status === filter
  );

  return (
    <div className={styles.adminContainer}>
      <div className={styles.adminHeader}>
        <h1><FaBox /> Administration des Commandes</h1>
        <p>Gérez et suivez les commandes clients</p>
      </div>

      <div className={styles.adminFilters}>
        <div className={styles.filterGroup}>
          <FaFilter className={styles.filterIcon} />
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="all">Toutes les commandes</option>
            <option value="confirmed">Confirmées</option>
            <option value="preparing">En préparation</option>
            <option value="shipped">Expédiées</option>
            <option value="delivered">Livrées</option>
          </select>
        </div>
      </div>

      <div className={styles.ordersGrid}>
        {filteredOrders.map((order) => (
          <div key={order.orderId} className={styles.adminOrderCard}>
            <div className={styles.orderHeader}>
              <h3>Commande #{order.orderId}</h3>
              <span className={`${styles.status} ${styles[order.status]}`}>
                {order.status}
              </span>
            </div>

            <div className={styles.orderInfo}>
              <p><strong>Transaction:</strong> {order.txid}</p>
              <p><strong>Montant:</strong> {parseFloat(order.amount).toFixed(5)} π</p>
              <p><strong>Date:</strong> {new Date(order.date).toLocaleString('fr-FR')}</p>
              {order.trackingNumber && (
                <p><strong>Suivi:</strong> {order.trackingNumber}</p>
              )}
            </div>

            <div className={styles.orderItems}>
              <h4>Articles:</h4>
              {order.items?.map((item, index) => (
                <div key={index} className={styles.item}>
                  {item.name} x {item.quantity}
                </div>
              ))}
            </div>

            <div className={styles.orderActions}>
              {getStatusActions(order)}
            </div>
          </div>
        ))}
      </div>

      {filteredOrders.length === 0 && (
        <div className={styles.noOrders}>
          <FaBox className={styles.noOrdersIcon} />
          <h3>Aucune commande trouvée</h3>
          <p>Aucune commande ne correspond aux filtres sélectionnés.</p>
        </div>
      )}
    </div>
  );
};

export default AdminOrders;