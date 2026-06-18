// DYNAMIC PRODUCT DATABASE (Loaded from server)
let PRODUCTS = [];

// APP STATE
let state = {
    cart: [],
    selectedProduct: null,
    currentCategory: "all",
    searchQuery: "",
    orders: [],
    deliveryFee: 2.99
};

// DOM ELEMENTS
const dom = {
    // Header & Navigation
    logoBtn: document.getElementById("logo-button"),
    navMenuBtn: document.getElementById("nav-menu-btn"),
    navOrdersBtn: document.getElementById("nav-orders-btn"),
    searchInput: document.getElementById("food-search-input"),
    cartBtn: document.getElementById("open-cart-drawer-btn"),
    cartBadge: document.getElementById("cart-item-count"),

    // Views
    menuView: document.getElementById("menu-view-container"),
    ordersView: document.getElementById("orders-view-container"),
    heroSection: document.getElementById("hero-banner"),
    heroExploreBtn: document.getElementById("hero-explore-btn"),

    // Categories
    categoryPills: document.querySelectorAll(".category-pill"),
    foodItemsGrid: document.getElementById("food-items-grid"),
    orderHistoryList: document.getElementById("order-history-list"),
    backToMenuBtn: document.getElementById("back-to-menu-btn"),
    footerMenuLink: document.getElementById("footer-menu-link"),
    footerOrdersLink: document.getElementById("footer-orders-link"),

    // Drawer / Overlay
    cartDrawer: document.getElementById("cart-drawer-container"),
    closeCartBtn: document.getElementById("close-cart-drawer-btn"),
    appOverlay: document.getElementById("app-overlay"),

    // Cart details
    cartItemsList: document.getElementById("cart-items-list"),
    cartSubtotal: document.getElementById("cart-subtotal"),
    cartDeliveryFee: document.getElementById("cart-delivery-fee"),
    cartGrandTotal: document.getElementById("cart-grand-total"),
    cartNote: document.getElementById("cart-note"),
    proceedCheckoutBtn: document.getElementById("proceed-checkout-btn"),

    // Customize Modal
    customizeModal: document.getElementById("customize-item-modal"),
    closeCustomizeBtn: document.getElementById("close-customize-modal-btn"),
    modalImg: document.getElementById("modal-item-image"),
    modalCategory: document.getElementById("modal-item-category"),
    modalName: document.getElementById("modal-item-name"),
    modalDesc: document.getElementById("modal-item-description"),
    modalToppingsContainer: document.getElementById("modal-toppings-container"),
    modalQtyMinus: document.getElementById("modal-qty-minus"),
    modalQtyPlus: document.getElementById("modal-qty-plus"),
    modalQtyVal: document.getElementById("modal-qty-val"),
    modalTotalPrice: document.getElementById("modal-item-total-price"),
    modalAddToCartBtn: document.getElementById("modal-add-to-cart-btn"),

    // Checkout Modal
    checkoutModal: document.getElementById("checkout-modal"),
    closeCheckoutBtn: document.getElementById("close-checkout-modal-btn"),
    checkoutForm: document.getElementById("checkout-form"),
    checkoutItemsSummary: document.getElementById("checkout-items-summary"),
    checkoutGrandTotal: document.getElementById("checkout-grand-total"),
    checkoutService: document.getElementById("checkout-service"),

    // Live Tracking Modal
    trackingModal: document.getElementById("tracking-modal"),
    trackingCloseBtn: document.getElementById("tracking-close-btn"),
    trackingOrderId: document.getElementById("tracking-order-id"),
    trackingFillBar: document.getElementById("tracking-fill-bar"),
    trackingSteps: {
        received: document.getElementById("step-received"),
        cooking: document.getElementById("step-cooking"),
        delivery: document.getElementById("step-delivery"),
        arrived: document.getElementById("step-arrived")
    },
    trackingETA: document.getElementById("tracking-eta")
};

// INITIALIZATION
function init() {
    bindEvents();
    fetchProducts();
    fetchOrderHistory();
    updateCartUI();
}

