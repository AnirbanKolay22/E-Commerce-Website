// === STATE MANAGEMENT ===
let cart = {};
let allProducts = [];
let currentOrder = null; // Stores the last placed order
let detailPageQuantity = 1; // Tracks quantity on the product details page

// === UPDATED: Switched to a real Product API for reliable & relevant images ===
const API_URL = 'https://fakestoreapi.com/products';

// === ENTRY POINT ===
document.addEventListener('DOMContentLoaded', () => {
    setupNavigation();
    fetchAndRenderHomePage();
    setupEventDelegation();
});


// === NAVIGATION & PAGE ROUTING ===
function setupNavigation() {
    document.getElementById('logo').addEventListener('click', () => {
        // Clear search bar and reset homepage
        document.getElementById('search-bar-input').value = '';
        showHomePageContent(true);
        renderProductRow('product-grid', allProducts); // Render all products
        document.getElementById('all-products-title').textContent = 'All Products';
        showPage('home-page');
    });
    document.getElementById('cart-nav').addEventListener('click', () => {
        renderCartPage();
        showPage('cart-page');
    });
    document.getElementById('orders-nav').addEventListener('click', () => {
        renderOrderStatusPage();
        showPage('order-status-page');
    });

    document.getElementById('search-bar-btn').addEventListener('click', runSearch);

    document.getElementById('search-bar-input').addEventListener('keyup', (e) => {
        const query = e.target.value.toLowerCase().trim();
        if (e.key === 'Enter') {
            runSearch();
            hideSuggestions();
        } else {
            handleSearchSuggestions(query);
        }
    });
    // Hide suggestions when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.header')) {
            hideSuggestions();
        }
    });
}

// Function to run the search and display results
function runSearch(searchTermOverride = null) {
    const searchTerm = (typeof searchTermOverride === 'string')
        ? searchTermOverride.toLowerCase()
        : document.getElementById('search-bar-input').value.toLowerCase();

    // Hide homepage banners and rows
    showHomePageContent(false);

    let filteredProducts;
    if (searchTerm.trim() === '') {
        filteredProducts = allProducts; // Show all if search is empty
        document.getElementById('all-products-title').textContent = 'All Products';
    } else {
        filteredProducts = allProducts.filter(p =>
            p.title.toLowerCase().includes( searchTerm) ||
            p.category.toLowerCase().includes(searchTerm)
        );
        // Update title to show search results
        document.getElementById('all-products-title').textContent = `Results for "${searchTerm}"`;
    }

    // Render only the filtered products into the main grid
    renderProductRow('product-grid', filteredProducts);

    // Scroll to the results and show the page
    document.getElementById('product-grid').scrollIntoView({ behavior: 'smooth' });
    showPage('home-page');
    hideSuggestions();
}

// Handle Search Suggestions
function handleSearchSuggestions(query) {
    const suggestionsBox = document.getElementById('search-suggestions');

    if (query === '') {
        hideSuggestions();
        return;
    }

    const filtered = allProducts.filter(p => p.title.toLowerCase().includes(query));

    if (filtered.length === 0) {
        hideSuggestions();
        return;
    }

    suggestionsBox.innerHTML = '';
    filtered.slice(0, 7).forEach(product => { // Show max 7 suggestions
        const item = document.createElement('div');
        item.className = 'suggestion-item';
        item.textContent = product.title;
        item.dataset.searchTerm = product.title; // Use full title for search
        suggestionsBox.appendChild(item);
    });
    suggestionsBox.style.display = 'block';
}

// Hide Suggestions
function hideSuggestions() {
    document.getElementById('search-suggestions').style.display = 'none';
}

// Helper to show/hide homepage-specific content
function showHomePageContent(shouldShow) {
    const content = document.getElementById('home-page-content');
    if (shouldShow) {
        content.classList.remove('hidden');
    } else {
        content.classList.add('hidden');
    }
}

