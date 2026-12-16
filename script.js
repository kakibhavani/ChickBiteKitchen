
// ==========================================
// CHICKBITE KITCHEN - MAIN JAVASCRIPT
// ==========================================

// WHATSAPP CONFIGURATION
const whatsappNumber = "7780277850";
const API_BASE_URL = "https://chickbitekitchen.onrender.com";
const PUSH_PUBLIC_KEY = "BBBZEm8POzxm3hPIuGnJfUjHQvW6GhlLkVbGseh6RzpDRATmeRB5i_c-IEpA15pz-878kYHAB9HoxL9sWcOq8Xc";

// FOOD MENU
const products = [
    {
        id: 1,
        name: "Chicken Wings",
        category: "Wings",
        price: 89,
        description: "Crispy and spicy chicken wings.",
        image: "chicken wings.png"
    },
    {
        id: 2,
        name: "Chicken Roll",
        category: "Rolls",
        price: 59,
        description: "Juicy chicken wrapped in a tasty roll.",
        image: "chicken rolls.png"
    },
    {
        id: 3,
        name: "Egg Roll",
        category: "Rolls",
        price: 39,
        description: "Fresh and delicious egg roll.",
        image: "Egg rolls.png"
    },
    {
        id: 4,
        name: "Chicken Soup",
        category: "Soup",
        price: 59,
        description: "Hot and flavourful chicken soup.",
        image: "chicken soup.png"
    },
    {
        id: 5,
        name: "Chicken Sandwich",
        category: "Sandwich",
        price: 49,
        description: "Tasty chicken sandwich.",
        image: "chicken sandwich.png"
    },
    {
        id: 6,
        name: "Veg Sandwich",
        category: "Sandwich",
        price: 39,
        description: "Fresh and delicious vegetable sandwich.",
        image: "veg sandwich.png"
    }
];

// ==========================================
// WISHLIST - SAVE FAVOURITE FOOD ITEMS
// ==========================================

let favoriteItems = [];

try {
    favoriteItems = JSON.parse(
        localStorage.getItem("chickbiteFavorites") || "[]"
    );
} catch (error) {
    favoriteItems = [];
}

function toggleFavorite(id, button) {

    id = Number(id);

    if (favoriteItems.includes(id)) {

        favoriteItems = favoriteItems.filter(item => item !== id);

        button.innerHTML = "♡";
        button.classList.remove("active");

    } else {

        favoriteItems.push(id);

        button.innerHTML = "♥";
        button.classList.add("active");

    }

    localStorage.setItem(
        "chickbiteFavorites",
        JSON.stringify(favoriteItems)
    );
    displayMenu();
}

// GLOBAL CART DATA
let cart = [];
// CHICKBITE KITCHEN UPI ID
const CHICKBITE_UPI_ID = "7780277850@ybl";
let deliveryCharge = 0;

let customerLatitude = "";
let customerLongitude = "";

// HTML ELEMENTS
const menuCards = document.getElementById("menuCards");
const cartItems = document.getElementById("cartItems");
const cartDrawer = document.getElementById("cartDrawer");
const cartOverlay = document.getElementById("cartOverlay");
const closeCartBtn = document.getElementById("closeCartBtn");
const cartTotal = document.getElementById("cartTotal");

const checkoutBtn = document.getElementById("checkoutBtn");
const checkoutForm = document.getElementById("checkoutForm");

const deliveryDistance = document.getElementById("deliveryDistance");
const deliveryMessage = document.getElementById("deliveryMessage");

const getLocationBtn = document.getElementById("getLocationBtn");
const locationStatus = document.getElementById("locationStatus");

// CART DRAWER FUNCTIONS
function openCartDrawer() {
    if (!cartDrawer || !cartOverlay) return;

    cartDrawer.classList.add("active");
    cartOverlay.classList.add("active");
    document.body.classList.add("cart-open");
}

function closeCartDrawer() {
    if (!cartDrawer || !cartOverlay) return;

    cartDrawer.classList.remove("active");
    cartOverlay.classList.remove("active");
    document.body.classList.remove("cart-open");
}

if (closeCartBtn) {
    closeCartBtn.addEventListener("click", closeCartDrawer);
}
// CONTINUE SHOPPING BUTTON
const continueShoppingBtn = document.getElementById("continueShoppingBtn");

