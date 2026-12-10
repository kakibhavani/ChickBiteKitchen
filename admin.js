
const API_URL = "https://chickbitekitchen.onrender.com/api";
const ADMIN_PUSH_PUBLIC_KEY = "BBBZEm8POzxm3hPIuGnJfUjHQvW6GhlLkVbGseh6RzpDRATmeRB5i_c-IEpA15pz-878kYHAB9HoxL9sWcOq8Xc";

function adminUrlBase64ToUint8Array(base64) {
    const rawData = atob(base64);
    return Uint8Array.from(
        [...rawData].map(char => char.charCodeAt(0))
    );
}

document.addEventListener("DOMContentLoaded", () => {
    const button = document.getElementById("enableAdminPushBtn");

    if (button) {
        button.addEventListener("click", enableAdminPushNotifications);
    }

    loadOrders();
});

async function enableAdminPushNotifications() {
    try {
        if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
            alert("Push notifications are not supported.");
            return;
        }

        const permission = await Notification.requestPermission();

        if (permission !== "granted") {
            alert("Please allow notifications.");
            return;
        }

        const registration = await navigator.serviceWorker.register("/sw.js");

        let subscription = await registration.pushManager.getSubscription();

if (!subscription) {
    subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: adminUrlBase64ToUint8Array(ADMIN_PUSH_PUBLIC_KEY)
    });
}

        const response = await fetch(`${API_URL}/admin/push/subscribe`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + sessionStorage.getItem("adminToken")
            },
            body: JSON.stringify({ subscription })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Subscription failed");
        }

        alert("New Order Alerts Enabled! 🍗");

    } catch (error) {
        console.error("Admin Push Error:", error);
        alert("Unable to enable alerts. Please try again.");
    }
}


// Load all customer orders
function loadOrders() {
    const ordersContainer = document.getElementById("ordersContainer");

    if (!ordersContainer) {
        console.error("ordersContainer element not found");
        return;
    }

    ordersContainer.innerHTML = `
        <div class="orders-loading">
            🍗 Loading customer orders...
        </div>
    `;

    fetch(`${API_URL}/orders`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + sessionStorage.getItem("adminToken")
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error("Unable to load orders");
        }
        return response.json();
    })
    .then(data => {
        const orders = Array.isArray(data) ? data : data.orders;

        if (!Array.isArray(orders)) {
            throw new Error("Invalid orders response");
        }

        updateDashboardCounts(orders);

        if (orders.length === 0) {
            ordersContainer.innerHTML = `
                <div class="orders-loading">
                    <span>📦</span>
                    No customer orders found.
                </div>
            `;
            return;
        }

        ordersContainer.innerHTML = "";

        orders.forEach(order => {
            const orderCard = document.createElement("div");
            orderCard.className = "order-card";

            const status = order.order_status || "Pending";
            const paymentStatus = order.payment_status || "Pending";
            const safeStatus = escapeHTML(status);

            let itemsHTML = "";

            try {
                const items = typeof order.items === "string"
                    ? JSON.parse(order.items)
                    : order.items;

                if (Array.isArray(items)) {
                    itemsHTML = items.map(item => `
                        <div class="admin-order-item">
                            <span>${escapeHTML(item.name || "Food Item")} × ${Number(item.quantity || 0)}</span>
                            <strong>₹${(Number(item.price || 0) * Number(item.quantity || 0)).toFixed(2)}</strong>
                        </div>
                    `).join("");
                } else {
                    itemsHTML = `<p>${escapeHTML(order.items || "No item details")}</p>`;
                }

            } catch (error) {
                itemsHTML = `<p>${escapeHTML(order.items || "No item details")}</p>`;
            }

            const orderId = Number(order.id);
            const phone = String(order.customer_phone || "");

            orderCard.dataset.phone = phone;

            orderCard.innerHTML = `
                <div class="order-card-top">

                    <div>
                        <span class="order-label">CUSTOMER ORDER</span>
                        <h3>Order #${orderId}</h3>
                    </div>

                    <span class="order-status-badge">
                        ${safeStatus}
                    </span>

                </div>

                <div class="order-customer-details">

                    <div class="order-detail">
                        <span>👤 Customer Name</span>
                        <strong>${escapeHTML(order.customer_name || "N/A")}</strong>
                    </div>

                    <div class="order-detail">
                        <span>📱 Mobile Number</span>
                        <strong>${escapeHTML(phone || "N/A")}</strong>
                    </div>

                    <div class="order-detail address-detail">
                        <span>📍 Delivery Address</span>
                        <strong>${escapeHTML(order.customer_address || "N/A")}</strong>
                    </div>

                </div>

                <div class="admin-order-items">

                    <h4>🍗 Ordered Items</h4>

                    ${itemsHTML}

                </div>

                <div class="order-payment-details">

                    <div>
                        <span>Payment Method</span>
                        <strong>${escapeHTML(order.payment_method || "N/A")}</strong>
                    </div>
<div>
    <span>UPI Transaction ID</span>
    <strong>${escapeHTML(order.upi_transaction_id || "N/A")}</strong>
</div>
                    <div class="order-total">
                        <span>Total Amount</span>
                        <strong>₹${Number(order.total_amount || 0).toFixed(2)}</strong>
                    </div>

                </div>
<div class="payment-status-control">

    <label>Update Payment Status</label>

    <select class="payment-status">
        <option value="Pending" ${paymentStatus === "Pending" ? "selected" : ""}>Pending</option>
        <option value="Verified" ${paymentStatus === "Verified" ? "selected" : ""}>Verified</option>
        <option value="Rejected" ${paymentStatus === "Rejected" ? "selected" : ""}>Rejected</option>
    </select>

    <button class="update-payment-btn"
        onclick="updatePaymentStatus(${orderId}, this)">
        ✓ Update Payment
    </button>

</div>
                <div class="order-status-control">

                    <label>Update Order Status</label>

                    <select class="order-status">
                        <option value="Pending" ${status === "Pending" ? "selected" : ""}>Pending</option>
                        <option value="Preparing" ${status === "Preparing" ? "selected" : ""}>Preparing</option>
                        <option value="Out for Delivery" ${status === "Out for Delivery" ? "selected" : ""}>Out for Delivery</option>
                        <option value="Delivered" ${status === "Delivered" ? "selected" : ""}>Delivered</option>
                        <option value="Cancelled" ${status === "Cancelled" ? "selected" : ""}>Cancelled</option>
                    </select>

                </div>

                <div class="order-action-buttons">

                    <button class="update-order-btn"
                        onclick="updateOrderStatus(${orderId}, this)">
                        ✓ Update Status
                    </button>

                    <button class="whatsapp-order-btn"
                        onclick="sendStatusWhatsApp(this.closest('.order-card').dataset.phone, ${orderId}, this)">
                        💬 WhatsApp Update
                    </button>

                </div>
            `;

            ordersContainer.appendChild(orderCard);
        });
    })
    .catch(error => {
        console.error("Load Orders Error:", error);

        ordersContainer.innerHTML = `
            <div class="orders-loading">
                Unable to load orders. Please check backend and login.
            </div>
        `;
    });
}

