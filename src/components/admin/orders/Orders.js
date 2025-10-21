import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import useFetchCollection from "../../../customHooks/useFetchCollection";
import { currency } from "../../../pages";

import {
  selectOrderHistory,
  STORE_ORDERS,
} from "../../../redux/slice/orderSlice";
import Loader from "../../loader/Loader";
import styles from "./Orders.module.css";

const Orders = () => {
  const formatDateTime = (iso) => {
  if (!iso) return { date: '??', time: '??' };
  const d = new Date(iso);
  return {
    date: d.toLocaleDateString('fr-FR'),
    time: d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
  };
};
  const { data, isLoading } = useFetchCollection("orders");
  const orders = useSelector(selectOrderHistory);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    dispatch(STORE_ORDERS(data));
  }, [dispatch, data]);

  const handleClick = (id) => {
    navigate(`/admin/order-details/${id}`);
  };

  return (
    <>
      <div className={styles.order}>
        <h2>Your Order History</h2>
        <p>
          Open an order to <b>Change order status</b>
        </p>
        <br />
        <>
          {isLoading && <Loader />}
          <div className={styles.table}>
            {orders.length === 0 ? (
              <p>No order found</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>s/n</th>
                    <th>Date</th>
                    <th>Order ID</th>
                    <th>Order Amount</th>
                    <th>Order Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order, index) => (
                  <tr key={order.id} onClick={() => handleClick(order.id)}>
                    <td>{index + 1}</td>
                    <td>
                      {(() => {
                        const { date, time } = formatDateTime(order.createdAt);
                        return `${date} à ${time}`;
                      })()}
                    </td>
                    <td>{order.id}</td>
                    <td>{currency}{order.orderAmount?.toFixed(5) || '0.00000'}</td>
                    <td>
                      <p className={order.orderStatus !== "Delivered" ? styles.pending : styles.delivered}>
                        {order.orderStatus}
                      </p>
                    </td>
                  </tr>
                ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      </div>
    </>
  );
};

export default Orders;
