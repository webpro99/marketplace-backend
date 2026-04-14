function generateOrderRef(orderId) {
  return 'ORD-' + String(orderId).padStart(6, '0');
}

function generateInvoiceRef(invoiceId) {
  return 'INV-' + String(invoiceId).padStart(6, '0');
}

async function appendTrackingEvent(query, orderId, status, description, location) {
  await query(
    'INSERT INTO order_tracking_events (order_id, status, description, location, created_at) VALUES (?, ?, ?, ?, NOW())',
    [orderId, status, description || null, location || null]
  );
}

async function createInvoiceForOrder(query, data) {
  const amount = Number(data.amount || 0);
  const insert = await query(
    `INSERT INTO invoices
      (invoice_ref, order_id, order_ref, buyer_id, product_title, amount, issue_date, due_date, status)
     VALUES (?, ?, ?, ?, ?, ?, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 14 DAY), ?)`,
    [
      null,
      data.orderId,
      data.orderRef,
      data.buyerId,
      data.productTitle || 'Order',
      amount,
      data.invoiceStatus || 'Pending'
    ]
  );

  const invoiceRef = generateInvoiceRef(insert.insertId);
  await query('UPDATE invoices SET invoice_ref = ? WHERE id = ?', [invoiceRef, insert.insertId]);
  return { invoiceId: insert.insertId, invoiceRef };
}

async function createOrder(query, data) {
  const quantity = Number(data.quantity || 0);
  const unitPrice = Number(data.unitPrice || 0);

  const insert = await query(
    `INSERT INTO orders
      (buyer_id, seller_id, auction_id, product_id, quantity, unit_price, status, payment_method, payment_status, shipped_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.buyerId || null,
      data.sellerId || null,
      data.auctionId || null,
      data.productId || null,
      quantity,
      unitPrice,
      data.status || 'pending',
      data.paymentMethod || null,
      data.paymentStatus || 'pending',
      data.shippedAt || null
    ]
  );

  const orderId = insert.insertId;
  const orderRef = generateOrderRef(orderId);
  const amount = quantity * unitPrice;

  await appendTrackingEvent(
    query,
    orderId,
    'order_placed',
    data.trackingDescription || 'Order placed successfully'
  );

  if (data.createInvoice !== false) {
    await createInvoiceForOrder(query, {
      amount: amount,
      buyerId: data.buyerId,
      orderId: orderId,
      orderRef: orderRef,
      productTitle: data.productTitle
    });
  }

  return { orderId, orderRef, amount };
}

async function finalizeExpiredAuctions(query) {
  const auctions = await query(
    `SELECT a.id, a.supplier_id, a.product_id, a.quantity, a.current_price, a.end_time,
            p.title AS product_title
     FROM auctions a
     LEFT JOIN products p ON p.id = a.product_id
     WHERE a.status = 'live'
       AND a.end_time IS NOT NULL
       AND a.end_time <= NOW()`
  );

  for (const auction of auctions) {
    const existingOrder = await query('SELECT id FROM orders WHERE auction_id = ? LIMIT 1', [auction.id]);
    if (existingOrder.length) {
      await query("UPDATE auctions SET status = 'closed' WHERE id = ?", [auction.id]);
      continue;
    }

    const bids = await query(
      `SELECT id, user_id, amount, created_at
       FROM bids
       WHERE auction_id = ?
       ORDER BY amount DESC, created_at ASC
       LIMIT 1`,
      [auction.id]
    );

    if (!bids.length) {
      await query("UPDATE auctions SET status = 'closed' WHERE id = ?", [auction.id]);
      continue;
    }

    const winner = bids[0];
    const created = await createOrder(query, {
      buyerId: winner.user_id,
      sellerId: auction.supplier_id,
      auctionId: auction.id,
      productId: auction.product_id,
      quantity: auction.quantity || 0,
      unitPrice: winner.amount || auction.current_price || 0,
      status: 'pending',
      paymentMethod: 'auction',
      paymentStatus: 'pending',
      productTitle: auction.product_title || ('Auction #' + auction.id),
      trackingDescription: 'Order created automatically after auction close'
    });

    await query("UPDATE auctions SET status = 'closed', current_price = ? WHERE id = ?", [
      winner.amount || auction.current_price || 0,
      auction.id
    ]);

    await query(
      "UPDATE bids SET status = CASE WHEN id = ? THEN 'won' ELSE 'lost' END WHERE auction_id = ?",
      [winner.id, auction.id]
    );

    await appendTrackingEvent(
      query,
      created.orderId,
      'processing',
      'Auction finished and supplier review is pending'
    );
  }
}

module.exports = {
  appendTrackingEvent,
  createOrder,
  finalizeExpiredAuctions,
  generateOrderRef
};