function showPage(pageId) {
    document.getElementById('home-page').classList.add('hidden');
    document.getElementById('cart-page').classList.add('hidden');
    document.getElementById('product-details-page').classList.add('hidden');
    document.getElementById('checkout-page').classList.add('hidden');
    document.getElementById('order-status-page').classList.add('hidden');

    const page = document.getElementById(pageId);
    if (page) {
        page.classList.remove('hidden');
        window.scrollTo(0, 0);
    }
}

// === UPDATED: DATA FETCHING & RENDERING ===
async function fetchAndRenderHomePage() {
    try {
        // "Fetch" from the real product API
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        allProducts = await response.json();

        if (allProducts.length > 0) {
            // Render all parts of the new homepage
            renderCategoryLinks();
            // Update "Top Deals" logic to use rating from API
            renderProductRow('deals-grid', allProducts.filter(p => p.rating.rate > 4.5));
            renderProductRow('electronics-grid', allProducts.filter(p => p.category === 'electronics'));
            renderProductRow('product-grid', allProducts); // Main grid
        } else {
            document.getElementById('product-grid').innerHTML = '<p>No products found.</p>';
        }
    } catch (error) {
        console.error("Error in fetchAndRenderHomePage:", error);
        document.getElementById('product-grid').innerHTML = '<p>Error loading products. Please try again.</p>';
    }
}

// Render Category Links
function renderCategoryLinks() {
    const container = document.getElementById('category-links');
    const categories = [...new Set(allProducts.map(p => p.category))]; // Get unique categories
    container.innerHTML = ''; // Clear loading

    categories.forEach(category => {
        const link = document.createElement('a');
        link.href = '#';
        link.className = 'category-link bg-white p-3 rounded-lg shadow-sm hover:shadow-md font-semibold text-gray-700 capitalize';
        link.textContent = category;
        link.dataset.category = category;
        container.appendChild(link);
    });
}

// This function now renders products to ANY container
function renderProductRow(containerId, products) {
    const productGrid = document.getElementById(containerId);
    productGrid.innerHTML = ''; // Clear loading message or old results

    if(products.length === 0) {
        productGrid.innerHTML = '<p class="text-gray-700">No products match your search.</p>';
        return;
    }

    products.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card bg-white p-4 rounded-lg shadow-md flex flex-col';

        const currentQuantity = cart[product.id] || 0;
        let quantityControlsHTML = '';

        if (currentQuantity === 0) {
            quantityControlsHTML = `
                <button class="w-full py-2 px-4 rounded-lg border font-semibold focus:outline-none focus:ring-2 focus:ring-yellow-400 add-to-cart-btn" data-product-id="${product.id}">
                    Add to Cart
                </button>`;
        } else {
            quantityControlsHTML = `
                <div class="flex items-center justify-center border rounded-lg">
                    <button class="qty-btn w-10 h-10 text-xl font-bold rounded-l-lg home-quantity-decrease" data-product-id="${product.id}">-</button>
                    <span class="w-14 text-center text-lg font-semibold">${currentQuantity}</span>
                    <button class="qty-btn w-10 h-10 text-xl font-bold rounded-r-lg home-quantity-increase" data-product-id="${product.id}">+</button>
                </div>`;
        }

        card.innerHTML = `
            <div class="flex-grow">
                <img src="${product.image}" alt="${product.title}" class="w-full h-48 object-contain rounded-md mb-4 cursor-pointer product-image" data-product-id="${product.id}">
                <h3 class="text-lg font-semibold h-16 overflow-hidden mb-2 cursor-pointer product-title" data-product-id="${product.id}">${product.title}</h3>
            </div>
            <div>
                <p class="text-2xl font-bold text-gray-800 mb-4">$${product.price.toFixed(2)}</p>
                ${quantityControlsHTML}
            </div>
        `;
        productGrid.appendChild(card);
    });
}