if (continueShoppingBtn) {
    continueShoppingBtn.addEventListener("click", function () {
        closeCartDrawer();

        document.getElementById("menu")?.scrollIntoView({
            behavior: "smooth"
        });
    });
}
if (cartOverlay) {
    cartOverlay.addEventListener("click", closeCartDrawer);
}
// OPEN CART FROM NAVBAR AND FLOATING CART LINKS
document.querySelectorAll('a[href="#cart"]').forEach(link => {
    link.addEventListener("click", function(event) {
        event.preventDefault();
        // CHECK BUSINESS HOURS (4 PM - 10 PM IST)
const indiaTime = new Date().toLocaleString("en-US", {
    timeZone: "Asia/Kolkata"
});

const currentTime = new Date(indiaTime);
const currentHour = currentTime.getHours();

if (currentHour < 16 || currentHour >= 22) {
    alert("Sorry! ChickBite Kitchen is currently closed. Our ordering hours are 4:00 PM to 10:00 PM, Monday to Sunday. Please order during business hours. ❤️");
    return;
}
        openCartDrawer();
    });
});
 // ==========================================
 // DISPLAY FOOD MENU
 // ==========================================

function displayMenu(category = "All") {

    if (!menuCards) return;

    const filteredProducts = category === "All"
        ? products
        : products.filter(item => item.category === category);

    menuCards.innerHTML = filteredProducts.map(item => `
        <article class="menu-card">

            <button
                class="favorite-btn ${favoriteItems.includes(Number(item.id)) ? "active" : ""}"
                onclick="toggleFavorite(${item.id}, this)"
                type="button"
                aria-label="Add to favourites"
            >
                ${favoriteItems.includes(Number(item.id)) ? "♥" : "♡"}
            </button>

            <img
                class="food-photo"
                src="${item.image}"
                alt="${item.name}"
                loading="lazy"
                onerror="this.style.display='none'"
            >

            <span class="menu-label">
                ${item.category.toUpperCase()}
            </span>
<div class="food-rating" id="rating-${item.id}">
    ⭐ Loading rating...
</div>
            <h3>${item.name}</h3>

            <p>${item.description}</p>

            <div class="food-price-row">

                <span class="food-price">
                    ₹${item.price}
                </span>

                <button
                    class="add-cart-btn"
                    onclick="addToCart(${item.id})"
                    type="button"
                >
                    + Add
                </button>

            </div>

        </article>
    `).join("");
products.forEach(item => {
    loadFoodRating(item.id);
});
    renderFavorites();
}



/* ==========================================
   DISPLAY MY FAVORITE FOOD ITEMS
========================================== */

function renderFavorites() {

    const favoriteCards = document.getElementById("favoriteCards");

    if (!favoriteCards) return;

    const savedProducts = products.filter(item =>
        favoriteItems.includes(Number(item.id))
    );

    if (savedProducts.length === 0) {

        favoriteCards.innerHTML = `
            <p class="empty-favorites">
                No favourites yet! Tap the ❤️ on your favourite food.
            </p>
        `;

        return;
    }

    favoriteCards.innerHTML = savedProducts.map(item => `
        <article class="menu-card">

            <button
                class="favorite-btn active"
                onclick="toggleFavorite(${item.id}, this)"
                type="button"
            >♥</button>

            <img
                class="food-photo"
                src="${item.image}"
                alt="${item.name}"
                loading="lazy"
                onerror="this.style.display='none'"
            >

            <span class="menu-label">
                ${item.category.toUpperCase()}
            </span>

            <h3>${item.name}</h3>

            <p>${item.description}</p>

            <div class="food-price-row">

                <span class="food-price">
                    ₹${item.price}
                </span>

                <button
                    class="add-cart-btn"
                    onclick="addToCart(${item.id})"
                    type="button"
                >
                    + Add
                </button>

            </div>

        </article>
    `).join("");
}

// ==========================================
// CATEGORY FILTER
// ==========================================

document.querySelectorAll(".category-btn").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".category-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        displayMenu(button.dataset.category);

    });

});


// ==========================================
// ADD ITEM TO CART
// ==========================================

function addToCart(id) {

    const product = products.find(item => item.id === id);

    if (!product) return;

    const existingItem = cart.find(item => item.id === id);

    if (existingItem) {

        existingItem.quantity++;

    } else {

        cart.push({
            ...product,
            quantity: 1
        });

    }

    displayCart();
openCartDrawer();
}


// ==========================================
// CHANGE CART QUANTITY
// ==========================================

