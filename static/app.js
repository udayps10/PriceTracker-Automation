// API Configuration
const API_BASE_URL = '';

// Toggle mobile menu
function toggleMobileMenu() {
    const navLinks = document.querySelector('.nav-links');
    const navCta = document.querySelector('.nav-cta');
    
    if (navLinks.style.display === 'flex') {
        navLinks.style.display = 'none';
        navCta.style.display = 'none';
    } else {
        navLinks.style.display = 'flex';
        navLinks.style.flexDirection = 'column';
        navLinks.style.position = 'absolute';
        navLinks.style.top = '72px';
        navLinks.style.left = '0';
        navLinks.style.right = '0';
        navLinks.style.background = 'white';
        navLinks.style.padding = '20px';
        navLinks.style.gap = '16px';
        navLinks.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
        
        navCta.style.display = 'flex';
        navCta.style.position = 'absolute';
        navCta.style.top = '200px';
        navCta.style.left = '20px';
        navCta.style.right = '20px';
        navCta.style.justifyContent = 'center';
    }
}

// Compare prices function
async function comparePrices() {
    const input = document.getElementById('productUrl');
    const query = input.value.trim();
    
    if (!query) {
        alert('Please enter a product URL or search query');
        input.focus();
        return;
    }
    
    // Show results section with loading
    const resultsSection = document.getElementById('resultsSection');
    const resultsLoading = document.getElementById('resultsLoading');
    const resultsGrid = document.getElementById('resultsGrid');
    
    resultsSection.style.display = 'block';
    resultsLoading.style.display = 'flex';
    resultsGrid.innerHTML = '';
    
    // Scroll to results
    resultsSection.scrollIntoView({ behavior: 'smooth' });
    
    // If a URL is pasted, extract a search query from it
    const searchQuery = extractQueryFromUrl(query);
    console.log('[PriceTracker] Sending query:', searchQuery);
    
    try {
        const response = await fetch(`${API_BASE_URL}/products`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ query: searchQuery }),
        });
        
        if (!response.ok) {
            let detail = '';
            try {
                const errBody = await response.json();
                detail = errBody.error || '';
            } catch (e) { /* not JSON */ }
            throw new Error(detail || `HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('[PriceTracker] API response:', data);
        
        // Hide loading
        resultsLoading.style.display = 'none';
        
        // Render results
        renderResults(data, resultsGrid);
        
    } catch (error) {
        console.error('Error fetching prices:', error);
        resultsLoading.style.display = 'none';
        resultsGrid.innerHTML = `
            <div class="result-card" style="grid-column: 1 / -1; text-align: center; padding: 40px;">
                <h3 style="color: #ef4444; margin-bottom: 12px;">Error Loading Prices</h3>
                <p style="color: #64748b; margin-bottom: 20px;">${error.message}</p>
                <button onclick="comparePrices()" class="result-btn result-btn-primary" style="display: inline-block;">
                    Try Again
                </button>
            </div>
        `;
    }
}

// Render results to the grid
function renderResults(data, container) {
    // Handle different response formats
    let results = [];
    
    if (Array.isArray(data)) {
        results = data;
    } else if (data.offers && Array.isArray(data.offers)) {
        results = data.offers;
    } else if (data.results && Array.isArray(data.results)) {
        results = data.results;
    } else if (data.products && Array.isArray(data.products)) {
        results = data.products;
    } else if (data.prices && Array.isArray(data.prices)) {
        results = data.prices;
    } else if (data.raw && Array.isArray(data.raw)) {
        results = data.raw;
    } else {
        // If we can't find an array, try to use the data as a single result
        results = [data];
    }
    
    if (results.length === 0) {
        container.innerHTML = `
            <div class="result-card" style="grid-column: 1 / -1; text-align: center; padding: 40px;">
                <h3 style="margin-bottom: 12px;">No Results Found</h3>
                <p style="color: #64748b;">Try a different product URL or search query</p>
            </div>
        `;
        return;
    }
    
    // Find the best (lowest) price
    let bestPrice = Infinity;
    results.forEach(result => {
        const price = extractPrice(result.price ?? result.total ?? result.amount ?? result.cost ?? 0);
        if (price > 0 && price < bestPrice) {
            bestPrice = price;
        }
    });
    
    // Render each result
    results.forEach((result, index) => {
        const price = extractPrice(result.price ?? result.total ?? result.amount ?? result.cost ?? 0);
        const isBest = price === bestPrice && bestPrice !== Infinity;
        
        const storeName = result.store || result.retailer || result.source || result.platform || result.site || 'Unknown Store';
        const productTitle = result.title || result.name || result.product || '';
        const productUrl = result.url || result.link || '#';
        const productImage = result.image || '';
        
        const card = document.createElement('div');
        card.className = `result-card${isBest ? ' best-price' : ''}`;
        
        card.innerHTML = `
            <div class="result-store">
                <div class="result-store-logo" style="background: ${getStoreColor(storeName)}">
                    ${getStoreInitial(storeName)}
                </div>
                <span class="result-store-name">${escapeHtml(storeName)}</span>
            </div>
            ${productImage ? `<img src="${escapeHtml(productImage)}" alt="" style="width:100%;height:140px;object-fit:cover;border-radius:8px;margin-bottom:12px;">` : ''}
            ${productTitle ? `<p style="color: #64748b; font-size: 14px; margin-bottom: 12px;">${escapeHtml(productTitle)}</p>` : ''}
            <div class="result-price">₹${formatPrice(price)}</div>
            <div class="result-actions">
                <a href="${escapeHtml(productUrl)}" target="_blank" rel="noopener noreferrer" class="result-btn result-btn-primary">
                    View Deal
                </a>
                <button onclick="trackPrice('${escapeHtml(productUrl)}')" class="result-btn result-btn-secondary">
                    Track Price
                </button>
            </div>
        `;
        
        container.appendChild(card);
    });
}

// Extract a search query from a product URL
function extractQueryFromUrl(input) {
    // If it doesn't look like a URL, return as-is
    if (!/^https?:\/\//i.test(input)) return input;

    try {
        const url = new URL(input);
        const params = url.searchParams;

        // 1. Common search params (?q=, ?query=, ?search=, ...)
        for (const key of ['q', 'query', 'search', 's', 'keyword', 'k']) {
            const v = params.get(key);
            if (v && v.trim()) return v.trim();
        }

        // Tokens that never start a product name
        const JUNK = new Set([
            'dp', 'gp', 'pd', 'ref', 'p', 's', 'd', 'product', 'products',
            'detail', 'item', 'asin', 'shop', 'sbs', 'sccl', 'html', 'php',
            'aspx', 'www', 'com', 'in',
        ]);

        // Strip trailing ID tokens (must contain a digit, so real words like
        // "Headphones" or "white" are never removed)
        const stripIds = (s) => {
            let prev;
            do {
                prev = s;
                s = s.replace(/-[a-z0-9]*\d[a-z0-9]*$/i, '');
            } while (s !== prev);
            return s;
        };

        // 2. Score every path segment by how word-like it is
        let best = '';
        let bestScore = 0;
        for (const seg of url.pathname.split('/').filter(Boolean)) {
            const clean = stripIds(seg.replace(/\.(html?|php|aspx?)$/i, ''));
            if (!clean) continue;
            if (/^[A-Z0-9]{10}$/.test(clean)) continue; // Amazon ASIN
            const words = clean.split(/[-_+=]+/).filter(Boolean);
            if (!words.length) continue;
            if (JUNK.has(words[0].toLowerCase())) continue;
            const letters = (clean.match(/[a-z]/gi) || []).length;
            if (letters >= 6 && letters > bestScore) {
                bestScore = letters;
                best = words.join(' ');
            }
        }
        if (best) return best.replace(/\s+/g, ' ').trim();

        // 3. Fallback: hostname
        return url.hostname.replace(/^www\./, '');
    } catch {
        return input;
    }
}

// Helper function to extract price from string
function extractPrice(priceStr) {
    if (typeof priceStr === 'number') return priceStr;
    if (typeof priceStr === 'string') {
        // Remove currency symbols and commas, then parse
        const cleaned = priceStr.replace(/[₹$€£,]/g, '').trim();
        const parsed = parseFloat(cleaned);
        return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
}

// Helper function to format price
function formatPrice(price) {
    return price.toLocaleString('en-IN');
}

// Helper function to get store initial
function getStoreInitial(storeName) {
    const name = storeName.toLowerCase();
    if (name.includes('amazon')) return 'a';
    if (name.includes('flipkart')) return 'f';
    if (name.includes('myntra')) return 'M';
    if (name.includes('snapdeal')) return 'S';
    if (name.includes('ajio')) return 'A';
    if (name.includes('tata')) return 'T';
    if (name.includes('croma')) return 'C';
    if (name.includes('reliance')) return 'R';
    return storeName.charAt(0).toUpperCase();
}

// Helper function to get store color
function getStoreColor(storeName) {
    const name = storeName.toLowerCase();
    if (name.includes('amazon')) return '#ff9900';
    if (name.includes('flipkart')) return '#2874f0';
    if (name.includes('myntra')) return 'linear-gradient(135deg, #ff3f6c, #ff6f61)';
    if (name.includes('snapdeal')) return '#e12d39';
    if (name.includes('ajio')) return '#1a1a1a';
    if (name.includes('tata')) return '#486aae';
    if (name.includes('croma')) return '#f37920';
    if (name.includes('reliance')) return '#e4002b';
    return '#6b7280';
}

// Track price function (placeholder)
function trackPrice(url) {
    if (url && url !== '#') {
        alert(`Price tracking feature coming soon!\n\nProduct URL: ${url}`);
    } else {
        alert('Price tracking feature coming soon!');
    }
}

// Helper function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Add smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (href !== '#') {
                e.preventDefault();
                const target = document.querySelector(href);
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth' });
                }
            }
        });
    });
    
    // Navbar scroll effect
    const navbar = document.querySelector('.navbar');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
        } else {
            navbar.style.boxShadow = 'none';
        }
    });
});