// BIND ALL DOM EVENT LISTENERS
function bindEvents() {
    // Nav Navigation Actions
    dom.logoBtn.addEventListener("click", () => switchView("menu"));
    dom.navMenuBtn.addEventListener("click", (e) => { e.preventDefault(); switchView("menu"); });
    dom.navOrdersBtn.addEventListener("click", (e) => { e.preventDefault(); switchView("orders"); });
    dom.footerMenuLink.addEventListener("click", (e) => { e.preventDefault(); switchView("menu"); });
    dom.footerOrdersLink.addEventListener("click", (e) => { e.preventDefault(); switchView("orders"); });
    dom.backToMenuBtn.addEventListener("click", () => switchView("menu"));
    dom.heroExploreBtn.addEventListener("click", () => {
        dom.menuView.scrollIntoView({ behavior: 'smooth' });
    });

    // Category Selection
    dom.categoryPills.forEach(pill => {
        pill.addEventListener("click", () => {
            dom.categoryPills.forEach(p => p.classList.remove("active"));
            pill.classList.add("active");
            state.currentCategory = pill.getAttribute("data-category");
            renderProducts();
        });
    });

    // Search bar filter
    dom.searchInput.addEventListener("input", (e) => {
        state.searchQuery = e.target.value.toLowerCase().trim();
        renderProducts();
    });

    // Drawer Opening / Closing
    dom.cartBtn.addEventListener("click", openCartDrawer);
    dom.closeCartBtn.addEventListener("click", closeCartDrawer);
    dom.appOverlay.addEventListener("click", closeAllOverlays);

    // Modal Closing
    dom.closeCustomizeBtn.addEventListener("click", closeCustomizeModal);
    dom.closeCheckoutBtn.addEventListener("click", closeCheckoutModal);

    // Quantity selectors in Modal
    dom.modalQtyMinus.addEventListener("click", () => adjustModalQty(-1));
    dom.modalQtyPlus.addEventListener("click", () => adjustModalQty(1));

    // Cart Action events
    dom.modalAddToCartBtn.addEventListener("click", addToCartFromModal);
    dom.proceedCheckoutBtn.addEventListener("click", openCheckoutModal);
    dom.checkoutService.addEventListener("change", (e) => {
        state.deliveryFee = e.target.value === "pickup" ? 0 : 2.99;
        updateCartUI();
        dom.checkoutGrandTotal.textContent = `$${(getCartSubtotal() + state.deliveryFee).toFixed(2)}`;
    });

    // Checkout submission
    dom.checkoutForm.addEventListener("submit", handleOrderSubmit);
    dom.trackingCloseBtn.addEventListener("click", closeTrackingModal);
}

// SWITCH VIEWS BETWEEN MENU AND HISTORY
function switchView(viewName) {
    if (viewName === "menu") {
        dom.menuView.classList.remove("hidden");
        dom.heroSection.classList.remove("hidden");
        dom.ordersView.classList.add("hidden");
        dom.navMenuBtn.classList.add("active");
        dom.navOrdersBtn.classList.remove("active");
    } else if (viewName === "orders") {
        dom.menuView.classList.add("hidden");
        dom.heroSection.classList.add("hidden");
        dom.ordersView.classList.remove("hidden");
        dom.navMenuBtn.classList.remove("active");
        dom.navOrdersBtn.classList.add("active");
        fetchOrderHistory();
    }
    closeAllOverlays();
}

