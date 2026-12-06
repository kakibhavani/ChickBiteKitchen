
// CHICKBITE KITCHEN - FOOD MENU
// WhatsApp number (India country code 91)
const whatsappNumber = "7780277850";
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

let cart = [];
let deliveryCharge = 0;
const menuCards = document.getElementById("menuCards");
const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");

// DISPLAY MENU

function displayMenu(category = "All") {
    const filteredProducts = category === "All"
        ? products
        : products.filter(item => item.category === category);

    menuCards.innerHTML = filteredProducts.map(item => `
        <article class="menu-card">
            <img class="food-photo"
                 src="${item.image}"
                 alt="${item.name}"
                 onerror="this.style.display='none'">

            <span class="menu-label">${item.category.toUpperCase()}</span>
            <h3>${item.name}</h3>
            <p>${item.description}</p>

            <div class="food-price-row">
                <span class="food-price">₹${item.price}</span>
                <button class="add-cart-btn"
                        onclick="addToCart(${item.id})">
                    + Add
                </button>
            </div>
        </article>
    `).join("");
}

// CATEGORY FILTER

document.querySelectorAll(".category-btn").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".category-btn")
            .forEach(btn => btn.classList.remove("active"));

        button.classList.add("active");
        displayMenu(button.dataset.category);
    });
});

// ADD TO CART

function addToCart(id) {
    const product = products.find(item => item.id === id);
    const existingItem = cart.find(item => item.id === id);

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({ ...product, quantity: 1 });
    }

    displayCart();
}

// CHANGE QUANTITY

function changeQuantity(id, amount) {
    const item = cart.find(product => product.id === id);

    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
        cart = cart.filter(product => product.id !== id);
    }

    displayCart();
}

// DISPLAY CART

function displayCart() {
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
                    <p>₹${item.price} × ${item.quantity}
                       = ₹${item.price * item.quantity}</p>
                </div>

                <div class="quantity-controls">
                    <button onclick="changeQuantity(${item.id}, -1)">−</button>
                    <strong>${item.quantity}</strong>
                    <button onclick="changeQuantity(${item.id}, 1)">+</button>
                </div>
            </div>
        `).join("");
    }

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );

    cartTotal.textContent = `₹${total}`;

    // UPDATE BILL
    document.getElementById("deliveryTotal").textContent =
        `₹${deliveryCharge}`;

    document.getElementById("grandTotal").textContent =
        `₹${total + deliveryCharge}`;
}
// CHECKOUT - OPEN CUSTOMER FORM

const checkoutBtn = document.getElementById("checkoutBtn");
const checkoutForm = document.getElementById("checkoutForm");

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

// MOBILE NAVIGATION

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

menuToggle.addEventListener("click", () => {
    navLinks.classList.toggle("active");
});

document.querySelectorAll(".nav-links a").forEach(link => {
    link.addEventListener("click", () => {
        navLinks.classList.remove("active");
    });
});

// INITIAL LOAD

displayMenu();
displayCart();
// SEND ORDER TO WHATSAPP

document.getElementById("sendOrderBtn").addEventListener("click", function () {

    const name = document.getElementById("customerName").value.trim();
    const phone = document.getElementById("customerPhone").value.trim();
    const address = document.getElementById("customerAddress").value.trim();

    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    if (!name || !phone || !address) {
        alert("Please fill all delivery details!");
        return;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
        alert("Please enter a valid 10-digit mobile number!");
        return;
    }
    
// DELIVERY DISTANCE VALIDATION

const selectedDistance = Number(
    document.getElementById("deliveryDistance").value
);

if (!selectedDistance) {
    alert("Please select your delivery distance!");
    return;
}

if (selectedDistance > 10) {
    alert("Sorry! We deliver only within 10 KM of ChickBite Kitchen.");
    return;
}
    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );
const paymentMethod = document.querySelector(
    'input[name="paymentMethod"]:checked'
).value;

const paymentText = paymentMethod === "COD"
    ? "Cash on Delivery"
    : "UPI Payment";
    let message = `🍗 *NEW ORDER - CHICKBITE KITCHEN*\n\n`;
    message += `👤 Name: ${name}\n`;
    message += `📞 Mobile: ${phone}\n`;
    message += `📍 Address: ${address}\n\n`;
    if (customerLatitude && customerLongitude) {
    message += `📍 Google Maps Location: https://www.google.com/maps?q=${customerLatitude},${customerLongitude}\n`;
} else {
    message += `📍 Location: Not shared\n`;
}
    message += `🍽️ *ORDER ITEMS:*\n`;

    cart.forEach(item => {
        message += `${item.name} x ${item.quantity} = ₹${item.price * item.quantity}\n`;
    });

   message += `\n💳 Payment Method: ${paymentText}\n`;
