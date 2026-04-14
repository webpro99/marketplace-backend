/* routes/chat.js — Structured price negotiation between suppliers and importers */
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const util = require("util");
const query = util.promisify(db.query).bind(db);
const verifyToken = require("../middleware/auth");
const { createOrder, finalizeExpiredAuctions } = require("../lib/order-workflow");

function parseMessageContent(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && parsed.kind) {
      return parsed;
    }
  } catch (_err) {
    // legacy plain-text content
  }

  return {
    kind: "legacy",
    text: raw || ""
  };
}

function serializeMessageContent(payload) {
  return JSON.stringify(payload);
}

function formatConversationPreview(content) {
  if (content.kind === "offer") {
    const price = Number(content.price || 0).toFixed(2);
    const qty = Number(content.quantity || 0);
    const status = String(content.status || "pending");
    return `Offer $${price}/kg • ${qty} kg • ${status}`;
  }

  if (content.kind === "response") {
    return `Offer ${String(content.decision || "").toUpperCase()}`;
  }

  return content.text || "Negotiation update";
}

function mapMessageRow(row) {
  const parsed = parseMessageContent(row.content);

  return {
    id: row.id,
    sender_id: row.sender_id,
    receiver_id: row.receiver_id,
    is_read: row.is_read,
    created_at: row.created_at,
    sender_name: row.sender_name,
    content: row.content,
    message_type: parsed.kind,
    preview_text: formatConversationPreview(parsed),
    meta: parsed
  };
}

async function ensureTradingPartner(partnerId) {
  const partners = await query(
    "SELECT id, name, role, companyName, businessName FROM users WHERE id=? AND role IN ('supplier','importer')",
    [partnerId]
  );

  return partners[0] || null;
}

