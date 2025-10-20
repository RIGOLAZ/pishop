import { useState, useEffect, useCallback, useRef } from "react";

const FUNCTIONS_URL = "https://us-central1-ecomm-f0ae6.cloudfunctions.net";

export function usePiPayment() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState(null);
  const [currentPayment, setCurrentPayment] = useState(null);

  const activePaymentId = useRef(null);

  /* ----------  helpers  ---------- */
  const cancelIfExists = useCallback(async (paymentId) => {
    if (!paymentId) return;
    try {
      await fetch(`${FUNCTIONS_URL}/cancelPayment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId, reason: "auto_cleanup" }),
      });
    } catch {}
  }, []);

  /* ----------  cleanup : NE DEPEND D’AUCUN HOOK  ---------- */
  const cleanupStuckPayments = useCallback(async (uid) => {
    if (!window.Pi || !uid) return;
    try {
      const list = await window.Pi.getPayments({ user_uid: uid, limit: 20 });
      const pending = list?.filter((p) =>
        ["pending_user_transfer", "pending_completion"].includes(p.status)
      );
      for (const p of pending || []) await cancelIfExists(p.identifier);
    } catch {}
  }, [cancelIfExists]);

  /* ----------  initiate  ---------- */
  const initiatePayment = useCallback(
    async ({ amount, memo, metadata }, userUid) => {
      if (!window.Pi) throw new Error("SDK Pi absent");
      if (activePaymentId.current)
        throw new Error("Paiement déjà en cours");

      setPaymentError(null);
      setIsProcessing(true);

      try {
        /* cleanup avant */
        if (userUid) await cleanupStuckPayments(userUid);

        /* création Pi */
        const payment = await window.Pi.createPayment(
          { amount, memo, metadata },
          {
            onReadyForServerApproval: async (pid) => {
              activePaymentId.current = pid;
              fetch(`${FUNCTIONS_URL}/approvePayment`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ paymentId: pid, paymentData: { amount, memo, metadata } }),
              });
            },
            onReadyForServerCompletion: async (pid, txid) => {
              fetch(`${FUNCTIONS_URL}/completePayment`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ paymentId: pid, txid, paymentData: { amount, memo, metadata } }),
              });
              setCurrentPayment({ identifier: pid, txid, metadata, status: "completed" });
            },
            onCancel: async (pid) => {
              await cancelIfExists(pid);
              setPaymentError("Paiement annulé");
              setIsProcessing(false);
              activePaymentId.current = null;
            },
            onError: async (err, payment) => {
              await cancelIfExists(payment?.identifier);
              setPaymentError(err.message);
              setIsProcessing(false);
              activePaymentId.current = null;
            },
          }
        );

        activePaymentId.current = payment.identifier;
      } catch (err) {
        /* retry une fois si « pending » */
        if (err.message?.includes("pending payment") && !metadata._retried) {
          if (userUid) await cleanupStuckPayments(userUid);
          return initiatePayment({ amount, memo, metadata: { ...metadata, _retried: true } }, userUid);
        }
        setPaymentError(err.message);
        setIsProcessing(false);
        activePaymentId.current = null;
        throw err;
      }
    },
    [cleanupStuckPayments, cancelIfExists]
  );

  /* fin */
  useEffect(() => {
    if (currentPayment?.status === "completed") setIsProcessing(false);
  }, [currentPayment]);

  return {
    initiatePayment,
    isProcessing,
    paymentError,
    setPaymentError,
    currentPayment,
    cleanupStuckPayments,
  };
}