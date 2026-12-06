
// ==========================================
// CHICKBITE KITCHEN - MAIN JAVASCRIPT
// ==========================================

// WHATSAPP CONFIGURATION
const whatsappNumber = "7780277850";
const API_BASE_URL = "https://chickbitekitchen.onrender.com";

// FOOD MENU
const products = [
    {
        id: 1,
        name: "Classic Chicken Soup",
        category: "Soup",
        price: 59,
        description: "Warm and flavourful chicken soup.",
        image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=600"
    },
    {
        id: 2,
        name: "Spicy Chicken Soup",
        category: "Soup",
        price: 69,
        description: "Andhra-style spicy chicken soup.",
        image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=600"
    },
    {
        id: 3,
        name: "Classic Chicken Roll",
        category: "Rolls",
        price: 89,
        description: "Juicy chicken wrapped in a tasty roll.",
        image: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=600"
    },
    {
        id: 4,
        name: "Spicy Chicken Roll",
        category: "Rolls",
        price: 99,
        description: "A delicious roll with Andhra spice.",
        image: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=600"
    },
    {
        id: 5,
        name: "Crispy Chicken Wings",
        category: "Wings",
        price: 129,
        description: "Crispy and tasty chicken wings.",
        image: "https://images.unsplash.com/photo-1608039829572-78524f79c4c7?w=600"
    },
    {
        id: 6,
        name: "Spicy Masala Wings",
        category: "Wings",
        price: 149,
        description: "Chicken wings with bold spicy masala.",
        image: "https://images.unsplash.com/photo-1608039829572-78524f79c4c7?w=600"
    }
];

// GLOBAL CART DATA
let cart = [];
let deliveryCharge = 0;

let customerLatitude = "";
let customerLongitude = "";

// HTML ELEMENTS
const menuCards = document.getElementById("menuCards");
const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");

const checkoutBtn = document.getElementById("checkoutBtn");
const checkoutForm = document.getElementById("checkoutForm");

const deliveryDistance = document.getElementById("deliveryDistance");
const deliveryMessage = document.getElementById("deliveryMessage");

const getLocationBtn = document.getElementById("getLocationBtn");
const locationStatus = document.getElementById("locationStatus");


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

if (deliveryDistance) {

    deliveryDistance.addEventListener("change", function () {

        const distance = Number(this.value);

        if (!distance) {

            deliveryCharge = 0;

            if (deliveryMessage) {
                deliveryMessage.textContent = "";
            }

        } else if (distance <= 3) {

            deliveryCharge = 20;

            if (deliveryMessage) {
                deliveryMessage.textContent = "Delivery Charge: ₹20";
            }

        } else if (distance <= 5) {

            deliveryCharge = 30;

            if (deliveryMessage) {
                deliveryMessage.textContent = "Delivery Charge: ₹30";
            }

        } else if (distance <= 10) {

            deliveryCharge = 40;

            if (deliveryMessage) {
                deliveryMessage.textContent = "Delivery Charge: ₹40";
            }

        } else {

            deliveryCharge = 0;

            if (deliveryMessage) {
                deliveryMessage.textContent =
                    "Sorry! Delivery is not available above 10 KM.";

                deliveryMessage.style.color = "#ff4444";
            }

            displayCart();
            return;

        }

        if (deliveryMessage) {
            deliveryMessage.style.color = "#ff7a00";
        }

        displayCart();

    });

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

        // CHECK DELIVERY DISTANCE
        const selectedDistance = Number(
            deliveryDistance ? deliveryDistance.value : 0
        );

        if (!selectedDistance) {

            alert("Please select your delivery distance!");
            return;

        }

        if (selectedDistance > 10) {

            alert(
                "Sorry! We deliver only within 10 KM of ChickBite Kitchen."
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
                items: cart,
                total_amount: grandTotal,
                payment_method: paymentText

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

    fetch(
        `${API_BASE_URL}/api/track-order/${encodeURIComponent(orderId)}`
    )

    .then(response => {

        if (!response.ok) {
            throw new Error("Order not found");
        }

        return response.json();

    })

    .then(order => {

        const heading = document.createElement("h3");
        heading.textContent = `Order #${order.id}`;

        const status = document.createElement("p");
        status.textContent =
            `Current Status: ${order.order_status || "Pending"}`;

        result.replaceChildren(heading, status);

    })

    .catch(error => {

        console.error("Tracking Error:", error);

        result.textContent =
            "Order not found. Please check your Order ID.";

    });

}


// ==========================================
// INITIAL PAGE LOAD
// ==========================================

displayMenu();
displayCart();