function changeQuantity(id, amount) {

    const item = cart.find(product => product.id === id);

    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {

        cart = cart.filter(product => product.id !== id);

    }

    displayCart();

}


// ==========================================
// DISPLAY CART
// ==========================================

function displayCart() {

    if (!cartItems || !cartTotal) return;

    if (cart.length === 0) {

        cartItems.innerHTML = `
            <p class="empty-cart">
                Your cart is empty. Add something delicious! 🍗
            </p>
        `;

    } else {

        cartItems.innerHTML = cart.map(item => `
            <div class="cart-item">

                <div>
                    <h3>${item.name}</h3>

                    <p>
                        ₹${item.price} × ${item.quantity}
                        = ₹${item.price * item.quantity}
                    </p>
                </div>

                <div class="quantity-controls">

                    <button
                        type="button"
                        onclick="changeQuantity(${item.id}, -1)"
                    >−</button>

                    <strong>${item.quantity}</strong>

                    <button
                        type="button"
                        onclick="changeQuantity(${item.id}, 1)"
                    >+</button>

                </div>

            </div>
        `).join("");

    }

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const grandTotal = total + deliveryCharge;
const phonePePayBtn = document.getElementById("phonePePayBtn");

if (phonePePayBtn) {
    phonePePayBtn.href =
        `upi://pay?pa=${encodeURIComponent(CHICKBITE_UPI_ID)}` +
        `&pn=${encodeURIComponent("ChickBite Kitchen")}` +
        `&am=${grandTotal.toFixed(2)}` +
        `&cu=INR` +
        `&tn=${encodeURIComponent("ChickBite Kitchen Order")}`;
}
    cartTotal.textContent = `₹${total}`;

    const deliveryTotal = document.getElementById("deliveryTotal");
    const grandTotalElement = document.getElementById("grandTotal");

    if (deliveryTotal) {
        deliveryTotal.textContent = `₹${deliveryCharge}`;
    }

    if (grandTotalElement) {
        grandTotalElement.textContent = `₹${grandTotal}`;
    }

}


// ==========================================
// CHECKOUT BUTTON
// ==========================================

if (checkoutBtn && checkoutForm) {

    checkoutBtn.addEventListener("click", function () {

        if (cart.length === 0) {

            alert("Please add items to your cart first!");
            return;

        }

        checkoutForm.hidden = false;

        checkoutForm.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    });

}


// ==========================================
// MOBILE NAVIGATION
// ==========================================

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

if (menuToggle && navLinks) {

    menuToggle.addEventListener("click", () => {

        navLinks.classList.toggle("active");

    });

    document.querySelectorAll(".nav-links a").forEach(link => {

        link.addEventListener("click", () => {

            navLinks.classList.remove("active");

        });

    });

}


// ==========================================
// DELIVERY DISTANCE AND CHARGES
// ==========================================

// ==========================================
// AUTOMATIC GPS DELIVERY DISTANCE
// ==========================================

let actualDeliveryDistance = null;

const KITCHEN_LATITUDE = 17.6967564;
const KITCHEN_LONGITUDE = 83.0087677;

function calculateDeliveryDistance(lat1, lon1, lat2, lon2) {

    const R = 6371;

    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1 * Math.PI / 180) *
        Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) ** 2;

    return R * 2 * Math.atan2(
        Math.sqrt(a),
        Math.sqrt(1 - a)
    );
}

function updateDeliveryCharge() {

    if (!customerLatitude || !customerLongitude) {
        return;
    }

    actualDeliveryDistance = calculateDeliveryDistance(
        KITCHEN_LATITUDE,
        KITCHEN_LONGITUDE,
        Number(customerLatitude),
        Number(customerLongitude)
    );

    if (actualDeliveryDistance > 10) {

        deliveryCharge = 0;

        deliveryMessage.textContent =
            "Sorry! Delivery is not available beyond 10 KM.";

        deliveryMessage.style.color = "#ff4444";

    } else if (actualDeliveryDistance <= 3) {

        deliveryCharge = 10;

    } else if (actualDeliveryDistance <= 5) {

        deliveryCharge = 15;

    } else {

        deliveryCharge = 25;

    }

    if (actualDeliveryDistance <= 10) {

        deliveryMessage.textContent =
            `Distance: ${actualDeliveryDistance.toFixed(2)} KM | Delivery Charge: ₹${deliveryCharge}`;

        deliveryMessage.style.color = "#ff7a00";

    }

    displayCart();
}