function renderProductDetailsPage(productId) {
    const product = allProducts.find(p => p.id == productId);
    if (!product) {
        console.error('Product not found!');
        showPage('home-page');
        return;
    }

    detailPageQuantity = 1; // Reset quantity on page load
    const detailsContainer = document.getElementById('product-details-page');
    detailsContainer.innerHTML = `
        <a href="#" class="back-button" data-target="home-page">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-5 h-5 mr-1"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
            Back to results
        </a>
        <div class="flex flex-col md:flex-row gap-8 mt-4">
            <div class="md:w-1/2">
                <img src="${product.image}" alt="${product.title}" class="w-full h-96 object-contain rounded-lg">
            </div>
            <div class="md:w-1/2">
                <h2 class="text-3xl font-bold mb-4">${product.title}</h2>
                <p class="text-gray-600 capitalize mb-4">${product.category}</p>
                <p class="text-3xl font-bold text-gray-800 mb-4">$${product.price.toFixed(2)}</p>
                <p class="text-gray-700 mb-6">${product.description}</p>

                <!-- Quantity Selector -->
                <div class="flex items-center gap-4 mb-6">
                    <span class="text-lg font-medium">Quantity:</span>
                    <div class="flex items-center border rounded-lg">
                        <button class="qty-btn w-10 h-10 text-2xl font-bold rounded-l-lg details-quantity-decrease">-</button>
                        <span id="details-quantity-display" class="w-14 text-center text-lg font-semibold">${detailPageQuantity}</span>
                        <button class="qty-btn w-10 h-10 text-2xl font-bold rounded-r-lg details-quantity-increase">+</button>
                    </div>
                </div>

                <button class="w-full py-3 px-6 rounded-lg border font-semibold text-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 details-add-btn" data-product-id="${product.id}">
                    Add to Cart
                </button>
            </div>
        </div>
    `;
    // Manually re-add the back button to the details page container
    // This is a bit of a hack; ideally the back button is outside the injection area
    const backButton = detailsContainer.querySelector('.back-button');
    if (backButton) {
        backButton.addEventListener('click', (e) => {
            e.preventDefault();
            showPage(e.currentTarget.dataset.target);
        });
    }
    showPage('product-details-page');
}

function renderCartPage() {
    const itemsContainer = document.getElementById('cart-items-container');
    const summaryContainer = document.getElementById('cart-summary');

    if (Object.keys(cart).length === 0) {
        itemsContainer.innerHTML = '<p>Your cart is empty.</p>';
        summaryContainer.innerHTML = `
            <h3 class="text-2xl font-bold">Subtotal (0 items): $0.00</h3>
            <p class="text-sm text-gray-600 mt-2">Free shipping on orders above $499</p>
        `;
        return;
    }

    let subtotal = 0;
    let totalItems = 0;
    itemsContainer.innerHTML = ''; // Clear previous items

    for (const productId in cart) {
        const quantity = cart[productId];
        const product = allProducts.find(p => p.id == productId);

        if (product) {
            const itemTotal = product.price * quantity;
            subtotal += itemTotal;
            totalItems += quantity;

            const itemElement = document.createElement('div');
            itemElement.className = 'flex flex-col sm:flex-row items-center gap-4 border-b py-4';
            itemElement.innerHTML = `
                <img src="${product.image}" alt="${product.title}" class="w-24 h-24 object-contain rounded">
                <div class="flex-grow">
                    <h4 class="text-lg font-semibold">${product.title}</h4>
                    <p class="text-gray-600">$${product.price.toFixed(2)}</p>
                </div>
                <!-- Cart Quantity Selector -->
                <div class="flex items-center border rounded-lg">
                    <button class="qty-btn w-10 h-10 text-xl font-bold rounded-l-lg cart-quantity-decrease" data-product-id="${productId}">-</button>
                    <span class="w-14 text-center text-lg font-semibold">${quantity}</span>
                    <button class="qty-btn w-10 h-10 text-xl font-bold rounded-r-lg cart-quantity-increase" data-product-id="${productId}">+</button>
                </div>
                <div class="text-right">
                    <p class="text-lg font-semibold">$${itemTotal.toFixed(2)}</p>
                    <button class="text-red-500 hover:underline remove-from-cart-btn" data-product-id="${productId}">
                        Remove
                    </button>
                </div>
            `;
            itemsContainer.appendChild(itemElement);
        }
    }

    // --- NEW: Shipping Logic Added ---
    const shippingCost = subtotal > 499 ? 0 : subtotal * 0.10;
    const finalTotal = subtotal + shippingCost;
    const shippingDisplay = shippingCost === 0 ? '<span class="text-green-600">FREE</span>' : `$${shippingCost.toFixed(2)}`;

    // Render summary
    summaryContainer.innerHTML = `
        <div class="space-y-2 text-right mb-4">
            <h3 class="text-xl font-semibold">Subtotal (${totalItems} items): $${subtotal.toFixed(2)}</h3>
            <h3 class="text-xl font-semibold">Shipping: ${shippingDisplay}</h3>
            <h2 class="text-2xl font-bold border-t pt-2">Total: $${finalTotal.toFixed(2)}</h2>
        </div>
        <!-- NEW: Added sentence as requested -->
        <p class="text-right text-sm text-gray-600 mt-2">Free shipping on orders above $499</p>
        <button class="checkout-btn w-full md:w-auto ml-auto block mt-4 py-2 px-6 rounded-lg border font-semibold text-lg">
            Proceed to Checkout
        </button>
    `;
}


