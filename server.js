const bcrypt = require("bcryptjs");
const connection = require("./database");
const express = require("express");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to read JSON data
app.use(express.json());

// Serve CSS, JavaScript and Images folders
app.use("/CSS", express.static(path.join(__dirname, "CSS")));
app.use("/JavaScript", express.static(path.join(__dirname, "JavaScript")));
app.use("/Images", express.static(path.join(__dirname, "Images")));

// Serve the HTML pages
app.use(express.static(path.join(__dirname, "HTML")));
// Get all products from the database
app.get("/api/products", function (req, res) {
    connection.query("SELECT * FROM products", function (error, results) {
        if (error) {
            console.error("Error fetching products:", error);
            return res.status(500).json({
                message: "Could not load products."
            });
        }

        res.json(results);
    });
});

// Register a new user
app.post("/api/register", function (req, res) {

    const { fullName, email, password } = req.body;

    // Check required fields
    if (!fullName || !email || !password) {
        return res.status(400).json({
            message: "Please fill in all required fields."
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            message: "Password must be at least 8 characters."
        });
    }

    // Hash the password before saving
    bcrypt.hash(password, 10, function (error, hashedPassword) {

        if (error) {
            console.error("Password hashing error:", error);
            return res.status(500).json({
                message: "Registration failed."
            });
        }

        const sql = `
            INSERT INTO users (full_name, email, password)
            VALUES (?, ?, ?)
        `;

        connection.query(
            sql,
            [fullName, email, hashedPassword],
            function (error, results) {

                if (error) {

                    if (error.code === "ER_DUP_ENTRY") {
                        return res.status(409).json({
                            message: "This email is already registered."
                        });
                    }

                    console.error("Registration error:", error);
                    return res.status(500).json({
                        message: "Could not create your account."
                    });
                }

                res.status(201).json({
                    message: "Your account has been created successfully!"
                });

            }
        );

    });

});

// Login an existing user
app.post("/api/login", function (req, res) {

    const { email, password } = req.body;

    // Check required fields
    if (!email || !password) {
        return res.status(400).json({
            message: "Please enter your email and password."
        });
    }

    // Find the user by email
    const sql = "SELECT * FROM users WHERE email = ?";

    connection.query(sql, [email], function (error, results) {

        if (error) {
            console.error("Login error:", error);
            return res.status(500).json({
                message: "Login failed. Please try again."
            });
        }

        if (results.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const user = results[0];

        // Compare the entered password with the hashed password
        bcrypt.compare(password, user.password, function (error, isMatch) {

            if (error) {
                console.error("Password comparison error:", error);
                return res.status(500).json({
                    message: "Login failed. Please try again."
                });
            }

            if (!isMatch) {
                return res.status(401).json({
                    message: "Invalid email or password."
                });
            }

            res.status(200).json({
                message: "Login successful! Welcome, " + user.full_name + ".",
                user: {
                    id: user.id,
                    fullName: user.full_name,
                    email: user.email
                }
            });

        });

    });

});
// Create a new customer order
app.post("/api/orders", function (req, res) {

    const { fullName, email, address, phone, cart } = req.body;

    // Check customer information
    if (!fullName || !email || !address || !phone || !Array.isArray(cart) || cart.length === 0) {
        return res.status(400).json({
            message: "Please complete all information and add products to your cart."
        });
    }

    // Check product information
    const validCart = cart.every(function (item) {
        return item.name &&
            Number.isInteger(Number(item.quantity)) &&
            Number(item.quantity) > 0;
    });

    if (!validCart) {
        return res.status(400).json({
            message: "Invalid product information."
        });
    }

    const productNames = cart.map(function (item) {
        return item.name;
    });

    // Get product prices from the database
    connection.query(
        "SELECT name, price FROM products WHERE name IN (?)",
        [productNames],
        function (error, products) {

            if (error) {
                console.error("Product lookup error:", error);
                return res.status(500).json({
                    message: "Could not process your order."
                });
            }

            const productMap = {};

            products.forEach(function (product) {
                productMap[product.name] = Number(product.price);
            });

            // Check that all products exist
            const allProductsExist = cart.every(function (item) {
                return productMap[item.name] !== undefined;
            });

            if (!allProductsExist) {
                return res.status(400).json({
                    message: "One or more products could not be found."
                });
            }

            // Calculate the total using database prices
            let total = 0;

            const orderItems = cart.map(function (item) {
                const price = productMap[item.name];
                const quantity = Number(item.quantity);

                total += price * quantity;

                return [
                    item.name,
                    price,
                    quantity
                ];
            });

            // Start database transaction
            connection.beginTransaction(function (error) {

                if (error) {
                    return res.status(500).json({
                        message: "Could not start the order."
                    });
                }

                const orderSql = `
                    INSERT INTO orders
                    (full_name, email, address, phone, total)
                    VALUES (?, ?, ?, ?, ?)
                `;

                connection.query(
                    orderSql,
                    [fullName, email, address, phone, total],
                    function (error, result) {

                        if (error) {
                            return connection.rollback(function () {
                                console.error("Order error:", error);
                                res.status(500).json({
                                    message: "Could not save your order."
                                });
                            });
                        }

                        const orderId = result.insertId;

                        const itemValues = orderItems.map(function (item) {
                            return [orderId, item[0], item[1], item[2]];
                        });

                        const itemSql = `
                            INSERT INTO order_items
                            (order_id, product_name, price, quantity)
                            VALUES ?
                        `;

                        connection.query(
                            itemSql,
                            [itemValues],
                            function (error) {

                                if (error) {
                                    return connection.rollback(function () {
                                        console.error("Order items error:", error);
                                        res.status(500).json({
                                            message: "Could not save order products."
                                        });
                                    });
                                }

                                connection.commit(function (error) {

                                    if (error) {
                                        return connection.rollback(function () {
                                            res.status(500).json({
                                                message: "Could not complete your order."
                                            });
                                        });
                                    }

                                    res.status(201).json({
                                        message: "Thank you! Your order has been confirmed.",
                                        orderId: orderId
                                    });

                                });

                            }
                        );

                    }
                );

            });

        }
    );

});
// Home page route
app.get("/", function (req, res) {
    res.sendFile(path.join(__dirname, "HTML", "index.html"));
});

// Start the server
app.listen(PORT, function () {
    console.log(`Magic Mug server is running at http://localhost:${PORT}`);
});
