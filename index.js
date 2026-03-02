require('dotenv').config();
const jwt = require('jsonwebtoken');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const app = express();
const port = process.env.PORT || 5000;
app.use(cors());
app.use(express.json());

const uri = process.env.DB_URI;
mongoose.connect(uri)
    .then(() => console.log("Database connected for The Roasted Bean!"))
    .catch(err => console.error("Connection error:", err));

const productSchema = new mongoose.Schema({
    name: { type: String, required: true },
    category: String,
    basePrice: Number,
    stock: { type: Number, default: 0 },
    image: String,
    description: String,
    customizations: [{ name: String, extraPrice: Number }],
    rating: { type: Number, default: 0 }
});
const Product = mongoose.model('Product', productSchema);

const cartSchema = new mongoose.Schema({
    menuId: String,
    email: String,
    name: String,
    image: String,
    price: Number
});
const Cart = mongoose.model('Cart', cartSchema);

const userSchema = new mongoose.Schema({
    name: String,
    email: { type: String, required: true, unique: true },
    role: { type: String, default: 'user' }
});
const User = mongoose.model('User', userSchema);


const verifyToken = (req, res, next) => {
    if (!req.headers.authorization) {
        return res.status(401).send({ message: 'unauthorized access' });
    }
    const token = req.headers.authorization.split(' ')[1];
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
            return res.status(401).send({ message: 'unauthorized access' });
        }
        req.decoded = decoded;
        next();
    });
};

const verifyAdmin = async (req, res, next) => {
    const email = req.decoded.email;
    const user = await User.findOne({ email: email });
    if (user?.role !== 'admin') {
        return res.status(403).send({ message: 'forbidden access' });
    }
    next();
};

app.get('/', (req, res) => {
    res.send('The Roasted Bean Server is brewing!');
});

app.get('/api/products', async (req, res) => {
    const result = await Product.find();
    res.json(result);
});

app.post('/api/carts', async (req, res) => {
    const cartItem = req.body;
    const result = await Cart.create(cartItem);
    res.send({ insertedId: result._id });
});

app.get('/api/carts', async (req, res) => {
    const email = req.query.email;
    const result = await Cart.find({ email: email });
    res.send(result);
});

app.delete('/api/carts/:id', async (req, res) => {
    const result = await Cart.deleteOne({ _id: req.params.id });
    res.send({ deletedCount: result.deletedCount });
});

app.post('/api/users', async (req, res) => {
    const user = req.body;
    const query = { email: user.email };
    const existingUser = await User.findOne(query);
    if (existingUser) return res.send({ message: 'User exists', insertedId: null });
    const result = await User.create(user);
    res.send(result);
});

const reservationSchema = new mongoose.Schema({
    userName: String,
    userEmail: String,
    persons: String,
    date: { type: Date, default: Date.now },
    status: { type: String, default: 'Confirmed' }
});
const Reservation = mongoose.model('Reservation', reservationSchema);

const paymentSchema = new mongoose.Schema({
    email: String,
    transactionId: String,
    price: Number,
    date: { type: Date, default: Date.now },
    quantity: Number,
    productName: String,
    image: String,
    status: String,

});
const Payment = mongoose.model('Payment', paymentSchema);

const reviewSchema = new mongoose.Schema({
    name: String,
    image: String,
    details: String,
    rating: Number,
    itemName: String
});
const Review = mongoose.model('Review', reviewSchema);

app.post('/api/reservations', async (req, res) => {
    try {
        const booking = req.body;
        const result = await Reservation.create(booking);
        res.send(result);
    } catch (err) {
        res.status(500).send({ message: "Booking failed" });
    }
});

app.get('/api/reservations', async (req, res) => {
    try {
        const email = req.query.email;
        const query = { userEmail: email }; 
        const result = await Reservation.find(query);
        res.send(result);
    } catch (err) {
        res.status(500).send({ message: "failed to fetch reservations" });
    }
});


app.patch('/api/users/admin/:id', verifyToken, verifyAdmin, async (req, res) => {
        const id = req.params.id;
    const filter = { _id: new mongoose.Types.ObjectId(id) };
    const updatedDoc = {
        $set: {
            role: 'admin'
        }
    };
    const result = await User.updateOne(filter, updatedDoc);
    res.send(result);
});