function renderCheckoutPage() {
    const itemsContainer = document.getElementById('checkout-summary-items');
    const totalContainer = document.getElementById('checkout-summary-total');

    let subtotal = 0;
    let totalItems = 0;
    itemsContainer.innerHTML = '';

    for (const productId in cart) {
        const quantity = cart[productId];
        const product = allProducts.find(p => p.id == productId);
        if (product) {
            subtotal += product.price * quantity;
            totalItems += quantity;
            itemsContainer.innerHTML += `
                <div class="flex justify-between text-sm">
                    <span>${product.title.substring(0, 20)}... (x${quantity})</span>
                    <span class="font-medium">$${(product.price * quantity).toFixed(2)}</span>
                </div>
            `;
        }
    }

    // --- NEW: Shipping Logic Added ---
    const shippingCost = subtotal > 499 ? 0 : subtotal * 0.10;
    const finalTotal = subtotal + shippingCost;
    const shippingDisplay = shippingCost === 0 ? '<span class="text-green-600">FREE</span>' : `$${shippingCost.toFixed(2)}`;

    totalContainer.innerHTML = `
        <div class="flex justify-between text-base font-medium pt-4">
            <span>Subtotal:</span>
            <span>$${subtotal.toFixed(2)}</span>
        </div>
        <div class="flex justify-between text-base font-medium">
            <span>Shipping:</span>
            <span>${shippingDisplay}</span>
        </div>
        <div class="flex justify-between text-lg font-semibold pt-2 border-t">
            <span>Total:</span>
            <span>$${finalTotal.toFixed(2)}</span>
        </div>
    `;
    showPage('checkout-page');
}

function renderOrderStatusPage() {
    const statusContent = document.getElementById('order-status-content');
    const noOrdersContent = document.getElementById('no-orders');

    if (currentOrder) {
        statusContent.classList.remove('hidden');
        noOrdersContent.classList.add('hidden');

        const detailsContainer = document.getElementById('order-details-summary');
        // --- UPDATED: To show full order summary ---
        detailsContainer.innerHTML = `
            <p class="text-gray-700"><strong>Order ID:</strong> ${currentOrder.orderId}</p>
            <p class="text-gray-700"><strong>Subtotal:</strong> $${currentOrder.subtotal.toFixed(2)}</p>
            <p class="text-gray-700"><strong>Shipping:</strong> ${currentOrder.shippingCost === 0 ? '<span class="text-green-600">FREE</span>' : `$${currentOrder.shippingCost.toFixed(2)}`}</p>
            <p class="text-gray-700 mb-4"><strong>Total:</strong> $${currentOrder.totalCost.toFixed(2)}</p>
            <h4 class="text-md font-semibold mb-2">Items:</h4>
            <div class="space-y-1 text-sm text-gray-600">
                ${currentOrder.items.map(item => `
                    <p>${item.product.title.substring(0, 40)}... (x${item.quantity})</p>
                `).join('')}
            </div>
        `;
    } else {
        statusContent.classList.add('hidden');
        noOrdersContent.classList.remove('hidden');
    }
}