// ==========================================
// CUSTOMER CURRENT LOCATION
// ==========================================

if (getLocationBtn) {

    getLocationBtn.addEventListener("click", function (event) {

        // Prevent accidental form submission
        event.preventDefault();

        if (!navigator.geolocation) {

            if (locationStatus) {
                locationStatus.textContent =
                    "Location is not supported by this browser.";
            }

            return;

        }

        if (locationStatus) {
            locationStatus.textContent = "Getting your location...";
        }

        navigator.geolocation.getCurrentPosition(

            function (position) {

                customerLatitude = position.coords.latitude;
                customerLongitude = position.coords.longitude;
updateDeliveryCharge();
                if (locationStatus) {
                    locationStatus.textContent =
                        "✅ Location captured successfully!";
                }

                getLocationBtn.textContent = "📍 Location Added";

            },

            function () {

                if (locationStatus) {
                    locationStatus.textContent =
                        "Unable to get location. Please allow location access.";
                }

            },

            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            }

        );

    });

}


// ==========================================
// SEND ORDER TO WHATSAPP + DATABASE
// ==========================================

const sendOrderBtn = document.getElementById("sendOrderBtn");

if (sendOrderBtn) {

    sendOrderBtn.addEventListener("click", function (event) {

        event.preventDefault();

        const name = document.getElementById("customerName").value.trim();

        const phone = document.getElementById("customerPhone").value.trim();

        const address = document.getElementById("customerAddress").value.trim();

        // CHECK CART
        if (cart.length === 0) {

            alert("Your cart is empty!");
            return;

        }

        // CHECK CUSTOMER DETAILS
        if (!name || !phone || !address) {

            alert("Please fill all delivery details!");
            return;

        }

        // CHECK PHONE NUMBER
        if (!/^[6-9]\d{9}$/.test(phone)) {

            alert("Please enter a valid 10-digit mobile number!");
            return;

        }

        

        // CHECK ACTUAL GPS DELIVERY DISTANCE

if (
    customerLatitude === "" ||
    customerLongitude === "" ||
    actualDeliveryDistance === null
) {
    alert("Please share your current location first!");
    return;
}

if (actualDeliveryDistance > 10) {

    alert(
        "Sorry! We currently deliver only within 10 KM of ChickBite Kitchen."
    );

    return;

}

        // CHECK PAYMENT METHOD
        const selectedPayment = document.querySelector(
            'input[name="paymentMethod"]:checked'
        );

        if (!selectedPayment) {

            alert("Please select a payment method!");
            return;

        }

        const paymentMethod = selectedPayment.value;
if (paymentMethod === "UPI") {
    const transactionId = document
        .getElementById("upiTransactionId")
        .value.trim();

    if (!transactionId) {
        alert("Please enter your UPI Transaction ID!");
        return;
    }
}
        const paymentText = paymentMethod === "COD"
            ? "Cash on Delivery"
            : "UPI Payment";

        // CALCULATE TOTAL
        const total = cart.reduce(
            (sum, item) => sum + item.price * item.quantity,
            0
        );

        const grandTotal = total + deliveryCharge;
        

        // BUILD WHATSAPP MESSAGE
        let message = `🍗 *NEW ORDER - CHICKBITE KITCHEN*\n\n`;

        message += `👤 Name: ${name}\n`;
        message += `📞 Mobile: ${phone}\n`;
        message += `📍 Address: ${address}\n\n`;

        if (customerLatitude && customerLongitude) {

            message += `📍 Google Maps Location: https://www.google.com/maps?q=${customerLatitude},${customerLongitude}\n`;

        } else {

            message += `📍 Location: Not shared\n`;

        }

        message += `\n🍽️ *ORDER ITEMS:*\n`;

        cart.forEach(item => {

            message += `${item.name} x ${item.quantity} = ₹${item.price * item.quantity}\n`;

        });

        message += `\n💳 Payment Method: ${paymentText}\n`;
        message += `💰 Food Subtotal: ₹${total}\n`;
        message += `🚚 Delivery Charge: ₹${deliveryCharge}\n`;
        message += `📦 *Grand Total: ₹${grandTotal}*\n`;

        message += `\nThank you for choosing ChickBite Kitchen! ❤️`;

        // OPEN WHATSAPP
        const whatsappURL =
            `https://wa.me/91${whatsappNumber}?text=${encodeURIComponent(message)}`;

        const whatsappWindow = window.open(
            whatsappURL,
            "_blank"
        );

        if (!whatsappWindow) {

            alert("Please allow pop-ups to open WhatsApp.");
            return;

        }

        // SAVE ORDER TO DATABASE
        sendOrderBtn.disabled = true;
        sendOrderBtn.textContent = "Saving Order...";

        fetch(`${API_BASE_URL}/api/orders`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                customer_name: name,
                customer_phone: phone,
                customer_address: address,
                customer_latitude: customerLatitude,
                customer_longitude: customerLongitude,
                items: cart,
                total_amount: grandTotal,
                payment_method: paymentText,
                upi_transaction_id: paymentMethod === "UPI"
    ? document.getElementById("upiTransactionId").value.trim()
    : null

            })

        })

        .then(response => {

            if (!response.ok) {
                throw new Error("Order could not be saved");
            }

            return response.json();

        })

        .then(data => {

            alert(
                "Order saved successfully! Order ID: " + data.orderId
            );

            // Keep cart unchanged until customer/admin confirms
            sendOrderBtn.disabled = false;
            sendOrderBtn.textContent = "Confirm Order";

        })

        .catch(error => {

            console.error("Order Saving Error:", error);

            alert(
                "Order saving failed. Please contact ChickBite Kitchen."
            );

            sendOrderBtn.disabled = false;
            sendOrderBtn.textContent = "Confirm Order";

        });

    });

}


