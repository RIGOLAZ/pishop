/* ------------------------------------------------------------------
   0.  IMPORTS & INIT
------------------------------------------------------------------*/
import { onRequest } from 'firebase-functions/v2/https';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import axios from 'axios';

initializeApp();
const db = getFirestore();

/* ------------------------------------------------------------------
   1.  CONFIG PI NETWORK
------------------------------------------------------------------*/
const PI_CONF = {
  sandbox : {
    apiKey : process.env.PI_API_KEY_SANDBOX,
    baseURL: 'https://api.minepi.com'
  },
  production: {
    apiKey : process.env.PI_API_KEY,
    baseURL: 'https://api.minepi.com'
  }
};

/* ------------------------------------------------------------------
   2.  UTILITAIRES
------------------------------------------------------------------*/
const cors = (req, res) => {
  res.set('Access-Control-Allow-Origin','*');
  res.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');
  res.set('Access-Control-Allow-Headers','Content-Type, x-pi-environment');
  if (req.method === 'OPTIONS') { res.status(204).send(''); return true; }
  return false;
};

const isSandbox = (h) => h['x-pi-environment'] === 'sandbox';
const getKey   = (sb) => (sb ? PI_CONF.sandbox.apiKey : PI_CONF.production.apiKey);
const getURL   = (sb) => (sb ? PI_CONF.sandbox.baseURL : PI_CONF.production.baseURL);

/* ------------------------------------------------------------------
   3.  CALLBACKS PI (même signature que l'exemple officiel)
------------------------------------------------------------------*/
const approve = async (paymentId, isSandbox) => {
  await axios.post(
    `${getURL(isSandbox)}/v2/payments/${paymentId}/approve`,
    {},
    { headers: { Authorization: `Key ${getKey(isSandbox)}` }, timeout: 10000 }
  );
};

const complete = async (paymentId, txid, isSandbox) => {
  await axios.post(
    `${getURL(isSandbox)}/v2/payments/${paymentId}/complete`,
    { txid },
    { headers: { Authorization: `Key ${getKey(isSandbox)}` }, timeout: 10000 }
  );
};

/* ------------------------------------------------------------------
   4.  CLOUD FUNCTIONS (onRequest)
------------------------------------------------------------------*/

/* 4.1  /payments/approve  ← onReadyForServerApproval  */
export const onReadyForServerApproval = onRequest(async (req, res) => {
  if (cors(req,res)) return;
  try {
    const { paymentId } = req.body;
    if (!paymentId) return res.status(400).json({error:'missing paymentId'});

    const sb = isSandbox(req.headers);
    await approve(paymentId, sb);

    await db.collection('pi_payments').doc(paymentId).set({
      status: 'approved',
      approvedAt: new Date().toISOString()
    }, {merge:true});

    res.json({success:true});
  } catch (e) {
    console.error('❌ approve:', e.message);
    res.status(500).json({error:e.message});
  }
});

/* 4.2  /payments/complete  ← onReadyForServerCompletion  */
export const onReadyForServerCompletion = onRequest(async (req, res) => {
  if (cors(req,res)) return;
  try {
    const { paymentId, txid } = req.body;
    if (!paymentId || !txid) return res.status(400).json({error:'missing params'});

    const sb = isSandbox(req.headers);
    await complete(paymentId, txid, sb);

    await db.collection('pi_payments').doc(paymentId).set({
      status: 'completed',
      txid,
      completedAt: new Date().toISOString()
    }, {merge:true});

    res.json({success:true});
  } catch (e) {
    console.error('❌ complete:', e.message);
    res.status(500).json({error:e.message});
  }
});

/* 4.3  /payments/incomplete  ← onIncompletePaymentFound  */
export const onIncompletePaymentFound = onRequest(async (req, res) => {
  if (cors(req,res)) return;
  try {
    const { payment } = req.body; // DTO complet
    if (!payment?.identifier) return res.status(400).json({error:'missing payment'});

    /* vous pouvez ici annuler ou finaliser selon votre métier */
    const sb = isSandbox(req.headers);
    if (payment.status.developer_approved === false){
      await approve(payment.identifier, sb);
    }
    if (payment.status.developer_completed === false && payment.transaction?.txid){
      await complete(payment.identifier, payment.transaction.txid, sb);
    }

    res.json({success:true});
  } catch (e) {
    res.status(500).json({error:e.message});
  }
});

/* 4.4  /payments/cancelled_payment  ← onCancel  */
export const onCancel = onRequest(async (req, res) => {
  if (cors(req,res)) return;
  try {
    const { paymentId } = req.body;
    if (!paymentId) return res.status(400).json({error:'missing paymentId'});

    await db.collection('pi_payments').doc(paymentId).set({
      status: 'cancelled',
      cancelledAt: new Date().toISOString()
    }, {merge:true});

    res.json({success:true});
  } catch (e) {
    res.status(500).json({error:e.message});
  }
});

