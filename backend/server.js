require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
const fs = require("fs");
const path = require("path");
const webpush = require("web-push");

webpush.setVapidDetails(
    process.env.VAPID_SUBJECT,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
);
const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    port: Number(process.env.DB_PORT || 4000),
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    ssl: process.env.DB_HOST === "localhost"
        ? undefined
        : {
            ca: fs.readFileSync(
                path.join(__dirname, "tidb-ca.pem"),
                "utf8"
            )
        },

    waitForConnections: true,
    connectionLimit: 5,
    maxIdle: 2,
    idleTimeout: 60000,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000
});
// CREATE PUSH SUBSCRIPTIONS TABLE
db.query(`
    CREATE TABLE IF NOT EXISTS push_subscriptions (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        order_id BIGINT NOT NULL,
        endpoint TEXT NOT NULL,
        p256dh VARCHAR(255) NOT NULL,
        auth VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_order_id (order_id)
    )
`, (err) => {
    if (err) {
        console.log("Push Subscription Table Error:", err.message);
    } else {
        console.log("Push Subscription Table Ready!");
    }
});
// Test database connection
db.getConnection((err, connection) => {
    if (err) {
        console.log("Database Connection Failed:", err.message);
        return;
    }

    console.log("ChickBite Kitchen Database Connected Successfully!");
    connection.release();
});
const app = express();
app.use((req, res, next) => {
    console.log("Backend request received:", req.method, req.url);
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }

    next();
});

app.use(express.json());
// SAVE CUSTOMER PUSH SUBSCRIPTION
app.post("/api/push/subscribe", (req, res) => {
    const { orderId, subscription } = req.body;

    if (
        !orderId ||
        !subscription ||
        !subscription.endpoint ||
        !subscription.keys ||
        !subscription.keys.p256dh ||
        !subscription.keys.auth
    ) {
        return res.status(400).json({
            message: "Invalid push subscription"
        });
    }

    db.query(
    "DELETE FROM push_subscriptions WHERE order_id = ?",
    [orderId],
    (deleteErr) => {
        if (deleteErr) {
            console.log("Old Subscription Delete Error:", deleteErr.message);
            return res.status(500).json({
                message: "Old subscription cleanup failed"
            });
        }

        const sql = `
            INSERT INTO push_subscriptions
            (order_id, endpoint, p256dh, auth)
            VALUES (?, ?, ?, ?)
        `;

        db.query(sql, [
            orderId,
            subscription.endpoint,
            subscription.keys.p256dh,
            subscription.keys.auth
        ], (err) => {
            if (err) {
                console.log("Push Subscription Error:", err.message);
                return res.status(500).json({
                    message: "Subscription save failed"
                });
            }

            res.json({
                message: "Push subscription saved successfully!"
            });
        });
    }
);
});
app.get("/", (req, res) => {
    res.send("Welcome to ChickBite Kitchen Backend! 🍗");
});
app.options("/api/orders", (req, res) => {
    res.sendStatus(204);
});
// SAVE CUSTOMER ORDER
// ADMIN LOGIN API
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH;
console.log("Admin username loaded:", ADMIN_USERNAME);
console.log("Admin hash loaded:", !!ADMIN_PASSWORD_HASH);
app.post("/api/admin/login", async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            message: "Username and password required"
        });
    }

    if (username !== ADMIN_USERNAME) {
        return res.status(401).json({
            message: "Invalid username or password"
        });
    }

    const isValid = await bcrypt.compare(
        password,
        ADMIN_PASSWORD_HASH
    );
console.log("Password match result:", isValid);
    if (!isValid) {
        return res.status(401).json({
            message: "Invalid username or password"
        });
    }

    const token = jwt.sign(
        { username },
        process.env.JWT_SECRET,
        { expiresIn: "2h" }
    );

    res.json({
        message: "Login successful",
        token
    });
});
// VERIFY ADMIN TOKEN
function verifyAdminToken(req, res, next) {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Admin login required"
        });
    }

    const token = authHeader.split(" ")[1];

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {

        if (err) {
            return res.status(401).json({
                message: "Invalid or expired token"
            });
        }

        req.admin = decoded;
        next();
    });
}

// GET ALL CUSTOMER ORDERS
app.get("/api/orders", verifyAdminToken, (req, res) => {
    const sql = "SELECT * FROM orders ORDER BY created_at DESC";

    db.query(sql, (err, results) => {
        if (err) {
            console.log("Orders fetch failed:", err);
            return res.status(500).json({
                message: "Unable to fetch orders"
            });
        }

        res.json(results);
    });
});
// ==========================================
// CUSTOMER RATINGS & REVIEWS API
// ==========================================