router.get("/conversations", verifyToken, async (req, res) => {
  try {
    await finalizeExpiredAuctions(query);
    const userId = req.user.id;

    const conversations = await query(`
      SELECT
        u.id,
        u.name,
        u.role,
        u.companyName,
        u.businessName,
        (
          SELECT content
          FROM messages m2
          WHERE (m2.sender_id = ? AND m2.receiver_id = u.id)
             OR (m2.sender_id = u.id AND m2.receiver_id = ?)
          ORDER BY m2.created_at DESC
          LIMIT 1
        ) AS last_message,
        (
          SELECT created_at
          FROM messages m3
          WHERE (m3.sender_id = ? AND m3.receiver_id = u.id)
             OR (m3.sender_id = u.id AND m3.receiver_id = ?)
          ORDER BY m3.created_at DESC
          LIMIT 1
        ) AS last_message_at,
        (
          SELECT COUNT(*)
          FROM messages m4
          WHERE m4.sender_id = u.id
            AND m4.receiver_id = ?
            AND m4.is_read = 0
        ) AS unread_count
      FROM users u
      WHERE u.id != ?
        AND u.role IN ('supplier','importer')
        AND EXISTS (
          SELECT 1 FROM messages m
          WHERE (m.sender_id = ? AND m.receiver_id = u.id)
             OR (m.sender_id = u.id AND m.receiver_id = ?)
        )
      ORDER BY last_message_at DESC
    `, [userId, userId, userId, userId, userId, userId, userId, userId]);

    res.json(conversations.map((conversation) => {
      const preview = parseMessageContent(conversation.last_message);
      return {
        ...conversation,
        last_message: formatConversationPreview(preview),
        last_message_type: preview.kind
      };
    }));
  } catch (err) {
    console.error("chat/conversations error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

router.get("/messages/:partnerId", verifyToken, async (req, res) => {
  try {
    await finalizeExpiredAuctions(query);
    const userId = req.user.id;
    const partnerId = parseInt(req.params.partnerId, 10);
    const limit = parseInt(req.query.limit, 10) || 50;

    const partner = await ensureTradingPartner(partnerId);
    if (!partner) {
      return res.status(404).json({ message: "User not found" });
    }

    const rows = await query(`
      SELECT m.id, m.sender_id, m.receiver_id, m.content, m.is_read, m.created_at,
             u.name AS sender_name
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE (m.sender_id = ? AND m.receiver_id = ?)
         OR (m.sender_id = ? AND m.receiver_id = ?)
      ORDER BY m.created_at ASC
      LIMIT ?
    `, [userId, partnerId, partnerId, userId, limit]);

    await query(
      "UPDATE messages SET is_read=1 WHERE sender_id=? AND receiver_id=? AND is_read=0",
      [partnerId, userId]
    );

    res.json({
      partner,
      messages: rows.map(mapMessageRow)
    });
  } catch (err) {
    console.error("chat/messages error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

router.post("/offers", verifyToken, async (req, res) => {
  try {
    await finalizeExpiredAuctions(query);
    const senderId = req.user.id;
    const receiverId = parseInt(req.body.receiver_id, 10);
    const price = Number(req.body.price);
    const quantity = Number(req.body.quantity);
    const note = String(req.body.note || "").trim();

    if (!receiverId || !Number.isFinite(price) || price <= 0 || !Number.isFinite(quantity) || quantity <= 0) {
      return res.status(400).json({ message: "receiver_id, price and quantity are required" });
    }

    if (receiverId === senderId) {
      return res.status(400).json({ message: "cannot create offer for yourself" });
    }

    const receiver = await ensureTradingPartner(receiverId);
    if (!receiver) {
      return res.status(404).json({ message: "Receiver not found" });
    }

    const payload = {
      kind: "offer",
      price: price,
      quantity: quantity,
      note: note,
      status: "pending"
    };

    const result = await query(
      "INSERT INTO messages (sender_id, receiver_id, content, created_at) VALUES (?, ?, ?, NOW())",
      [senderId, receiverId, serializeMessageContent(payload)]
    );

    const [newRow] = await query(
      `SELECT m.id, m.sender_id, m.receiver_id, m.content, m.is_read, m.created_at,
              u.name AS sender_name
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.id = ?`,
      [result.insertId]
    );

    res.status(201).json(mapMessageRow(newRow));
  } catch (err) {
    console.error("chat/offers error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

router.post("/offers/:offerId/respond", verifyToken, async (req, res) => {
  try {
    await finalizeExpiredAuctions(query);
    const userId = req.user.id;
    const offerId = parseInt(req.params.offerId, 10);
    const decision = String(req.body.decision || "").trim().toLowerCase();

    if (!["accepted", "rejected"].includes(decision)) {
      return res.status(400).json({ message: "decision must be accepted or rejected" });
    }

    const [offerRow] = await query(
      "SELECT * FROM messages WHERE id = ? LIMIT 1",
      [offerId]
    );

    if (!offerRow) {
      return res.status(404).json({ message: "Offer not found" });
    }

    if (offerRow.receiver_id !== userId) {
      return res.status(403).json({ message: "Only the receiving party can respond to this offer" });
    }

    const offer = parseMessageContent(offerRow.content);
    if (offer.kind !== "offer") {
      return res.status(400).json({ message: "Selected message is not an offer" });
    }

    if (offer.status && offer.status !== "pending") {
      return res.status(400).json({ message: "Offer has already been responded to" });
    }

    const updatedOffer = {
      ...offer,
      status: decision,
      responded_at: new Date().toISOString(),
      responded_by: userId
    };

    let createdOrder = null;
    if (decision === 'accepted') {
      const users = await query(
        'SELECT id, role FROM users WHERE id IN (?, ?)',
        [offerRow.sender_id, offerRow.receiver_id]
      );
      const sender = users.find((user) => user.id === offerRow.sender_id);
      const receiver = users.find((user) => user.id === offerRow.receiver_id);

      if (sender && receiver) {
        const senderRole = String(sender.role || '').toLowerCase();
        const receiverRole = String(receiver.role || '').toLowerCase();

        let buyerId = null;
        let sellerId = null;

        if (senderRole === 'importer' && receiverRole === 'supplier') {
          buyerId = sender.id;
          sellerId = receiver.id;
        } else if (senderRole === 'supplier' && receiverRole === 'importer') {
          buyerId = receiver.id;
          sellerId = sender.id;
        }

        if (buyerId && sellerId) {
          createdOrder = await createOrder(query, {
            buyerId: buyerId,
            sellerId: sellerId,
            auctionId: null,
            productId: null,
            quantity: updatedOffer.quantity,
            unitPrice: updatedOffer.price,
            status: 'pending',
            paymentMethod: 'negotiation',
            paymentStatus: 'pending',
            productTitle: 'Negotiated Order',
            trackingDescription: 'Order created after negotiation offer acceptance'
          });
          updatedOffer.order_id = createdOrder.orderId;
        }
      }
    }

    await query(
      "UPDATE messages SET content = ?, is_read = 1 WHERE id = ?",
      [serializeMessageContent(updatedOffer), offerId]
    );

    const responsePayload = {
      kind: "response",
      offer_id: offerId,
      decision: decision,
      price: updatedOffer.price,
      quantity: updatedOffer.quantity,
      order_id: createdOrder ? createdOrder.orderId : null
    };

    const result = await query(
      "INSERT INTO messages (sender_id, receiver_id, content, created_at) VALUES (?, ?, ?, NOW())",
      [userId, offerRow.sender_id, serializeMessageContent(responsePayload)]
    );

    const [responseRow] = await query(
      `SELECT m.id, m.sender_id, m.receiver_id, m.content, m.is_read, m.created_at,
              u.name AS sender_name
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.id = ?`,
      [result.insertId]
    );

    res.json({
      message: `Offer ${decision}`,
      response: mapMessageRow(responseRow),
      order: createdOrder || null
    });
  } catch (err) {
    console.error("chat/respond error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

router.post("/messages", verifyToken, async (_req, res) => {
  res.status(400).json({
    message: "Free-form chat is disabled. Use structured offer endpoints instead."
  });
});

router.get("/unread-count", verifyToken, async (req, res) => {
  try {
    const [row] = await query(
      "SELECT COUNT(*) AS cnt FROM messages WHERE receiver_id=? AND is_read=0",
      [req.user.id]
    );
    res.json({ unread: row.cnt });
  } catch (err) {
    console.error("chat/unread error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

module.exports = router;
