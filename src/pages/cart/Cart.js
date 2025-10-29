import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";
import { usePiPayment } from "../../hooks/usePiPayment.js";
import { usePiAuth } from "../../hooks/usePiAuth.js";

import { currency } from "..";
import { usePiDetection } from "../../hooks/usePiDetection.js";
import { INCREMENT_ORDER_STATS } from "../../redux/slice/authSlice";
import {
  ADD_TO_CART,
  CALCULATE_SUBTOTAL,
  CALCULATE_TOTAL_QUANTITY,
  CLEAR_CART,
  DECREASE_CART,
  REMOVE_FROM_CART,
  SAVE_URL,
  selectCartItems,
  selectCartTotalAmount,
  selectCartTotalQuantity,
} from "../../redux/slice/cartSlice.js";

import styles from "./Cart.module.css";
import {
  FaTrashAlt,
  FaPlus,
  FaMinus,
  FaShoppingBag,
  FaTimes,
  FaExclamationTriangle,
  FaLock,
  FaUserCheck,
} from "react-icons/fa";
import { Link } from "react-router-dom";

/* ---------------------------------------------------------
   1.  CONFIG AXIOS
-----------------------------------------------------------*/
const FUNCTIONS_URL = "https://us-central1-ecomm-f0ae6.cloudfunctions.net";
const ax = axios.create({ timeout: 20000 });

/* ---------------------------------------------------------
   2.  CALLBACKS PI (noms officiels)
-----------------------------------------------------------*/
const onReadyForServerApproval = (paymentId) =>
  ax.post(`${FUNCTIONS_URL}/onReadyForServerApproval`, { paymentId });

const onReadyForServerCompletion = (paymentId, txid) =>
  ax.post(`${FUNCTIONS_URL}/onReadyForServerCompletion`, { paymentId, txid });

// 🔥 CORRECTION: Gestion robuste de l'annulation
const onCancel = async (paymentId) => {
  console.log('❌ Paiement annulé côté client:', paymentId);
  try {
    await ax.post(`${FUNCTIONS_URL}/onCancel`, { paymentId });
    console.log('✅ Annulation signalée au serveur');
  } catch (error) {
    // Ne pas bloquer l'utilisateur en cas d'erreur serveur
    console.warn('⚠️ Serveur d\'annulation injoignable, continuation...', error.message);
  }
};