/* 4.5  /orders  ← création d'une commande */
export const createOrder = onRequest(async (req, res) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).send("");

  try {
    const order = req.body;
    const ref = await getFirestore().collection("orders").add({
      ...order,
      createdAt: new Date().toISOString(),
    });
    res.json({ success: true, id: ref.id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Dans votre fichier Cloud Functions
export const updateOrderStatus = onRequest(async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  try {
    const { orderId, newStatus } = req.body;

    if (!orderId || !newStatus) {
      return res.status(400).json({ error: 'Données manquantes' });
    }

    console.log('🔍 Recherche commande:', orderId);

    const ordersRef = db.collection('orders');
    let docRef;
    let docId;

    // Essayer de trouver par ID de document d'abord
    try {
      const doc = await ordersRef.doc(orderId).get();
      if (doc.exists) {
        docRef = ordersRef.doc(orderId);
        docId = orderId;
        console.log('✅ Trouvé par ID document:', orderId);
      }
    } catch (error) {
      // Continuer si l'ID n'est pas valide
    }

    // Si pas trouvé par ID, chercher par orderId
    if (!docRef) {
      const snapshot = await ordersRef.where('orderId', '==', orderId).get();
      if (!snapshot.empty) {
        docRef = ordersRef.doc(snapshot.docs[0].id);
        docId = snapshot.docs[0].id;
        console.log('✅ Trouvé par orderId:', orderId, '→ ID doc:', docId);
      }
    }

    if (!docRef) {
      console.log('❌ Commande non trouvée:', orderId);
      return res.status(404).json({ error: 'Commande non trouvée' });
    }

    // Mettre à jour
    await docRef.update({
      orderStatus: newStatus,
      updatedAt: new Date().toISOString()
    });

    console.log('✅ Mis à jour:', { orderId, newStatus, docId });

    return res.json({ 
      success: true, 
      message: 'Statut mis à jour',
      orderId,
      newStatus
    });

  } catch (error) {
    console.error('💥 Erreur:', error);
    return res.status(500).json({ error: error.message });
  }
});

export const getUserOrders = onRequest(async (req, res) => {
  // Configuration CORS
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // Gérer les requêtes OPTIONS pour CORS
  if (req.method === 'OPTIONS') {
    return res.status(200).send();
  }

  // Vérifier que c'est une requête POST
  if (req.method !== 'POST') {
    return res.status(405).json({ 
      success: false, 
      error: 'Méthode non autorisée. Utilisez POST.' 
    });
  }

  try {
    const { userId, userEmail } = req.body;

    // Validation
    if (!userId && !userEmail) {
      return res.status(400).json({ 
        success: false, 
        error: 'userId ou userEmail est requis' 
      });
    }

    console.log('📦 Récupération commandes utilisateur:', {
      userId: userId || 'non spécifié',
      userEmail: userEmail || 'non spécifié',
      timestamp: new Date().toISOString()
    });

    // Récupérer les commandes depuis Firestore
    const ordersRef = db.collection('orders');
    let query = ordersRef;
    
    // Construire la requête selon les identifiants disponibles
    if (userId && userId !== 'anon') {
      query = query.where('userId', '==', userId);
    } else if (userEmail) {
      query = query.where('userEmail', '==', userEmail.toLowerCase());
    } else {
      return res.status(400).json({ 
        success: false, 
        error: 'Aucun identifiant valide fourni' 
      });
    }

    const snapshot = await query.orderBy('createdAt', 'desc').get();
    const orders = [];

    snapshot.forEach(doc => {
      const orderData = doc.data();
      orders.push({
        id: doc.id,
        ...orderData,
        // Assurer la compatibilité des données
        orderAmount: Number(orderData.orderAmount || 0),
        cartItems: Array.isArray(orderData.cartItems) ? orderData.cartItems : [],
        orderStatus: orderData.orderStatus || 'confirmed',
        createdAt: orderData.createdAt || new Date().toISOString()
      });
    });

    console.log(`✅ ${orders.length} commande(s) trouvée(s) pour l'utilisateur`);

    return res.status(200).json({ 
      success: true, 
      orders: orders,
      count: orders.length,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Erreur récupération commandes:', error);

    // Logger l'erreur
    try {
      const errorLogRef = db.collection('error_logs');
      await errorLogRef.add({
        function: 'getUserOrders',
        error: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString(),
        requestBody: req.body
      });
    } catch (logError) {
      console.error('❌ Impossible de logger l\'erreur:', logError);
    }

    return res.status(500).json({ 
      success: false, 
      error: 'Erreur lors de la récupération des commandes',
      details: process.env.NODE_ENV === 'production' ? undefined : error.message
    });
  }
});