app.post('/api/products', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const newItem = req.body;
        const result = await Product.create(newItem);
        res.status(201).send({ insertedId: result._id });
    } catch (err) {
        res.status(500).send({ message: "Failed to add product", error: err.message });
    }
});

app.delete('/api/products/:id', verifyToken, verifyAdmin, async (req, res) => {
    const id = req.params.id;
    const query = { _id: new mongoose.Types.ObjectId(id) };
    const result = await Product.deleteOne(query);
    res.send(result);
});



app.patch('/api/products/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const id = req.params.id;
        const item = req.body;
        const filter = { _id: new mongoose.Types.ObjectId(id) };
        
        const updatedDoc = {
            $set: {
                name: item.name,
                basePrice: item.basePrice,
            }
        };

        const result = await Product.updateOne(filter, updatedDoc);
        res.send(result);
    } catch (err) {
        res.status(500).send({ message: "Update failed", error: err.message });
    }
});



app.get('/api/reservations/all', async (req, res) => {
    const result = await Reservation.find();
    res.send(result);
});

app.delete('/api/reservations/:id', async (req, res) => {
    const id = req.params.id;
    const result = await Reservation.deleteOne({ _id: new mongoose.Types.ObjectId(id) });
    res.send(result);
});


const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
app.post("/create-payment-intent", async (req, res) => {
    try {
        const { price } = req.body;
        if (!price || price <= 0) {
            return res.status(400).send({ message: "Invalid price" });
        }

        const amount = Math.round(parseFloat(price) * 100); 

        const paymentIntent = await stripe.paymentIntents.create({
            amount: amount,
            currency: "usd", 
            payment_method_types: ["card"],
        });

        res.send({
            clientSecret: paymentIntent.client_secret,
        });
    } catch (error) {
        console.error("Stripe Error:", error.message);
        res.status(500).send({ error: error.message });
    }
});



app.get('/api/payments', async (req, res) => {
    try {
        const email = req.query.email;
        if (!email) {
            return res.status(400).send({ message: "Email is required" });
        }
        const result = await Payment.find({ email: email });
        res.send(result);
    } catch (err) {
        res.status(500).send({ message: "Orders fetch failed" });
    }
});

app.post('/api/payments', async (req, res) => {
    try {
        const payment = req.body;
        
        const result = await Payment.create(payment);

        const query = { email: payment.email };
const deleteResult = await Cart.deleteMany(query);

        res.send({ 
            insertedId: result._id, 
            deletedCount: deleteResult.deletedCount 
        });
    } catch (err) {
        res.status(500).send({ message: "Payment failed" });
    }
});

app.get('/api/users/admin/:email', async (req, res) => {
    const email = req.params.email;
    const user = await User.findOne({ email: email });
    let isAdmin = false;
    if (user) {
        isAdmin = user?.role === 'admin';
    }
    res.send({ admin: isAdmin });
});


app.get('/api/users', verifyToken, verifyAdmin, async (req, res) => {
        try {
        const result = await User.find();
        res.send(result);
    } catch (err) {
        res.status(500).send({ message: "Failed to fetch users" });
    }
});

app.get('/api/admin-stats', verifyToken, verifyAdmin, async (req, res) => {
        try {
        const users = await User.countDocuments();
        const products = await Product.countDocuments();
        const bookings = await Reservation.countDocuments();
        const payments = await Payment.find() || []; 
        
        const revenue = payments.reduce((total, p) => total + (p.price || 0), 0);
        
        res.send({ users, products, bookings, revenue });
    } catch (err) {
        res.status(500).send({ message: "Stats failed" });
    }
});

app.get('/api/reviews', async (req, res) => {
    try {
        const result = await Review.find();
        res.send(result);
    } catch (err) {
        console.error("Review fetch error:", err);
        res.status(500).send({ message: "Failed to fetch reviews" });
    }
});



app.post('/api/jwt', (req, res) => {
    const user = req.body;
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.send({ token });
});

app.listen(port, () => console.log(`Server running on port ${port}`));