// === EVENT DELEGATION ===
function setupEventDelegation() {
    document.body.addEventListener('click', (event) => {
        const target = event.target;
        // Use closest to find the button, even if user clicks an icon inside it
        const button = target.closest('button, a, .suggestion-item, .product-image, .product-title, .scroll-arrow');

        if (!button) return; // Exit if the click wasn't on an interactive element

        const classList = button.classList;

        // --- NEW: Scroll Arrow Click ---
        if (classList.contains('scroll-arrow')) {
            const direction = classList.contains('right') ? 1 : -1;
            const containerId = button.dataset.target;
            const container = document.getElementById(containerId);
            const scrollAmount = container.clientWidth * 0.8; // Scroll 80% of container width
            container.scrollLeft += scrollAmount * direction;
        }

        // --- Home Page Clicks ---
        else if (classList.contains('add-to-cart-btn')) {
            const productId = button.dataset.productId;
            addToCart(productId, 1);
            showToast('Item added to cart!');
        }

        else if (classList.contains('home-quantity-increase')) {
            const productId = button.dataset.productId;
            addToCart(productId, 1);
        }

        else if (classList.contains('home-quantity-decrease')) {
            const productId = button.dataset.productId;
            decrementCartItem(productId);
        }

        else if (classList.contains('product-image') || classList.contains('product-title')) {
            const productId = button.dataset.productId;
            renderProductDetailsPage(productId);
        }

        // --- NEW: Back Button Click ---
        else if (classList.contains('back-button')) {
            event.preventDefault();
            const targetPage = button.dataset.target;
            if (targetPage === 'cart-page') {
                renderCartPage(); // We need to re-render the cart page
            } else if (targetPage === 'home-page') {
                // When going back to home, reset the search/filter
                document.getElementById('search-bar-input').value = '';
                showHomePageContent(true);
                renderProductRow('product-grid', allProducts);
                document.getElementById('all-products-title').textContent = 'All Products';
            }
            showPage(targetPage);
        }

        // --- Category Link Click ---
        else if (classList.contains('category-link')) {
            event.preventDefault(); // Stop the '#' from changing the URL
            const category = button.dataset.category;
            document.getElementById('search-bar-input').value = category; // Put category in search bar
            runSearch(category); // Filter by that category
        }

        // --- Search Suggestion Click ---
        else if (classList.contains('suggestion-item')) {
            const searchTerm = button.dataset.searchTerm;
            document.getElementById('search-bar-input').value = searchTerm;
            runSearch(searchTerm);
            hideSuggestions();
        }

        // --- Product Details Clicks ---
        else if (classList.contains('details-quantity-increase')) {
            detailPageQuantity++;
            document.getElementById('details-quantity-display').innerText = detailPageQuantity;
        }

        else if (classList.contains('details-quantity-decrease')) {
            if (detailPageQuantity > 1) {
                detailPageQuantity--;
                document.getElementById('details-quantity-display').innerText = detailPageQuantity;
            }
        }

        else if (classList.contains('details-add-btn')) {
            const productId = button.dataset.productId;
            addToCart(productId, detailPageQuantity);
            showToast(`${detailPageQuantity} item(s) added to cart!`);
        }

        // --- Cart Page Clicks ---
        else if (classList.contains('cart-quantity-increase')) {
            const productId = button.dataset.productId;
            addToCart(productId, 1); // Adds 1 more
        }

        else if (classList.contains('cart-quantity-decrease')) {
            const productId = button.dataset.productId;
            decrementCartItem(productId);
        }

        else if (classList.contains('remove-from-cart-btn')) {
            const productId = button.dataset.productId;
            removeFromCart(productId);
        }

        else if (classList.contains('checkout-btn')) {
            renderCheckoutPage();
        }

        // --- Checkout Page Click ---
        else if (classList.contains('place-order-btn')) {
            // Simple form validation
            if (document.getElementById('checkout-form').checkValidity()) {
                handlePlaceOrder();
            } else {
                document.getElementById('checkout-form').reportValidity();
            }
        }
    });
}