// FETCH PRODUCTS LIST FROM SERVER
async function fetchProducts() {
    try {
        const response = await fetch('/api/products');
        if (!response.ok) throw new Error("Failed to load products from server");
        PRODUCTS = await response.json();
        renderProducts();
    } catch (err) {
        console.error("Error loading products catalog:", err);
        dom.foodItemsGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <i class="fa-solid fa-triangle-exclamation empty-icon"></i>
                <h3>Server connection failed</h3>
                <p>Could not connect to products database. Please make sure server is running.</p>
            </div>
        `;
    }
}

// FETCH ORDERS HISTORY FROM SERVER
async function fetchOrderHistory() {
    try {
        const response = await fetch('/api/orders');
        if (!response.ok) throw new Error("Failed to load orders history");
        state.orders = await response.json();
        renderOrderHistory();
    } catch (err) {
        console.error("Error loading order list:", err);
    }
}

// RENDER PRODUCTS GRID
function renderProducts() {
    dom.foodItemsGrid.innerHTML = "";
    
    const filtered = PRODUCTS.filter(prod => {
        const matchesCategory = state.currentCategory === "all" || prod.category === state.currentCategory;
        const matchesSearch = prod.name.toLowerCase().includes(state.searchQuery) || 
                              prod.description.toLowerCase().includes(state.searchQuery);
        return matchesCategory && matchesSearch;
    });

    if (filtered.length === 0) {
        dom.foodItemsGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1; width: 100%;">
                <i class="fa-solid fa-pizza-slice empty-icon"></i>
                <h3>No items match your search</h3>
                <p>Try searching for burgers, tacos, fries, or churros instead!</p>
            </div>
        `;
        return;
    }

    filtered.forEach(prod => {
        const card = document.createElement("div");
        card.className = "food-card";
        
        card.innerHTML = `
            <div class="card-img-container">
                ${prod.video ? `
                    <video class="card-video-bg" autoplay loop muted playsinline>
                        <source src="${prod.video}">
                    </video>
                ` : `
                    <img src="${prod.image}" alt="${prod.name}">
                `}
                <div class="card-tags">
                    <span class="card-rating-badge"><i class="fa-solid fa-star"></i> ${prod.rating}</span>
                    <span class="card-price-tag">$${prod.price.toFixed(2)}</span>
                </div>
            </div>
            <div class="card-body">
                <h3>${prod.name}</h3>
                <p>${prod.description}</p>
                <div class="card-action-row">
                    <span class="card-customize-label"><i class="fa-solid fa-sliders"></i> Customize</span>
                    <button class="card-add-btn" data-id="${prod.id}" aria-label="Customize ${prod.name}">
                        <i class="fa-solid fa-plus"></i>
                    </button>
                </div>
            </div>
        `;

        // Add Event Listeners for opening detail modal
        const cardAddBtn = card.querySelector(".card-add-btn");
        cardAddBtn.addEventListener("click", () => openCustomizeModal(prod.id));
        card.addEventListener("click", (e) => {
            if (!e.target.closest('.card-add-btn')) {
                openCustomizeModal(prod.id);
            }
        });

        dom.foodItemsGrid.appendChild(card);
    });
}

// DRAWER & OVERLAY CONTROLLERS
function openCartDrawer() {
    dom.cartDrawer.classList.add("open");
    dom.appOverlay.classList.add("open");
    document.body.style.overflow = "hidden"; // disable background scrolling
}

function closeCartDrawer() {
    dom.cartDrawer.classList.remove("open");
    if (!dom.customizeModal.classList.contains("open") && !dom.checkoutModal.classList.contains("open") && !dom.trackingModal.classList.contains("open")) {
        dom.appOverlay.classList.remove("open");
        document.body.style.overflow = "";
    }
}

function closeAllOverlays() {
    closeCartDrawer();
    closeCustomizeModal();
    closeCheckoutModal();
}

// CUSTOMIZE FOOD MODAL LOGIC
let modalState = {
    qty: 1,
    spice: "Mild",
    toppings: []
};