// ==========================================
// CUSTOMER ORDER TRACKING
// ==========================================


function trackCustomerOrder() {
    const trackingInput = document.getElementById("trackingOrderId");
    const result = document.getElementById("trackingResult");

    if (!trackingInput || !result) return;

    const orderId = trackingInput.value.trim();

    if (!orderId || !/^\d+$/.test(orderId) || Number(orderId) <= 0) {
        result.textContent = "Please enter a valid Order ID.";
        return;
    }

    result.textContent = "Checking your order...";

    fetch(`${API_BASE_URL}/api/track-order/${encodeURIComponent(orderId)}`)
        .then(response => {
            if (!response.ok) throw new Error("Order not found");
            return response.json();
        })
        .then(order => {
            localStorage.setItem("chickbiteTrackedOrderId", order.id);

            displayTrackedOrder(order, result, true);
        })
        .catch(error => {
            console.error("Tracking Error:", error);
            result.textContent = "Order not found. Please check your Order ID.";
        });
}

function displayTrackedOrder(order, result, notify = true) {
    const heading = document.createElement("h3");
    heading.textContent = `Order #${order.id}`;

    const status = document.createElement("p");
    const currentStatus = order.order_status || "Pending";
    status.textContent = `Current Status: ${currentStatus}`;
const paymentStatus = document.createElement("p");
const currentPaymentStatus = order.payment_status || "Pending";

paymentStatus.textContent =
    `Payment Status: ${currentPaymentStatus}`;
    const statusKey = `chickbiteOrderStatus_${order.id}`;
    const previousStatus = localStorage.getItem(statusKey);

    if (notify && previousStatus && previousStatus !== currentStatus) {
        addNotification(
            "Order Status Updated! 🍗",
            `Your Order #${order.id} status changed to: ${currentStatus}`
        );
    }

    localStorage.setItem(statusKey, currentStatus);
    result.replaceChildren(heading, status, paymentStatus);;
}

// AUTOMATIC ORDER STATUS CHECK
let orderStatusCheckInProgress = false;

function checkTrackedOrderStatus() {
    const orderId = localStorage.getItem("chickbiteTrackedOrderId");
    const result = document.getElementById("trackingResult");

    if (!orderId || !result || orderStatusCheckInProgress) return;

    orderStatusCheckInProgress = true;

    fetch(`${API_BASE_URL}/api/track-order/${encodeURIComponent(orderId)}`)
        .then(response => {
            if (!response.ok) throw new Error("Unable to check order");
            return response.json();
        })
        .then(order => {
            displayTrackedOrder(order, result, true);
        })
        .catch(error => {
            console.error("Automatic Order Check Error:", error);
        })
        .finally(() => {
            orderStatusCheckInProgress = false;
        });
}

setInterval(checkTrackedOrderStatus, 15000);



// ==========================================
// INITIAL PAGE LOAD
// ==========================================

displayMenu();
displayCart();
// ==========================================
// RATINGS & REVIEWS
// ==========================================