// === ORDER & TRACKING LOGIC ===
function handlePlaceOrder() {
    const orderId = `AMZ-${Date.now().toString().slice(-6)}`;
    let subtotal = 0;
    const itemsInOrder = [];

    for (const productId in cart) {
        const quantity = cart[productId];
        const product = allProducts.find(p => p.id == productId);
        if (product) {
            subtotal += product.price * quantity;
            itemsInOrder.push({ product, quantity });
        }
    }

    // --- NEW: Calculate shipping and final total ---
    const shippingCost = subtotal > 499 ? 0 : subtotal * 0.10;
    const finalTotal = subtotal + shippingCost;

    // Save the order
    currentOrder = {
        orderId,
        items: itemsInOrder,
        subtotal: subtotal,
        shippingCost: shippingCost,
        totalCost: finalTotal,
        status: 'Placed'
    };

    // Clear cart
    cart = {};
    updateCartIcon();

    // Render status page and start simulation
    renderOrderStatusPage();
    showPage('order-status-page');
    startOrderTrackerSimulation();
}

function startOrderTrackerSimulation() {
    // Reset tracker styles
    document.getElementById('step-placed').classList.remove('active');
    document.getElementById('step-shipped').classList.remove('active');
    document.getElementById('step-delivery').classList.remove('active');
    document.getElementById('step-delivered').classList.remove('active');

    // Start simulation
    setTimeout(() => { document.getElementById('step-placed').classList.add('active'); }, 500); // 0.5 seconds
    // Realistic, but long, delays
    setTimeout(() => { document.getElementById('step-shipped').classList.add('active'); }, 1800000); // 30 minutes
    setTimeout(() => { document.getElementById('step-delivery').classList.add('active'); }, 3600000); // 1 hour
    setTimeout(() => { document.getElementById('step-delivered').classList.add('active'); }, 5400000); // 1.5 hours
}

// === CART LOGIC FUNCTIONS ===

function addToCart(productId, quantityToAdd) {
    const currentQuantity = cart[productId] || 0;
    cart[productId] = currentQuantity + quantityToAdd;
    updateCartIcon();
    rerenderCurrentPage();
}

function decrementCartItem(productId) {
    if (cart[productId]) {
        cart[productId]--;
        if (cart[productId] <= 0) {
            delete cart[productId];
        }
    }
    updateCartIcon();
    rerenderCurrentPage();
}

function removeFromCart(productId) {
    if (cart[productId]) {
        delete cart[productId];
    }
    updateCartIcon();
    rerenderCurrentPage();
}

function updateCartIcon() {
    let totalItems = 0;
    for (const productId in cart) {
        totalItems += cart[productId];
    }
    document.getElementById('cart-count').innerText = totalItems;
}

// === New helper function to re-render the current view ===
function rerenderCurrentPage() {
    if (!document.getElementById('home-page').classList.contains('hidden')) {
        // Now we must re-render all dynamic parts of the home page
        renderProductRow('deals-grid', allProducts.filter(p => p.rating.rate > 4.5));
        renderProductRow('electronics-grid', allProducts.filter(p => p.category === 'electronics'));

        // Re-render main grid, respecting current search/filter
        const searchTerm = document.getElementById('search-bar-input').value.toLowerCase();
        let productsForMainGrid;
        if(searchTerm.trim() === '') {
            productsForMainGrid = allProducts;
        } else {
            productsForMainGrid = allProducts.filter(p =>
                p.title.toLowerCase().includes(searchTerm) ||
                p.category.toLowerCase().includes(searchTerm)
            );
        }
        renderProductRow('product-grid', productsForMainGrid);

    } else if (!document.getElementById('cart-page').classList.contains('hidden')) {
        renderCartPage();
    }
}


// === UI UTILITIES ===
let toastTimer;
function showToast(message) {
    const toast = document.getElementById('toast');
    toast.innerText = message;
    toast.classList.add('show');

    if (toastTimer) { clearTimeout(toastTimer); }

    toastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}