function openCustomizeModal(productId) {
    const product = PRODUCTS.find(p => p.id === productId);
    if (!product) return;

    state.selectedProduct = product;
    modalState = {
        qty: 1,
        spice: "Mild",
        toppings: []
    };

    // Load data into modal elements
    const modalMediaContainer = dom.modalImg.parentElement;
    if (product.video) {
        modalMediaContainer.innerHTML = `
            <video id="modal-item-image" class="modal-video-bg" autoplay loop muted playsinline>
                <source src="${product.video}">
            </video>
        `;
    } else {
        modalMediaContainer.innerHTML = `
            <img id="modal-item-image" src="${product.image}" alt="${product.name}">
        `;
    }
    dom.modalImg = document.getElementById("modal-item-image");
    dom.modalCategory.textContent = product.category === "mains" ? "Sizzling Grills" : 
                                    product.category === "sides" ? "Loaded Sides" : 
                                    product.category === "desserts" ? "Sweet Treats" : "Cool Drinks";
    dom.modalName.textContent = product.name;
    dom.modalDesc.textContent = product.description;
    dom.modalQtyVal.textContent = modalState.qty;

    // Reset spice options to Mild
    const defaultSpice = dom.customizeModal.querySelector("input[name='spice-level'][value='Mild']");
    if (defaultSpice) defaultSpice.checked = true;

    // Load toppings dynamically
    dom.modalToppingsContainer.innerHTML = "";
    product.toppings.forEach((top, idx) => {
        const topCard = document.createElement("label");
        topCard.className = "topping-checkbox-card";
        topCard.innerHTML = `
            <input type="checkbox" name="extra-topping" value="${top.name}" data-price="${top.price}">
            <span class="topping-pill">
                <span>${top.name}</span>
                <span class="topping-price">+$${top.price.toFixed(2)}</span>
            </span>
        `;
        
        topCard.querySelector("input").addEventListener("change", (e) => {
            const val = e.target.value;
            const price = parseFloat(e.target.dataset.price);
            if (e.target.checked) {
                modalState.toppings.push({ name: val, price: price });
            } else {
                modalState.toppings = modalState.toppings.filter(t => t.name !== val);
            }
            updateModalPrice();
        });

        dom.modalToppingsContainer.appendChild(topCard);
    });

    updateModalPrice();
    
    // Open modal
    dom.customizeModal.classList.add("open");
    dom.appOverlay.classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeCustomizeModal() {
    dom.customizeModal.classList.remove("open");
    if (!dom.cartDrawer.classList.contains("open") && !dom.checkoutModal.classList.contains("open") && !dom.trackingModal.classList.contains("open")) {
        dom.appOverlay.classList.remove("open");
        document.body.style.overflow = "";
    }
}

function adjustModalQty(change) {
    let newQty = modalState.qty + change;
    if (newQty < 1) newQty = 1;
    if (newQty > 10) newQty = 10; // limit single add-to-cart
    modalState.qty = newQty;
    dom.modalQtyVal.textContent = newQty;
    updateModalPrice();
}

function updateModalPrice() {
    if (!state.selectedProduct) return;
    
    const basePrice = state.selectedProduct.price;
    const toppingsPrice = modalState.toppings.reduce((sum, t) => sum + t.price, 0);
    const totalPrice = (basePrice + toppingsPrice) * modalState.qty;
    
    dom.modalTotalPrice.textContent = `$${totalPrice.toFixed(2)}`;
}

// CART STATE CONTROL
function addToCartFromModal() {
    if (!state.selectedProduct) return;

    // Get selected spice level
    const selectedSpiceEl = dom.customizeModal.querySelector("input[name='spice-level']:checked");
    const spiceLevel = selectedSpiceEl ? selectedSpiceEl.value : "Mild";

    // Generate unique identifier based on options so items with different customizations don't group together
    const toppingNames = modalState.toppings.map(t => t.name).sort().join("|");
    const customId = `${state.selectedProduct.id}-${spiceLevel}-${toppingNames}`;

    // Check if item already exists in cart with same customizations
    const existingIndex = state.cart.findIndex(item => item.customId === customId);
    
    if (existingIndex > -1) {
        state.cart[existingIndex].qty += modalState.qty;
    } else {
        state.cart.push({
            customId: customId,
            product: state.selectedProduct,
            qty: modalState.qty,
            spice: spiceLevel,
            toppings: [...modalState.toppings],
            price: state.selectedProduct.price + modalState.toppings.reduce((sum, t) => sum + t.price, 0)
        });
    }

    closeCustomizeModal();
    updateCartUI();
    openCartDrawer();

    // Trigger micro-animation on Cart Badge
    dom.cartBtn.classList.add("cart-added-pulse");
    setTimeout(() => dom.cartBtn.classList.remove("cart-added-pulse"), 400);
}

function getCartSubtotal() {
    return state.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
}

function updateCartUI() {
    // Clear lists
    dom.cartItemsList.innerHTML = "";
    
    const subtotal = getCartSubtotal();
    const totalQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
    
    // Update badge counts
    dom.cartBadge.textContent = totalQty;
    
    if (state.cart.length === 0) {
        dom.cartItemsList.innerHTML = `
            <div class="empty-cart-state">
                <i class="fa-solid fa-hotdog empty-icon"></i>
                <p>Your bag is empty. Let's fill it up with savory treats!</p>
            </div>
        `;
        dom.cartSubtotal.textContent = "$0.00";
        dom.cartDeliveryFee.textContent = "$0.00";
        dom.cartGrandTotal.textContent = "$0.00";
        dom.proceedCheckoutBtn.disabled = true;
        return;
    }

    // Populate drawer items list
    state.cart.forEach(item => {
        const itemEl = document.createElement("div");
        itemEl.className = "cart-item";
        
        let customizationStr = `Spice: ${item.spice}`;
        if (item.toppings.length > 0) {
            customizationStr += `, +${item.toppings.map(t => t.name).join(", ")}`;
        }

        itemEl.innerHTML = `
            <img src="${item.product.image}" alt="${item.product.name}" class="cart-item-img">
            <div class="cart-item-info">
                <h4>${item.product.name}</h4>
                <p class="cart-item-details">${customizationStr}</p>
                <div class="cart-item-price">$${(item.price * item.qty).toFixed(2)}</div>
            </div>
            <div class="cart-item-controls">
                <div class="cart-qty-picker">
                    <button class="cart-qty-btn" data-action="minus" data-id="${item.customId}"><i class="fa-solid fa-minus"></i></button>
                    <span class="cart-qty-val">${item.qty}</span>
                    <button class="cart-qty-btn" data-action="plus" data-id="${item.customId}"><i class="fa-solid fa-plus"></i></button>
                </div>
                <button class="cart-item-remove" data-id="${item.customId}">
                    <i class="fa-solid fa-trash-can"></i> Remove
                </button>
            </div>
        `;

        // Handle item qty alterations
        itemEl.querySelector(".cart-qty-btn[data-action='minus']").addEventListener("click", () => adjustCartQty(item.customId, -1));
        itemEl.querySelector(".cart-qty-btn[data-action='plus']").addEventListener("click", () => adjustCartQty(item.customId, 1));
        itemEl.querySelector(".cart-item-remove").addEventListener("click", () => removeFromCart(item.customId));

        dom.cartItemsList.appendChild(itemEl);
    });

    // Update Totals
    dom.cartSubtotal.textContent = `$${subtotal.toFixed(2)}`;
    dom.cartDeliveryFee.textContent = `$${state.deliveryFee.toFixed(2)}`;
    dom.cartGrandTotal.textContent = `$${(subtotal + state.deliveryFee).toFixed(2)}`;
    dom.proceedCheckoutBtn.disabled = false;
}

function adjustCartQty(customId, change) {
    const itemIndex = state.cart.findIndex(i => i.customId === customId);
    if (itemIndex > -1) {
        state.cart[itemIndex].qty += change;
        if (state.cart[itemIndex].qty < 1) {
            state.cart.splice(itemIndex, 1);
        }
        updateCartUI();
    }
}

function removeFromCart(customId) {
    state.cart = state.cart.filter(item => item.customId !== customId);
    updateCartUI();
}

// CHECKOUT FLOW
function openCheckoutModal() {
    closeCartDrawer();
    
    // Populate items summary
    dom.checkoutItemsSummary.innerHTML = "";
    state.cart.forEach(item => {
        const summaryItem = document.createElement("div");
        summaryItem.className = "summary-item";
        summaryItem.innerHTML = `
            <span>${item.qty}x ${item.product.name} (${item.spice})</span>
            <span>$${(item.price * item.qty).toFixed(2)}</span>
        `;
        dom.checkoutItemsSummary.appendChild(summaryItem);
    });

    // Subtotal + Delivery fee
    const grandTotal = getCartSubtotal() + state.deliveryFee;
    dom.checkoutGrandTotal.textContent = `$${grandTotal.toFixed(2)}`;

    dom.checkoutModal.classList.add("open");
    dom.appOverlay.classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeCheckoutModal() {
    dom.checkoutModal.classList.remove("open");
    if (!dom.cartDrawer.classList.contains("open") && !dom.trackingModal.classList.contains("open")) {
        dom.appOverlay.classList.remove("open");
        document.body.style.overflow = "";
    }
}

// SUBMIT ORDER TO EXPRESS BACKEND
async function handleOrderSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById("checkout-name").value;
    const phone = document.getElementById("checkout-phone").value;
    const address = document.getElementById("checkout-address").value;
    const payment = document.getElementById("checkout-payment").value;
    const serviceOption = dom.checkoutService.value;
    
    const subtotal = getCartSubtotal();
    const grandTotal = subtotal + state.deliveryFee;

    // Create order payload
    const orderPayload = {
        name,
        phone,
        address,
        payment,
        serviceOption,
        items: state.cart.map(item => ({
            name: item.product.name,
            qty: item.qty,
            price: item.price,
            spice: item.spice,
            toppings: item.toppings.map(t => t.name)
        })),
        deliveryFee: state.deliveryFee,
        grandTotal: grandTotal
    };

    try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderPayload)
        });

        if (!response.ok) {
            throw new Error("Server rejected the order submission");
        }

        const createdOrder = await response.json();

        // Close checkout details
        closeCheckoutModal();

        // Reset Cart
        state.cart = [];
        dom.cartNote.value = "";
        updateCartUI();

        // Trigger Simulated Real-time Tracking UI with backend polling
        startOrderTracking(createdOrder);
        
    } catch (err) {
        alert("Failed to submit order. Please check that the backend server is running.");
        console.error("Order submit error:", err);
    }
}

