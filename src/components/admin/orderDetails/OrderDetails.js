import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import useFetchDocument from "../../../customHooks/useFetchDocument";
import styles from "./OrderDetails.module.css";
import { currency } from "../../../pages";

const formatDate = (iso) => {
  if (!iso) return "Date inconnue";
  return new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const OrderDetails = () => {
  const { id } = useParams();
  const { document } = useFetchDocument("orders", id);
  const [order, setOrder] = useState(null);

  useEffect(() => {
    setOrder(document);
  }, [document]);

  if (!order) {
    return (
      <section className="container">
        <p>Commande introuvable.</p>
        <Link to="/order-history">&larr; Retour à mes commandes</Link>
      </section>
    );
  }

  const address = order.shippingAddress || {};
  const items = order.cartItems || [];

  return (
    <section className={`container ${styles.table}`}>
      <h2>Détails de la commande</h2>
      <Link to="/order-history">&larr; Retour à mes commandes</Link>
      <br />
      <br />

      <p><b>ID commande :</b> {order.orderId || id}</p>
      <p><b>Montant :</b> {currency} {order.orderAmount?.toFixed(5) || '0.00000'}</p>
      <p><b>Statut :</b> {order.orderStatus || 'Inconnu'}</p>
      <p><b>TxID :</b> {order.txid || 'Non disponible'}</p>
      <p><b>Date :</b> {formatDate(order.createdAt)}</p>

      <div className={styles.section}>
        <h3>Adresse de livraison</h3>
        <p>{address.line1 || 'Non renseignée'}</p>
        {address.line2 && <p>{address.line2}</p>}
        <p>{address.city || ''} {address.postalCode || ''}</p>
        <p>{address.country || ''}</p>
      </div>

      <h3>Articles</h3>
      {items.length === 0 ? (
        <p>Aucun article dans cette commande.</p>
      ) : (
        <table className={styles.orderTable}>
          <thead>
            <tr>
              <th>#</th>
              <th>Produit</th>
              <th>Prix</th>
              <th>Qté</th>
              <th>Total</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr key={item.id}>
                <td>{idx + 1}</td>
                <td>
                  <p><b>{item.name}</b></p>
                  <img src={item.imageURL} alt={item.name} style={{ width: 100 }} />
                </td>
                <td>{currency} {item.price}</td>
                <td>{item.cartQuantity}</td>
                <td>{currency} {(item.price * item.cartQuantity).toFixed(5)}</td>
                <td>
                  <Link to={`/review-product/${item.id}`}>
                    <button className="--btn --btn-primary">Review Product</button>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
};

export default OrderDetails;