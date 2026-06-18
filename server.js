const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const DB_PATH = path.join(__dirname, 'data', 'orders.json');

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend static files
app.use(express.static(__dirname));

// PRODUCT DATABASE
const PRODUCTS = [
    {
        id: "burger",
        name: "Sizzler Double Burger",
        category: "mains",
        price: 10.99,
        rating: 4.9,
        image: "assets/gourmet_burger.png",
        video: "assets/biryani.webm",
        description: "Double flame-grilled beef patties, melted cheddar, crispy bacon, caramelized onions, and house barbecue sauce on a buttery toasted brioche bun.",
        toppings: [
            { name: "Extra Cheese", price: 1.00 },
            { name: "Crispy Bacon", price: 1.50 },
            { name: "Caramelized Onions", price: 0.50 }
        ]
    },
    {
        id: "tacos",
        name: "Chipotle Asada Tacos",
        category: "mains",
        price: 8.99,
        rating: 4.8,
        image: "assets/street_tacos.png",
        description: "Three soft corn tortillas packed with tender charcoal-grilled beef flank, cilantro, chopped white onions, and spicy chipotle crema.",
        toppings: [
            { name: "Fresh Guacamole", price: 1.50 },
            { name: "Extra Cotija Cheese", price: 1.00 },
            { name: "Pickled Jalapeños", price: 0.50 }
        ]
    },
    {
        id: "fries",
        name: "Volcano Loaded Fries",
        category: "sides",
        price: 7.49,
        rating: 4.7,
        image: "assets/loaded_fries.png",
        description: "Golden criss-cut waffle fries loaded with gooey melted cheese sauce, hot chili beef, green onions, and a cool sour cream drizzle.",
        toppings: [
            { name: "Extra Chili Beef", price: 2.00 },
            { name: "Double Cheese Sauce", price: 1.00 },
            { name: "Sour Cream Dip", price: 0.50 }
        ]
    },
    {
        id: "churros",
        name: "Cinnamon Chocolate Churros",
        category: "desserts",
        price: 5.99,
        rating: 4.9,
        image: "assets/sweet_churros.png",
        description: "Warm, crispy golden-brown Spanish donuts dusted with fresh cinnamon sugar, served alongside a thick dark chocolate dipping sauce.",
        toppings: [
            { name: "Double Chocolate Dip", price: 0.75 },
            { name: "Whipped Cream", price: 0.50 },
            { name: "Scoop of Vanilla Ice Cream", price: 1.50 }
        ]
    },
    {
        id: "boba",
        name: "Brown Sugar Boba Tea",
        category: "drinks",
        price: 4.99,
        rating: 4.6,
        image: "assets/boba_tea.png",
        description: "Classic Taiwanese milk tea blended with caramelized brown sugar syrup streaks and chewy, slow-cooked tapioca pearls.",
        toppings: [
            { name: "Double Boba Pearls", price: 0.75 },
            { name: "Custard Pudding", price: 1.00 },
            { name: "Cream Cheese Foam", price: 0.75 }
        ]
    },
    {
        id: "quesadilla",
        name: "Fiesta Cheese Quesadilla",
        category: "sides",
        price: 6.99,
        rating: 4.5,
        image: "assets/street_tacos.png",
        description: "Large flour tortilla filled with grilled fajita peppers, onions, shredded cheddar, and pepper jack cheese, toasted until golden brown.",
        toppings: [
            { name: "Shredded Chicken", price: 2.00 },
            { name: "Guacamole Sauce", price: 1.50 },
            { name: "Pico de gallo", price: 0.50 }
        ]
    },
    {
        id: "hotdog",
        name: "Bacon-Wrapped Hot Dog",
        category: "mains",
        price: 5.49,
        rating: 4.7,
        image: "assets/gourmet_burger.png",
        video: "assets/biryani.webm",
        description: "Bacon-wrapped street hot dog grilled crispy, topped with mustard, ketchup, relish, and diced red onions in a split hot dog bun.",
        toppings: [
            { name: "Melted Cheese", price: 1.00 },
            { name: "Sweet Pickle Relish", price: 0.50 },
            { name: "Sautéed Bell Peppers", price: 0.50 }
        ]
    }
];

// Helper database functions
const readOrders = () => {
    try {
        if (!fs.existsSync(DB_PATH)) {
            fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
            fs.writeFileSync(DB_PATH, JSON.stringify([]));
            return [];
        }
        const data = fs.readFileSync(DB_PATH, 'utf8');
        return JSON.parse(data || '[]');
    } catch (err) {
        console.error("Error reading orders file:", err);
        return [];
    }
};

const writeOrders = (orders) => {
    try {
        fs.writeFileSync(DB_PATH, JSON.stringify(orders, null, 2));
    } catch (err) {
        console.error("Error writing orders file:", err);
    }
};

// API Endpoints

// 1. GET Products
app.get('/api/products', (req, res) => {
    res.json(PRODUCTS);
});

// 2. GET Orders History
app.get('/api/orders', (req, res) => {
    const orders = readOrders();
    res.json(orders);
});

// 3. GET Single Order Status
app.get('/api/orders/:id', (req, res) => {
    const orders = readOrders();
    const order = orders.find(o => o.id === req.params.id);
    if (!order) {
        return res.status(404).json({ error: "Order not found" });
    }
    res.json(order);
});

// 4. POST Create Order
app.post('/api/orders', (req, res) => {
    const { name, phone, address, payment, serviceOption, items, deliveryFee, grandTotal } = req.body;

    if (!name || !phone || !address || !items || items.length === 0) {
        return res.status(400).json({ error: "Required order fields are missing." });
    }

    const randomOrderId = "STB-" + Math.floor(10000 + Math.random() * 90000);
    const newOrder = {
        id: randomOrderId,
        date: new Date().toLocaleString(),
        name,
        phone,
        address,
        payment,
        serviceOption: serviceOption || 'delivery',
        items,
        deliveryFee: parseFloat(deliveryFee) || 0,
        grandTotal: parseFloat(grandTotal),
        status: "received"
    };

    const orders = readOrders();
    orders.unshift(newOrder); // Add to the beginning
    writeOrders(orders);

    // Simulate real-time background status progression
    simulateOrderLifeCycle(randomOrderId);

    res.status(201).json(newOrder);
});

// SIMULATION ENGINE FOR BACKGROUND ORDER STATUS UPDATES
function simulateOrderLifeCycle(orderId) {
    // 1. received -> cooking (after 5 seconds)
    setTimeout(() => {
        updateOrderStatus(orderId, 'cooking');
    }, 5000);

    // 2. cooking -> delivery (after 10 seconds)
    setTimeout(() => {
        updateOrderStatus(orderId, 'delivery');
    }, 10000);

    // 3. delivery -> delivered (after 15 seconds)
    setTimeout(() => {
        updateOrderStatus(orderId, 'delivered');
    }, 15000);
}

function updateOrderStatus(orderId, newStatus) {
    const orders = readOrders();
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx > -1) {
        orders[idx].status = newStatus;
        writeOrders(orders);
        console.log(`[Order System] Order #${orderId} updated to state: ${newStatus}`);
    }
}

// Start Server
app.listen(PORT, () => {
    console.log(`========================================`);
    console.log(`StreetBites Server is running!`);
    console.log(`Navigate to http://localhost:${PORT}`);
    console.log(`========================================`);
});
