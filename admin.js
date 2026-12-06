
const API_URL = "https://chickbitekitchen.onrender.com/api";

// Load orders when dashboard opens
document.addEventListener("DOMContentLoaded", () => {
    loadOrders();
});

// Load all customer orders
function loadOrders() {
    const ordersContainer = document.getElementById("ordersContainer");

    if (!ordersContainer) {
        console.error("ordersContainer element not found in admin.html");
        return;
    }

    ordersContainer.innerHTML = "Loading orders...";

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
            ordersContainer.innerHTML = "<p>No orders found.</p>";
            return;
        }

        ordersContainer.innerHTML = "";

        orders.forEach(order => {
            const orderCard = document.createElement("div");
            orderCard.className = "order-card";

            const status = order.order_status || "Pending";
let itemsHTML = "";

try {
    const items = typeof order.items === "string"
        ? JSON.parse(order.items)
        : order.items;

    itemsHTML = items.map(item => `
        <p>
            ${item.name} × ${item.quantity} - ₹${item.price * item.quantity}
        </p>
    `).join("");

} catch (error) {
    itemsHTML = order.items || "";
}
            orderCard.innerHTML = `
                <h3>Order #${order.id}</h3>

                <p><strong>Customer:</strong> ${escapeHTML(order.customer_name || "")}</p>

                <p><strong>Mobile:</strong> ${escapeHTML(order.customer_phone || "")}</p>

                <p><strong>Address:</strong> ${escapeHTML(order.customer_address || "")}</p>

                <p><strong>Items:</strong></p>
${itemsHTML}

                <p><strong>Total:</strong> ₹${Number(order.total_amount || 0).toFixed(2)}</p>

                <p><strong>Payment:</strong> ${escapeHTML(order.payment_method || "")}</p>

                <p><strong>Status:</strong></p>

                <select class="order-status">
                    <option value="Pending" ${status === "Pending" ? "selected" : ""}>Pending</option>
                    <option value="Preparing" ${status === "Preparing" ? "selected" : ""}>Preparing</option>
                    <option value="Out for Delivery" ${status === "Out for Delivery" ? "selected" : ""}>Out for Delivery</option>
                    <option value="Delivered" ${status === "Delivered" ? "selected" : ""}>Delivered</option>
                    <option value="Cancelled" ${status === "Cancelled" ? "selected" : ""}>Cancelled</option>
                </select>

                <button onclick="updateOrderStatus(${Number(order.id)}, this)">
                    Update Status
                </button>

                <button onclick="sendStatusWhatsApp('${escapeHTML(String(order.customer_phone || ""))}', ${Number(order.id)}, this)">
                    Send WhatsApp Update
                </button>

                <hr>
            `;

            ordersContainer.appendChild(orderCard);
        });
    })
    .catch(error => {
        console.error("Load Orders Error:", error);
        ordersContainer.innerHTML =
            "<p>Unable to load orders. Please check backend and login.</p>";
    });
}

// Update dashboard counts
function updateDashboardCounts(orders) {
    const total = orders.length;
    const pending = orders.filter(order => (order.order_status || "Pending") === "Pending").length;
    const preparing = orders.filter(order => order.order_status === "Preparing").length;
    const delivered = orders.filter(order => order.order_status === "Delivered").length;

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
    });
}

// Prepare WhatsApp status message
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

// Prevent customer details from being interpreted as HTML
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

