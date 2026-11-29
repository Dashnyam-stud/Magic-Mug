
// Wait until the HTML page is fully loaded
document.addEventListener("DOMContentLoaded", function () {

    // Update the copyright year automatically
    const yearElement = document.getElementById("current-year");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    // Highlight the current page in the navigation menu
    const currentPage = window.location.pathname.split("/").pop();
    const navLinks = document.querySelectorAll(".nav-links a");

    navLinks.forEach(function (link) {
        const linkPage = link.getAttribute("href");

        if (linkPage === currentPage) {
            link.classList.add("active");
        }
    });

    // Registration form
    const registerForm = document.getElementById("registerForm");

    if (registerForm) {

        registerForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const fullName = document.getElementById("fullName").value.trim();
            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;
            const confirmPassword = document.getElementById("confirmPassword").value;
            const message = document.getElementById("registerMessage");

            if (password.length < 8) {
                message.textContent = "Password must be at least 8 characters.";
                message.style.color = "red";
                return;
            }

            if (password !== confirmPassword) {
                message.textContent = "Passwords do not match.";
                message.style.color = "red";
                return;
            }

            try {

                const response = await fetch("/api/register", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        fullName: fullName,
                        email: email,
                        password: password
                    })
                });

                const data = await response.json();

                message.textContent = data.message;
                message.style.color = response.ok ? "green" : "red";

                if (response.ok) {
                    registerForm.reset();
                }

            } catch (error) {

                message.textContent = "Unable to connect to the server.";
                message.style.color = "red";

            }

        });

    }

    // Login form
    const loginForm = document.getElementById("loginForm");

    if (loginForm) {

        loginForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;
            const message = document.getElementById("loginMessage");

            try {

                const response = await fetch("/api/login", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email: email,
                        password: password
                    })
                });

                const data = await response.json();

                message.textContent = data.message;
                message.style.color = response.ok ? "green" : "red";

                if (response.ok) {
                    loginForm.reset();
                }

            } catch (error) {

                message.textContent = "Unable to connect to the server.";
                message.style.color = "red";

            }

        });

    }

    // Shopping Cart Functionality

    // Get saved cart items from localStorage
    function getCart() {
        return JSON.parse(localStorage.getItem("magicMugCart")) || [];
    }

    // Save cart items to localStorage
    function saveCart(cart) {
        localStorage.setItem("magicMugCart", JSON.stringify(cart));
    }

    // Load products from the database
    const productList = document.getElementById("productList");

    if (productList) {

        fetch("/api/products")
            .then(function (response) {
                if (!response.ok) {
                    throw new Error("Could not load products.");
                }
                return response.json();
            })
            .then(function (products) {

                productList.innerHTML = "";

                products.forEach(function (product) {

                    const card = document.createElement("div");
                    card.classList.add("product-card");

                    const imageContainer = document.createElement("div");
                    imageContainer.classList.add("product-image");

                    const image = document.createElement("img");
                    image.src = "../Images/" + product.image;
                    image.alt = product.name;

                    const imageText = document.createElement("span");
                    imageText.textContent = "Product Image";
                    imageText.style.display = "none";

                    image.onerror = function () {
                        image.style.display = "none";
                        imageText.style.display = "inline";
                    };

                    imageContainer.appendChild(image);
                    imageContainer.appendChild(imageText);

                    const name = document.createElement("h3");
                    name.textContent = product.name;

                    const description = document.createElement("p");
                    description.textContent = product.description;

                    const price = document.createElement("span");
                    price.classList.add("price");
                    price.textContent = "€" + Number(product.price).toFixed(2);

                    const button = document.createElement("button");
                    button.classList.add("product-btn", "add-to-cart");
                    button.type = "button";
                    button.dataset.name = product.name;
                    button.dataset.price = product.price;
                    button.textContent = "Add to Cart";

                    card.appendChild(imageContainer);
                    card.appendChild(name);
                    card.appendChild(description);
                    card.appendChild(price);
                    card.appendChild(button);

                    productList.appendChild(card);

                });

            })
            .catch(function (error) {
                console.error("Product loading error:", error);
                productList.textContent = "Unable to load products. Please try again.";
            });

    }

    // Add products to cart using event delegation
    if (productList) {

        productList.addEventListener("click", function (event) {

            if (event.target.classList.contains("add-to-cart")) {

                const productName = event.target.dataset.name;
                const productPrice = Number(event.target.dataset.price);

                let cart = getCart();

                const existingProduct = cart.find(function (item) {
                    return item.name === productName;
                });

                if (existingProduct) {
                    existingProduct.quantity++;
                } else {
                    cart.push({
                        name: productName,
                        price: productPrice,
                        quantity: 1
                    });
                }

                saveCart(cart);

                alert(productName + " added to your cart!");

            }

        });

    }

    // Display cart items
    function displayCart() {

        const cartItemsElement = document.getElementById("cartItems");
        const cartTotalElement = document.getElementById("cartTotal");

        if (!cartItemsElement || !cartTotalElement) {
            return;
        }

        const cart = getCart();

        if (cart.length === 0) {
            cartItemsElement.innerHTML =
                '<p class="empty-cart">Your shopping cart is currently empty.</p>';

            cartTotalElement.textContent = "€0.00";
            return;
        }

        cartItemsElement.innerHTML = "";

        let total = 0;

        cart.forEach(function (item, index) {

            const itemTotal = item.price * item.quantity;
            total += itemTotal;

            const productElement = document.createElement("div");

            productElement.classList.add("cart-product");

            const productName = document.createElement("h3");
            productName.textContent = item.name;

            const productPrice = document.createElement("p");
            productPrice.textContent =
                "€" + item.price.toFixed(2) + " x " + item.quantity;

            const productTotal = document.createElement("p");
            productTotal.textContent =
                "Subtotal: €" + itemTotal.toFixed(2);

            const removeButton = document.createElement("button");
            removeButton.textContent = "Remove";
            removeButton.type = "button";
            removeButton.classList.add("remove-btn");

            removeButton.addEventListener("click", function () {

                let updatedCart = getCart();

                updatedCart.splice(index, 1);

                saveCart(updatedCart);
                displayCart();

            });

            productElement.appendChild(productName);
            productElement.appendChild(productPrice);
            productElement.appendChild(productTotal);
            productElement.appendChild(removeButton);

            cartItemsElement.appendChild(productElement);

        });

        cartTotalElement.textContent = "€" + total.toFixed(2);

    }

    // Display cart when the page loads
    displayCart();

    // Display products on the checkout page
    function displayCheckout() {

        const checkoutItemsElement = document.getElementById("checkoutItems");
        const checkoutTotalElement = document.getElementById("checkoutTotal");

        if (!checkoutItemsElement || !checkoutTotalElement) {
            return;
        }

        const cart = getCart();

        if (cart.length === 0) {
            checkoutItemsElement.innerHTML =
                "<p>Your shopping cart is currently empty.</p>";

            checkoutTotalElement.textContent = "€0.00";
            return;
        }

        checkoutItemsElement.innerHTML = "";

        let total = 0;

        cart.forEach(function (item) {

            const itemTotal = item.price * item.quantity;
            total += itemTotal;

            const productElement = document.createElement("p");

            productElement.textContent =
                item.name + " x " + item.quantity +
                " - €" + itemTotal.toFixed(2);

            checkoutItemsElement.appendChild(productElement);

        });

        checkoutTotalElement.textContent = "€" + total.toFixed(2);

    }

    // Confirm customer order
    const checkoutForm = document.getElementById("checkoutForm");

    if (checkoutForm) {

        checkoutForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const message = document.getElementById("checkoutMessage");
            const cart = getCart();

            if (cart.length === 0) {
                message.textContent =
                    "Your cart is empty. Please add products first.";

                message.style.color = "red";
                return;
            }

            const fullName = document.getElementById("fullName").value.trim();
            const email = document.getElementById("email").value.trim();
            const address = document.getElementById("address").value.trim();
            const phone = document.getElementById("phone").value.trim();

            try {

                const response = await fetch("/api/orders", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        fullName: fullName,
                        email: email,
                        address: address,
                        phone: phone,
                        cart: cart
                    })
                });

                const data = await response.json();

                message.textContent = data.message;
                message.style.color = response.ok ? "green" : "red";

                if (response.ok) {

                    // Clear the cart after successful order
                    saveCart([]);

                    displayCheckout();

                    checkoutForm.reset();

                }

            } catch (error) {

                console.error("Checkout error:", error);

                message.textContent =
                    "Unable to connect to the server. Please try again.";

                message.style.color = "red";

            }

        });

    }

    
    // Display checkout information when the page loads
    displayCheckout();

});