// Update dashboard statistics
function updateDashboardCounts(orders) {
    const total = orders.length;

    const pending = orders.filter(order =>
        (order.order_status || "Pending") === "Pending"
    ).length;

    const preparing = orders.filter(order =>
        order.order_status === "Preparing"
    ).length;

    const delivered = orders.filter(order =>
        order.order_status === "Delivered"
    ).length;

    const totalElement = document.getElementById("totalOrders");
    const pendingElement = document.getElementById("pendingOrders");
    const preparingElement = document.getElementById("preparingOrders");
    const deliveredElement = document.getElementById("deliveredOrders");

    if (totalElement) totalElement.textContent = total;
    if (pendingElement) pendingElement.textContent = pending;
    if (preparingElement) preparingElement.textContent = preparing;
    if (deliveredElement) deliveredElement.textContent = delivered;
}

// Update order status in database
function updateOrderStatus(orderId, button) {
    const orderCard = button.closest(".order-card");
    const statusSelect = orderCard.querySelector(".order-status");
    const newStatus = statusSelect.value;

    button.disabled = true;
    button.textContent = "Updating...";

    fetch(`${API_URL}/orders/${orderId}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + sessionStorage.getItem("adminToken")
        },
        body: JSON.stringify({
            order_status: newStatus
        })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error("Status update failed");
        }
        return response.json();
    })
    .then(() => {
        alert("Order status updated successfully!");
        loadOrders();
    })
    .catch(error => {
        console.error("Update Status Error:", error);
        alert("Unable to update order status. Please check backend.");
        button.disabled = false;
        button.textContent = "✓ Update Status";
    });
}
// Update payment status in database
function updatePaymentStatus(orderId, button) {
    const orderCard = button.closest(".order-card");
    const statusSelect = orderCard.querySelector(".payment-status");
    const newStatus = statusSelect.value;

    if (newStatus === "Verified") {
        const confirmPayment = confirm(
            "PhonePe lo payment verify chesారా?"
        );

        if (!confirmPayment) return;
    }

    button.disabled = true;
    button.textContent = "Updating...";

    fetch(`${API_URL}/orders/${orderId}/payment`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + sessionStorage.getItem("adminToken")
        },
        body: JSON.stringify({
            payment_status: newStatus
        })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error("Payment status update failed");
        }
        return response.json();
    })
    .then(() => {
        alert("Payment status updated successfully!");
        loadOrders();
    })
    .catch(error => {
        console.error("Payment Status Error:", error);
        alert("Unable to update payment status.");
        button.disabled = false;
        button.textContent = "✓ Update Payment";
    });
}
// Send WhatsApp status update
function sendStatusWhatsApp(phone, orderId, button) {
    const orderCard = button.closest(".order-card");
    const status = orderCard.querySelector(".order-status").value;

    const messages = {
        "Pending": `ChickBite Kitchen: We received your order #${orderId}.`,
        "Preparing": `ChickBite Kitchen: Your order #${orderId} is being prepared.`,
        "Out for Delivery": `ChickBite Kitchen: Your order #${orderId} is out for delivery.`,
        "Delivered": `ChickBite Kitchen: Your order #${orderId} has been delivered. Enjoy your meal!`,
        "Cancelled": `ChickBite Kitchen: Your order #${orderId} has been cancelled. Please contact ChickBite Kitchen for details.`
    };

    const digits = String(phone).replace(/\D/g, "");

    if (!digits) {
        alert("Customer phone number is missing.");
        return;
    }

    const whatsappNumber =
        digits.length === 10 ? "91" + digits : digits;

    const message = messages[status];

    const whatsappURL =
        `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

    window.open(whatsappURL, "_blank");
}

// Escape HTML for customer-provided data
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