// Load food items into review dropdown
function loadReviewProducts() {

    const productSelect = document.getElementById("reviewProduct");

    if (!productSelect) return;

    productSelect.innerHTML = `
        <option value="">Select Food Item</option>
        ${products.map(item => `
            <option value="${item.id}">
                ${item.name}
            </option>
        `).join("")}
    `;
}

// Submit customer review
async function submitReview() {

    const customerName = document.getElementById("reviewName").value.trim();
    const productId = Number(document.getElementById("reviewProduct").value);
    const rating = Number(document.getElementById("reviewRating").value);
    const reviewText = document.getElementById("reviewText").value.trim();

    const selectedProduct = products.find(item => Number(item.id) === productId);

    if (!customerName || !selectedProduct) {
        alert("Please enter your name and select a food item.");
        return;
    }

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/reviews`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    customer_name: customerName,
                    product_id: productId,
                    product_name: selectedProduct.name,
                    rating: rating,
                    review_text: reviewText
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Review submission failed");
        }

        alert("Thank you! Your review submitted successfully ❤️");

        document.getElementById("reviewName").value = "";
        document.getElementById("reviewProduct").value = "";
        document.getElementById("reviewText").value = "";

        loadProductReviews(productId);

    } catch (error) {

        console.error("Review Error:", error);
        alert("Unable to submit review. Please try again.");

    }
}

// Display reviews for selected food
async function loadProductReviews(productId) {

    const reviewsList = document.getElementById("reviewsList");

    if (!reviewsList) return;

    reviewsList.innerHTML = "Loading reviews...";

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/reviews/${productId}`
        );

        const reviews = await response.json();

        if (!response.ok) {
            throw new Error("Unable to load reviews");
        }

        if (reviews.length === 0) {
            reviewsList.innerHTML = "<p>No reviews yet. Be the first!</p>";
            return;
        }

        reviewsList.innerHTML = reviews.map(review => `
            <article class="review-card">
                <h3>${escapeReviewText(review.customer_name)}</h3>
                <p class="review-stars">${"⭐".repeat(Number(review.rating))}</p>
                <p>${escapeReviewText(review.review_text || "")}</p>
                <small>${new Date(review.created_at).toLocaleDateString()}</small>
            </article>
        `).join("");

    } catch (error) {

        console.error("Load Reviews Error:", error);
        reviewsList.innerHTML = "<p>Unable to load reviews.</p>";

    }
}