app.post("/api/reviews", (req, res) => {

    const {
        customer_name,
        product_id,
        product_name,
        rating,
        review_text
    } = req.body;

    if (
        !customer_name ||
        !product_id ||
        !product_name ||
        !Number.isInteger(Number(rating)) ||
        Number(rating) < 1 ||
        Number(rating) > 5
    ) {
        return res.status(400).json({
            message: "Please provide valid review details"
        });
    }

    const sql = `
        INSERT INTO reviews
        (customer_name, product_id, product_name, rating, review_text)
        VALUES (?, ?, ?, ?, ?)
    `;

    db.query(sql, [
        customer_name.trim(),
        Number(product_id),
        product_name.trim(),
        Number(rating),
        review_text || ""
    ], (err, result) => {

        if (err) {
            console.log("Review save failed:", err);

            return res.status(500).json({
                message: "Unable to save review"
            });
        }

        res.status(201).json({
            message: "Thank you! Your review was submitted successfully.",
            reviewId: result.insertId
        });

    });

});
// GET CUSTOMER REVIEWS
app.get("/api/reviews/:productId", (req, res) => {

    const productId = Number(req.params.productId);

    if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({
            message: "Invalid product ID"
        });
    }

    const sql = `
        SELECT *
        FROM reviews
        WHERE product_id = ?
        ORDER BY created_at DESC
    `;

    db.query(sql, [productId], (err, results) => {

        if (err) {
            console.log("Reviews fetch failed:", err);

            return res.status(500).json({
                message: "Unable to fetch reviews"
            });
        }

        res.json(results);
    });

});
// Customer Order Tracking API
app.get("/api/track-order/:id", (req, res) => {
    const orderId = Number(req.params.id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({
            message: "Invalid Order ID"
        });
    }

    const sql = `
        SELECT id, order_status
        FROM orders
        WHERE id = ?
    `;

    db.query(sql, [orderId], (err, results) => {
        if (err) {
            console.log("Order tracking failed:", err);

            return res.status(500).json({
                message: "Unable to track order"
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        res.json(results[0]);
    });
});

// UPDATE CUSTOMER ORDER STATUS + SEND PUSH NOTIFICATION
app.put("/api/orders/:id", verifyAdminToken, (req, res) => {
    const orderId = req.params.id;
    const { order_status } = req.body;

    const allowedStatuses = [
        "Pending",
        "Preparing",
        "Out for Delivery",
        "Delivered",
        "Cancelled"
    ];

    if (!allowedStatuses.includes(order_status)) {
        return res.status(400).json({
            message: "Invalid order status"
        });
    }

    const sql = "UPDATE orders SET order_status = ? WHERE id = ?";

    db.query(sql, [order_status, orderId], (err, result) => {
        if (err) {
            console.log(err);
            return res.status(500).json({
                message: "Status update failed"
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        db.query(
            "SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE order_id = ?",
            [orderId],
            async (subError, subscriptions) => {

                if (subError) {
                    console.log("Subscription Fetch Error:", subError);
                } else {
                    const payload = JSON.stringify({
                        title: "ChickBite Kitchen 🍗",
                        body: `Your Order #${orderId} is now ${order_status}!`,
                        orderId: orderId,
                        status: order_status
                    });

                    for (const sub of subscriptions) {
                        try {
                            await webpush.sendNotification({
                                endpoint: sub.endpoint,
                                keys: {
                                    p256dh: sub.p256dh,
                                    auth: sub.auth
                                }
                            }, payload);
                        } catch (pushError) {
                            console.log("Push Notification Error:", pushError.statusCode);

                            if (pushError.statusCode === 404 ||
                                pushError.statusCode === 410) {
                                db.query(
                                    "DELETE FROM push_subscriptions WHERE endpoint = ?",
                                    [sub.endpoint]
                                );
                            }
                        }
                    }
                }

                res.json({
                    message: "Order status updated successfully!"
                });
            }
        );
    });
});
app.post("/api/orders", (req, res) => {
    const {
        customer_name,
        customer_phone,
        customer_address,
        items,
        total_amount,
        payment_method
    } = req.body;

    const sql = `
        INSERT INTO orders
        (customer_name, customer_phone, customer_address, items, total_amount, payment_method)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.query(sql, [
        customer_name,
        customer_phone,
        customer_address,
        JSON.stringify(items),
        total_amount,
        payment_method
    ], (err, result) => {
        if (err) {
            console.log(err);
            return res.status(500).json({ message: "Order save failed" });
        }

        res.status(201).json({
            message: "Order saved successfully!",
            orderId: result.insertId
        });
    });
});
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`ChickBite Kitchen server running on port ${PORT}`);
});