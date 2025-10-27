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

/* 4.6  /updateOrderStatus  ← mise à jour du statut d'une commande */
export const updateOrderStatus = onRequest(async (req, res) => {
  if (req.method !== 'POST') return res.status(405).send('Method not allowed');

  const { orderId, newStatus } = req.body;
  if (!orderId || !newStatus) {
    return res.status(400).json({ error: 'orderId et newStatus requis' });
  }

  const VALID = ['confirmed','preparing','shipped','delivered'];
  if (!VALID.includes(newStatus)) {
    return res.status(400).json({ error: 'Statut invalide' });
  }

  try {
    const db = getFirestore();
    const snap = await db.collection('orders').where('orderId', '==', orderId).get();
    if (snap.empty) return res.status(404).json({ error: 'Commande introuvable' });

    const doc = snap.docs[0];
    const old = doc.data().orderStatus;
    const oldIndex = VALID.indexOf(old);
    const newIndex = VALID.indexOf(newStatus);

    if (newIndex < oldIndex) {
      return res.status(400).json({ error: `Transition interdite : ${old} → ${newStatus}` });
    }

    await doc.ref.update({
      orderStatus: newStatus,
      updatedAt: new Date().toISOString(),
      updatedBy: 'admin',
    });

    return res.json({ success: true });
  } catch (e) {
    console.error('❌ updateOrderStatus :', e);
    return res.status(500).json({ error: e.message });
  }
});