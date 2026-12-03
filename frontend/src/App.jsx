import React, { useState, useEffect, useRef } from 'react';

// Fallback products database in case API is offline
const DEFAULT_PRODUCTS = [];
const ALL_SIZE_OPTIONS = ['M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL', 'Free Size'];

const isProductInStock = (product) => {
  if (!product) return false;
  if (product.isAvailable === false) return false;
  if (product.stockQuantity !== undefined && product.stockQuantity !== null && Number(product.stockQuantity) <= 0) {
    return false;
  }
  return true;
};

const getProductSizes = (product) => {
  if (Array.isArray(product?.sizes) && product.sizes.length > 0) return product.sizes;
  return ['XL', '2XL', '3XL', '4XL'];
};

const parseSizesText = (text) => {
  return String(text || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
};

const API_BASE = import.meta.env.VITE_API_URL || (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:5000' : '');

export default function App() {
  // --- STATE ---
  const [products, setProducts] = useState(DEFAULT_PRODUCTS);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [currentCategory, setCurrentCategory] = useState('all');
  const [isAdminActive, setIsAdminActive] = useState(false);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Branding states
  const [brandLogo, setBrandLogo] = useState(localStorage.getItem('curvy_comfort_brand_logo') || '/logo.jpg');
  const [brandHero, setBrandHero] = useState(localStorage.getItem('curvy_comfort_brand_hero') || '/hero_banner.png');

  // Drawer open states
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Modal open states
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [adminDashboardOpen, setAdminDashboardOpen] = useState(false);
  const [productEditorOpen, setProductEditorOpen] = useState(false);
  const [brandingManagerOpen, setBrandingManagerOpen] = useState(false);

  // Admin Dashboard & Review Notification states
  const [adminReviews, setAdminReviews] = useState([]);
  const [unreadReviewCount, setUnreadReviewCount] = useState(0);
  const [adminReviewFilter, setAdminReviewFilter] = useState('all');
  const [adminDashboardTab, setAdminDashboardTab] = useState('reviews');
  const [inventoryDrafts, setInventoryDrafts] = useState({});
  const [adminNotificationToast, setAdminNotificationToast] = useState(null);
  const lastNotifiedReviewIdRef = useRef(null);

  // Sticky Cart Bar states
  const [stickyBarActive, setStickyBarActive] = useState(false);
  const [stickyBarProduct, setStickyBarProduct] = useState(null);

  // Admin login fields
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminLoginError, setAdminLoginError] = useState('');

  // Product editor form states (supports 1 to 4 images per product + inventory)
  const [editProductId, setEditProductId] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCategory, setProdCategory] = useState('ethnic');
  const [prodBadge, setProdBadge] = useState('');
  const [prodImages, setProdImages] = useState(['']); // Array of 1-4 images
  const [prodStockQuantity, setProdStockQuantity] = useState('10');
  const [prodSizesText, setProdSizesText] = useState('XL, 2XL, 3XL, 4XL');
  const [prodIsAvailable, setProdIsAvailable] = useState(true);

  // Product Detail Modal & Gallery states
  const [activeDetailProduct, setActiveDetailProduct] = useState(null);
  const [detailImgIndex, setDetailImgIndex] = useState(0);
  const [selectedDetailSize, setSelectedDetailSize] = useState('');
  const [touchStartX, setTouchStartX] = useState(null);

  // Customer Reviews states
  const [productReviews, setProductReviews] = useState([]);
  const [generalReviewModalOpen, setGeneralReviewModalOpen] = useState(false);
  const [selectedReviewProductId, setSelectedReviewProductId] = useState('');
  const [allReviewsList, setAllReviewsList] = useState([
    { id: 'r1', customerName: 'Priya Sharma', productName: 'General Boutique Experience', rating: 5, comment: 'Absolutely gorgeous kurta set! The fabric feels so luxurious and the fit is perfection for curvy women.', created_at: '2026-08-01T10:00:00Z' },
    { id: 'r2', customerName: 'Ananya Reddy', productName: 'General Boutique Experience', rating: 5, comment: 'Loved the embroidery and super fast WhatsApp ordering experience! Will definitely shop again.', created_at: '2026-08-04T14:30:00Z' },
    { id: 'r3', customerName: 'Meera Kapoor', productName: 'General Boutique Experience', rating: 5, comment: 'Finally a boutique that understands real plus-size fashion and luxury design!', created_at: '2026-08-06T11:15:00Z' }
  ]);
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSubmitFeedback, setReviewSubmitFeedback] = useState(null);

  // Branding manager form states
  const [brandLogoBase64, setBrandLogoBase64] = useState('');
  const [brandHeroBase64, setBrandHeroBase64] = useState('');
  const [logoPreview, setLogoPreview] = useState('');
  const [heroPreview, setHeroPreview] = useState('');

  // Search input state
  const [searchTerm, setSearchTerm] = useState('');

  const searchInputRef = useRef(null);

  // --- INITIAL DATA LOAD ---
  useEffect(() => {
    // 1. Local Storage loads
    const storedCart = localStorage.getItem('curvy_comfort_cart');
    const storedWishlist = localStorage.getItem('curvy_comfort_wishlist');
    const storedRecent = localStorage.getItem('curvy_comfort_recent');
    const storedAdmin = localStorage.getItem('curvy_comfort_admin_active');

    if (storedCart) setCart(JSON.parse(storedCart));
    if (storedWishlist) setWishlist(JSON.parse(storedWishlist));
    if (storedRecent) setRecentlyViewed(JSON.parse(storedRecent));
    if (storedAdmin === 'true') setIsAdminActive(true);

    // 2. Fetch from backend APIs
    fetchProducts();
    fetchBranding();
    
    fetch(`${API_BASE}/api/reviews`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) setAllReviewsList(data);
      })
      .catch(err => console.error('Failed to load store reviews:', err));
    
    // GA4 / Facebook Pixel / GTM mock tracking logs
    console.log('Marketing Integrations initialized: GA4 (G-MOCK456), Meta Pixel (1234567890), GTM (GTM-MOCK123)');

    // Keep product availability, stock quantity, and sizes synced live from the running server
    const handleFocusRefresh = () => {
      fetchProducts();
    };
    window.addEventListener('focus', handleFocusRefresh);
    const productsPollId = setInterval(() => {
      fetchProducts();
    }, 30000);

    return () => {
      window.removeEventListener('focus', handleFocusRefresh);
      clearInterval(productsPollId);
    };
  }, []);

  // Sync Favicon and localStorage when brand logo changes
  useEffect(() => {
    const faviconLink = document.getElementById('favicon-link');
    if (faviconLink && brandLogo) {
      faviconLink.href = brandLogo;
    }
  }, [brandLogo]);

  // Handle scroll events for header styling and bottom sticky bar
  useEffect(() => {
    const handleScroll = () => {
      // Header scrolled state
      if (window.scrollY > 50) {
        setHeaderScrolled(true);
      } else {
        setHeaderScrolled(false);
      }

      // Sticky bar display logic
      if (window.scrollY < 200) {
        setStickyBarActive(false);
      } else {
        if (recentlyViewed.length > 0) {
          setStickyBarActive(true);
          if (!stickyBarProduct) {
            setStickyBarProduct(recentlyViewed[0]);
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [recentlyViewed, stickyBarProduct]);

  // Focus search input when search drawer opens
  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current.focus();
      }, 100);
    }
  }, [searchOpen]);

  // --- LOCAL PERSISTENCE ---
  const saveCart = (newCart) => {
    setCart(newCart);
    localStorage.setItem('curvy_comfort_cart', JSON.stringify(newCart));
  };

  const saveWishlist = (newWishlist) => {
    setWishlist(newWishlist);
    localStorage.setItem('curvy_comfort_wishlist', JSON.stringify(newWishlist));
  };

  const saveRecent = (newRecent) => {
    setRecentlyViewed(newRecent);
    localStorage.setItem('curvy_comfort_recent', JSON.stringify(newRecent));
  };

  // --- API HANDLERS ---
  const fetchProducts = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/products`);
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      }
    } catch (err) {
      console.error('Failed to fetch products from backend:', err);
    }
  };

  const fetchBranding = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/branding`);
      if (res.ok) {
        const data = await res.json();
        if (data.brand_logo) {
          setBrandLogo(data.brand_logo);
          localStorage.setItem('curvy_comfort_brand_logo', data.brand_logo);
        } else {
          setBrandLogo('/logo.jpg');
          localStorage.removeItem('curvy_comfort_brand_logo');
        }
        if (data.brand_hero) {
          setBrandHero(data.brand_hero);
          localStorage.setItem('curvy_comfort_brand_hero', data.brand_hero);
        } else {
          setBrandHero('/hero_banner.png');
          localStorage.removeItem('curvy_comfort_brand_hero');
        }
      }
    } catch (err) {
      console.error('Failed to fetch branding settings:', err);
    }
  };

  const fetchAdminReviews = async (notifyOnNew = false) => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/reviews`);
      if (res.ok) {
        const data = await res.json();
        const reviews = Array.isArray(data.reviews) ? data.reviews : [];
        const unread = typeof data.unreadCount === 'number' ? data.unreadCount : 0;
        setAdminReviews(reviews);
        setUnreadReviewCount(unread);

        if (notifyOnNew && unread > 0) {
          const latestUnread = reviews.find(r => !r.isReadByAdmin);
          if (latestUnread && lastNotifiedReviewIdRef.current !== latestUnread.id) {
            lastNotifiedReviewIdRef.current = latestUnread.id;
            setAdminNotificationToast({
              count: unread,
              latestReviewer: latestUnread.customerName,
              latestRating: latestUnread.rating,
              productName: latestUnread.productName || 'General Boutique Experience'
            });
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch admin reviews:', err);
    }
  };

  // Poll for new customer reviews when admin is logged in
  useEffect(() => {
    if (!isAdminActive) {
      setAdminReviews([]);
      setUnreadReviewCount(0);
      setAdminNotificationToast(null);
      lastNotifiedReviewIdRef.current = null;
      return;
    }

    fetchAdminReviews(true);
    const intervalId = setInterval(() => {
      fetchAdminReviews(true);
    }, 20000);

    return () => clearInterval(intervalId);
  }, [isAdminActive]);

  // --- ANALYTICS ---
  const trackAnalyticsEvent = (eventName, params) => {
    console.log(`[Marketing Analytics] Triggered Event: ${eventName}`, params);
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    }
    if (typeof window.fbq === 'function') {
      if (eventName === 'view_item') {
        window.fbq('track', 'ViewContent', { content_name: params.item_name, content_ids: [params.item_id], value: params.price, currency: 'INR' });
      } else if (eventName === 'add_to_cart') {
        window.fbq('track', 'AddToCart', { content_name: params.item_name, content_ids: [params.item_id], value: params.price, currency: 'INR' });
      } else if (eventName === 'begin_checkout') {
        window.fbq('track', 'InitiateCheckout', { value: params.value, currency: 'INR' });
      } else if (eventName === 'search') {
        window.fbq('track', 'Search', { search_string: params.search_term });
      }
    }
  };

  // --- SHOPPING ACTIONS ---
  const addToCart = (productId, chosenSize = '') => {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    if (!isProductInStock(product)) {
      alert('Sorry, this product is currently out of stock or unavailable.');
      return;
    }

    const sizeToUse = chosenSize || getProductSizes(product)[0] || '';
    const existing = cart.find(item => item.id === productId && (item.selectedSize || '') === sizeToUse);
    let newCart;
    if (existing) {
      newCart = cart.map(item =>
        item.id === productId && (item.selectedSize || '') === sizeToUse
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
    } else {
      newCart = [...cart, { ...product, selectedSize: sizeToUse, quantity: 1 }];
    }
    saveCart(newCart);
    trackAnalyticsEvent('add_to_cart', { item_id: product.id, item_name: product.name, price: product.price });
    
    // Set sticky cart bar details and display it
    setStickyBarProduct(product);
    setCartOpen(true);
  };

  const changeQty = (productId, change, selectedSize = '') => {
    const newCart = cart.map(item => {
      if (item.id === productId && (item.selectedSize || '') === selectedSize) {
        const qty = item.quantity + change;
        return qty > 0 ? { ...item, quantity: qty } : null;
      }
      return item;
    }).filter(Boolean);
    saveCart(newCart);
  };

  const removeFromCart = (productId, selectedSize = '') => {
    const newCart = cart.filter(item => !(item.id === productId && (item.selectedSize || '') === selectedSize));
    saveCart(newCart);
  };

  const toggleWishlist = (productId) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const isWishlisted = wishlist.some(item => item.id === productId);
    let newWishlist;
    if (isWishlisted) {
      newWishlist = wishlist.filter(item => item.id !== productId);
    } else {
      newWishlist = [...wishlist, product];
      trackAnalyticsEvent('add_to_wishlist', { item_id: product.id, item_name: product.name });
    }
    saveWishlist(newWishlist);
  };

  const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || '916385190055';

  const getProductWhatsAppUrl = (product, extraNote = '', chosenSize = '') => {
    if (!product) return `https://wa.me/${WHATSAPP_NUMBER}`;
    try {
      const originUrl = typeof window !== 'undefined' ? window.location.origin : 'https://curvycomfort.vercel.app';
      const numPrice = Number(product.price) || 0;
      const priceStr = numPrice.toLocaleString('en-IN');
      const catStr = String(product.category || 'fashion').toUpperCase();

      let photoUrl = '';
      if (product.images && product.images.length > 0 && product.images[0]) {
        photoUrl = product.images[0];
      } else if (product.image) {
        photoUrl = product.image;
      }

      let formattedPhoto = '';
      if (photoUrl && !photoUrl.startsWith('data:image')) {
        formattedPhoto = photoUrl.startsWith('http') ? photoUrl : `${originUrl}${photoUrl.startsWith('/') ? '' : '/'}${photoUrl}`;
      }

      let text = `🛍️ *CURVY COMFORT BOUTIQUE - ORDER INQUIRY*\n\n📌 *Product:* ${product.name || 'Boutique Item'}\n💰 *Price:* ₹${priceStr}\n🏷️ *Category:* ${catStr}\n`;
      if (chosenSize) {
        text += `📏 *Selected Size:* ${chosenSize}\n`;
      }
      if (formattedPhoto) {
        text += `🖼️ *Photo:* ${formattedPhoto}\n`;
      }
      if (extraNote) {
        text += `💬 *Note:* ${extraNote}\n`;
      }
      text += `\nPlease confirm size availability and payment options. Thank you!`;

      return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
    } catch (e) {
      return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hello Curvy Comfort! I would like to order a product from your boutique.')}`;
    }
  };

  const getWhatsAppCheckoutUrl = () => {
    if (!cart || cart.length === 0) {
      return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hello Curvy Comfort! I would like to place an order from your boutique.')}`;
    }
    try {
      const originUrl = typeof window !== 'undefined' ? window.location.origin : 'https://curvycomfort.vercel.app';
      let subtotal = 0;
      let itemsList = '';

      cart.forEach((item, index) => {
        const numPrice = Number(item.price) || 0;
        const qty = Number(item.quantity) || 1;
        const itemTotal = numPrice * qty;
        subtotal += itemTotal;
        const catStr = String(item.category || 'fashion').toUpperCase();

        let photoUrl = item.image || (item.images && item.images[0]) || '';
        let formattedPhoto = '';
        if (photoUrl && !photoUrl.startsWith('data:image')) {
          formattedPhoto = photoUrl.startsWith('http') ? photoUrl : `${originUrl}${photoUrl.startsWith('/') ? '' : '/'}${photoUrl}`;
        }

        itemsList += `\n*${index + 1}. ${item.name || 'Boutique Item'}*\n`;
        if (item.selectedSize) {
          itemsList += `   • Size: ${item.selectedSize}\n`;
        }
        itemsList += `   • Qty: ${qty} x ₹${numPrice.toLocaleString('en-IN')} = ₹${itemTotal.toLocaleString('en-IN')}\n`;
        itemsList += `   • Category: ${catStr}\n`;
        if (formattedPhoto) {
          itemsList += `   • Photo: ${formattedPhoto}\n`;
        }
      });

      let text = `🛍️ *CURVY COMFORT BOUTIQUE - NEW CUSTOMER ORDER*\n\n📋 *ORDER DETAILS:*${itemsList}\n💵 *TOTAL AMOUNT:* ₹${subtotal.toLocaleString('en-IN')}.00\n\nPlease confirm product availability, shipping address, and payment options. Thank you!`;

      return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
    } catch (e) {
      return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hello Curvy Comfort! I would like to place an order from your boutique.')}`;
    }
  };

  const triggerDirectWhatsAppOrder = (product, extraNote = '') => {
    if (!product) return;
    try {
      const waUrl = getProductWhatsAppUrl(product, extraNote);
      const numPrice = Number(product.price) || 0;
      trackAnalyticsEvent('begin_checkout', { value: numPrice, currency: 'INR', items: [{ id: product.id, name: product.name, price: numPrice }] });
    } catch (err) {
      console.error('Direct WhatsApp order error:', err);
    }
  };

  const viewProductDetails = async (productId) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    // Track recently viewed
    const newRecent = [product, ...recentlyViewed.filter(item => item.id !== productId)].slice(0, 4);
    saveRecent(newRecent);

    // Set active product for detail modal view & reset gallery index
    setActiveDetailProduct(product);
    setDetailImgIndex(0);
    setSelectedDetailSize(getProductSizes(product)[0] || '');
    setStickyBarProduct(product);
    setProductReviews([]);
    setReviewSubmitFeedback(null);
    trackAnalyticsEvent('view_item', { item_id: product.id, item_name: product.name, price: product.price });

    // Fetch product customer reviews
    try {
      const res = await fetch(`${API_BASE}/api/products/${productId}/reviews`);
      if (res.ok) {
        const data = await res.json();
        setProductReviews(data);
      }
    } catch (err) {
      console.error('Failed to load product reviews:', err);
    }
  };

  const handleCheckout = () => {
    if (!cart || cart.length === 0) return;

    try {
      const subtotal = cart.reduce((tot, item) => tot + ((Number(item.price) || 0) * (Number(item.quantity) || 1)), 0);
      trackAnalyticsEvent('begin_checkout', { value: subtotal, currency: 'INR', items: cart });

      // Asynchronously log the order to backend server
      fetch(`${API_BASE}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map(item => ({
            id: item.id,
            name: item.name,
            price: Number(item.price) || 0,
            quantity: item.quantity,
            category: item.category
          })),
          total_price: subtotal
        })
      }).catch(err => console.error('Error logging order:', err));
    } catch (err) {
      console.error('Checkout error:', err);
    }
  };

  // --- ADMIN ACTIONS ---
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAdminLoginError('');
    try {
      const res = await fetch(`${API_BASE}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: adminEmail, password: adminPassword })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsAdminActive(true);
        localStorage.setItem('curvy_comfort_admin_active', 'true');
        setAdminLoginOpen(false);
        setAdminEmail('');
        setAdminPassword('');
        setAdminDashboardOpen(true);
      } else {
        setAdminLoginError(data.error || 'Authentication failed');
      }
    } catch (err) {
      setAdminLoginError('Authentication service offline');
    }
  };

  const handleAdminLogout = () => {
    setIsAdminActive(false);
    setAdminDashboardOpen(false);
    setAdminNotificationToast(null);
    localStorage.removeItem('curvy_comfort_admin_active');
    alert('Admin logged out successfully.');
  };

  const handleDeleteProduct = async (id, name) => {
    const confirmDelete = window.confirm(`Are you sure you want to permanently delete "${name}" from the store catalog?`);
    if (!confirmDelete) return;

        try {
      const res = await fetch(`${API_BASE}/api/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setProducts(products.filter(p => p.id !== id));
        // Remove from local cart/wishlist/recent state if deleted
        saveCart(cart.filter(item => item.id !== id));
        saveWishlist(wishlist.filter(item => item.id !== id));
        saveRecent(recentlyViewed.filter(item => item.id !== id));
        alert('Product removed from database catalog successfully.');
      } else {
        const data = await res.json();
        alert(`Failed to delete product: ${data.error}`);
      }
    } catch (err) {
      alert('Delete operation failed.');
    }
  };

  const triggerEditProduct = (product) => {
    setEditProductId(product.id);
    setProdName(product.name);
    setProdPrice(product.price);
    setProdCategory(product.category);
    setProdBadge(product.badge || '');
    const imgs = product.images && product.images.length > 0 ? product.images : [product.image];
    setProdImages(imgs);
    setProdStockQuantity(String(product.stockQuantity !== undefined && product.stockQuantity !== null ? product.stockQuantity : 10));
    setProdSizesText(getProductSizes(product).join(', '));
    setProdIsAvailable(product.isAvailable !== false);
    setProductEditorOpen(true);
  };

  const triggerAddProduct = () => {
    setEditProductId('');
    setProdName('');
    setProdPrice('');
    setProdCategory('ethnic');
    setProdBadge('');
    setProdImages(['']);
    setProdStockQuantity('10');
    setProdSizesText('XL, 2XL, 3XL, 4XL');
    setProdIsAvailable(true);
    setProductEditorOpen(true);
  };

  const toggleEditorSize = (size) => {
    const current = parseSizesText(prodSizesText);
    const next = current.includes(size)
      ? current.filter(s => s !== size)
      : [...current, size];
    setProdSizesText(next.join(', '));
  };

  const syncInventoryDraftsFromProducts = (productList = products) => {
    const nextDrafts = {};
    productList.forEach(p => {
      nextDrafts[p.id] = {
        stockQuantity: p.stockQuantity !== undefined && p.stockQuantity !== null ? p.stockQuantity : 10,
        sizes: getProductSizes(p),
        sizesText: getProductSizes(p).join(', '),
        isAvailable: p.isAvailable !== false,
        saving: false,
        saved: false
      };
    });
    setInventoryDrafts(nextDrafts);
  };

  const handleSaveInventoryDraft = async (productId) => {
    const draft = inventoryDrafts[productId];
    if (!draft) return;

    const parsedQty = parseInt(draft.stockQuantity, 10);
    if (isNaN(parsedQty) || parsedQty < 0) {
      alert('Quantity must be 0 or greater.');
      return;
    }

    setInventoryDrafts(prev => ({
      ...prev,
      [productId]: { ...prev[productId], saving: true, saved: false }
    }));

    try {
      const res = await fetch(`${API_BASE}/api/products/${productId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stockQuantity: parsedQty,
          sizes: draft.sizes,
          isAvailable: draft.isAvailable
        })
      });
      if (res.ok) {
        const updatedProduct = await res.json();
        setProducts(prev => prev.map(p => p.id === productId ? updatedProduct : p));
        if (activeDetailProduct && activeDetailProduct.id === productId) {
          setActiveDetailProduct(updatedProduct);
        }
        setInventoryDrafts(prev => ({
          ...prev,
          [productId]: {
            stockQuantity: updatedProduct.stockQuantity,
            sizes: getProductSizes(updatedProduct),
            sizesText: getProductSizes(updatedProduct).join(', '),
            isAvailable: updatedProduct.isAvailable !== false,
            saving: false,
            saved: true
          }
        }));
      } else {
        const data = await res.json().catch(() => ({}));
        alert(`Failed to update inventory: ${data.error || 'Server error'}`);
        setInventoryDrafts(prev => ({
          ...prev,
          [productId]: { ...prev[productId], saving: false }
        }));
      }
    } catch (err) {
      alert('Inventory update request failed.');
      setInventoryDrafts(prev => ({
        ...prev,
        [productId]: { ...prev[productId], saving: false }
      }));
    }
  };

  /** Immediately toggles product availability on the running server in 1 click. */
  const handleToggleAvailabilityLive = async (product) => {
    if (!product) return;
    const currentlyAvailable = isProductInStock(product);
    const nextAvailable = !currentlyAvailable;
    const currentQty = Number(product.stockQuantity ?? 10);
    const nextQty = nextAvailable && currentQty <= 0 ? 1 : currentQty;

    setInventoryDrafts(prev => ({
      ...prev,
      [product.id]: {
        ...(prev[product.id] || { sizes: getProductSizes(product) }),
        stockQuantity: nextQty,
        isAvailable: nextAvailable,
        saving: true,
        saved: false
      }
    }));

    try {
      const res = await fetch(`${API_BASE}/api/products/${product.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isAvailable: nextAvailable,
          stockQuantity: nextQty
        })
      });
      if (res.ok) {
        const updatedProduct = await res.json();
        setProducts(prev => prev.map(p => p.id === product.id ? updatedProduct : p));
        if (activeDetailProduct && activeDetailProduct.id === product.id) {
          setActiveDetailProduct(updatedProduct);
        }
        setInventoryDrafts(prev => ({
          ...prev,
          [product.id]: {
            stockQuantity: updatedProduct.stockQuantity,
            sizes: getProductSizes(updatedProduct),
            isAvailable: updatedProduct.isAvailable !== false,
            saving: false,
            saved: true
          }
        }));
      } else {
        const data = await res.json().catch(() => ({}));
        alert(`Failed to toggle availability: ${data.error || 'Server error'}`);
      }
    } catch (err) {
      alert('Live availability update failed.');
    }
  };

  const handleProductSlotChange = async (index, file) => {
    if (!file) return;
    try {
      const compressedDataUrl = await validateAndCompressImage(file, 1200, 1200, 0.82);
      const newImgs = [...prodImages];
      newImgs[index] = compressedDataUrl;
      setProdImages(newImgs);
    } catch (err) {
      alert(err.message);
    }
  };

  const addImageSlot = () => {
    if (prodImages.length >= 4) {
      alert('Maximum 4 images allowed per product.');
      return;
    }
    setProdImages([...prodImages, '']);
  };

  const removeImageSlot = (index) => {
    const validImages = prodImages.filter(Boolean);
    if (validImages.length <= 1 && prodImages[index]) {
      alert('Minimum 1 image is required per product.');
      return;
    }
    const newImgs = prodImages.filter((_, i) => i !== index);
    setProdImages(newImgs.length > 0 ? newImgs : ['']);
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    const validImages = prodImages.filter(img => typeof img === 'string' && img.trim() !== '');
    if (validImages.length < 1 || validImages.length > 4) {
      alert('Please upload between 1 and 4 product images (minimum 1, maximum 4).');
      return;
    }

    const parsedQty = parseInt(prodStockQuantity, 10);
    if (isNaN(parsedQty) || parsedQty < 0) {
      alert('Please enter a valid stock quantity (0 or more).');
      return;
    }

    const parsedSizes = parseSizesText(prodSizesText);
    if (parsedSizes.length === 0) {
      alert('Please enter at least one product size (e.g. XL, 2XL, 3XL).');
      return;
    }

    const payload = {
      name: prodName,
      price: parseFloat(prodPrice),
      category: prodCategory,
      badge: prodBadge,
      images: validImages,
      image: validImages[0],
      stockQuantity: parsedQty,
      sizes: parsedSizes,
      isAvailable: prodIsAvailable
    };

    try {
      if (editProductId) {
        // Edit mode
        const res = await fetch(`${API_BASE}/api/products/${editProductId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          const updatedProduct = await res.json();
          setProducts(products.map(p => p.id === editProductId ? updatedProduct : p));
          if (activeDetailProduct && activeDetailProduct.id === editProductId) {
            setActiveDetailProduct(updatedProduct);
          }
          alert('Product details updated successfully!');
          setProductEditorOpen(false);
        } else {
          const data = await res.json();
          alert(`Failed to update product: ${data.error}`);
        }
      } else {
        // Add mode
        payload.isNew = true;
        const res = await fetch(`${API_BASE}/api/products`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          const newProduct = await res.json();
          setProducts([newProduct, ...products]);
          alert('New product successfully published to boutique catalog!');
          setProductEditorOpen(false);
        } else {
          const data = await res.json();
          alert(`Failed to publish product: ${data.error}`);
        }
      }
    } catch (err) {
      alert('Product save request failed.');
    }
  };

  const submitReviewRequest = async ({ productId, customerName, rating, comment }) => {
    const trimmedName = customerName.trim();
    const trimmedComment = comment.trim();
    if (!trimmedName || !trimmedComment) {
      setReviewSubmitFeedback({ type: 'error', text: 'Please enter your name and review comment.' });
      return false;
    }

    setSubmittingReview(true);
    setReviewSubmitFeedback(null);
    try {
      const res = await fetch(`${API_BASE}/api/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: productId || null,
          customer_name: trimmedName,
          rating,
          comment: trimmedComment
        })
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.review) {
        const createdReview = data.review;

        // Replace default placeholder items once real reviews are added
        setAllReviewsList(prev => {
          const withoutMocks = prev.filter(r => !['r1', 'r2', 'r3'].includes(r.id));
          return [createdReview, ...withoutMocks];
        });

        if (productId && activeDetailProduct && activeDetailProduct.id === productId) {
          setProductReviews(prev => [createdReview, ...prev]);
          const updatedProd = {
            ...activeDetailProduct,
            rating: data.updatedRating,
            reviewsCount: data.updatedReviewsCount
          };
          setActiveDetailProduct(updatedProd);
        }

        if (productId && data.updatedRating !== null && data.updatedRating !== undefined) {
          setProducts(prev => prev.map(p => (
            p.id === productId
              ? { ...p, rating: data.updatedRating, reviewsCount: data.updatedReviewsCount }
              : p
          )));
        }

        if (isAdminActive) {
          fetchAdminReviews(true);
        }

        setReviewName('');
        setReviewComment('');
        setReviewRating(5);
        setReviewSubmitFeedback({
          type: 'success',
          text: 'Thank you! Your review has been published and sent to our boutique dashboard.'
        });
        return true;
      } else {
        const errMsg = data.error || 'Failed to submit review.';
        setReviewSubmitFeedback({ type: 'error', text: errMsg });
        return false;
      }
    } catch (err) {
      setReviewSubmitFeedback({ type: 'error', text: 'Network error while submitting your review. Please try again.' });
      return false;
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!activeDetailProduct) return;
    await submitReviewRequest({
      productId: activeDetailProduct.id,
      customerName: reviewName,
      rating: reviewRating,
      comment: reviewComment
    });
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Are you sure you want to delete this customer review?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/reviews/${reviewId}`, { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        setProductReviews(prev => prev.filter(r => r.id !== reviewId));
        setAllReviewsList(prev => prev.filter(r => r.id !== reviewId));
        setAdminReviews(prev => prev.filter(r => r.id !== reviewId));
        if (typeof data.unreadCount === 'number') {
          setUnreadReviewCount(data.unreadCount);
        }
        if (activeDetailProduct && data.updatedRating !== null && data.updatedRating !== undefined) {
          const updatedProd = {
            ...activeDetailProduct,
            rating: data.updatedRating,
            reviewsCount: data.updatedReviewsCount
          };
          setActiveDetailProduct(updatedProd);
          setProducts(prev => prev.map(p => p.id === updatedProd.id ? updatedProd : p));
        } else {
          fetchProducts();
        }
      } else {
        alert('Failed to delete review.');
      }
    } catch (err) {
      alert('Review deletion request failed.');
    }
  };

  const handleMarkReviewRead = async (reviewId) => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/reviews/${reviewId}/read`, { method: 'PATCH' });
      if (res.ok) {
        const data = await res.json();
        setAdminReviews(prev => prev.map(r => r.id === reviewId ? { ...r, isReadByAdmin: true } : r));
        setAllReviewsList(prev => prev.map(r => r.id === reviewId ? { ...r, isReadByAdmin: true } : r));
        if (typeof data.unreadCount === 'number') {
          setUnreadReviewCount(data.unreadCount);
          if (data.unreadCount === 0) setAdminNotificationToast(null);
        }
      }
    } catch (err) {
      console.error('Failed to mark review as read:', err);
    }
  };

  const handleMarkAllReviewsRead = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/reviews/mark-all-read`, { method: 'PATCH' });
      if (res.ok) {
        setAdminReviews(prev => prev.map(r => ({ ...r, isReadByAdmin: true })));
        setAllReviewsList(prev => prev.map(r => ({ ...r, isReadByAdmin: true })));
        setUnreadReviewCount(0);
        setAdminNotificationToast(null);
      }
    } catch (err) {
      console.error('Failed to mark all reviews as read:', err);
    }
  };

  const handleGeneralReviewSubmit = async (e) => {
    e.preventDefault();
    const ok = await submitReviewRequest({
      productId: selectedReviewProductId || null,
      customerName: reviewName,
      rating: reviewRating,
      comment: reviewComment
    });
    if (ok) {
      setSelectedReviewProductId('');
      setGeneralReviewModalOpen(false);
    }
  };

  const handleBrandingSubmit = async (e) => {
    e.preventDefault();
    const payload = {};
    if (brandLogoBase64) payload.brand_logo = brandLogoBase64;
    if (brandHeroBase64) payload.brand_hero = brandHeroBase64;

    try {
      const res = await fetch(`${API_BASE}/api/branding`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        if (brandLogoBase64) {
          setBrandLogo(brandLogoBase64);
          localStorage.setItem('curvy_comfort_brand_logo', brandLogoBase64);
          const faviconLink = document.getElementById('favicon-link');
          if (faviconLink) faviconLink.href = brandLogoBase64;
        }
        if (brandHeroBase64) {
          setBrandHero(brandHeroBase64);
          localStorage.setItem('curvy_comfort_brand_hero', brandHeroBase64);
        }
        setBrandingManagerOpen(false);
        alert('Store branding graphics successfully updated!');
      } else {
        const data = await res.json();
        alert(`Failed to update branding graphics: ${data.error}`);
      }
    } catch (err) {
      alert('Branding save request failed.');
    }
  };

  const handleResetBranding = async () => {
    const conf = window.confirm('Reset branding visuals back to default logo and hero banner graphics?');
    if (!conf) return;

    try {
      const res = await fetch(`${API_BASE}/api/branding`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brand_logo: '', brand_hero: '' })
      });
      if (res.ok) {
        setBrandLogo('/logo.jpg');
        setBrandHero('/hero_banner.png');
        localStorage.removeItem('curvy_comfort_brand_logo');
        localStorage.removeItem('curvy_comfort_brand_hero');
        setBrandingManagerOpen(false);
        alert('Branding reverted back to standard design defaults.');
      } else {
        alert('Failed to reset branding on server.');
      }
    } catch (err) {
      alert('Branding reset request failed.');
    }
  };

  // File readers to base64
  const handleProductImageFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setProdImageBase64(event.target.result);
      setProdImagePreview(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  // Image Validation & Client-side Compression Helper (max 5MB, format check, canvas resize)
  const validateAndCompressImage = (file, maxWidth = 1200, maxHeight = 1200, quality = 0.82) => {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error('No file selected'));
      
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
      const fileType = file.type ? file.type.toLowerCase() : '';
      
      if (fileType && !validTypes.includes(fileType) && !file.name.match(/\.(jpg|jpeg|png|webp|gif)$/i)) {
        return reject(new Error('Invalid image format! Please upload a JPG, PNG, WEBP, or GIF image.'));
      }
      
      const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB limit
      if (file.size > MAX_SIZE_BYTES) {
        return reject(new Error(`File size is too large (${(file.size / (1024 * 1024)).toFixed(2)}MB). Maximum allowed size is 5MB.`));
      }
      
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;
          
          if (width > maxWidth || height > maxHeight) {
            if (width > height) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            } else {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }
          
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          
          const outputType = fileType === 'image/png' ? 'image/png' : 'image/jpeg';
          const compressedDataUrl = canvas.toDataURL(outputType, quality);
          resolve(compressedDataUrl);
        };
        img.onerror = () => reject(new Error('Failed to read image file content.'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('Failed to load file from disk.'));
      reader.readAsDataURL(file);
    });
  };

  const handleBrandingLogoChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const compressedDataUrl = await validateAndCompressImage(file, 600, 600, 0.85);
      setBrandLogoBase64(compressedDataUrl);
      setLogoPreview(compressedDataUrl);
    } catch (err) {
      alert(err.message);
      e.target.value = '';
    }
  };

  const handleBrandingHeroChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const compressedDataUrl = await validateAndCompressImage(file, 1600, 1000, 0.82);
      setBrandHeroBase64(compressedDataUrl);
      setHeroPreview(compressedDataUrl);
    } catch (err) {
      alert(err.message);
      e.target.value = '';
    }
  };

  // Helper rating stars
  const renderStars = (rating) => {
    const fullStars = Math.floor(rating || 5);
    return '★'.repeat(fullStars) + '☆'.repeat(5 - fullStars);
  };

  // --- FILTERED PRODUCTS ---
  const filteredProducts = currentCategory === 'all'
    ? products
    : products.filter(p => p.category === currentCategory);

  const newArrivals = products.filter(p => p.isNew).slice(0, 4);

  return (
    <div className={`app-root-container ${isAdminActive ? 'admin-mode' : ''}`}>
      
      {/* --- TOP BAR --- */}
      <div className="header-top">
        ✨ Curves Deserve Comfort - Premium Luxury Plus-Size Fashion | 
        <a href="https://chat.whatsapp.com/KIzgCae5jP07ljrVUdpPnb" target="_blank" rel="noopener noreferrer">JOIN OUR WHATSAPP COMMUNITY</a>
      </div>

      {/* --- HEADER --- */}
      <header id="main-header" className={headerScrolled ? 'scrolled' : ''}>
        <div className="nav-container">
          <a href="#home" className="logo-wrapper" id="nav-logo-link">
            <img src={brandLogo} alt="Curvy Comfort Logo" className="logo-img brand-logo-element" />
            <div className="logo-text">Curvy<span>Comfort</span></div>
          </a>

          {/* Desktop Nav */}
          <nav>
            <ul className={`nav-menu ${mobileMenuOpen ? 'mobile-open' : ''}`} id="nav-menu">
              <li><a href="#home" className="nav-link active" onClick={() => setMobileMenuOpen(false)}>Home</a></li>
              <li><a href="#shop" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Shop</a></li>
              <li><a href="#new-arrivals" className="nav-link" onClick={() => setMobileMenuOpen(false)}>New Arrivals</a></li>
              <li><a href="#collections" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Collections</a></li>
              <li><a href="#best-sellers" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Best Sellers</a></li>
              <li><a href="#reviews" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Reviews</a></li>
              <li><a href="#about-brand" className="nav-link" onClick={() => setMobileMenuOpen(false)}>About Us</a></li>
              <li><a href="#contact" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Contact</a></li>
            </ul>
          </nav>

          {/* Actions */}
          <div className="nav-actions">
            <button className="nav-icon-btn" onClick={() => setSearchOpen(true)} aria-label="Open Search">
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            </button>

            <button className="nav-icon-btn" onClick={() => setWishlistOpen(true)} aria-label="Open Wishlist">
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
              <span className="badge-count" id="wishlist-count">{wishlist.length}</span>
            </button>

            <button className="nav-icon-btn" onClick={() => setCartOpen(true)} aria-label="Open Cart">
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
              <span className="badge-count" id="cart-count">{cart.reduce((tot, i) => tot + i.quantity, 0)}</span>
            </button>

            <button className="mobile-menu-toggle" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label="Toggle Menu">
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            </button>
          </div>
        </div>
      </header>

      {/* --- ADMIN CONTROL BAR & LIVE REVIEW NOTIFICATIONS --- */}
      {isAdminActive && (
        <div className="admin-top-bar" id="admin-top-bar">
          <div className="admin-top-bar-inner">
            <span className="admin-top-status">🛡️ Admin Mode Active</span>
            <div className="admin-top-actions">
              <button
                type="button"
                className="admin-top-btn admin-dashboard-trigger"
                onClick={() => { fetchAdminReviews(false); setAdminDashboardOpen(true); }}
              >
                📊 Admin Dashboard
                {unreadReviewCount > 0 && (
                  <span className="admin-notif-badge" title={`${unreadReviewCount} new customer review(s)`}>
                    🔔 {unreadReviewCount} New
                  </span>
                )}
              </button>
              <button type="button" className="admin-top-btn" onClick={triggerAddProduct}>➕ Add Product</button>
              <button type="button" className="admin-top-btn" onClick={() => setBrandingManagerOpen(true)}>🎨 Branding</button>
              <button type="button" className="admin-top-btn admin-top-logout" onClick={handleAdminLogout}>🔓 Logout</button>
            </div>
          </div>
        </div>
      )}

      {isAdminActive && adminNotificationToast && (
        <div className="admin-toast" role="alert">
          <div className="admin-toast-content">
            <div className="admin-toast-title">
              🔔 New Customer Review ({adminNotificationToast.count} unread)
            </div>
            <p className="admin-toast-desc">
              <strong>{adminNotificationToast.latestReviewer}</strong> rated{' '}
              <strong>{adminNotificationToast.latestRating}★</strong> on{' '}
              <em>{adminNotificationToast.productName}</em>
            </p>
          </div>
          <div className="admin-toast-actions">
            <button
              type="button"
              className="admin-toast-view-btn"
              onClick={() => {
                fetchAdminReviews(false);
                setAdminReviewFilter('unread');
                setAdminDashboardOpen(true);
                setAdminNotificationToast(null);
              }}
            >
              View in Dashboard
            </button>
            <button
              type="button"
              className="admin-toast-close"
              onClick={() => setAdminNotificationToast(null)}
              aria-label="Dismiss notification"
            >
              &times;
            </button>
          </div>
        </div>
      )}

      {/* --- HERO SECTION --- */}
      <section className="hero-wrapper" id="home">
        <div className="hero-accent-shape"></div>
        <div className="hero-grid">
          <div className="hero-content">
            <div className="hero-tag">Curves Deserve Comfort</div>
            <h1 className="hero-title">Confidence Looks Beautiful on Every Curve</h1>
            <p className="hero-subtitle">Premium plus-size fashion designed for comfort, elegance, and confidence. Embrace your beauty with our luxury fabrics and tailored flattering fits.</p>
            <div className="hero-actions">
              <a href="#shop" className="btn btn-primary">Shop Collection</a>
              <a href="#new-arrivals" className="btn btn-secondary">Explore New Arrivals</a>
            </div>
          </div>
          <div className="hero-image-area">
            <div className="hero-image-frame">
              <div className="hero-deco-1"></div>
              <div className="hero-deco-2"></div>
              <img src={brandHero} alt="Confident Plus-Size Models in Curvy Comfort Luxury Maroon and Beige Clothing" id="brand-hero-element" />
            </div>
          </div>
        </div>
      </section>

      {/* --- TRUST BADGES SECTION --- */}
      <section className="trust-section">
        <div className="trust-grid">
          <div className="trust-card">
            <div className="trust-icon">
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"></path></svg>
            </div>
            <h4>Premium Fabrics</h4>
            <p>Breathable, luxurious materials selected for longevity and high-comfort fit.</p>
          </div>
          <div className="trust-card">
            <div className="trust-icon">
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87m-4-12a4 4 0 0 1 0 7.75"></path></svg>
            </div>
            <h4>Inclusive Sizing</h4>
            <p>Thoughtfully tailored apparel designed to flatter and empower every body shape.</p>
          </div>
          <div className="trust-card">
            <div className="trust-icon">
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
            </div>
            <h4>Secure Payments</h4>
            <p>100% secure checkout gateway integrations for a smooth shopping experience.</p>
          </div>
          <div className="trust-card">
            <div className="trust-icon">
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg>
            </div>
            <h4>Fast Delivery</h4>
            <p>Quick shipping directly to your doorstep with tracking notifications.</p>
          </div>
        </div>
      </section>

      {/* --- FEATURED COLLECTIONS --- */}
      <section className="section" id="collections">
        <div className="section-title-wrapper">
          <h2>Featured Collections</h2>
          <p>Indulge in premium apparel crafted for comfort, style, and luxurious elegance.</p>
          <div className="section-divider"></div>
        </div>
        
        <div className="collections-grid">
          {/* Ethnic Wear */}
          <div className="collection-card" onClick={() => { setCurrentCategory('ethnic'); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }}>
            <img src="/ethnic_wear.png" alt="Premium Ethnic Wear Collection" className="collection-img" />
            <div className="collection-overlay">
              <h3 className="collection-title">Ethnic Wear</h3>
              <span className="collection-link">Explore Collection <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg></span>
            </div>
          </div>
          
          {/* Casual Wear */}
          <div className="collection-card" onClick={() => { setCurrentCategory('casual'); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }}>
            <img src="/casual_wear.png" alt="Comfortable Casual Wear Collection" className="collection-img" />
            <div className="collection-overlay">
              <h3 className="collection-title">Casual Wear</h3>
              <span className="collection-link">Explore Collection <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg></span>
            </div>
          </div>
          
          {/* Party Wear */}
          <div className="collection-card" onClick={() => { setCurrentCategory('party'); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }}>
            <img src="/party_wear.png" alt="Stunning Party Wear Collection" className="collection-img" />
            <div className="collection-overlay">
              <h3 className="collection-title">Party Wear</h3>
              <span className="collection-link">Explore Collection <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg></span>
            </div>
          </div>

          {/* Ready-Made Blouse */}
          <div className="collection-card" onClick={() => { setCurrentCategory('blouse'); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }}>
            <img src="/readymade_blouse.png" alt="Ready-Made Blouse Collection" className="collection-img" />
            <div className="collection-overlay">
              <h3 className="collection-title">Ready-Made Blouse</h3>
              <span className="collection-link">Explore Collection <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg></span>
            </div>
          </div>

          {/* Loungewear */}
          <div className="collection-card" onClick={() => { setCurrentCategory('loungewear'); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }}>
            <img src="/loungewear.png" alt="Cozy Loungewear Collection" className="collection-img" />
            <div className="collection-overlay">
              <h3 className="collection-title">Loungewear</h3>
              <span className="collection-link">Explore Collection <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg></span>
            </div>
          </div>
        </div>
      </section>

      {/* --- BEST SELLERS & SHOP SECTION --- */}
      <section className="section" id="shop">
        <div className="section-title-wrapper" id="best-sellers">
          <h2>Boutique Catalog</h2>
          <p>Explore our highly-rated customer favorites, styled for beauty and engineered for comfort.</p>
          <div className="section-divider"></div>
          
          {/* Admin Action Bar */}
          {isAdminActive && (
            <div id="admin-action-bar" style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '20px' }}>
              <button className="btn btn-primary" onClick={() => { fetchAdminReviews(false); setAdminDashboardOpen(true); }}>
                📊 Admin Dashboard {unreadReviewCount > 0 ? `(${unreadReviewCount} New)` : ''}
              </button>
              <button className="btn btn-primary" onClick={triggerAddProduct}>➕ Add New Product</button>
              <button className="btn btn-secondary" onClick={() => { setBrandingManagerOpen(true); }}>🎨 Edit Branding Images</button>
            </div>
          )}
        </div>

        {/* Category Filter Controls */}
        <div className="best-sellers-filter">
          {['all', 'ethnic', 'casual', 'party', 'blouse', 'loungewear'].map(cat => (
            <button
              key={cat}
              className={`filter-btn ${currentCategory === cat ? 'active' : ''}`}
              onClick={() => setCurrentCategory(cat)}
            >
              {cat === 'all' ? 'All Styles' : cat === 'blouse' ? 'Ready-Made Blouse' : cat.charAt(0).toUpperCase() + cat.slice(1) + (cat === 'casual' || cat === 'ethnic' || cat === 'party' ? ' Wear' : '')}
            </button>
          ))}
        </div>

        {/* Dynamic Product Grid */}
        <div className="products-grid" id="product-grid">
          {filteredProducts.length === 0 ? (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3.5rem 1.5rem', background: '#ffffff', borderRadius: '20px', border: '2px dashed var(--color-gold)', margin: '1rem 0' }}>
              <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>🛍️</div>
              <h3 style={{ fontSize: '1.4rem', color: 'var(--color-maroon)', fontFamily: 'Playfair Display, serif', fontWeight: 700, marginBottom: '0.5rem' }}>
                {isAdminActive ? 'No Products in Store Catalog' : 'Catalog Coming Soon'}
              </h3>
              <p style={{ color: '#666', maxWidth: '480px', margin: '0 auto 1.5rem', fontSize: '0.95rem' }}>
                {isAdminActive
                  ? 'Click "➕ Add New Product" below to upload your images and list products in your boutique catalog.'
                  : 'New boutique collections are being added. Please check back shortly or contact us via WhatsApp.'}
              </p>
              {isAdminActive && (
                <button className="btn btn-primary" onClick={triggerAddProduct}>
                  ➕ Add New Product Now
                </button>
              )}
            </div>
          ) : (
            filteredProducts.map(p => {
              const isWishlisted = wishlist.some(w => w.id === p.id);
              const inStock = isProductInStock(p);
              const sizesList = getProductSizes(p);
              return (
                <div className={`product-card ${!inStock ? 'product-out-of-stock' : ''}`} key={p.id}>
                  {!inStock ? (
                    <span className="product-badge sale">Out of Stock</span>
                  ) : p.badge ? (
                    <span className={`product-badge ${p.badge.toLowerCase() === 'sale' ? 'sale' : ''}`}>{p.badge}</span>
                  ) : null}
                  
                  {/* Admin overlay controls */}
                  {isAdminActive && (
                    <div className="admin-card-controls">
                      <button
                        className="admin-card-btn"
                        style={{ backgroundColor: inStock ? '#10b981' : '#ef4444', color: '#fff' }}
                        onClick={() => handleToggleAvailabilityLive(p)}
                        title={inStock ? 'Live: Available (Click to mark Unavailable)' : 'Live: Unavailable (Click to mark Available)'}
                      >
                        {inStock ? '✔' : '✕'}
                      </button>
                      <button className="admin-card-btn admin-btn-edit" onClick={() => triggerEditProduct(p)} title="Edit Catalog Details">✏️</button>
                      <button className="admin-card-btn admin-btn-delete" onClick={() => handleDeleteProduct(p.id, p.name)} title="Delete Product Item">🗑️</button>
                    </div>
                  )}

                  <button className={`product-wishlist-btn ${isWishlisted ? 'active' : ''}`} onClick={() => toggleWishlist(p.id)} aria-label="Add to Wishlist">
                    <svg width="18" height="18" fill={isWishlisted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                  </button>
                  
                  <div className="product-img-wrapper" onClick={() => viewProductDetails(p.id)}>
                    <img src={p.image} alt={p.name} className="product-img" loading="lazy" />
                  </div>
                  
                  <div className="product-info">
                    <span className="product-cat">{p.category}</span>
                    <h4 className="product-title" onClick={() => viewProductDetails(p.id)}>{p.name}</h4>
                    <div className="product-rating">
                      {renderStars(p.rating)} <span>({p.reviewsCount})</span>
                    </div>
                    <div className="product-meta-row">
                      <span className="product-sizes-text">Sizes: {sizesList.join(', ')}</span>
                      <span className={`product-stock-pill ${inStock ? 'in-stock' : 'out-stock'}`}>
                        {inStock
                          ? (p.stockQuantity <= 5 ? `Only ${p.stockQuantity} left` : `In Stock (${p.stockQuantity})`)
                          : 'Unavailable'}
                      </span>
                    </div>
                    <div className="product-footer">
                      <div className="product-price">
                        ₹{p.price.toLocaleString('en-IN')}
                        {p.originalPrice ? <del style={{ marginLeft: '6px' }}>₹{p.originalPrice.toLocaleString('en-IN')}</del> : ''}
                      </div>
                      <button
                        className="product-add-cart-btn"
                        onClick={() => addToCart(p.id)}
                        disabled={!inStock}
                        title={inStock ? 'Add to Cart' : 'Currently Out of Stock'}
                        aria-label="Add to Cart"
                      >
                        <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"></path></svg>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* --- NEW ARRIVALS CAMPAIGN SECTION --- */}
      <section className="section-full bg-beige" id="new-arrivals">
        <div className="section" style={{ padding: '0 1.5rem' }}>
          <div className="section-title-wrapper" style={{ marginBottom: '3.5rem' }}>
            <h2>The New Elegance Arrivals</h2>
            <p>A hand-curated lookbook showcasing soft hues, breathable textures, and comfortable shapes.</p>
            <div className="section-divider"></div>
          </div>
          
          <div className="products-grid" id="new-arrivals-grid">
            {newArrivals.length === 0 ? (
              <p className="cart-empty-message" style={{ gridColumn: '1/-1' }}>Check back soon for new arrivals!</p>
            ) : (
              newArrivals.map(p => {
                const isWishlisted = wishlist.some(w => w.id === p.id);
                const inStock = isProductInStock(p);
                return (
                  <div className={`product-card ${!inStock ? 'product-out-of-stock' : ''}`} key={p.id}>
                    <span className={`product-badge ${!inStock ? 'sale' : ''}`}>{!inStock ? 'Out of Stock' : 'New'}</span>
                    
                    {/* Admin overlay controls */}
                    {isAdminActive && (
                      <div className="admin-card-controls">
                        <button
                          className="admin-card-btn"
                          style={{ backgroundColor: inStock ? '#10b981' : '#ef4444', color: '#fff' }}
                          onClick={() => handleToggleAvailabilityLive(p)}
                          title={inStock ? 'Live: Available (Click to mark Unavailable)' : 'Live: Unavailable (Click to mark Available)'}
                        >
                          {inStock ? '✔' : '✕'}
                        </button>
                        <button className="admin-card-btn admin-btn-edit" onClick={() => triggerEditProduct(p)}>✏️</button>
                        <button className="admin-card-btn admin-btn-delete" onClick={() => handleDeleteProduct(p.id, p.name)}>🗑️</button>
                      </div>
                    )}

                    <button className={`product-wishlist-btn ${isWishlisted ? 'active' : ''}`} onClick={() => toggleWishlist(p.id)}>
                      <svg width="18" height="18" fill={isWishlisted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                    </button>
                    
                    <div className="product-img-wrapper" onClick={() => viewProductDetails(p.id)}>
                      <img src={p.image} alt={p.name} className="product-img" loading="lazy" />
                    </div>
                    
                    <div className="product-info">
                      <span className="product-cat">{p.category}</span>
                      <h4 className="product-title" onClick={() => viewProductDetails(p.id)}>{p.name}</h4>
                      <div className="product-rating">
                        {renderStars(p.rating)} <span>({p.reviewsCount})</span>
                      </div>
                      <div className="product-meta-row">
                        <span className="product-sizes-text">Sizes: {getProductSizes(p).join(', ')}</span>
                        <span className={`product-stock-pill ${inStock ? 'in-stock' : 'out-stock'}`}>
                          {inStock ? `Qty: ${p.stockQuantity ?? 10}` : 'Unavailable'}
                        </span>
                      </div>
                      <div className="product-footer">
                        <div className="product-price">
                          ₹{p.price.toLocaleString('en-IN')}
                        </div>
                        <button className="product-add-cart-btn" onClick={() => addToCart(p.id)} disabled={!inStock}>
                          <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"></path></svg>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* --- WHY CHOOSE CURVY COMFORT --- */}
      <section className="section why-section">
        <div className="why-grid">
          <div className="why-image-wrapper">
            <div className="why-image-frame">
              <img src="/ethnic_wear.png" alt="Curvy Comfort Brand Positivity Story" />
            </div>
          </div>
          <div className="why-content">
            <div className="hero-tag" style={{ marginBottom: '0.5rem' }}>Why Choose Us</div>
            <h2 style={{ textAlign: 'left', marginBottom: '2rem' }}>Crafted For Comfort, Styled For Confidence</h2>
            
            <div className="why-content-grid">
              <div className="why-item">
                <div className="why-item-icon">✨</div>
                <h3>Designed For Curves</h3>
                <p>Apparel that celebrates and flatters every shape, offering premium boutique styling without compromise.</p>
              </div>
              
              <div className="why-item">
                <div className="why-item-icon">☁️</div>
                <h3>Comfort First</h3>
                <p>Breathable, stretchable, and premium quality fabrics that feel wonderful on your skin all day long.</p>
              </div>
              
              <div className="why-item">
                <div className="why-item-icon">👑</div>
                <h3>Elegant Styling</h3>
                <p>Luxury looks engineered with careful seam lines, beautiful prints, and elegant maroon-gold trims.</p>
              </div>
              
              <div className="why-item">
                <div className="why-item-icon">💖</div>
                <h3>Confidence Boosting</h3>
                <p>Empowering designs that encourage self-love, helping you feel radiant and comfortable every single day.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- PROMOTIONAL BANNER --- */}
      <section className="section-full promo-banner">
        <div className="promo-content">
          <span className="promo-tag">Curvy Comfort Boutique</span>
          <h3 className="promo-title">Luxury Fashion Without Compromise</h3>
          <p className="promo-subtitle">Every collection is designed with real women in mind, offering premium quality and flattering fits.</p>
          <a href="#shop" className="btn btn-white">Browse Collections</a>
        </div>
      </section>

      {/* --- ABOUT BRAND STORY --- */}
      <section className="section about-brand-section" id="about-brand">
        <div className="about-brand-grid">
          <div className="about-brand-content">
            <span className="hero-tag">Our Philosophy</span>
            <h2>About Curvy Comfort</h2>
            <p className="about-brand-text">
              Curvy Comfort was created to empower women through fashion that beautifully combines elegance, comfort, and body positivity. Every piece in our collection is designed with real women in mind, ensuring premium quality materials and flattering fits. We believe that fashion should elevate you, not restrict you. Let your outfit be as bold, elegant, and confident as you are.
            </p>
            <div className="about-brand-stats">
              <div className="stat-item">
                <h3>10k+</h3>
                <p>Happy Customers</p>
              </div>
              <div className="stat-item">
                <h3>100%</h3>
                <p>Inclusive Sizes</p>
              </div>
              <div className="stat-item">
                <h3>24/7</h3>
                <p>WhatsApp Chat Order</p>
              </div>
            </div>
          </div>
          <div className="about-brand-visual">
            <div className="about-brand-card">
              <p className="about-brand-quote">"Fashion is not about fitting into what is trendy. It's about outfits that fit your personality, your shape, and make you feel unstoppable."</p>
              <span className="about-brand-signature">— The Curvy Comfort Team</span>
            </div>
          </div>
        </div>
      </section>

      {/* --- HOMEPAGE CUSTOMER REVIEWS & RATINGS SECTION --- */}
      <section className="section reviews-showcase-section" id="reviews">
        <div className="section-title-wrapper" style={{ marginBottom: '2.2rem' }}>
          <span className="reviews-eyebrow">⭐ Verified Customer Feedback</span>
          <h2 style={{ fontSize: '2.2rem', marginTop: '0.3rem' }}>Customer Reviews & Ratings</h2>
          <p style={{ color: 'var(--color-charcoal-light)', maxWidth: '620px', margin: '0.5rem auto' }}>
            Real reviews and star ratings from women who love Curvy Comfort boutique fashion. Share your experience with our community!
          </p>
          <div className="section-divider"></div>
        </div>

        {/* Dynamic Overall Store Rating Banner */}
        {(() => {
          const totalCount = allReviewsList.length;
          const avgScore = totalCount > 0
            ? (allReviewsList.reduce((acc, r) => acc + (Number(r.rating) || 5), 0) / totalCount).toFixed(1)
            : '5.0';
          return (
            <div className="reviews-summary-banner">
              <div style={{ textAlign: 'center' }}>
                <div className="reviews-summary-score">{avgScore}</div>
                <div style={{ color: '#f59e0b', fontSize: '1.2rem', marginTop: '4px' }}>{renderStars(Math.round(Number(avgScore)))}</div>
                <div style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 600 }}>
                  Based on {totalCount} {totalCount === 1 ? 'review' : 'reviews'}
                </div>
              </div>
              <div className="reviews-summary-divider"></div>
              <div style={{ flex: 1, minWidth: '200px' }}>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-maroon)', marginBottom: '4px' }}>Loved by Curvy Queens Across India</div>
                <p style={{ fontSize: '0.88rem', color: '#4b5563', margin: 0 }}>Every piece is crafted with breathable fabrics and tailored for confidence. Post your review below!</p>
              </div>
              {isAdminActive && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => { fetchAdminReviews(false); setAdminDashboardOpen(true); }}
                  style={{ borderRadius: '30px', padding: '0.65rem 1.25rem', fontSize: '0.8rem' }}
                >
                  📊 Manage in Dashboard {unreadReviewCount > 0 ? `(${unreadReviewCount} New)` : ''}
                </button>
              )}
            </div>
          );
        })()}

        {/* Two-Column Layout: Inline Review Form + Reviews Feed */}
        <div className="reviews-section-layout">
          {/* Left: Inline Customer Review Submission Form */}
          <div className="review-form-card">
            <span className="modal-tag" style={{ marginBottom: '0.25rem' }}>Share Your Experience</span>
            <h3 style={{ fontSize: '1.45rem', color: 'var(--color-maroon)', marginBottom: '0.4rem' }}>Post a Customer Review</h3>
            <p style={{ fontSize: '0.85rem', color: '#6b7280', marginBottom: '1.1rem' }}>
              Tell us about the fit, fabric comfort, or your boutique experience.
            </p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const ok = await submitReviewRequest({
                  productId: selectedReviewProductId || null,
                  customerName: reviewName,
                  rating: reviewRating,
                  comment: reviewComment
                });
                if (ok) setSelectedReviewProductId('');
              }}
            >
              <label className="review-field-label">Product / Experience</label>
              <select
                className="modal-input review-input-left"
                value={selectedReviewProductId}
                onChange={e => setSelectedReviewProductId(e.target.value)}
              >
                <option value="">General Boutique Experience</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>{p.name} (₹{p.price.toLocaleString('en-IN')})</option>
                ))}
              </select>

              <label className="review-field-label">Your Name *</label>
              <input
                type="text"
                className="modal-input review-input-left"
                placeholder="e.g. Priya Sharma"
                value={reviewName}
                onChange={e => setReviewName(e.target.value)}
                required
              />

              <label className="review-field-label">Your Rating *</label>
              <div className="review-star-picker">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className={`review-star-btn ${star <= reviewRating ? 'active' : ''}`}
                    aria-label={`Rate ${star} stars`}
                  >
                    ★
                  </button>
                ))}
                <span className="review-star-label">{reviewRating} / 5 Stars</span>
              </div>

              <label className="review-field-label">Your Review *</label>
              <textarea
                className="modal-input review-input-left"
                rows="4"
                style={{ borderRadius: '14px', resize: 'vertical' }}
                placeholder="Describe fabric quality, fit, comfort, or delivery experience..."
                value={reviewComment}
                onChange={e => setReviewComment(e.target.value)}
                required
              ></textarea>

              {reviewSubmitFeedback && (
                <div className={`review-feedback-banner ${reviewSubmitFeedback.type}`}>
                  {reviewSubmitFeedback.text}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submittingReview}
                style={{ width: '100%', borderRadius: '30px', padding: '0.85rem 1.2rem', marginTop: '0.5rem' }}
              >
                {submittingReview ? 'Publishing Review...' : '⭐ Publish Review'}
              </button>
            </form>
          </div>

          {/* Right: Customer Reviews Grid */}
          <div className="reviews-cards-grid">
            {allReviewsList.slice(0, 6).map((rev) => {
              const displayDate = rev.createdAt || rev.created_at;
              return (
                <div key={rev.id} className="review-display-card">
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                      <div style={{ color: '#f59e0b', fontSize: '1rem', fontWeight: 700 }}>{renderStars(rev.rating)}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {isAdminActive && rev.isReadByAdmin === false && (
                          <span className="review-new-pill">NEW</span>
                        )}
                        <span className="review-verified-pill">✔ Verified</span>
                        {isAdminActive && typeof rev.id === 'number' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev.id)}
                            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.85rem' }}
                            title="Delete review (Admin)"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="review-product-tag">
                      {rev.productName || 'General Boutique Experience'}
                    </div>
                    <p style={{ fontSize: '0.92rem', color: '#374151', fontStyle: 'italic', margin: '8px 0 12px', lineHeight: 1.5 }}>
                      "{rev.comment}"
                    </p>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px dashed #f3f4f6', paddingTop: '10px', marginTop: '10px' }}>
                    <span style={{ fontWeight: 700, color: 'var(--color-maroon)', fontSize: '0.88rem' }}>{rev.customerName}</span>
                    <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                      {displayDate ? new Date(displayDate).toLocaleDateString('en-IN') : 'Recently'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* --- INSTAGRAM GALLERY --- */}
      <section className="section" id="contact">
        <div className="section-title-wrapper">
          <h2>Curvy Comfort Community</h2>
          <p>Follow us on Instagram <a href="https://www.instagram.com/curvy_comfort2026" target="_blank" rel="noopener noreferrer" className="text-gold" style={{ fontWeight: 700 }}>@curvy_comfort2026</a> and share your style using #CurvesDeserveComfort</p>
          <div className="section-divider"></div>
        </div>

        <div className="insta-grid">
          {['/ethnic_wear.png', '/casual_wear.png', '/party_wear.png', '/readymade_blouse.png', '/loungewear.png'].map((img, i) => (
            <div className="insta-item" key={i}>
              <img src={img} alt={`Instagram Post ${i}`} />
              <div className="insta-overlay"><span>♥ View Post</span></div>
            </div>
          ))}
        </div>
      </section>

      {/* --- RECENTLY VIEWED PRODUCTS --- */}
      {recentlyViewed.length > 0 && (
        <section className="section recently-viewed-section" id="recently-viewed-panel">
          <div className="section-title-wrapper" style={{ marginBottom: '2.5rem' }}>
            <h2>Recently Viewed Products</h2>
            <div className="section-divider"></div>
          </div>
          <div className="products-grid" id="recently-viewed-grid">
            {recentlyViewed.map(p => (
              <div className="product-card" key={p.id}>
                <div className="product-img-wrapper" onClick={() => viewProductDetails(p.id)}>
                  <img src={p.image} alt={p.name} className="product-img" />
                </div>
                <div className="product-info">
                  <span className="product-cat">{p.category}</span>
                  <h4 className="product-title" onClick={() => viewProductDetails(p.id)}>{p.name}</h4>
                  <div className="product-footer">
                    <div className="product-price">₹{p.price.toLocaleString('en-IN')}</div>
                    <button className="product-add-cart-btn" onClick={() => addToCart(p.id)}>
                      <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"></path></svg>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* --- FOOTER --- */}
      <footer>
        <div className="footer-grid">
          <div className="footer-brand">
            <a href="#home" className="logo-wrapper">
              <img src={brandLogo} alt="Curvy Comfort logo in footer" className="logo-img brand-logo-element" />
              <div className="logo-text">Curvy<span>Comfort</span></div>
            </a>
            <p className="footer-desc">Curvy Comfort is India's premium luxury brand dedicated solely to plus-size women's fashion, putting style and custom comfort hand in hand.</p>
            <div className="footer-socials">
              <a href="https://www.instagram.com/curvy_comfort2026" className="footer-social-btn" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
              </a>
              <a href={`https://wa.me/${WHATSAPP_NUMBER}`} className="footer-social-btn" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp Business">
                <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.717-1.458L0 24zm6.59-4.846c1.6.95 3.16 1.449 4.828 1.451 5.429 0 9.85-4.42 9.853-9.852.002-2.63-1.023-5.101-2.885-6.965C16.572 1.93 14.1 1.928 12.008 1.928c-5.43 0-9.852 4.42-9.855 9.853-.001 1.773.465 3.503 1.353 5.03l-.995 3.634 3.729-.977zm12.31-7.23c-.1-.15-.25-.23-.5-.35-.25-.12-1.47-.72-1.69-.8-.22-.08-.37-.12-.52.12-.15.25-.6 1-.72 1.15-.12.15-.25.17-.5.05-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.15-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.17-.25.25-.43.08-.18.04-.34-.02-.47-.06-.12-.52-1.27-.72-1.75-.19-.48-.39-.41-.52-.42-.13-.01-.28-.01-.43-.01-.15 0-.39.06-.6.27-.21.22-.8.78-.8 1.9s.82 2.2 1.93 2.35c.12.02 2.19 3.35 5.3 4.69.74.32 1.31.5 1.76.64.75.24 1.43.2 1.96.12.6-.09 1.69-.69 1.93-1.35.24-.67.24-1.24.17-1.35z"/></svg>
              </a>
              <a href="https://chat.whatsapp.com/KIzgCae5jP07ljrVUdpPnb" className="footer-social-btn" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp Community">
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87m-4-12a4 4 0 0 1 0 7.75"></path></svg>
              </a>
            </div>
          </div>

          <div className="footer-links-col">
            <h4 className="footer-title">Shop Collections</h4>
            <ul className="footer-links">
              <li><a href="#shop" onClick={() => setCurrentCategory('ethnic')}>Ethnic Wear</a></li>
              <li><a href="#shop" onClick={() => setCurrentCategory('casual')}>Casual Wear</a></li>
              <li><a href="#shop" onClick={() => setCurrentCategory('party')}>Party Wear</a></li>
              <li><a href="#shop" onClick={() => setCurrentCategory('blouse')}>Ready-Made Blouse</a></li>
              <li><a href="#shop" onClick={() => setCurrentCategory('loungewear')}>Loungewear</a></li>
            </ul>
          </div>

          <div className="footer-links-col">
            <h4 className="footer-title">Customer Support</h4>
            <ul className="footer-links">
              <li><a href="#about-brand">About Our Boutique</a></li>
              <li><a href="#reviews">Customer Reviews</a></li>
              <li><a href={`https://wa.me/${WHATSAPP_NUMBER}?text=Hello%20Curvy%20Comfort%2C%20I%20would%20like%20to%20know%20about%20shipping%20rates.`} target="_blank" rel="noopener noreferrer">Shipping Policy</a></li>
              <li><a href={`https://wa.me/${WHATSAPP_NUMBER}?text=Hello%20Curvy%20Comfort%2C%20I%20would%20like%20to%20know%20about%20returns.`} target="_blank" rel="noopener noreferrer">Returns & Exchanges</a></li>
              <li><a href="https://chat.whatsapp.com/KIzgCae5jP07ljrVUdpPnb" target="_blank" rel="noopener noreferrer">WhatsApp Community</a></li>
              {isAdminActive && (
                <li>
                  <button
                    onClick={() => { fetchAdminReviews(false); setAdminDashboardOpen(true); }}
                    className="footer-links-btn"
                    style={{ color: 'var(--color-gold)', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    📊 Admin Dashboard {unreadReviewCount > 0 ? `(${unreadReviewCount} New)` : ''}
                  </button>
                </li>
              )}
              <li>
                {isAdminActive ? (
                  <button onClick={handleAdminLogout} className="footer-links-btn" style={{ color: 'var(--color-gold)', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                    🔓 Log Out Admin
                  </button>
                ) : (
                  <button onClick={() => { setAdminLoginOpen(true); setAdminLoginError(''); }} className="footer-links-btn" style={{ color: 'var(--color-gold)', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                    🔐 Admin Access
                  </button>
                )}
              </li>
            </ul>
          </div>

          <div className="footer-links-col">
            <h4 className="footer-title">Contact & Ordering</h4>
            <div className="footer-contact-item">
              <div className="footer-contact-icon">📱</div>
              <div>
                <strong>WhatsApp Business</strong><br />
                <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer">+{WHATSAPP_NUMBER}</a>
              </div>
            </div>
            <div className="footer-contact-item">
              <div className="footer-contact-icon">📸</div>
              <div>
                <strong>Instagram</strong><br />
                <a href="https://www.instagram.com/curvy_comfort2026" target="_blank" rel="noopener noreferrer">@curvy_comfort2026</a>
              </div>
            </div>
            <div className="footer-contact-item">
              <div className="footer-contact-icon">💬</div>
              <div>
                <strong>WhatsApp Community</strong><br />
                <a href="https://chat.whatsapp.com/KIzgCae5jP07ljrVUdpPnb" target="_blank" rel="noopener noreferrer">Join Our Group Chat</a>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-copy">
            &copy; 2026 Curvy Comfort. All rights reserved. Designed with love for every curve.
          </div>
          <div className="footer-gateways" title="Secure Payment Gateways Accepted">
            💳 🔒 🛡️
          </div>
        </div>
      </footer>

      {/* --- CART DRAWER --- */}
      <div className={`drawer-backdrop ${cartOpen ? 'open' : ''}`} onClick={() => setCartOpen(false)}>
        <div className={`drawer ${cartOpen ? 'open' : ''}`} onClick={e => e.stopPropagation()}>
          <div className="drawer-header">
            <h3 className="drawer-title">👜 Shopping Bag</h3>
            <button className="drawer-close-btn" onClick={() => setCartOpen(false)}>&times;</button>
          </div>
          <div className="drawer-body">
            {cart.length === 0 ? (
              <div className="cart-empty-message">
                <div className="cart-empty-icon">👜</div>
                <p>Your cart is empty.</p>
                <button className="btn btn-secondary" onClick={() => setCartOpen(false)} style={{ marginTop: '1.5rem', padding: '0.6rem 1.5rem', fontSize: '0.8rem' }}>Start Shopping</button>
              </div>
            ) : (
              cart.map(p => (
                <div className="cart-item" key={`${p.id}_${p.selectedSize || 'default'}`}>
                  <img src={p.image} alt={p.name} className="cart-item-img" />
                  <div className="cart-item-details">
                    <h4 className="cart-item-title">{p.name}</h4>
                    {p.selectedSize && (
                      <span style={{ display: 'block', fontSize: '0.78rem', color: '#6b7280', fontWeight: 600 }}>Size: {p.selectedSize}</span>
                    )}
                    <span className="cart-item-price">₹{p.price.toLocaleString('en-IN')} x {p.quantity}</span>
                    <div className="cart-item-qty">
                      <button className="qty-btn" onClick={() => changeQty(p.id, -1, p.selectedSize || '')}>-</button>
                      <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{p.quantity}</span>
                      <button className="qty-btn" onClick={() => changeQty(p.id, 1, p.selectedSize || '')}>+</button>
                    </div>
                  </div>
                  <button className="cart-item-remove" onClick={() => removeFromCart(p.id, p.selectedSize || '')}>&times;</button>
                </div>
              ))
            )}
          </div>
          {cart.length > 0 && (
            <div className="drawer-footer">
              <div className="cart-total-row">
                <span>Subtotal:</span>
                <span>₹{cart.reduce((tot, item) => tot + (item.price * item.quantity), 0).toLocaleString('en-IN')}.00</span>
              </div>
              <a
                href={getWhatsAppCheckoutUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                onClick={handleCheckout}
                style={{ width: '100%', borderRadius: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', textDecoration: 'none', color: '#fff', fontWeight: 700 }}
              >
                Place Order via WhatsApp
              </a>
            </div>
          )}
        </div>
      </div>

      {/* --- WISHLIST DRAWER --- */}
      <div className={`drawer-backdrop ${wishlistOpen ? 'open' : ''}`} onClick={() => setWishlistOpen(false)}>
        <div className={`drawer ${wishlistOpen ? 'open' : ''}`} onClick={e => e.stopPropagation()}>
          <div className="drawer-header">
            <h3 className="drawer-title">💖 My Wishlist</h3>
            <button className="drawer-close-btn" onClick={() => setWishlistOpen(false)}>&times;</button>
          </div>
          <div className="drawer-body">
            {wishlist.length === 0 ? (
              <div className="cart-empty-message">
                <div className="cart-empty-icon">💖</div>
                <p>Your wishlist is empty.</p>
                <p style={{ fontSize: '0.85rem', marginTop: '5px' }}>Save items you love here!</p>
              </div>
            ) : (
              wishlist.map(p => (
                <div className="cart-item" key={p.id}>
                  <img src={p.image} alt={p.name} className="cart-item-img" />
                  <div className="cart-item-details">
                    <h4 className="cart-item-title">{p.name}</h4>
                    <span className="cart-item-price">₹{p.price.toLocaleString('en-IN')}</span>
                  </div>
                  <button className="product-add-cart-btn" onClick={() => { addToCart(p.id); toggleWishlist(p.id); }} style={{ width: '32px', height: '32px', fontSize: '0.8rem', backgroundColor: 'var(--color-maroon)' }} title="Add to Bag">
                    👜
                  </button>
                  <button className="cart-item-remove" onClick={() => toggleWishlist(p.id)} title="Remove">&times;</button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* --- SEARCH DRAWER --- */}
      <div className={`drawer-backdrop ${searchOpen ? 'open' : ''}`} onClick={() => setSearchOpen(false)}>
        <div className={`drawer ${searchOpen ? 'open' : ''}`} onClick={e => e.stopPropagation()}>
          <div className="drawer-header">
            <h3 className="drawer-title">🔍 Search Catalog</h3>
            <button className="drawer-close-btn" onClick={() => setSearchOpen(false)}>&times;</button>
          </div>
          <div className="drawer-body">
            <form className="search-form" onSubmit={e => e.preventDefault()}>
              <input
                type="text"
                placeholder="Search kurtas, blouses, lehengas..."
                className="search-input"
                value={searchTerm}
                onChange={e => { setSearchTerm(e.target.value); trackAnalyticsEvent('search', { search_term: e.target.value }); }}
                ref={searchInputRef}
              />
            </form>
            <div className="search-results-title">
              {searchTerm.trim() === '' ? 'Popular Searches' : `Search Results (${products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.category.toLowerCase().includes(searchTerm.toLowerCase())).length})`}
            </div>
            
            <div id="search-results-body">
              {searchTerm.trim() === '' ? (
                <ul className="footer-links" style={{ paddingLeft: '10px' }}>
                  <li style={{ marginBottom: '12px' }}>
                    <a href="#shop" onClick={() => { setSearchOpen(false); setCurrentCategory('ethnic'); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }} style={{ color: 'var(--color-maroon)', fontWeight: 600 }}>
                      ✨ Ethnic Wear Collection
                    </a>
                  </li>
                  <li style={{ marginBottom: '12px' }}>
                    <a href="#shop" onClick={() => { setSearchOpen(false); setCurrentCategory('casual'); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }} style={{ color: 'var(--color-maroon)', fontWeight: 600 }}>
                      ☁️ Premium Casual Wear
                    </a>
                  </li>
                  <li style={{ marginBottom: '12px' }}>
                    <a href="#shop" onClick={() => { setSearchOpen(false); setCurrentCategory('party'); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }} style={{ color: 'var(--color-maroon)', fontWeight: 600 }}>
                      👑 Glamorous Party Dresses
                    </a>
                  </li>
                  <li style={{ marginBottom: '12px' }}>
                    <a href="#shop" onClick={() => { setSearchOpen(false); setCurrentCategory('blouse'); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }} style={{ color: 'var(--color-maroon)', fontWeight: 600 }}>
                      👚 Ready-Made Blouse Collection
                    </a>
                  </li>
                </ul>
              ) : (
                products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.category.toLowerCase().includes(searchTerm.toLowerCase())).map(p => (
                  <div className="cart-item" key={p.id} style={{ cursor: 'pointer' }} onClick={() => { setSearchOpen(false); viewProductDetails(p.id); }}>
                    <img src={p.image} alt={p.name} className="cart-item-img" style={{ width: '50px', height: '60px' }} />
                    <div className="cart-item-details">
                      <h4 className="cart-item-title" style={{ fontSize: '0.9rem' }}>{p.name}</h4>
                      <span className="cart-item-price" style={{ fontSize: '0.85rem' }}>₹{p.price.toLocaleString('en-IN')}</span>
                    </div>
                    <button className="product-add-cart-btn" onClick={(e) => { e.stopPropagation(); addToCart(p.id); setSearchOpen(false); }} style={{ width: '28px', height: '28px', fontSize: '0.75rem', backgroundColor: 'var(--color-gold)' }}>
                      +
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* --- STICKY CART BAR --- */}
      {stickyBarProduct && (
        <div className={`sticky-bar ${stickyBarActive ? 'active' : ''}`} id="sticky-cart-bar">
          <div className="sticky-bar-content">
            <div className="sticky-bar-product">
              <img src={stickyBarProduct.image} alt="Sticky product thumbnail" className="sticky-bar-img" />
              <div>
                <div className="sticky-bar-title">{stickyBarProduct.name}</div>
                <div className="sticky-bar-price">₹{stickyBarProduct.price.toLocaleString('en-IN')}.00</div>
              </div>
            </div>
            <div className="sticky-bar-actions">
              <a
                href={getProductWhatsAppUrl(stickyBarProduct)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                onClick={() => triggerDirectWhatsAppOrder(stickyBarProduct)}
                style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '20px', whiteSpace: 'nowrap' }}
              >
                Instant Buy
              </a>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: ADMIN LOGIN --- */}
      {adminLoginOpen && (
        <div className="modal-backdrop open" id="admin-login-modal-backdrop" onClick={() => setAdminLoginOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setAdminLoginOpen(false)}>&times;</button>
            <div className="modal-body">
              <span className="modal-tag">Store Administration</span>
              <h3 className="modal-title">Admin Portal Login</h3>
              <p className="modal-text">Enter your credentials below to access product management tools.</p>
              <form className="modal-form" onSubmit={handleAdminLogin}>
                <input
                  type="text"
                  placeholder="Admin Email ID"
                  className="modal-input"
                  value={adminEmail}
                  onChange={e => setAdminEmail(e.target.value)}
                  required
                />
                <input
                  type="password"
                  placeholder="Password"
                  className="modal-input"
                  value={adminPassword}
                  onChange={e => setAdminPassword(e.target.value)}
                  required
                />
                <button type="submit" className="btn btn-primary modal-submit">Login</button>
              </form>
              {adminLoginError && (
                <div id="admin-login-error" style={{ color: 'var(--color-maroon)', fontWeight: 700, marginTop: '10px' }}>
                  {adminLoginError}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: ADMIN PRODUCT EDITOR --- */}
      {productEditorOpen && (
        <div className="modal-backdrop open" id="admin-product-modal-backdrop" onClick={() => setProductEditorOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '650px' }}>
            <button className="modal-close-btn" onClick={() => setProductEditorOpen(false)}>&times;</button>
            <div className="modal-body" style={{ padding: '2.2rem 1.8rem 1.5rem' }}>
              <span className="modal-tag">{editProductId ? 'Updating Catalog Item' : 'Product Catalog Creation'}</span>
              <h3 className="modal-title">{editProductId ? 'Edit Boutique Product' : 'Add New Product'}</h3>
              <form className="modal-form" onSubmit={handleProductSubmit} style={{ textAlign: 'left' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-maroon)', display: 'block', margin: '10px 0 5px' }}>Product Name *</label>
                <input
                  type="text"
                  className="modal-input"
                  style={{ textAlign: 'left' }}
                  placeholder="e.g. Elegant Maroon Kurta"
                  value={prodName}
                  onChange={e => setProdName(e.target.value)}
                  required
                />

                <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-maroon)', display: 'block', margin: '10px 0 5px' }}>Price (₹) *</label>
                <input
                  type="number"
                  className="modal-input"
                  style={{ textAlign: 'left' }}
                  placeholder="e.g. 2499"
                  value={prodPrice}
                  onChange={e => setProdPrice(e.target.value)}
                  required
                />

                <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-maroon)', display: 'block', margin: '10px 0 5px' }}>Category *</label>
                <select
                  value={prodCategory}
                  onChange={e => setProdCategory(e.target.value)}
                  className="modal-input"
                  style={{ textAlign: 'left', width: '100%', borderRadius: '30px', backgroundColor: 'var(--color-white)' }}
                  required
                >
                  <option value="ethnic">Ethnic Wear</option>
                  <option value="casual">Casual Wear</option>
                  <option value="party">Party Wear</option>
                  <option value="blouse">Ready-Made Blouse</option>
                  <option value="loungewear">Loungewear</option>
                </select>

                <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-maroon)', display: 'block', margin: '10px 0 5px' }}>Badge (Optional)</label>
                <input
                  type="text"
                  className="modal-input"
                  style={{ textAlign: 'left' }}
                  placeholder="e.g. Sale, Best Seller"
                  value={prodBadge}
                  onChange={e => setProdBadge(e.target.value)}
                />

                {/* INVENTORY: QUANTITY, AVAILABILITY & SIZES */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '8px' }}>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-maroon)', display: 'block', margin: '8px 0 5px' }}>Stock Quantity *</label>
                    <input
                      type="number"
                      min="0"
                      className="modal-input"
                      style={{ textAlign: 'left', margin: 0 }}
                      placeholder="e.g. 10"
                      value={prodStockQuantity}
                      onChange={e => setProdStockQuantity(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-maroon)', display: 'block', margin: '8px 0 5px' }}>Availability Status *</label>
                    <select
                      className="modal-input"
                      style={{ textAlign: 'left', margin: 0, width: '100%', backgroundColor: 'var(--color-white)' }}
                      value={prodIsAvailable ? 'available' : 'unavailable'}
                      onChange={e => setProdIsAvailable(e.target.value === 'available')}
                    >
                      <option value="available">Available (In Stock)</option>
                      <option value="unavailable">Not Available / Out of Stock</option>
                    </select>
                  </div>
                </div>

                <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-maroon)', display: 'block', margin: '14px 0 5px' }}>
                  Product Sizes (Comma-separated or click chips below) *
                </label>
                <input
                  type="text"
                  className="modal-input"
                  style={{ textAlign: 'left', marginBottom: '8px' }}
                  placeholder="e.g. XL, 2XL, 3XL, 4XL or 38, 40, 42, 44"
                  value={prodSizesText}
                  onChange={e => setProdSizesText(e.target.value)}
                  required
                />
                <div className="admin-size-selector">
                  {ALL_SIZE_OPTIONS.map(size => (
                    <button
                      key={size}
                      type="button"
                      className={`admin-size-chip ${parseSizesText(prodSizesText).includes(size) ? 'selected' : ''}`}
                      onClick={() => toggleEditorSize(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>

                {/* MULTI-IMAGE UPLOAD SLOTS (1 TO 4 IMAGES PER PRODUCT) */}
                <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-maroon)', display: 'block', margin: '15px 0 5px' }}>
                  Product Images (1 to 4 Images required) *
                </label>
                <p style={{ fontSize: '0.78rem', color: '#666', marginBottom: '10px' }}>
                  Upload high quality photos of your boutique outfit. Slot 1 is the primary cover image.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px', marginBottom: '15px' }}>
                  {prodImages.map((img, idx) => (
                    <div key={idx} style={{ border: '1px solid rgba(212, 175, 55, 0.4)', borderRadius: '8px', padding: '8px', backgroundColor: '#faf9f6', textAlign: 'center', position: 'relative' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-maroon)', display: 'block', marginBottom: '6px' }}>
                        {idx === 0 ? 'Image 1 (Cover)' : `Image ${idx + 1}`}
                      </span>
                      {img ? (
                        <div style={{ position: 'relative', marginBottom: '6px' }}>
                          <img src={img} alt={`Slot ${idx + 1}`} style={{ width: '100%', height: '85px', objectFit: 'cover', borderRadius: '6px' }} />
                          {prodImages.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeImageSlot(idx)}
                              style={{ position: 'absolute', top: '-6px', right: '-6px', background: '#e11d48', color: '#fff', border: 'none', borderRadius: '50%', width: '22px', height: '22px', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                              title="Remove image slot"
                            >
                              &times;
                            </button>
                          )}
                        </div>
                      ) : (
                        <div style={{ height: '85px', background: '#f3f4f6', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '6px', color: '#9ca3af', fontSize: '0.75rem' }}>
                          Empty Slot
                        </div>
                      )}
                      <input
                        type="file"
                        id={`product-img-slot-${idx}`}
                        accept="image/png, image/jpeg, image/jpg, image/webp"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          if (e.target.files[0]) handleProductSlotChange(idx, e.target.files[0]);
                        }}
                      />
                      <label
                        htmlFor={`product-img-slot-${idx}`}
                        style={{ display: 'inline-block', padding: '4px 10px', fontSize: '0.75rem', background: 'var(--color-maroon)', color: '#fff', borderRadius: '15px', cursor: 'pointer', width: '100%', boxSizing: 'border-box' }}
                      >
                        {img ? 'Change' : 'Upload'}
                      </label>
                    </div>
                  ))}
                </div>

                {prodImages.length < 4 && (
                  <button
                    type="button"
                    onClick={addImageSlot}
                    className="btn btn-secondary"
                    style={{ fontSize: '0.8rem', padding: '6px 14px', borderRadius: '20px', marginBottom: '15px' }}
                  >
                    + Add Another Image Slot ({prodImages.length}/4)
                  </button>
                )}

                <button type="submit" className="btn btn-primary modal-submit" style={{ marginTop: '1.5rem' }}>
                  {editProductId ? 'Update Product Details' : 'Save and Publish Product'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: PRODUCT DETAILS, MULTI-IMAGE GALLERY & CUSTOMER REVIEWS --- */}
      {activeDetailProduct && (
        <div className="modal-backdrop open" id="product-detail-modal-backdrop" onClick={() => setActiveDetailProduct(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '780px' }}>
            <button className="modal-close-btn" onClick={() => setActiveDetailProduct(null)}>&times;</button>
            <div className="modal-body" style={{ padding: '2.2rem 1.8rem 1.5rem', textAlign: 'left' }}>
              
              {/* Product Header / Title */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '1.2rem' }}>
                <div>
                  <span className="modal-tag" style={{ textTransform: 'uppercase' }}>{activeDetailProduct.category} Collection</span>
                  <h3 className="modal-title" style={{ textAlign: 'left', marginBottom: '4px', fontSize: '1.75rem' }}>{activeDetailProduct.name}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}>
                    <span style={{ color: '#f59e0b', fontWeight: 700 }}>{renderStars(activeDetailProduct.rating)}</span>
                    <span style={{ fontWeight: 700, color: 'var(--color-maroon)' }}>{activeDetailProduct.rating}</span>
                    <span style={{ color: '#6b7280' }}>({activeDetailProduct.reviewsCount} customer {activeDetailProduct.reviewsCount === 1 ? 'review' : 'reviews'})</span>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--color-maroon)' }}>
                    ₹{activeDetailProduct.price.toLocaleString('en-IN')}
                  </div>
                  {activeDetailProduct.originalPrice && (
                    <del style={{ fontSize: '0.95rem', color: '#9ca3af' }}>₹{activeDetailProduct.originalPrice.toLocaleString('en-IN')}</del>
                  )}
                </div>
              </div>

              {/* 1-4 MULTI-IMAGE GALLERY / CAROUSEL */}
              {(() => {
                const galleryImages = activeDetailProduct.images && activeDetailProduct.images.length > 0
                  ? activeDetailProduct.images
                  : [activeDetailProduct.image];
                const currentImg = galleryImages[detailImgIndex] || galleryImages[0];

                return (
                  <div className="product-gallery-container" style={{ marginBottom: '1.5rem', borderRadius: '12px', overflow: 'hidden', background: '#faf9f6', border: '1px solid rgba(212, 175, 55, 0.3)', padding: '12px' }}>
                    {/* Main Image Slider with Mobile Touch Swipe */}
                    <div
                      style={{ position: 'relative', width: '100%', height: '340px', background: '#fff', borderRadius: '8px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      onTouchStart={e => setTouchStartX(e.touches[0].clientX)}
                      onTouchEnd={e => {
                        if (touchStartX !== null) {
                          const deltaX = e.changedTouches[0].clientX - touchStartX;
                          if (deltaX > 40 && detailImgIndex > 0) setDetailImgIndex(detailImgIndex - 1);
                          else if (deltaX < -40 && detailImgIndex < galleryImages.length - 1) setDetailImgIndex(detailImgIndex + 1);
                          setTouchStartX(null);
                        }
                      }}
                    >
                      <img
                        src={currentImg}
                        alt={`${activeDetailProduct.name} View ${detailImgIndex + 1}`}
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />

                      {/* Navigation Arrows */}
                      {galleryImages.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() => setDetailImgIndex((detailImgIndex - 1 + galleryImages.length) % galleryImages.length)}
                            style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.5)', color: '#fff', border: 'none', borderRadius: '50%', width: '36px', height: '36px', fontSize: '18px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            aria-label="Previous Image"
                          >
                            &#10094;
                          </button>
                          <button
                            type="button"
                            onClick={() => setDetailImgIndex((detailImgIndex + 1) % galleryImages.length)}
                            style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.5)', color: '#fff', border: 'none', borderRadius: '50%', width: '36px', height: '36px', fontSize: '18px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            aria-label="Next Image"
                          >
                            &#10095;
                          </button>
                          <span style={{ position: 'absolute', bottom: '10px', right: '12px', background: 'rgba(0,0,0,0.6)', color: '#fff', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem' }}>
                            {detailImgIndex + 1} / {galleryImages.length}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Thumbnail Selector Row */}
                    {galleryImages.length > 1 && (
                      <div style={{ display: 'flex', gap: '10px', marginTop: '12px', justifyContent: 'center' }}>
                        {galleryImages.map((imgUrl, idx) => (
                          <img
                            key={idx}
                            src={imgUrl}
                            alt={`Thumbnail ${idx + 1}`}
                            onClick={() => setDetailImgIndex(idx)}
                            style={{
                              width: '60px',
                              height: '60px',
                              objectFit: 'cover',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              border: idx === detailImgIndex ? '2px solid var(--color-gold)' : '2px solid transparent',
                              opacity: idx === detailImgIndex ? 1 : 0.6,
                              transition: 'all 0.2s ease'
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* AVAILABILITY & SIZE SELECTOR */}
              {(() => {
                const detailInStock = isProductInStock(activeDetailProduct);
                const detailSizes = getProductSizes(activeDetailProduct);
                const detailQty = activeDetailProduct.stockQuantity !== undefined && activeDetailProduct.stockQuantity !== null ? activeDetailProduct.stockQuantity : 10;

                return (
                  <>
                    <div className="detail-inventory-box">
                      <div className="detail-stock-status">
                        <span className={`product-stock-pill ${detailInStock ? 'in-stock' : 'out-stock'}`}>
                          {detailInStock ? `✔ Available (${detailQty} in stock)` : '✕ Currently Unavailable / Out of Stock'}
                        </span>
                      </div>
                      <div className="detail-size-picker">
                        <span className="detail-size-label">Select Size:</span>
                        <div className="detail-size-chips">
                          {detailSizes.map(size => (
                            <button
                              key={size}
                              type="button"
                              className={`detail-size-chip ${selectedDetailSize === size ? 'active' : ''}`}
                              onClick={() => setSelectedDetailSize(size)}
                              disabled={!detailInStock}
                            >
                              {size}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* ACTION BUTTONS */}
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '2rem' }}>
                      {detailInStock ? (
                        <a
                          href={getProductWhatsAppUrl(activeDetailProduct, '', selectedDetailSize)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary"
                          onClick={() => triggerDirectWhatsAppOrder(activeDetailProduct, selectedDetailSize ? `Size: ${selectedDetailSize}` : '')}
                          style={{ flex: '1 1 200px', borderRadius: '30px', padding: '0.85rem 1.2rem', backgroundColor: '#25D366', borderColor: '#25D366', color: '#fff', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', textDecoration: 'none' }}
                        >
                          <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24"><path d="M12.012 2c-5.506 0-9.989 4.478-9.99 9.984 0 1.764.459 3.488 1.333 5.006L2 22l5.127-1.339a9.92 9.92 0 0 0 4.885 1.28h.004c5.507 0 9.99-4.478 9.99-9.985 0-2.667-1.038-5.174-2.925-7.06A9.923 9.923 0 0 0 12.012 2z"/></svg>
                          Order via WhatsApp
                        </a>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="btn btn-secondary"
                          style={{ flex: '1 1 200px', borderRadius: '30px', padding: '0.85rem 1.2rem', opacity: 0.6, cursor: 'not-allowed' }}
                        >
                          Currently Out of Stock
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={!detailInStock}
                        onClick={() => addToCart(activeDetailProduct.id, selectedDetailSize)}
                        style={{ flex: '1 1 150px', borderRadius: '30px', padding: '0.85rem 1.2rem', borderColor: 'var(--color-maroon)', color: 'var(--color-maroon)', opacity: detailInStock ? 1 : 0.5 }}
                      >
                        {detailInStock ? 'Add to Cart' : 'Unavailable'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => toggleWishlist(activeDetailProduct.id)}
                        style={{ borderRadius: '30px', padding: '0.85rem 1.2rem' }}
                      >
                        {wishlist.some(w => w.id === activeDetailProduct.id) ? '❤️ Saved' : '🤍 Wishlist'}
                      </button>
                    </div>
                  </>
                );
              })()}

              {/* CUSTOMER REVIEWS SECTION */}
              <div style={{ borderTop: '1px solid rgba(212, 175, 55, 0.3)', paddingTop: '1.5rem' }}>
                <h4 style={{ fontSize: '1.25rem', color: 'var(--color-maroon)', marginBottom: '1rem', fontWeight: 700 }}>
                  Customer Reviews & Ratings
                </h4>

                {/* Submit New Review Form */}
                <form onSubmit={handleReviewSubmit} style={{ background: '#faf9f6', padding: '1.2rem', borderRadius: '8px', border: '1px solid rgba(212, 175, 55, 0.2)', marginBottom: '1.5rem' }}>
                  <h5 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.8rem', color: '#1f2937' }}>Write a Customer Review</h5>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#374151', display: 'block', marginBottom: '4px' }}>Your Name *</label>
                      <input
                        type="text"
                        placeholder="e.g. Priya Sharma"
                        className="modal-input"
                        style={{ textAlign: 'left', margin: 0, padding: '0.5rem 0.8rem', fontSize: '0.85rem' }}
                        value={reviewName}
                        onChange={e => setReviewName(e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#374151', display: 'block', marginBottom: '4px' }}>Star Rating *</label>
                      <select
                        value={reviewRating}
                        onChange={e => setReviewRating(parseInt(e.target.value, 10))}
                        className="modal-input"
                        style={{ textAlign: 'left', margin: 0, padding: '0.5rem 0.8rem', fontSize: '0.85rem', width: '100%', backgroundColor: '#fff' }}
                      >
                        <option value="5">★★★★★ (5 - Excellent)</option>
                        <option value="4">★★★★☆ (4 - Very Good)</option>
                        <option value="3">★★★☆☆ (3 - Average)</option>
                        <option value="2">★★☆☆☆ (2 - Poor)</option>
                        <option value="1">★☆☆☆☆ (1 - Terrible)</option>
                      </select>
                    </div>
                  </div>
                  <div style={{ marginBottom: '10px' }}>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#374151', display: 'block', marginBottom: '4px' }}>Your Review *</label>
                    <textarea
                      placeholder="Describe your fit, fabric quality, and overall experience..."
                      className="modal-input"
                      rows="3"
                      style={{ textAlign: 'left', margin: 0, padding: '0.5rem 0.8rem', fontSize: '0.85rem', width: '100%', borderRadius: '12px', resize: 'vertical' }}
                      value={reviewComment}
                      onChange={e => setReviewComment(e.target.value)}
                      required
                    ></textarea>
                  </div>
                  {reviewSubmitFeedback && (
                    <div className={`review-feedback-banner ${reviewSubmitFeedback.type}`} style={{ marginBottom: '10px' }}>
                      {reviewSubmitFeedback.text}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={submittingReview}
                    style={{ padding: '0.6rem 1.2rem', fontSize: '0.82rem', borderRadius: '20px' }}
                  >
                    {submittingReview ? 'Publishing...' : 'Submit Review'}
                  </button>
                </form>

                {/* Review List */}
                <div className="reviews-list">
                  {productReviews.length === 0 ? (
                    <p style={{ fontStyle: 'italic', color: '#6b7280', fontSize: '0.88rem' }}>No customer reviews yet. Be the first to share your thoughts!</p>
                  ) : (
                    productReviews.map(r => (
                      <div key={r.id} style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '10px', marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <strong style={{ fontSize: '0.9rem', color: '#1f2937' }}>{r.customerName}</strong>
                            <span style={{ color: '#f59e0b', fontSize: '0.85rem' }}>{renderStars(r.rating)}</span>
                            <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                              {(r.createdAt || r.created_at) ? new Date(r.createdAt || r.created_at).toLocaleDateString('en-IN') : ''}
                            </span>
                          </div>
                          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#4b5563', lineHeight: '1.4' }}>{r.comment}</p>
                        </div>
                        {isAdminActive && (
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(r.id)}
                            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.8rem' }}
                            title="Delete review (Admin)"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: ADMIN BRANDING IMAGE MANAGER --- */}
      {brandingManagerOpen && (
        <div className="modal-backdrop open" id="admin-branding-modal-backdrop" onClick={() => setBrandingManagerOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setBrandingManagerOpen(false)}>&times;</button>
            <div className="modal-body" style={{ padding: '2.5rem 2rem', textAlign: 'left' }}>
              <span className="modal-tag">Store Customization</span>
              <h3 className="modal-title" style={{ textAlign: 'center', marginBottom: '1.5rem', fontSize: '1.8rem' }}>Branding Image Manager</h3>
              <p className="modal-text" style={{ textAlign: 'center', marginBottom: '1.5rem' }}>Upload new images to personalize your store Logo and Hero Banner.</p>
              
              <form className="modal-form" onSubmit={handleBrandingSubmit}>
                {/* Logo Upload */}
                <div style={{ marginBottom: '1.5rem', borderBottom: '1px dashed rgba(212, 175, 55, 0.3)', paddingBottom: '1.25rem' }}>
                  <label style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--color-maroon)', display: 'block', marginBottom: '6px' }}>Update Brand Logo</label>
                  <input
                    type="file"
                    className="modal-input"
                    style={{ paddingTop: '10px' }}
                    accept="image/png, image/jpeg, image/jpg, .png, .jpg, .jpeg"
                    onChange={handleBrandingLogoChange}
                  />
                  {(logoPreview || brandLogo) && (
                    <div style={{ textAlign: 'center', marginTop: '10px' }}>
                      <img src={logoPreview || brandLogo} alt="Logo Preview" style={{ height: '60px', width: '60px', borderRadius: '50%', border: '2px solid var(--color-gold)', objectFit: 'cover' }} />
                    </div>
                  )}
                </div>

                {/* Hero Banner Upload */}
                <div style={{ marginBottom: '1.5rem', borderBottom: '1px dashed rgba(212, 175, 55, 0.3)', paddingBottom: '1.25rem' }}>
                  <label style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--color-maroon)', display: 'block', marginBottom: '6px' }}>Update Hero Section Banner</label>
                  <input
                    type="file"
                    className="modal-input"
                    style={{ paddingTop: '10px' }}
                    accept="image/png, image/jpeg, image/jpg, .png, .jpg, .jpeg"
                    onChange={handleBrandingHeroChange}
                  />
                  {(heroPreview || brandHero) && (
                    <div style={{ textAlign: 'center', marginTop: '10px' }}>
                      <img src={heroPreview || brandHero} alt="Hero Preview" style={{ maxHeight: '90px', borderRadius: '8px', border: '2px solid var(--color-gold)', objectFit: 'cover' }} />
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '12px', marginTop: '1.5rem' }}>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1, borderRadius: '30px', padding: '0.8rem 1rem', fontSize: '0.85rem' }}>Save Visuals</button>
                  <button type="button" className="btn btn-secondary" onClick={handleResetBranding} style={{ flex: 1, borderRadius: '30px', padding: '0.8rem 1rem', fontSize: '0.85rem', borderColor: 'var(--color-maroon)', color: 'var(--color-maroon)' }}>Reset Defaults</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: WRITE A GENERAL CUSTOMER REVIEW --- */}
      {generalReviewModalOpen && (
        <div className="modal-backdrop open" id="general-review-modal-backdrop" onClick={() => setGeneralReviewModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '580px' }}>
            <button className="modal-close-btn" onClick={() => setGeneralReviewModalOpen(false)}>&times;</button>
            <div className="modal-body" style={{ padding: '2.2rem 1.8rem 1.5rem', textAlign: 'left' }}>
              <span className="modal-tag">Share Your Feedback</span>
              <h3 className="modal-title" style={{ textAlign: 'center', fontSize: '1.8rem', marginBottom: '0.5rem' }}>Write a Customer Review</h3>
              <p className="modal-text" style={{ textAlign: 'center', marginBottom: '1.5rem' }}>We value your experience! Share your feedback with our boutique community.</p>

              <form className="modal-form" onSubmit={handleGeneralReviewSubmit}>
                <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-maroon)', display: 'block', marginBottom: '5px' }}>Product / Experience</label>
                <select
                  className="modal-input"
                  style={{ textAlign: 'left', backgroundColor: '#fff' }}
                  value={selectedReviewProductId}
                  onChange={e => setSelectedReviewProductId(e.target.value)}
                >
                  <option value="">General Boutique Experience</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} (₹{p.price})</option>
                  ))}
                </select>

                <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-maroon)', display: 'block', margin: '12px 0 5px' }}>Your Name *</label>
                <input
                  type="text"
                  className="modal-input"
                  style={{ textAlign: 'left' }}
                  placeholder="e.g. Priya Sharma"
                  value={reviewName}
                  onChange={e => setReviewName(e.target.value)}
                  required
                />

                <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-maroon)', display: 'block', margin: '12px 0 5px' }}>Star Rating *</label>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                  {[1, 2, 3, 4, 5].map(star => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      style={{
                        background: 'none',
                        border: 'none',
                        fontSize: '1.8rem',
                        cursor: 'pointer',
                        color: star <= reviewRating ? '#f59e0b' : '#d1d5db',
                        padding: 0
                      }}
                    >
                      ★
                    </button>
                  ))}
                  <span style={{ marginLeft: '10px', fontSize: '0.9rem', fontWeight: 700, color: 'var(--color-maroon)', alignSelf: 'center' }}>
                    {reviewRating} of 5 Stars
                  </span>
                </div>

                <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-maroon)', display: 'block', margin: '12px 0 5px' }}>Your Review / Experience *</label>
                <textarea
                  className="modal-input"
                  style={{ textAlign: 'left', borderRadius: '14px' }}
                  rows="4"
                  placeholder="Share details about fabric quality, fit, delivery speed..."
                  value={reviewComment}
                  onChange={e => setReviewComment(e.target.value)}
                  required
                ></textarea>

                {reviewSubmitFeedback && (
                  <div className={`review-feedback-banner ${reviewSubmitFeedback.type}`} style={{ marginBottom: '10px' }}>
                    {reviewSubmitFeedback.text}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '12px', marginTop: '1.5rem' }}>
                  <button type="submit" className="btn btn-primary" disabled={submittingReview} style={{ flex: 1, borderRadius: '30px', padding: '0.8rem 1rem' }}>
                    {submittingReview ? 'Submitting...' : 'Post Customer Review'}
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setGeneralReviewModalOpen(false)} style={{ borderRadius: '30px', padding: '0.8rem 1rem' }}>
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: ADMIN DASHBOARD & CUSTOMER REVIEW NOTIFICATIONS --- */}
      {isAdminActive && adminDashboardOpen && (
        <div className="modal-backdrop open" id="admin-dashboard-modal-backdrop" onClick={() => setAdminDashboardOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '860px' }}>
            <button className="modal-close-btn" onClick={() => setAdminDashboardOpen(false)}>&times;</button>
            <div className="modal-body" style={{ padding: '2.2rem 1.8rem 1.8rem', textAlign: 'left' }}>
              <span className="modal-tag">Boutique Management Center</span>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '1.25rem' }}>
                <h3 className="modal-title" style={{ textAlign: 'left', margin: 0, fontSize: '1.85rem' }}>
                  Admin Dashboard
                </h3>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-primary" onClick={() => { setAdminDashboardOpen(false); triggerAddProduct(); }} style={{ padding: '0.55rem 1rem', fontSize: '0.78rem' }}>
                    ➕ Add Product
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => { setAdminDashboardOpen(false); setBrandingManagerOpen(true); }} style={{ padding: '0.55rem 1rem', fontSize: '0.78rem' }}>
                    🎨 Branding
                  </button>
                </div>
              </div>

              {/* Dashboard Summary KPI Cards */}
              {(() => {
                const totalRevs = adminReviews.length;
                const avgRating = totalRevs > 0
                  ? (adminReviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / totalRevs).toFixed(1)
                  : '—';
                const filteredAdminReviews = adminReviews.filter(r => {
                  if (adminReviewFilter === 'unread') return !r.isReadByAdmin;
                  if (adminReviewFilter === 'low') return Number(r.rating) <= 3;
                  return true;
                });

                return (
                  <>
                    <div className="admin-kpi-grid">
                      <div className="admin-kpi-card">
                        <div className="admin-kpi-value">{products.length}</div>
                        <div className="admin-kpi-label">Catalog Products</div>
                      </div>
                      <div className="admin-kpi-card">
                        <div className="admin-kpi-value">{totalRevs}</div>
                        <div className="admin-kpi-label">Total Reviews</div>
                      </div>
                      <div className={`admin-kpi-card ${unreadReviewCount > 0 ? 'highlight' : ''}`}>
                        <div className="admin-kpi-value">{unreadReviewCount}</div>
                        <div className="admin-kpi-label">New / Unread Alerts</div>
                      </div>
                      <div className="admin-kpi-card">
                        <div className="admin-kpi-value">{avgRating} ★</div>
                        <div className="admin-kpi-label">Average Rating</div>
                      </div>
                    </div>

                    {/* Dashboard Main Tabs */}
                    <div className="admin-dashboard-tabs">
                      <button
                        type="button"
                        className={`admin-dashboard-tab ${adminDashboardTab === 'reviews' ? 'active' : ''}`}
                        onClick={() => setAdminDashboardTab('reviews')}
                      >
                        📝 Customer Reviews {unreadReviewCount > 0 ? `(${unreadReviewCount} New)` : ''}
                      </button>
                      <button
                        type="button"
                        className={`admin-dashboard-tab ${adminDashboardTab === 'inventory' ? 'active' : ''}`}
                        onClick={() => {
                          syncInventoryDraftsFromProducts();
                          setAdminDashboardTab('inventory');
                        }}
                      >
                        📦 Product Quantity, Sizes & Availability ({products.length})
                      </button>
                    </div>

                    {adminDashboardTab === 'reviews' ? (
                      <>
                        {/* Reviews Filter & Actions Toolbar */}
                        <div className="admin-reviews-toolbar">
                          <div className="admin-filter-tabs">
                            <button
                              type="button"
                              className={`admin-filter-tab ${adminReviewFilter === 'all' ? 'active' : ''}`}
                              onClick={() => setAdminReviewFilter('all')}
                            >
                              All Reviews ({totalRevs})
                            </button>
                            <button
                              type="button"
                              className={`admin-filter-tab ${adminReviewFilter === 'unread' ? 'active' : ''}`}
                              onClick={() => setAdminReviewFilter('unread')}
                            >
                              🔔 New ({unreadReviewCount})
                            </button>
                            <button
                              type="button"
                              className={`admin-filter-tab ${adminReviewFilter === 'low' ? 'active' : ''}`}
                              onClick={() => setAdminReviewFilter('low')}
                            >
                              ⚠️ Low Ratings (1–3★)
                            </button>
                          </div>

                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              className="admin-toolbar-btn"
                              onClick={() => fetchAdminReviews(false)}
                            >
                              🔄 Refresh
                            </button>
                            {unreadReviewCount > 0 && (
                              <button
                                type="button"
                                className="admin-toolbar-btn mark-all"
                                onClick={handleMarkAllReviewsRead}
                              >
                                ✓ Mark All Read
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Admin Reviews List */}
                        <div className="admin-reviews-list">
                          {filteredAdminReviews.length === 0 ? (
                            <div className="admin-reviews-empty">
                              {adminReviewFilter === 'unread'
                                ? 'All customer reviews have been reviewed and marked as read.'
                                : 'No customer reviews match this filter yet.'}
                            </div>
                          ) : (
                            filteredAdminReviews.map(rev => {
                              const createdStr = rev.createdAt || rev.created_at;
                              const isUnread = !rev.isReadByAdmin;
                              return (
                                <div key={rev.id} className={`admin-review-row ${isUnread ? 'unread' : ''}`}>
                                  <div className="admin-review-main">
                                    <div className="admin-review-meta">
                                      {isUnread && <span className="review-new-pill">NEW</span>}
                                      <strong style={{ color: 'var(--color-maroon)', fontSize: '0.95rem' }}>{rev.customerName}</strong>
                                      <span style={{ color: '#f59e0b', fontWeight: 700, fontSize: '0.9rem' }}>{renderStars(rev.rating)} ({rev.rating}/5)</span>
                                      <span className="review-product-tag">{rev.productName || 'General Boutique Experience'}</span>
                                      <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                                        {createdStr ? new Date(createdStr).toLocaleString('en-IN') : ''}
                                      </span>
                                    </div>
                                    <p className="admin-review-comment">"{rev.comment}"</p>
                                  </div>
                                  <div className="admin-review-actions">
                                    {isUnread && (
                                      <button
                                        type="button"
                                        className="admin-row-btn read"
                                        onClick={() => handleMarkReviewRead(rev.id)}
                                      >
                                        ✓ Mark Read
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      className="admin-row-btn delete"
                                      onClick={() => handleDeleteReview(rev.id)}
                                      title="Delete Review"
                                    >
                                      🗑️ Delete
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </>
                    ) : (
                      /* Product Inventory & Availability Tab */
                      <div className="admin-inventory-list">
                        {products.length === 0 ? (
                          <div className="admin-reviews-empty">
                            No products in catalog yet. Click "Add Product" to create one.
                          </div>
                        ) : (
                          products.map(p => {
                            const draft = inventoryDrafts[p.id] || {
                              stockQuantity: p.stockQuantity !== undefined && p.stockQuantity !== null ? p.stockQuantity : 10,
                              sizes: getProductSizes(p),
                              isAvailable: p.isAvailable !== false,
                              saving: false,
                              saved: false
                            };
                            return (
                              <div key={p.id} className="admin-inventory-row">
                                <div className="admin-inventory-product-info">
                                  <img src={p.image} alt={p.name} className="admin-inventory-thumb" />
                                  <div>
                                    <strong style={{ color: 'var(--color-maroon)', fontSize: '0.95rem', display: 'block' }}>{p.name}</strong>
                                    <span style={{ fontSize: '0.78rem', color: '#6b7280' }}>
                                      ₹{p.price.toLocaleString('en-IN')} · {p.category}
                                    </span>
                                  </div>
                                </div>

                                <div className="admin-inventory-controls">
                                  <div className="admin-inventory-field">
                                    <label>Quantity</label>
                                    <input
                                      type="number"
                                      min="0"
                                      className="admin-inventory-qty-input"
                                      value={draft.stockQuantity}
                                      onChange={e => setInventoryDrafts(prev => ({
                                        ...prev,
                                        [p.id]: { ...draft, stockQuantity: e.target.value, saved: false }
                                      }))}
                                    />
                                  </div>

                                  <div className="admin-inventory-field">
                                    <label>Availability (Live)</label>
                                    <button
                                      type="button"
                                      className={`admin-avail-toggle ${draft.isAvailable && Number(draft.stockQuantity) > 0 ? 'available' : 'unavailable'}`}
                                      disabled={draft.saving}
                                      onClick={() => handleToggleAvailabilityLive(p)}
                                      title="Click to update availability immediately on the running server"
                                    >
                                      {draft.saving
                                        ? 'Updating...'
                                        : draft.isAvailable && Number(draft.stockQuantity) > 0
                                          ? '✔ Available'
                                          : '✕ Not Available'}
                                    </button>
                                  </div>

                                  <div className="admin-inventory-field sizes-field">
                                    <label>Sizes (Enter comma-separated or click chips)</label>
                                    <input
                                      type="text"
                                      className="admin-inventory-qty-input"
                                      style={{ marginBottom: '6px' }}
                                      placeholder="e.g. XL, 2XL, 3XL, 4XL"
                                      value={draft.sizesText !== undefined ? draft.sizesText : (Array.isArray(draft.sizes) ? draft.sizes.join(', ') : '')}
                                      onChange={e => {
                                        const val = e.target.value;
                                        setInventoryDrafts(prev => ({
                                          ...prev,
                                          [p.id]: {
                                            ...draft,
                                            sizesText: val,
                                            sizes: parseSizesText(val),
                                            saved: false
                                          }
                                        }));
                                      }}
                                    />
                                    <div className="admin-size-selector compact">
                                      {ALL_SIZE_OPTIONS.map(size => (
                                        <button
                                          key={size}
                                          type="button"
                                          className={`admin-size-chip compact ${draft.sizes.includes(size) ? 'selected' : ''}`}
                                          onClick={() => {
                                            const nextSizes = draft.sizes.includes(size)
                                              ? draft.sizes.filter(s => s !== size)
                                              : [...draft.sizes, size];
                                            setInventoryDrafts(prev => ({
                                              ...prev,
                                              [p.id]: { ...draft, sizes: nextSizes, sizesText: nextSizes.join(', '), saved: false }
                                            }));
                                          }}
                                        >
                                          {size}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="admin-inventory-save-col">
                                    <button
                                      type="button"
                                      className="admin-row-btn read"
                                      disabled={draft.saving}
                                      onClick={() => handleSaveInventoryDraft(p.id)}
                                    >
                                      {draft.saving ? 'Saving...' : draft.saved ? '✓ Saved' : '💾 Save'}
                                    </button>
                                    <button
                                      type="button"
                                      className="admin-toolbar-btn"
                                      onClick={() => {
                                        setAdminDashboardOpen(false);
                                        triggerEditProduct(p);
                                      }}
                                    >
                                      ✏️ Full Edit
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* --- WHATSAPP FLOATING CHAT WIDGET --- */}
      <div className="whatsapp-widget" id="whatsapp-widget">
        <div className="whatsapp-tooltip">Chat & Order on WhatsApp!</div>
        <a href={`https://wa.me/${WHATSAPP_NUMBER}?text=Hello%20Curvy%20Comfort%21%20I%20am%20browsing%20your%20boutique%20website%20and%20need%20some%20help.`} target="_blank" rel="noopener noreferrer" className="whatsapp-bubble" aria-label="Order on WhatsApp">
          <svg width="32" height="32" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.717-1.458L0 24zm6.59-4.846c1.6.95 3.16 1.449 4.828 1.451 5.429 0 9.85-4.42 9.853-9.852.002-2.63-1.023-5.101-2.885-6.965C16.572 1.93 14.1 1.928 12.008 1.928c-5.43 0-9.852 4.42-9.855 9.853-.001 1.773.465 3.503 1.353 5.03l-.995 3.634 3.729-.977zm12.31-7.23c-.1-.15-.25-.23-.5-.35-.25-.12-1.47-.72-1.69-.8-.22-.08-.37-.12-.52.12-.15.25-.6 1-.72 1.15-.12.15-.25.17-.5.05-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.15-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.17-.25.25-.43.08-.18.04-.34-.02-.47-.06-.12-.52-1.27-.72-1.75-.19-.48-.39-.41-.52-.42-.13-.01-.28-.01-.43-.01-.15 0-.39.06-.6.27-.21.22-.8.78-.8 1.9s.82 2.2 1.93 2.35c.12.02 2.19 3.35 5.3 4.69.74.32 1.31.5 1.76.64.75.24 1.43.2 1.96.12.6-.09 1.69-.69 1.93-1.35.24-.67.24-1.24.17-1.35z"/></svg>
        </a>
      </div>
    </div>
  );
}
