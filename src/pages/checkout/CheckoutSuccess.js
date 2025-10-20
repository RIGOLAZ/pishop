// src/pages/checkout-success/CheckoutSuccess.js
import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { FaCheckCircle, FaShoppingBag } from 'react-icons/fa';
import styles from "./CheckoutSuccess.module.css";

const CheckoutSuccess = () => {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('order');
  const txid = searchParams.get('txid');
  const amount = searchParams.get('amount');

  // Sauvegarder la commande immédiatement au chargement de la page
  React.useEffect(() => {
    if (orderId && txid && amount) {
      const orderData = {
        orderId,
        txid,
        amount: parseFloat(amount),
        status: 'confirmed',
        date: new Date().toISOString(),
        items: JSON.parse(localStorage.getItem(`cart_items_${orderId}`) || '[]')
      };
      
      // Sauvegarder dans localStorage
      const existingOrders = JSON.parse(localStorage.getItem('user_orders') || '[]');
      const updatedOrders = [orderData, ...existingOrders];
      localStorage.setItem('user_orders', JSON.stringify(updatedOrders));
      
      // Nettoyer les données temporaires
      localStorage.removeItem(`cart_items_${orderId}`);
    }
  }, [orderId, txid, amount]);

  const formattedAmount = amount ? parseFloat(amount).toFixed(5) : '0.00000';

  return (
    <div className={styles.successContainer}>
      <div className={styles.successContent}>
        <FaCheckCircle className={styles.successIcon} />
        <h1>Paiement Réussi !</h1>
        <p className={styles.successMessage}>
          Merci pour votre achat. Votre commande a été traitée avec succès.
        </p>
        
        <div className={styles.orderDetails}>
          <h3>Détails de la commande</h3>
          <div className={styles.detailRow}>
            <span>Numéro de commande:</span>
            <strong>{orderId || 'Non disponible'}</strong>
          </div>
          <div className={styles.detailRow}>
            <span>Transaction:</span>
            <code className={styles.txid}>{txid || 'En attente...'}</code>
          </div>
          <div className={styles.detailRow}>
            <span>Montant payé:</span>
            <strong>{formattedAmount} π</strong>
          </div>
        </div>

        <div className={styles.successActions}>
          <Link to="/" className={styles.continueShopping}>
            <FaShoppingBag />
            Continuer les achats
          </Link>
          <Link to="/order-history" className={styles.viewOrders}>
            Voir mes commandes
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CheckoutSuccess;