// Prevent customer text from being treated as HTML
function escapeReviewText(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Food selection change
document.getElementById("reviewProduct")?.addEventListener("change", function () {

    if (this.value) {
        loadProductReviews(Number(this.value));
    } else {
        document.getElementById("reviewsList").innerHTML = "";
    }

});

// Load review dropdown
loadReviewProducts();
// LOAD AVERAGE FOOD RATING
async function loadFoodRating(productId) {

    const ratingElement = document.getElementById(
        `rating-${productId}`
    );

    if (!ratingElement) return;

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/reviews/${productId}`
        );

        if (!response.ok) {
            throw new Error("Rating fetch failed");
        }

        const reviews = await response.json();

        if (reviews.length === 0) {
            ratingElement.innerHTML = "⭐ No ratings yet";
            return;
        }

        const total = reviews.reduce(
            (sum, review) => sum + Number(review.rating), 0
        );

        const average = (total / reviews.length).toFixed(1);

        ratingElement.innerHTML =
            `⭐ ${average}/5 (${reviews.length} reviews)`;

    } catch (error) {
        console.error("Rating Error:", error);
        ratingElement.innerHTML = "⭐ Rating unavailable";
    }
}
// ==========================================
// CHICKBITE NOTIFICATIONS
// ==========================================

function getNotifications() {
    return JSON.parse(localStorage.getItem("chickbiteNotifications") || "[]");
}

function saveNotifications(notifications) {
    localStorage.setItem("chickbiteNotifications", JSON.stringify(notifications));
}

function addNotification(title, message) {
    const notifications = getNotifications();

    notifications.unshift({
        id: Date.now(),
        title: title,
        message: message,
        date: new Date().toLocaleString(),
        read: false
    });

    saveNotifications(notifications);
    renderNotifications();
}

function renderNotifications() {
    const container = document.getElementById("notificationsList");
    const countElement = document.getElementById("notificationCount");

    if (!container || !countElement) return;

    const notifications = getNotifications();
    const unreadCount = notifications.filter(item => !item.read).length;

    countElement.textContent = unreadCount;

    if (notifications.length === 0) {
        container.innerHTML = "<p>No notifications yet!</p>";
        return;
    }

    container.innerHTML = notifications.map(item => `
        <div class="notification-card">
            <h3>${escapeReviewText(item.title)}</h3>
            <p>${escapeReviewText(item.message)}</p>
            <small>${escapeReviewText(item.date)}</small>
            ${item.read ? "" : `
                <button type="button" onclick="markNotificationRead(${Number(item.id)})">
                    Mark as Read
                </button>
            `}
        </div>
    `).join("");
}

function markNotificationRead(id) {
    const notifications = getNotifications().map(item => ({
        ...item,
        read: item.id === id ? true : item.read
    }));

    saveNotifications(notifications);
    renderNotifications();
}

// Load notifications when website opens
renderNotifications();
// TEMPORARY TEST NOTIFICATION
if (getNotifications().length === 0) {
    addNotification(
        "Welcome to ChickBite Kitchen! 🍗",
        "Thank you for visiting us. Enjoy our delicious Andhra-style chicken specials!"
    );
}
// =====================================
// CHICKBITE PUSH NOTIFICATIONS
// =====================================



function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
        .replace(/-/g, "+")
        .replace(/_/g, "/");

    const rawData = atob(base64);
    return Uint8Array.from(
        [...rawData].map(char => char.charCodeAt(0))
    );
}

async function enablePushNotifications() {
    try {
        const orderId = localStorage.getItem("chickbiteTrackedOrderId");

        if (!orderId) {
            alert("Please track your order first.");
            return;
        }

        if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
            alert("Push notifications are not supported in this browser.");
            return;
        }

        const permission = await Notification.requestPermission();

        if (permission !== "granted") {
            alert("Please allow notifications in your browser.");
            return;
        }

        const registration = await navigator.serviceWorker.register("/sw.js");
const oldSubscription = await registration.pushManager.getSubscription();

if (oldSubscription) {
    await oldSubscription.unsubscribe();
}
        const subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(PUSH_PUBLIC_KEY)
        });

        const response = await fetch(`${API_BASE_URL}/api/push/subscribe`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                orderId,
                subscription
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Subscription failed");
        }

        alert("Push Notifications Enabled Successfully! 🍗");

    } catch (error) {
        console.error("Push Notification Setup Error:", error);
        alert("Unable to enable notifications. Please try again.");
    }
}
// SHOW UPI QR WHEN UPI IS SELECTED
document.addEventListener("DOMContentLoaded", () => {

    const upiDetails = document.getElementById("upiPaymentDetails");

    const paymentOptions = document.querySelectorAll(
        'input[name="paymentMethod"]'
    );

    function updatePaymentDisplay() {

        const selected = document.querySelector(
            'input[name="paymentMethod"]:checked'
        );

        upiDetails.hidden = !selected || selected.value !== "UPI";

    }

    paymentOptions.forEach(option => {
        option.addEventListener("change", updatePaymentDisplay);
    });

    updatePaymentDisplay();

});
// CHICKBITE UPI QR DISPLAY
function setupUpiPayment() {
    const upiDetails = document.getElementById("upiPaymentDetails");

    if (!upiDetails) return;

    document.querySelectorAll('input[name="paymentMethod"]').forEach(option => {
        option.addEventListener("change", function () {
            upiDetails.hidden = this.value !== "UPI";
        });
    });

    const selected = document.querySelector(
        'input[name="paymentMethod"]:checked'
    );

    upiDetails.hidden = !selected || selected.value !== "UPI";
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupUpiPayment);
} else {
    setupUpiPayment();
}
// ==========================================
// BUSINESS OPEN / CLOSED STATUS
// ==========================================

function updateBusinessStatus() {
    const status = document.getElementById("businessStatus");

    if (!status) return;

    const indiaTime = new Date().toLocaleString("en-US", {
        timeZone: "Asia/Kolkata"
    });

    const currentTime = new Date(indiaTime);
    const hour = currentTime.getHours();

    if (hour >= 16 && hour < 22) {
        status.textContent = "🟢 OPEN NOW – Accepting Orders!";
        status.className = "business-status open";
    } else {
        status.textContent = "🔴 CLOSED – Opens at 4:00 PM";
        status.className = "business-status closed";
    }
}

updateBusinessStatus();
setInterval(updateBusinessStatus, 60000);