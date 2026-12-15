require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
const fs = require("fs");
const path = require("path");
const webpush = require("web-push");
const {
    generateRegistrationOptions,
    verifyRegistrationResponse,
    generateAuthenticationOptions,
    verifyAuthenticationResponse
} = require("@simplewebauthn/server");
const app = express();
webpush.setVapidDetails(
    process.env.VAPID_SUBJECT,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
);
const useLocalDb = process.env.USE_LOCAL_DB === "true";

const db = mysql.createPool({
    host: useLocalDb ? process.env.LOCAL_DB_HOST : process.env.DB_HOST,
    user: useLocalDb ? process.env.LOCAL_DB_USER : process.env.DB_USER,
    port: Number(useLocalDb ? process.env.LOCAL_DB_PORT : (process.env.DB_PORT || 4000)),
    password: useLocalDb ? process.env.LOCAL_DB_PASSWORD : process.env.DB_PASSWORD,
    database: useLocalDb ? process.env.LOCAL_DB_NAME : process.env.DB_NAME,

    ssl: useLocalDb ? undefined : {
        ca: fs.readFileSync(path.join(__dirname, "tidb-ca.pem"), "utf8")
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
// CREATE ADMIN PUSH SUBSCRIPTIONS TABLE
db.query(`
    CREATE TABLE IF NOT EXISTS admin_push_subscriptions (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        endpoint VARCHAR(512) NOT NULL UNIQUE,
        p256dh VARCHAR(255) NOT NULL,
        auth VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
`, (err) => {
    if (err) {
        console.log("Admin Push Table Error:", err.message);
    } else {
        console.log("Admin Push Subscription Table Ready!");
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

const PASSKEY_RP_NAME = "ChickBite Kitchen";
const PASSKEY_RP_ID = "chickbitekitchen-1.onrender.com";
const PASSKEY_ORIGIN = "https://chickbitekitchen-1.onrender.com";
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


app.use(cors({
    origin: [
        "https://chickbitekitchen-1.onrender.com",
        "http://localhost:5500"
    ],
    credentials: true
}));
app.use(express.json());
const passkeyChallenges = new Map();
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

// PASSKEY REGISTRATION OPTIONS
app.post("/api/admin/passkey/register/options", verifyAdminToken, async (req, res) => {
    try {
        const username = req.admin.username;

        const [credentials] = await db.promise().query(
            "SELECT credential_id, transports FROM admin_passkey_credentials WHERE username = ?",
            [username]
        );

        // Allow only one passkey for now
        if (credentials.length > 0) {
            return res.status(409).json({
                message: "A passkey is already registered."
            });
        }

        const options = await generateRegistrationOptions({
            rpName: PASSKEY_RP_NAME,
            rpID: PASSKEY_RP_ID,
            userName: username,
            userID: Buffer.from(username, "utf8"),
            attestationType: "none",
            timeout: 60000,
            excludeCredentials: credentials.map(item => ({
                id: item.credential_id,
                transports: item.transports
                    ? JSON.parse(item.transports)
                    : []
            })),
            authenticatorSelection: {
                residentKey: "preferred",
                userVerification: "required",
                authenticatorAttachment: "platform"
            }
        });

        await db.promise().query(
            "DELETE FROM admin_passkey_challenges WHERE username = ? AND purpose = 'registration'",
            [username]
        );

        await db.promise().query(
            `INSERT INTO admin_passkey_challenges
            (challenge, username, purpose, expires_at)
            VALUES (?, ?, 'registration', DATE_ADD(NOW(), INTERVAL 5 MINUTE))`,
            [options.challenge, username]
        );

        res.json(options);

    } catch (error) {
        console.error("Passkey options error:", error.message);
        res.status(500).json({
            message: "Unable to start passkey registration"
        });
    }
});

// VERIFY AND SAVE ADMIN PASSKEY
app.post("/api/admin/passkey/register/verify", verifyAdminToken, async (req, res) => {
    let connection;

    try {
        const username = req.admin.username;

        connection = await db.promise().getConnection();
        await connection.beginTransaction();

        const [rows] = await connection.query(
            `SELECT challenge FROM admin_passkey_challenges
             WHERE username = ?
             AND purpose = 'registration'
             AND expires_at > NOW()
             FOR UPDATE`,
            [username]
        );

        if (rows.length === 0) {
            await connection.rollback();
            return res.status(400).json({
                message: "Challenge expired. Please try again."
            });
        }

        // Consume challenge once
        await connection.query(
            `DELETE FROM admin_passkey_challenges
             WHERE username = ? AND purpose = 'registration'`,
            [username]
        );

        await connection.commit();

        const verification = await verifyRegistrationResponse({
            response: req.body,
            expectedChallenge: rows[0].challenge,
            expectedOrigin: PASSKEY_ORIGIN,
            expectedRPID: PASSKEY_RP_ID,
            requireUserVerification: true
        });

        if (!verification.verified) {
            return res.status(400).json({
                message: "Passkey verification failed"
            });
        }

        const credential = verification.registrationInfo.credential;

        await db.promise().query(
            `INSERT INTO admin_passkey_credentials
            (username, credential_id, public_key, counter, transports)
            VALUES (?, ?, ?, ?, ?)`,
            [
                username,
                credential.id,
                Buffer.from(credential.publicKey).toString("base64"),
                credential.counter,
                JSON.stringify(credential.transports || [])
            ]
        );

        res.json({
            verified: true,
            message: "Phone Passkey registered successfully!"
        });

    } catch (error) {
        if (connection) {
            await connection.rollback().catch(() => {});
        }

        console.error("Passkey verification error:", error.message);

        res.status(400).json({
            message: "Unable to verify or save Passkey"
        });

    } finally {
        if (connection) connection.release();
    }
});

 // PASSKEY LOGIN OPTIONS
app.post("/api/admin/passkey/login/options", async (req, res) => {
    try {
        const username = ADMIN_USERNAME;

        const [credentials] = await db.promise().query(
            `SELECT credential_id, transports
             FROM admin_passkey_credentials
             WHERE username = ?`,
            [username]
        );

        if (credentials.length === 0) {
            return res.status(404).json({
                message: "No passkey registered. Please use password login."
            });
        }

        const options = await generateAuthenticationOptions({
            rpID: PASSKEY_RP_ID,
            allowCredentials: credentials.map(item => ({
                id: item.credential_id,
                transports: item.transports
                    ? JSON.parse(item.transports)
                    : []
            })),
            userVerification: "required",
            timeout: 60000
        });

        await db.promise().query(
            `DELETE FROM admin_passkey_challenges
             WHERE username = ? AND purpose = 'authentication'`,
            [username]
        );

        await db.promise().query(
            `INSERT INTO admin_passkey_challenges
             (challenge, username, purpose, expires_at)
             VALUES (?, ?, 'authentication', DATE_ADD(NOW(), INTERVAL 5 MINUTE))`,
            [options.challenge, username]
        );

        res.json(options);

    } catch (error) {
        console.error("Passkey login options error:", error.message);
        res.status(500).json({
            message: "Unable to start Passkey login"
        });
    }
});

// VERIFY ADMIN PASSKEY LOGIN
app.post("/api/admin/passkey/login/verify", async (req, res) => {
    let connection;

    try {
        const username = ADMIN_USERNAME;

        connection = await db.promise().getConnection();
        await connection.beginTransaction();

        const [challenges] = await connection.query(
            `SELECT challenge FROM admin_passkey_challenges
             WHERE username = ?
             AND purpose = 'authentication'
             AND expires_at > NOW()
             FOR UPDATE`,
            [username]
        );

        if (challenges.length === 0) {
            await connection.rollback();
            return res.status(400).json({
                message: "Challenge expired. Please try again."
            });
        }

        const expectedChallenge = challenges[0].challenge;

        await connection.query(
            `DELETE FROM admin_passkey_challenges
             WHERE username = ? AND purpose = 'authentication'`,
            [username]
        );

        await connection.commit();

        const credentialId = req.body.id;

        const [credentials] = await db.promise().query(
            `SELECT * FROM admin_passkey_credentials
             WHERE username = ? AND credential_id = ?`,
            [username, credentialId]
        );

        if (credentials.length === 0) {
            return res.status(401).json({
                message: "Passkey not recognized."
            });
        }

        const saved = credentials[0];

        const verification = await verifyAuthenticationResponse({
            response: req.body,
            expectedChallenge,
            expectedOrigin: PASSKEY_ORIGIN,
            expectedRPID: PASSKEY_RP_ID,
            credential: {
                id: saved.credential_id,
                publicKey: Buffer.from(saved.public_key, "base64"),
                counter: Number(saved.counter),
                transports: saved.transports
                    ? JSON.parse(saved.transports)
                    : []
            },
            requireUserVerification: true
        });

        if (!verification.verified) {
            return res.status(401).json({
                message: "Passkey verification failed."
            });
        }

        await db.promise().query(
            `UPDATE admin_passkey_credentials
             SET counter = ?
             WHERE id = ?`,
            [
                verification.authenticationInfo.newCounter,
                saved.id
            ]
        );

        const token = jwt.sign(
            { username },
            process.env.JWT_SECRET,
            { expiresIn: "2h" }
        );

        res.json({
            verified: true,
            message: "Passkey login successful!",
            token
        });

    } catch (error) {
        if (connection) {
            await connection.rollback().catch(() => {});
        }

        console.error("Passkey login verification error:", error.message);

        res.status(400).json({
            message: "Passkey login failed."
        });

    } finally {
        if (connection) connection.release();
    }
});

// GET ALL CUSTOMER ORDERS
app.get("/api/orders", verifyAdminToken, (req, res) => {
    const sql = "SELECT * FROM orders ORDER BY created_at DESC";

    db.query(sql, (err, results) => {
        if (err) {
            console.log("Orders fetch failed:", err.message);
            return res.status(500).json({
               message: err.message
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
        SELECT id, order_status, payment_status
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
// UPDATE PAYMENT STATUS + SEND CUSTOMER PUSH
app.put("/api/orders/:id/payment", verifyAdminToken, (req, res) => {
    const orderId = req.params.id;
    const { payment_status } = req.body;

    const allowedPaymentStatuses = [
        "Pending",
        "Verified",
        "Rejected"
    ];

    if (!allowedPaymentStatuses.includes(payment_status)) {
        return res.status(400).json({
            message: "Invalid payment status"
        });
    }

    const sql = "UPDATE orders SET payment_status = ? WHERE id = ?";

    db.query(sql, [payment_status, orderId], (err, result) => {
        if (err) {
            console.log(err);
            return res.status(500).json({
                message: "Payment status update failed"
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        // Notify customer only when payment is verified
        if (payment_status !== "Verified") {
            return res.json({
                success: true,
                message: "Payment status updated successfully"
            });
        }

        db.query(
            "SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE order_id = ?",
            [orderId],
            async (subError, subscriptions) => {

                if (subError) {
                    console.log("Payment Push Fetch Error:", subError);
                } else {
                    const payload = JSON.stringify({
                        title: "Payment Verified! 🎉",
                        body: `Your ChickBite Kitchen Order #${orderId} payment has been verified.`,
                        orderId: orderId,
                        payment_status: "Verified"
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
                            console.log(
                                "Payment Push Error:",
                                pushError.statusCode
                            );

                            if (
                                pushError.statusCode === 404 ||
                                pushError.statusCode === 410
                            ) {
                                db.query(
                                    "DELETE FROM push_subscriptions WHERE endpoint = ?",
                                    [sub.endpoint]
                                );
                            }
                        }
                    }
                }

                res.json({
                    success: true,
                    message: "Payment verified successfully"
                });
            }
        );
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
// SAVE ADMIN PHONE PUSH SUBSCRIPTION
app.post("/api/admin/push/subscribe", verifyAdminToken, (req, res) => {
    const { subscription } = req.body;

    if (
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

    const sql = `
        INSERT INTO admin_push_subscriptions
        (endpoint, p256dh, auth)
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE
        p256dh = VALUES(p256dh),
        auth = VALUES(auth)
    `;

    db.query(sql, [
        subscription.endpoint,
        subscription.keys.p256dh,
        subscription.keys.auth
    ], (err) => {
        if (err) {
            console.log("Admin Push Save Error:", err.message);
            return res.status(500).json({
                message: "Unable to save admin notification"
            });
        }

        res.json({
            message: "Admin notifications enabled successfully"
        });
    });
});
app.post("/api/orders", (req, res) => {
        // CHECK BUSINESS HOURS (INDIA TIME)
    const indiaTime = new Date().toLocaleString("en-US", {
        timeZone: "Asia/Kolkata"
    });

    const currentTime = new Date(indiaTime);
    const currentHour = currentTime.getHours();

    if (currentHour < 16 || currentHour >= 22) {
        return res.status(403).json({
            message: "ChickBite Kitchen is closed. Ordering hours are 4:00 PM to 10:00 PM."
        });
    }
    const {
    customer_name,
    customer_phone,
    customer_address,
    customer_latitude,
    customer_longitude,
    items,
    total_amount,
    payment_method,
    upi_transaction_id
} = req.body;

// SERVER-SIDE GPS DISTANCE CHECK
const lat = Number(customer_latitude);
const lon = Number(customer_longitude);

if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 || lat > 90 ||
    lon < -180 || lon > 180
) {
    return res.status(400).json({
        message: "Please share a valid delivery location."
    });
}

const kitchenLat = 17.6967564;
const kitchenLon = 83.0087677;

const R = 6371;
const dLat = (lat - kitchenLat) * Math.PI / 180;
const dLon = (lon - kitchenLon) * Math.PI / 180;

const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(kitchenLat * Math.PI / 180) *
    Math.cos(lat * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;

const serverDistance =
    R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

if (serverDistance > 10) {
    return res.status(403).json({
        message: "Sorry! Delivery is available only within 10 KM."
    });
}

    const sql = `
        INSERT INTO orders
        (customer_name, customer_phone, customer_address, items, total_amount, payment_method, upi_transaction_id)
VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(sql, [
        customer_name,
        customer_phone,
        customer_address,
        JSON.stringify(items),
        total_amount,
        payment_method,
            upi_transaction_id
    ], (err, result) => {
        if (err) {
            console.log(err);
            return res.status(500).json({ message: "Order save failed" });
        }

               const newOrderId = result.insertId;

        // Send new order alert to admin phones
        db.query(
            "SELECT * FROM admin_push_subscriptions",
            (pushErr, subscriptions) => {
                if (pushErr) {
                    console.log("Admin Push Fetch Error:", pushErr.message);
                } else {
                    subscriptions.forEach(sub => {
                        const pushSubscription = {
                            endpoint: sub.endpoint,
                            keys: {
                                p256dh: sub.p256dh,
                                auth: sub.auth
                            }
                        };

                        webpush.sendNotification(
                            pushSubscription,
                            JSON.stringify({
                                title: "🍗 New ChickBite Order!",
                                body: `Order #${newOrderId} | Amount: ₹${total_amount}`,
                                orderId: newOrderId,
                                url: "/admin-login.html"
                            })
                        ).catch(error => {
                            console.log("Admin Push Send Error:", error.statusCode);

                            if (error.statusCode === 404 || error.statusCode === 410) {
                                db.query(
                                    "DELETE FROM admin_push_subscriptions WHERE id = ?",
                                    [sub.id]
                                );
                            }
                        });
                    });
                }
            }
        );

        // Order success response
        res.status(201).json({
            message: "Order saved successfully!",
            orderId: newOrderId
        });
    });
});

const startServer = async () => {
    try {
        await db.promise().query(`
            CREATE TABLE IF NOT EXISTS admin_passkey_credentials (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(100) NOT NULL,
                credential_id VARCHAR(512) NOT NULL,
                public_key TEXT NOT NULL,
                counter BIGINT DEFAULT 0,
                transports TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY unique_credential (credential_id(191))
            )
        `);

        await db.promise().query(`
            CREATE TABLE IF NOT EXISTS admin_passkey_challenges (
                id INT AUTO_INCREMENT PRIMARY KEY,
                challenge VARCHAR(255) NOT NULL,
                username VARCHAR(100) NOT NULL,
                purpose VARCHAR(30) NOT NULL,
                expires_at DATETIME NOT NULL
            )
        `);

        console.log("Admin Passkey tables ready!");

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`ChickBite Kitchen server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