message += `💰 *Food Subtotal: ₹${total}*\n`;
const grandTotal = total + deliveryCharge;

message += `🚚 Delivery Charge: ₹${deliveryCharge}\n`;
message += `📦 Grand Total: ₹${grandTotal}\n`;
    message += `\nThank you for choosing ChickBite Kitchen!`;

  // SAVE ORDER TO DATABASE AND OPEN WHATSAPP

const whatsappURL =
    `https://wa.me/91${whatsappNumber}?text=${encodeURIComponent(message)}`;

const whatsappWindow = window.open(whatsappURL, "_blank");
if (!whatsappWindow) {
    alert("Please allow pop-ups to open WhatsApp.");
    return;
}

fetch("https://chickbitekitchen.onrender.com/api/orders", {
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
    alert("Order saved successfully! Order ID: " + data.orderId);

    
})
.catch(error => {
    whatsappWindow.close();
    alert("Order saving failed. Please try again.");
    console.error(error);
});  
});
// DELIVERY CHARGE CALCULATION

const deliveryDistance = document.getElementById("deliveryDistance");
console.log("Delivery Distance Element:", deliveryDistance);
const deliveryMessage = document.getElementById("deliveryMessage");



deliveryDistance.addEventListener("change", function () {

    const distance = Number(this.value);

    if (!distance) {
        deliveryCharge = 0;
        deliveryMessage.textContent = "";
    }
    else if (distance <= 3) {
        deliveryCharge = 20;
        deliveryMessage.textContent = "Delivery Charge: ₹20";
    }
    else if (distance <= 5) {
        deliveryCharge = 30;
        deliveryMessage.textContent = "Delivery Charge: ₹30";
    }
    else if (distance <= 10) {
        deliveryCharge = 40;
        deliveryMessage.textContent = "Delivery Charge: ₹40";
    }
    else {
        deliveryCharge = 0;
        deliveryMessage.textContent =
            "Sorry! Delivery is not available above 10 KM.";
        deliveryMessage.style.color = "#ff4444";
        displayCart();
        return;
    }

    deliveryMessage.style.color = "#ff7a00";
    displayCart();
});
// CUSTOMER CURRENT LOCATION
const getLocationBtn = document.getElementById("getLocationBtn");
const locationStatus = document.getElementById("locationStatus");

let customerLatitude = "";
let customerLongitude = "";

getLocationBtn.addEventListener("click", function () {

    if (!navigator.geolocation) {
        locationStatus.textContent = "Location is not supported by this browser.";
        return;
    }

    locationStatus.textContent = "Getting your location...";

    navigator.geolocation.getCurrentPosition(
        function (position) {
            customerLatitude = position.coords.latitude;
            customerLongitude = position.coords.longitude;

            locationStatus.textContent = "✅ Location captured successfully!";
            getLocationBtn.textContent = "📍 Location Added";
        },
        function (error) {
            locationStatus.textContent =
                "Unable to get location. Please allow location access.";
        }
    );
});

// CUSTOMER ORDER TRACKING
function trackCustomerOrder() {
    const orderId = document.getElementById("trackingOrderId").value.trim();
    const result = document.getElementById("trackingResult");

    if (!orderId || Number(orderId) <= 0) {
        result.textContent = "Please enter a valid Order ID.";
        return;
    }

    result.textContent = "Checking your order...";

    fetch(`https://chickbitekitchen.onrender.com/api/track-order/${encodeURIComponent(orderId)}`)
        .then(response => {
            if (!response.ok) {
                throw new Error("Order not found");
            }
            return response.json();
        })
        .then(order => {
            result.innerHTML = `
                <h3>Order #${order.id}</h3>
                <p>Current Status: ${order.order_status || "Pending"}</p>
            `;
        })
        .catch(error => {
            console.error("Tracking Error:", error);
            result.textContent = "Order not found. Please check your Order ID.";
        });
}