// ORDER TRACKING TIMELINE BY POLLING BACKEND
let trackingInterval = null;

function startOrderTracking(order) {
    dom.trackingOrderId.textContent = `#${order.id}`;
    
    // Reset stage visually
    updateTrackingUI(order.status);

    dom.trackingModal.classList.add("open");
    dom.appOverlay.classList.add("open");
    document.body.style.overflow = "hidden";

    // Poll the backend status of the order every 2.5 seconds
    if (trackingInterval) clearInterval(trackingInterval);
    
    trackingInterval = setInterval(async () => {
        try {
            const response = await fetch(`/api/orders/${order.id}`);
            if (!response.ok) throw new Error("Could not fetch order status from server");
            
            const updatedOrder = await response.json();
            updateTrackingUI(updatedOrder.status);
            
            // If order has arrived, stop polling
            if (updatedOrder.status === 'delivered') {
                clearInterval(trackingInterval);
                fetchOrderHistory(); // Refresh history listing
            }
        } catch (err) {
            console.error("Tracking status sync error:", err);
        }
    }, 2500);
}

function updateTrackingUI(status) {
    // Reset steps
    Object.values(dom.trackingSteps).forEach(step => {
        step.classList.remove("active", "completed");
    });

    if (status === "received") {
        dom.trackingSteps.received.classList.add("active");
        dom.trackingFillBar.style.height = "0%";
        dom.trackingETA.textContent = "15 - 25 mins";
    } else if (status === "cooking") {
        dom.trackingSteps.received.classList.add("completed");
        dom.trackingSteps.cooking.classList.add("active");
        dom.trackingFillBar.style.height = "33%";
        dom.trackingETA.textContent = "12 - 18 mins";
    } else if (status === "delivery") {
        dom.trackingSteps.received.classList.add("completed");
        dom.trackingSteps.cooking.classList.add("completed");
        dom.trackingSteps.delivery.classList.add("active");
        dom.trackingFillBar.style.height = "66%";
        dom.trackingETA.textContent = "5 - 10 mins";
    } else if (status === "delivered") {
        dom.trackingSteps.received.classList.add("completed");
        dom.trackingSteps.cooking.classList.add("completed");
        dom.trackingSteps.delivery.classList.add("completed");
        dom.trackingSteps.arrived.classList.add("active");
        dom.trackingFillBar.style.height = "100%";
        dom.trackingETA.textContent = "Arrived at your doorstep!";
    }
}