/* ---------------------------------------------------------
   3.  COMPOSANT CART
-----------------------------------------------------------*/
const Cart = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isPiBrowser } = usePiDetection();
  const cartItems = useSelector(selectCartItems);
  const cartTotalAmount = useSelector(selectCartTotalAmount);
  const cartTotalQuantity = useSelector(selectCartTotalQuantity);

  const [piLoading, setPiLoading] = useState(false);
  const [incompletePayments, setIncompletePayments] = useState([]);

  // Hooks Pi Network
  const {
    isProcessing,
    paymentError,
    piEnvironment,
  } = usePiPayment();
  
  const {
    isAuthenticated,
    syncWithSDK,
    piUser,
    authenticatePi
  } = usePiAuth();

  // Variables de debug (calculées à chaque rendu)
  const sdkReallyLoaded = typeof window.Pi !== 'undefined';
  const createPaymentAvailable = sdkReallyLoaded && typeof window.Pi.createPayment === 'function';
  const authenticateAvailable = sdkReallyLoaded && typeof window.Pi.authenticate === 'function';
  const hostname = window.location.hostname;
  const isProduction = hostname === 'sapi.etralis.com';

  /* -----------------------------------------------------
     CORRECTION: onIncompletePaymentFound DANS LE COMPOSANT
  -------------------------------------------------------*/
  const onIncompletePaymentFound = async (payment) => {
    console.warn("🔍 Pi incomplet trouvé", payment);
    
    try {
      // Ajouter aux paiements incomplets pour affichage
      setIncompletePayments(prev => [...prev, {
        id: payment.identifier,
        amount: payment.amount,
        status: payment.status,
        timestamp: new Date().toISOString()
      }]);

      // Notifier l'utilisateur
      toast.warning(`Paiement incomplet détecté: ${payment.amount} π`, {
        position: "bottom-right",
        autoClose: 5000
      });

      // Envoyer au serveur
      await ax.post(`${FUNCTIONS_URL}/onIncompletePaymentFound`, { 
        payment,
        user: piUser?.username || 'unknown',
        timestamp: new Date().toISOString()
      });
      
      console.log("✅ Paiement incomplet signalé au serveur");
      
    } catch (error) {
      console.error("❌ Erreur signalement paiement incomplet:", error);
      toast.error("Erreur traitement paiement incomplet");
    }
  };

  /* -----------------------------------------------------
     INITIALISATION SDK PI avec onIncompletePaymentFound
  -------------------------------------------------------*/
  useEffect(() => {
    if (!window.Pi) {
      console.log('⏳ En attente du SDK Pi...');
      return;
    }

    console.log('🔐 Initialisation SDK Pi avec gestion des paiements incomplets');
    
    // Initialiser le SDK Pi
    window.Pi.init({ 
      version: "2.0", 
      sandbox: !isProduction 
    });

    // Authentifier avec gestion des paiements incomplets
    const initializePiWithIncompletePayments = async () => {
      try {
        console.log('🔄 Authentification Pi avec détection paiements incomplets...');
        
        const auth = await window.Pi.authenticate(
          ["username", "payments"],
          onIncompletePaymentFound // ← MAINTENANT FONCTIONNE CORRECTEMENT
        );
        
        console.log('✅ SDK Pi initialisé avec gestion des paiements incomplets');
        
        if (auth.user) {
          console.log('👤 Utilisateur Pi détecté:', auth.user.username);
        }
        
      } catch (error) {
        console.error("❌ Initialisation SDK Pi échouée:", error);
      }
    };

    initializePiWithIncompletePayments();
  }, [isProduction]); // Dépendance sur l'environnement

  // Synchronisation automatique avec le SDK
  useEffect(() => {
    console.log('🔄 Cart - Synchronisation avec SDK Pi');
    syncWithSDK?.();
  }, [syncWithSDK]);

  // Calcul du panier
  useEffect(() => {
    dispatch(CALCULATE_SUBTOTAL());
    dispatch(CALCULATE_TOTAL_QUANTITY());
    dispatch(SAVE_URL(""));
  }, [cartItems, dispatch]);

  // Diagnostic amélioré
  useEffect(() => {
    console.log('🔍 DIAGNOSTIC CART COMPLET:');
    console.log('- SDK Pi disponible:', sdkReallyLoaded);
    console.log('- createPayment disponible:', createPaymentAvailable);
    console.log('- Authentifié:', isAuthenticated);
    console.log('- Utilisateur:', piUser?.username);
    console.log('- Pi Browser détecté:', isPiBrowser);
    console.log('- Environnement Pi:', piEnvironment);
    console.log('- Paiements incomplets:', incompletePayments.length);
  }, [isAuthenticated, piUser, isPiBrowser, piEnvironment, sdkReallyLoaded, createPaymentAvailable, incompletePayments]);

  /* -----------------------------------------------------
     4.  FONCTIONS MÉTIER
  -------------------------------------------------------*/
  const generateOrderId = () =>
    `SAPI_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

  const saveOrder = (order) => {
    const orders = JSON.parse(localStorage.getItem("sapi_orders") || "[]");
    orders.unshift(order);
    localStorage.setItem("sapi_orders", JSON.stringify(orders));
  };

  const increaseCart = (cart) => {
    dispatch(ADD_TO_CART(cart));
    toast.success(`${cart.name} ajouté`, { position: "bottom-right", autoClose: 2000 });
  };

  const decreaseCart = (cart) => {
    dispatch(DECREASE_CART(cart));
    toast.info(`Quantité réduite`, { position: "bottom-right", autoClose: 2000 });
  };

  const removeFromCart = (cart) => {
    dispatch(REMOVE_FROM_CART(cart));
    toast.error(`${cart.name} retiré`, { position: "bottom-right", autoClose: 2000 });
  };

  const clearCart = () => {
    dispatch(CLEAR_CART());
    toast.info("Panier vidé", { position: "bottom-right", autoClose: 2000 });
  };

  /* -----------------------------------------------------
     5.  PAIEMENT PI - CORRIGÉ
  -------------------------------------------------------*/
  const handlePiPayment = async () => {
  if (!isPiBrowser) {
    toast.error("Ouvre dans Pi Browser");
    return;
  }

  setPiLoading(true);

  // Générer l'ID de commande MAINTENANT pour l'annulation
  const orderId = generateOrderId();

  try {
    console.log('🔍 ÉTAT COMPLET AU MOMENT DU CLIC:', {
      isAuthenticated,
      piUser,
      piUserUsername: piUser?.username,
      timestamp: new Date().toISOString()
    });

    if (!isAuthenticated) {
      await authenticatePi();
    }

    const paymentData = {
      amount: cartTotalAmount,
      memo: `Commande SAPI - ${orderId}`,
      metadata: { orderId, items: cartItems }
    };

    const callbacks = {
      onReadyForServerApproval,
      onReadyForServerCompletion: async (paymentId, txid) => {
        console.log('✅ Paiement complété - paymentId:', paymentId, 'txid:', txid);
        
        try {
          await onReadyForServerCompletion(paymentId, txid);
        } catch (error) {
          console.error('❌ Erreur completion serveur:', error);
        }

        // CRÉATION COMMANDE APRÈS PAIEMENT RÉUSSI
        console.log('👤 Données piUser pour commande:', piUser);

        const orderForAdmin = {
          orderId,
          userId: piUser?.uid || piUser?.username || 'anon',
          userName: piUser?.username || piUser?.uid || 'anon',
          userEmail: piUser?.email || piUser?.username || 'anon',
          cartItems: cartItems.map((i) => ({
            id: i.id,
            name: i.name,
            price: i.price,
            cartQuantity: i.cartQuantity,
            imageURL: i.imageURL,
          })),
          orderAmount: cartTotalAmount,
          orderStatus: 'completed',
          paymentMethod: 'pi_network',
          txid,
          paymentId,
          shippingAddress: {
            line1: "Hotel de l'air-Bonapriso",
            city: "Douala",
            postalCode: "3578",
            country: "Cameroon",
          },
          createdAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
        };

        console.log('🛒 COMMANDE FINALE:', {
          orderId,
          userName: orderForAdmin.userName,
          userEmail: orderForAdmin.userEmail
        });

        try {
          await axios.post(`${FUNCTIONS_URL}/createOrder`, orderForAdmin);
          console.log('✅ Commande enregistrée dans Firestore');
        } catch (firestoreError) {
          console.error('❌ Erreur Firestore:', firestoreError);
        }

        // SAUVEGARDE LOCALE POUR ORDER HISTORY
        saveOrder(orderForAdmin);
        
        // NETTOYAGE ET REDIRECTION
        dispatch(CLEAR_CART());
        dispatch(INCREMENT_ORDER_STATS({ amount: cartTotalAmount }));
        localStorage.setItem(`cart_items_${orderId}`, JSON.stringify(cartItems));
        navigate(`/checkout-success?order=${orderId}&amount=${cartTotalAmount}&txid=${txid}`);
      },
      
      // 🔥 CORRECTION: Gestion d'annulation robuste
      onCancel: async (paymentId) => {
        console.log('❌ Paiement annulé par l\'utilisateur:', paymentId);
        
        // 1. Notifier l'utilisateur IMMÉDIATEMENT
        toast.info('Paiement annulé', { 
          position: "bottom-right",
          autoClose: 3000 
        });
        
        // 2. Réinitialiser l'état de chargement
        setPiLoading(false);
        
        // 3. Essayer de notifier le serveur (sans bloquer)
        setTimeout(async () => {
          try {
            await onCancel(paymentId);
            console.log('✅ Annulation traitée');
          } catch (serverError) {
            console.warn('⚠️ Serveur d\'annulation injoignable, mais annulation traitée côté client');
          }
        }, 100);
        
        // 4. Optionnel: Sauvegarder l'annulation localement
        const cancelledOrder = {
          orderId,
          paymentId,
          status: 'cancelled',
          amount: cartTotalAmount,
          cancelledAt: new Date().toISOString(),
          user: piUser?.username || 'unknown'
        };
        
        // Sauvegarder pour debug
        const cancelledOrders = JSON.parse(localStorage.getItem('sapi_cancelled_orders') || '[]');
        cancelledOrders.unshift(cancelledOrder);
        localStorage.setItem('sapi_cancelled_orders', JSON.stringify(cancelledOrders));
      },
      
      onError: (error, payment) => {
        console.error('💥 Erreur paiement:', error, payment);
        toast.error(`Erreur: ${error.message}`);
        setPiLoading(false);
        
        // Sauvegarder l'erreur pour debug
        const failedPayment = {
          orderId,
          error: error.message,
          paymentData: payment,
          failedAt: new Date().toISOString()
        };
        
        const failedPayments = JSON.parse(localStorage.getItem('sapi_failed_payments') || '[]');
        failedPayments.unshift(failedPayment);
        localStorage.setItem('sapi_failed_payments', JSON.stringify(failedPayments));
      }
    };

    console.log('🚀 Lancement du paiement Pi...');
    await window.Pi.createPayment(paymentData, callbacks);
    
  } catch (error) {
    console.error('❌ Erreur handlePiPayment:', error);
    toast.error(`Échec: ${error.message}`);
    setPiLoading(false);
  }
};

  /* -----------------------------------------------------
     6.  PANIER VIDE
  -------------------------------------------------------*/
  if (cartItems.length === 0) {
    return (
      <div className={styles.emptyCart}>
        <div className={styles.emptyContent}>
          <div className={styles.emptyIcon}>
            <FaShoppingBag />
          </div>
          <h2>Votre panier est vide</h2>
          <p>Découvrez nos produits et ajoutez-les à votre panier</p>

          {/* Afficher les paiements incomplets si existants */}
          {incompletePayments.length > 0 && (
            <div className={styles.incompletePayments}>
              <h3>Paiements en attente:</h3>
              {incompletePayments.map(payment => (
                <div key={payment.id} className={styles.incompletePayment}>
                  <span>{payment.amount} π - {payment.status}</span>
                </div>
              ))}
            </div>
          )}

          <Link to="/#products" className={styles.continueShopping}>
            <FaShoppingBag />
            Découvrir les produits
          </Link>
        </div>
      </div>
    );
  }

  /* -----------------------------------------------------
     7.  RENDU PRINCIPAL
  -------------------------------------------------------*/
  return (
    <div className={styles.cartContainer}>
      <div className={styles.cartHeader}>
        <h1 className={styles.title}>
          <FaShoppingBag />
          Panier d'achat
        </h1>
        <p className={styles.itemsCount}>
          {cartTotalQuantity} article{cartTotalQuantity > 1 ? 's' : ''} dans votre panier
        </p>
        <div className={styles.piStatus}>
          <span className={isPiBrowser ? styles.connected : styles.disconnected}>
            {isPiBrowser ? '✅ Pi Browser' : '❌ Pi Browser requis'}
          </span>
          {piUser && (
            <div className={styles.userInfo}>
              <FaUserCheck />
              <span>Connecté: @{piUser.username}</span>
            </div>
          )}
        </div>
      </div>

      {/* Afficher les paiements incomplets */}
      {incompletePayments.length > 0 && (
        <div className={styles.incompletePaymentsPanel}>
          <h4>⚠️ Paiements en attente</h4>
          {incompletePayments.map(payment => (
            <div key={payment.id} className={styles.incompletePaymentItem}>
              <span>{payment.amount} π - {payment.status}</span>
              <small>{new Date(payment.timestamp).toLocaleTimeString()}</small>
            </div>
          ))}
        </div>
      )}

      {/* Debug Panel intégré */}
      <div className={styles.debugPanel}>
        <h4>🐛 Debug Pi Browser - VÉRIFICATION DIRECTE</h4>
        <div className={styles.debugGrid}>
          <div className={styles.debugItem}>
            <span className={styles.debugLabel}>📍 Domaine:</span>
            <span className={styles.debugValue}>{hostname}</span>
          </div>
          <div className={styles.debugItem}>
            <span className={styles.debugLabel}>🌍 Environnement:</span>
            <span className={`${styles.debugValue} ${isProduction ? styles.prod : styles.sandbox}`}>
              {isProduction ? 'PRODUCTION' : 'SANDBOX'}
            </span>
          </div>
          <div className={styles.debugItem}>
            <span className={styles.debugLabel}>🔧 SDK Pi:</span>
            <span className={sdkReallyLoaded ? styles.success : styles.error}>
              {sdkReallyLoaded ? '✅ Chargé' : '❌ Non chargé'}
            </span>
          </div>
          <div className={styles.debugItem}>
            <span className={styles.debugLabel}>💳 createPayment:</span>
            <span className={createPaymentAvailable ? styles.success : styles.error}>
              {createPaymentAvailable ? '✅ Disponible' : '❌ Indisponible'}
            </span>
          </div>
          <div className={styles.debugItem}>
            <span className={styles.debugLabel}>🔐 authenticate:</span>
            <span className={authenticateAvailable ? styles.success : styles.error}>
              {authenticateAvailable ? '✅ Disponible' : '❌ Indisponible'}
            </span>
          </div>
          <div className={styles.debugItem}>
            <span className={styles.debugLabel}>🔐 Authentifié:</span>
            <span className={isAuthenticated ? styles.success : styles.error}>
              {isAuthenticated ? `✅ ${piUser?.username || 'Utilisateur Pi'}` : '❌ Non'}
            </span>
          </div>
          <div className={styles.debugItem}>
            <span className={styles.debugLabel}>💰 Paiement en cours:</span>
            <span className={isProcessing ? styles.processing : styles.success}>
              {isProcessing ? '🔄 Oui' : '✅ Non'}
            </span>
          </div>
          <div className={styles.debugItem}>
            <span className={styles.debugLabel}>⚠️ Paiements incomplets:</span>
            <span className={incompletePayments.length > 0 ? styles.warning : styles.success}>
              {incompletePayments.length > 0 ? `🔄 ${incompletePayments.length}` : '✅ Aucun'}
            </span>
          </div>
        </div>
        <div className={styles.debugItem}>
          <span className={styles.debugLabel}>❌ Annulations:</span>
          <span className={styles.debugValue}>
            {JSON.parse(localStorage.getItem('sapi_cancelled_orders') || '[]').length}
          </span>
        </div>
        
        <div className={styles.debugItem}>
          <span className={styles.debugLabel}>💥 Échecs:</span>
          <span className={styles.debugValue}>
            {JSON.parse(localStorage.getItem('sapi_failed_payments') || '[]').length}
          </span>
        </div>
        
        <div className={styles.debugInfo}>
          <strong>🎯 État réel : {sdkReallyLoaded ? 'OPÉRATIONNEL' : 'NON CHARGÉ'}</strong>
          <p>Le SDK Pi est {sdkReallyLoaded ? 'correctement chargé' : 'absent ou non chargé'}</p>
        </div>

        {paymentError && (
          <div className={styles.debugWarning}>
            ⚠️ <strong>Erreur de paiement:</strong> {paymentError}
          </div>
        )}
      </div>

      {/* Le reste de votre code reste identique */}
      <div className={styles.cartContent}>
        {/* ... Votre code existant pour les articles du panier ... */}
        <div className={styles.cartItems}>
          <div className={styles.itemsHeader}>
            <h2>Produits sélectionnés</h2>
            <button className={styles.clearButton} onClick={clearCart}>
              <FaTrashAlt />
              Vider le panier
            </button>
          </div>

          <div className={styles.itemsList}>
            {cartItems.map((item) => (
              <div key={item.id} className={styles.cartItem}>
                <div className={styles.itemImage}>
                  <img src={item.imageURL} alt={item.name} />
                </div>
                <div className={styles.itemInfo}>
                  <h3 className={styles.itemName}>{item.name}</h3>
                  <p className={styles.itemCategory}>{item.category}</p>
                  <p className={styles.itemPrice}>{currency} {item.price}</p>
                </div>
                <div className={styles.itemControls}>
                  <button
                    className={`${styles.controlBtn} ${item.cartQuantity <= 1 ? styles.disabled : ''}`}
                    onClick={() => decreaseCart(item)}
                    disabled={item.cartQuantity <= 1}
                  >
                    <FaMinus />
                  </button>
                  <span className={styles.quantity}>{item.cartQuantity}</span>
                  <button className={styles.controlBtn} onClick={() => increaseCart(item)}>
                    <FaPlus />
                  </button>
                </div>
                <div className={styles.itemTotal}>
                  {currency} {(item.price * item.cartQuantity).toFixed(5)}
                </div>
                <button className={styles.removeBtn} onClick={() => removeFromCart(item)}>
                  <FaTimes />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.cartSummary}>
          {/* ... Votre code existant pour le résumé ... */}
          <div className={styles.summaryCard}>
            <h2>Résumé de la commande</h2>
            <div className={styles.summaryDetails}>
              <div className={styles.summaryRow}>
                <span>Sous-total ({cartTotalQuantity} article{cartTotalQuantity > 1 ? 's' : ''})</span>
                <span>{currency} {cartTotalAmount.toFixed(5)}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Frais de livraison</span>
                <span className={styles.free}>Gratuits</span>
              </div>
              <div className={styles.summaryTotal}>
                <span>Total à payer</span>
                <span className={styles.totalAmount}>{currency} {cartTotalAmount.toFixed(5)}</span>
              </div>
            </div>

            <button
              className={`${styles.checkoutButton} ${piLoading || isProcessing ? styles.disabled : ''}`}
              onClick={handlePiPayment}
              disabled={piLoading || isProcessing}
            >
              {piLoading || isProcessing ? (
                <>
                  <span className={styles.spinner}></span>
                  Traitement en cours...
                </>
              ) : (
                <>
                  <FaLock />
                  Payer {cartTotalAmount.toFixed(5)} π
                </>
              )}
            </button>

            {!isPiBrowser && (
              <div className={`${styles.infoMessage} ${styles.warning}`}>
                <FaExclamationTriangle />
                <div>
                  <strong>Pi Browser recommandé</strong>
                  <p>Pour une expérience optimale, ouvrez dans l'application Pi Browser</p>
                </div>
              </div>
            )}

            {piLoading && (
              <div className={`${styles.infoMessage} ${styles.processing}`}>
                <div className={styles.processingSpinner}></div>
                <div>
                  <strong>Paiement en cours</strong>
                  <p>Confirmez la transaction dans Pi Wallet</p>
                </div>
              </div>
            )}

            <div className={styles.securityNote}>
              <div className={styles.securityHeader}>
                <FaLock />
                <strong>Paiement 100% sécurisé</strong>
              </div>
              <p>Transactions cryptographiques via le réseau Pi Blockchain</p>
            </div>
          </div>

          <Link to="/#products" className={styles.continueLink}>
            <FaShoppingBag />
            Continuer mes achats
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Cart;