function closeTrackingModal() {
    if (trackingInterval) {
        clearInterval(trackingInterval);
        trackingInterval = null;
    }
    
    dom.trackingModal.classList.remove("open");
    dom.appOverlay.classList.remove("open");
    document.body.style.overflow = "";
    
    // Switch view automatically to Order History
    switchView("orders");
}

// RENDER ORDER HISTORY VIEWS
function renderOrderHistory() {
    dom.orderHistoryList.innerHTML = "";

    if (state.orders.length === 0) {
        dom.orderHistoryList.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-receipt empty-icon"></i>
                <h3>No past orders yet</h3>
                <p>Craving some delicious street snacks? Start ordering now!</p>
            </div>
        `;
        return;
    }

    state.orders.forEach(order => {
        const orderCard = document.createElement("div");
        orderCard.className = "order-history-card";
        
        let itemsHTML = "";
        order.items.forEach(item => {
            const extraStr = item.toppings && item.toppings.length > 0 ? ` (+${item.toppings.join(", ")})` : "";
            itemsHTML += `<li>${item.qty}x <span>${item.name}</span> - Spice: ${item.spice}${extraStr}</li>`;
        });

        orderCard.innerHTML = `
            <div class="order-card-header">
                <div class="order-card-meta">
                    <span class="order-card-id">Order #${order.id}</span>
                    <span class="order-card-date">${order.date}</span>
                </div>
                <span class="order-card-status-badge ${order.status}">${order.status}</span>
            </div>
            <div class="order-card-body">
                <ul class="order-card-items">
                    ${itemsHTML}
                </ul>
                <div class="order-card-total-column">
                    <span class="order-card-total-label">Grand Total</span>
                    <div class="order-card-total-val">$${order.grandTotal.toFixed(2)}</div>
                </div>
            </div>
        `;

        dom.orderHistoryList.appendChild(orderCard);
    });
}

// BOOTSTRAP APP ON LOAD
document.addEventListener("DOMContentLoaded", init);
