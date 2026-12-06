'use strict';

document.addEventListener('DOMContentLoaded', () => {
  /* =========================================
     STATE MANAGEMENT (LOCALSTORAGE)
     ========================================= */
  const STORAGE_KEYS = {
    USERS: 'gamics_users',
    CURRENT_USER: 'gamics_current_user',
    CART: 'gamics_cart',
    ORDERS: 'gamics_orders',
    TOURNAMENTS: 'gamics_tournaments'
  };

  let currentUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER)) || null;
  let cart = JSON.parse(localStorage.getItem(STORAGE_KEYS.CART)) || [];

  /* =========================================
     TOAST NOTIFICATION HELPER
     ========================================= */
  function showToast(message) {
    const container = document.getElementById('gamics-toast-container');
    const toast = document.createElement('div');
    toast.className = 'gamics-toast';
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  /* =========================================
     1. AUTHENTICATION (LOGIN / REGISTER / LOGOUT)
     ========================================= */
  const authControls = document.getElementById('auth-controls');
  const authModal = document.getElementById('auth-modal');
  const closeAuthModal = document.getElementById('close-auth-modal');
  const authTabs = document.querySelectorAll('.auth-tab');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');

  function renderAuthHeader() {
    if (currentUser) {
      authControls.innerHTML = `
        <button class="auth-header-btn skewBg" id="open-profile-btn" title="View Player Dashboard">
          <ion-icon name="game-controller-outline"></ion-icon>
          <span>${currentUser.username}</span>
        </button>
        <button class="auth-header-btn logout-header-btn skewBg" id="logout-btn" title="Logout">
          <ion-icon name="log-out-outline"></ion-icon>
          <span>Logout</span>
        </button>
      `;

      document.getElementById('logout-btn').addEventListener('click', handleLogout);
      document.getElementById('open-profile-btn').addEventListener('click', openProfileDashboard);
    } else {
      authControls.innerHTML = `
        <button class="auth-header-btn skewBg" id="open-auth-btn" aria-label="Login or Register">
          <ion-icon name="person-circle-outline"></ion-icon>
          <span>Login</span>
        </button>
      `;
      document.getElementById('open-auth-btn').addEventListener('click', () => {
        authModal.classList.add('active');
      });
    }
  }

  // Switch between Login and Register tabs
  authTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      authTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const target = tab.dataset.tab;
      loginForm.classList.toggle('active', target === 'login');
      registerForm.classList.toggle('active', target === 'register');
    });
  });

  closeAuthModal.addEventListener('click', () => authModal.classList.remove('active'));

  // Register Submit
  registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('reg-username').value.trim();
    const email = document.getElementById('reg-email').value.trim().toLowerCase();
    const password = document.getElementById('reg-password').value;

    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS)) || [];
    if (users.some(u => u.email === email)) {
      showToast('Email already registered! Please login.');
      return;
    }

    const newUser = { username, email, password };
    users.push(newUser);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));

    currentUser = { username, email };
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser));

    registerForm.reset();
    authModal.classList.remove('active');
    renderAuthHeader();
    showToast(`Welcome to Gamics, ${username}!`);
  });

  // Login Submit
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;

    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS)) || [];
    const matchedUser = users.find(u => u.email === email && u.password === password);

    if (!matchedUser) {
      showToast('Invalid email or password! Try registering first.');
      return;
    }

    currentUser = { username: matchedUser.username, email: matchedUser.email };
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser));

    loginForm.reset();
    authModal.classList.remove('active');
    renderAuthHeader();
    showToast(`Logged in as ${matchedUser.username}`);
  });

  // Logout
  function handleLogout() {
    currentUser = null;
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    renderAuthHeader();
    showToast('You have been logged out.');
  }

  /* =========================================
     2. SHOPPING CART SYSTEM
     ========================================= */
  const cartDrawer = document.getElementById('cart-drawer');
  const openCartBtn = document.getElementById('open-cart-btn');
  const closeCartDrawer = document.getElementById('close-cart-drawer');
  const cartItemsContainer = document.getElementById('cart-items-container');
  const cartBadge = document.getElementById('cart-badge');
  const cartTotalAmount = document.getElementById('cart-total-amount');
  const checkoutBtn = document.getElementById('checkout-btn');

  openCartBtn.addEventListener('click', () => {
    renderCart();
    cartDrawer.classList.add('active');
  });

  closeCartDrawer.addEventListener('click', () => cartDrawer.classList.remove('active'));

  function saveCart() {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
    updateCartBadge();
  }

  function updateCartBadge() {
    const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
    cartBadge.textContent = totalCount;
  }

  function addToCart(product) {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ ...product, qty: 1 });
    }
    saveCart();
    showToast(`Added "${product.name}" to your Loot Cart!`);
  }

  // Attach listeners to all Shop & Pass Add buttons
  document.querySelectorAll('.add-to-cart-trigger').forEach(btn => {
    btn.addEventListener('click', () => {
      const product = {
        id: btn.dataset.id,
        name: btn.dataset.name,
        price: parseFloat(btn.dataset.price),
        img: btn.dataset.img
      };
      addToCart(product);
    });
  });

 function renderCart() {
    if (cart.length === 0) {
      cartItemsContainer.innerHTML = `<p style="color: var(--roman-silver); text-align: center; margin-top: 40px;">Your cart is empty. Grab some gaming gear!</p>`;
      cartTotalAmount.textContent = '₹0.00';
      return;
    }

    let total = 0;
    cartItemsContainer.innerHTML = cart.map((item, idx) => {
      const itemTotal = item.price * item.qty;
      total += itemTotal;
      return `
        <div class="cart-item-row">
          <img src="${item.img}" alt="${item.name}">
          <div class="cart-item-info">
            <div class="cart-item-title">${item.name}</div>
            <div class="cart-item-price">₹${item.price.toFixed(2)}</div>
            <div class="cart-qty-controls">
              <button class="qty-btn" data-action="dec" data-index="${idx}">-</button>
              <span>${item.qty}</span>
              <button class="qty-btn" data-action="inc" data-index="${idx}">+</button>
            </div>
          </div>
          <button class="remove-cart-item" data-index="${idx}" aria-label="Remove item">
            <ion-icon name="trash-outline"></ion-icon>
          </button>
        </div>
      `;
    }).join('');

    cartTotalAmount.textContent = `₹${total.toFixed(2)}`;

    // Quantity & remove events
    cartItemsContainer.querySelectorAll('.qty-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const index = parseInt(btn.dataset.index, 10);
        if (btn.dataset.action === 'inc') {
          cart[index].qty += 1;
        } else {
          cart[index].qty -= 1;
          if (cart[index].qty <= 0) cart.splice(index, 1);
        }
        saveCart();
        renderCart();
      });
    });

    cartItemsContainer.querySelectorAll('.remove-cart-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const index = parseInt(btn.dataset.index, 10);
        cart.splice(index, 1);
        saveCart();
        renderCart();
      });
    });
  }

  // Checkout Flow
  checkoutBtn.addEventListener('click', () => {
    if (cart.length === 0) {
      showToast('Your cart is empty!');
      return;
    }
    if (!currentUser) {
      cartDrawer.classList.remove('active');
      authModal.classList.add('active');
      showToast('Please login or register to complete checkout.');
      return;
    }

    const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS)) || [];
    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    orders.push({
      orderId: 'ORD-' + Math.floor(100000 + Math.random() * 900000),
      userEmail: currentUser.email,
      items: [...cart],
      total: total.toFixed(2),
      date: new Date().toLocaleDateString()
    });

    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    cart = [];
    saveCart();
    renderCart();
    cartDrawer.classList.remove('active');
    showToast('Order placed successfully! View it in your Player Dashboard.');
  });

  /* =========================================
     3. TOURNAMENT REGISTRATION & PLAYER DASHBOARD
     ========================================= */
  const profileModal = document.getElementById('profile-modal');
  const closeProfileModal = document.getElementById('close-profile-modal');

  closeProfileModal.addEventListener('click', () => profileModal.classList.remove('active'));

  function registerForTournament(gameName) {
    if (!currentUser) {
      authModal.classList.add('active');
      showToast('Please login to register for tournaments!');
      return;
    }

    const tournaments = JSON.parse(localStorage.getItem(STORAGE_KEYS.TOURNAMENTS)) || [];
    tournaments.push({
      userEmail: currentUser.email,
      game: gameName,
      date: new Date().toLocaleDateString()
    });
    localStorage.setItem(STORAGE_KEYS.TOURNAMENTS, JSON.stringify(tournaments));
    showToast(`Registered for "${gameName}"! Check Player Dashboard.`);
  }

  document.querySelectorAll('.game-register-btn[data-game]').forEach(btn => {
    btn.addEventListener('click', () => {
      registerForTournament(btn.dataset.game);
    });
  });

  function openProfileDashboard() {
    if (!currentUser) return;
    document.getElementById('profile-user-info').textContent =
      `Gamertag: ${currentUser.username} | Email: ${currentUser.email}`;

    const allOrders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS)) || [];
    const userOrders = allOrders.filter(o => o.userEmail === currentUser.email);
    const ordersList = document.getElementById('user-orders-list');

    ordersList.innerHTML = userOrders.length
      ? userOrders.map(o => `<li><strong>${o.orderId}</strong> - $${o.total} (${o.date})</li>`).join('')
      : '<li>No purchases yet.</li>';

    const allTournaments = JSON.parse(localStorage.getItem(STORAGE_KEYS.TOURNAMENTS)) || [];
    const userTournaments = allTournaments.filter(t => t.userEmail === currentUser.email);
    const tourneyList = document.getElementById('user-tournaments-list');

    tourneyList.innerHTML = userTournaments.length
      ? userTournaments.map(t => `<li><strong>${t.game}</strong> (${t.date})</li>`).join('')
      : '<li>No tournaments joined yet.</li>';

    profileModal.classList.add('active');
  }

  /* =========================================
     4. LIVE MATCH STREAM MODAL & REAL-TIME TIMER
     ========================================= */
  const liveModal = document.getElementById('live-modal');
  const openLiveStreamBtn = document.getElementById('open-live-stream-btn');
  const heroJoinMatchBtn = document.getElementById('hero-join-match-btn');
  const closeLiveModal = document.getElementById('close-live-modal');
  const quickTournamentForm = document.getElementById('quick-tournament-form');

  openLiveStreamBtn.addEventListener('click', () => liveModal.classList.add('active'));
  heroJoinMatchBtn.addEventListener('click', () => liveModal.classList.add('active'));
  closeLiveModal.addEventListener('click', () => liveModal.classList.remove('active'));

  quickTournamentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const squadName = document.getElementById('squad-name').value.trim();
    registerForTournament(`Live Arena Squad: ${squadName}`);
    quickTournamentForm.reset();
    liveModal.classList.remove('active');
  });

  // Live Match Countdown Timer (counts down from 08:30:00)
  let remainingSeconds = 8 * 3600 + 30 * 60;
  const timerEl = document.getElementById('live-match-timer');
  setInterval(() => {
    if (remainingSeconds > 0) {
      remainingSeconds--;
      const hrs = String(Math.floor(remainingSeconds / 3600)).padStart(2, '0');
      const mins = String(Math.floor((remainingSeconds % 3600) / 60)).padStart(2, '0');
      const secs = String(remainingSeconds % 60).padStart(2, '0');
      timerEl.textContent = `${hrs}:${mins}:${secs}`;
    }
  }, 1000);

  /* =========================================
     5. LIVE SEARCH FILTER ACROSS PAGE ITEMS
     ========================================= */
  const liveSearchInput = document.getElementById('live-search-input');
  const searchResultsDropdown = document.getElementById('search-results-dropdown');
  const searchableItems = Array.from(document.querySelectorAll('.searchable-item'));

  liveSearchInput.addEventListener('input', () => {
    const query = liveSearchInput.value.trim().toLowerCase();
    if (!query) {
      searchResultsDropdown.classList.remove('active');
      searchResultsDropdown.innerHTML = '';
      return;
    }

    const matches = searchableItems.filter(el =>
      el.dataset.title.toLowerCase().includes(query) ||
      el.dataset.category.toLowerCase().includes(query)
    );

    if (matches.length === 0) {
      searchResultsDropdown.innerHTML = `<div class="search-result-item">No matching games or products found.</div>`;
    } else {
      searchResultsDropdown.innerHTML = matches.map((el, i) => `
        <div class="search-result-item" data-match-idx="${i}">
          <span>${el.dataset.title}</span>
          <small style="color: var(--marigold);">${el.dataset.category}</small>
        </div>
      `).join('');

      searchResultsDropdown.querySelectorAll('.search-result-item').forEach((row, i) => {
        row.addEventListener('click', () => {
          document.querySelector('[data-search-box]').classList.remove('active');
          searchResultsDropdown.classList.remove('active');
          matches[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
          matches[i].style.outline = '2px solid var(--marigold)';
          setTimeout(() => (matches[i].style.outline = 'none'), 2000);
        });
      });
    }

    searchResultsDropdown.classList.add('active');
  });

  /* =========================================
     6. NEWSLETTER & BLOG INTERACTIONS
     ========================================= */
  ['main-newsletter-form', 'footer-newsletter-form'].forEach(formId => {
    const form = document.getElementById(formId);
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        form.reset();
        showToast('Subscribed to Gamics Weekly Loot & Updates!');
      });
    }
  });

  document.querySelectorAll('.read-blog-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      showToast(`Opening full article: "${btn.dataset.blogTitle}"`);
    });
  });

  // Initialize UI on load
  renderAuthHeader();
  updateCartBadge();
});

/* =========================================
     LIVE MATCH REGISTER BUTTON HANDLER
     ========================================= */
  const liveMatchRegisterBtn = document.getElementById('live-match-register-btn');
  if (liveMatchRegisterBtn) {
    liveMatchRegisterBtn.addEventListener('click', () => {
      if (!currentUser) {
        showToast('Please login first to register for the Live Match!');
        setTimeout(() => {
          window.location.href = './login.html';
        }, 1000);
        return;
      }

      const matchTitle = liveMatchRegisterBtn.dataset.game;
      const tournaments = JSON.parse(localStorage.getItem(STORAGE_KEYS.TOURNAMENTS)) || [];

      if (tournaments.some(t => t.userEmail === currentUser.email && t.game === matchTitle)) {
        showToast('You are already registered for this Live Match!');
        return;
      }

      tournaments.push({
        userEmail: currentUser.email,
        game: matchTitle,
        date: new Date().toLocaleDateString()
      });

      localStorage.setItem(STORAGE_KEYS.TOURNAMENTS, JSON.stringify(tournaments));
      liveMatchRegisterBtn.textContent = 'Registered ✓';
      liveMatchRegisterBtn.disabled = true;
      showToast(`Registered for ${matchTitle}! Check your Dashboard.`);
    });
  }
  /* =========================================
     AI FEATURE 1: LIVE MATCH OUTCOME PREDICTOR
     ========================================= */
  const runAiPredictionBtn = document.getElementById('run-ai-prediction-btn');
  const aiPredictionBox = document.getElementById('ai-prediction-box');

  if (runAiPredictionBtn && aiPredictionBox) {
    const insights = [
      'Tokyo Eagle holds a +18% map control advantage in night-round skirmishes.',
      'NY Hunter7 sniper accuracy surged to 74% in their last 3 qualifier rounds.',
      'Balanced matchup: First blood within 90 seconds gives Tokyo Eagle a 71% win rate.'
    ];

    runAiPredictionBtn.addEventListener('click', () => {
      runAiPredictionBtn.innerHTML = `<ion-icon name="sync-outline"></ion-icon> Analyzing Telemetry...`;

      setTimeout(() => {
        const team1Win = Math.floor(Math.random() * (68 - 52 + 1)) + 52;
        const team2Win = 100 - team1Win;
        const randomInsight = insights[Math.floor(Math.random() * insights.length)];

        document.getElementById('team1-prob').textContent = `${team1Win}%`;
        document.getElementById('team2-prob').textContent = `${team2Win}%`;
        document.getElementById('ai-prob-fill').style.width = `${team1Win}%`;
        document.getElementById('ai-pred-insight').textContent = `Insight: ${randomInsight}`;

        aiPredictionBox.classList.add('active');
        runAiPredictionBtn.innerHTML = `<ion-icon name="sparkles"></ion-icon> Refresh AI Prediction`;
      }, 650);
    });
  }

  /* =========================================
     AI FEATURE 2: GAMICS AI COACH CHATBOT
     ========================================= */
  const toggleAiChat = document.getElementById('toggle-ai-chat');
  const closeAiChat = document.getElementById('close-ai-chat');
  const aiChatWindow = document.getElementById('ai-chat-window');
  const aiChatForm = document.getElementById('ai-chat-form');
  const aiChatInput = document.getElementById('ai-chat-input');
  const aiChatMessages = document.getElementById('ai-chat-messages');

  if (toggleAiChat && aiChatWindow) {
    toggleAiChat.addEventListener('click', () => {
      aiChatWindow.classList.toggle('active');
    });

    closeAiChat.addEventListener('click', () => {
      aiChatWindow.classList.remove('active');
    });

    function appendChatMessage(text, sender) {
      const msgDiv = document.createElement('div');
      msgDiv.className = `ai-msg ${sender}`;
      msgDiv.innerHTML = text;
      aiChatMessages.appendChild(msgDiv);
      aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
    }

    function generateAIResponse(query) {
      const q = query.toLowerCase();

      // 1. Direct Add-to-Cart Actions via Chat
      if (q.includes('add controller') || q.includes('add xbox')) {
        addToCart({
          id: 'prod-2',
          name: 'Gears 5 Xbox Controller',
          price: 29.00,
          img: './assets/images/shop-img-2.jpg'
        });
        return `Done! I've added the <strong>Gears 5 Xbox Controller</strong> (₹29.00) to your Loot Cart.`;
      }
      if (q.includes('add gpu') || q.includes('add rtx') || q.includes('add graphics')) {
        addToCart({
          id: 'prod-3',
          name: 'GeForce RTX 2070',
          price: 29.00,
          img: './assets/images/shop-img-3.jpg'
        });
        return `Added <strong>GeForce RTX 2070</strong> (₹29.00) to your Loot Cart!`;
      }
      if (q.includes('add vr') || q.includes('add headset')) {
        addToCart({
          id: 'prod-4',
          name: 'Virtual Reality Smiled',
          price: 29.00,
          img: './assets/images/shop-img-4.jpg'
        });
        return `Added <strong>Virtual Reality Smiled VR-Box</strong> (₹29.00) to your Loot Cart!`;
      }
      if (q.includes('add shirt') || q.includes('add t-shirt')) {
        addToCart({
          id: 'prod-1',
          name: 'Women Black T-Shirt',
          price: 29.00,
          img: './assets/images/shop-img-1.jpg'
        });
        return `Added <strong>Women Black T-Shirt</strong> (₹29.00) to your Loot Cart!`;
      }

      // 2. Greetings & Identity
      if (q.match(/\b(hi|hello|hey|yo|sup|namaste)\b/)) {
        const userGreeting = currentUser ? `Welcome back, <strong>${currentUser.username}</strong>!` : `Hey Gamer!`;
        return `${userGreeting} Ready to dominate? Ask me about <strong>tournaments, entry fees, UPI payments, shop gear, or match predictions</strong>.`;
      }
      if (q.includes('who are you') || q.includes('what can you do')) {
        return `I'm <strong>Gamics AI Coach</strong>—your esports assistant. I can recommend games, predict live match winners, answer payment/refund queries, and add gear straight to your cart!`;
      }

      // 3. Game Recommendations & Platforms
      if (q.includes('free game') || q.includes('free entry')) {
        return `<strong>White Walker Daily</strong> (Zombie genre) has <strong>Free Entry</strong>! You can register right now in the <em>Latest Releases</em> section.`;
      }
      if (q.includes('game') || q.includes('suggest') || q.includes('recommend') || q.includes('play')) {
        return `Here are top picks for you:<br>• <strong>White Walker Daily</strong> (Zombie • Free Entry)<br>• <strong>Hunter Killer II</strong> (Adventure • ₹25.00)<br>• <strong>Cyberpunk Daily</strong> (Action • ₹25.00)<br>• <strong>Need for Speed</strong> & <strong>Egypt Hunting Gamers</strong> (PS5 & Xbox)`;
      }
      if (q.includes('platform') || q.includes('ps5') || q.includes('xbox') || q.includes('pc')) {
        return `Our released titles support <strong>PlayStation 5, Xbox, and PC</strong> cross-play lobbies.`;
      }

      // 4. Shop & Gear Q&A
      if (q.includes('gear') || q.includes('shop') || q.includes('product') || q.includes('hardware') || q.includes('price')) {
        return `In our <strong>Gaming Product Corner</strong>, all featured items are ₹29.00:<br>1. <strong>GeForce RTX 2070</strong> (Graphics)<br>2. <strong>Gears 5 Xbox Controller</strong><br>3. <strong>Virtual Reality Smiled</strong> (VR-Box)<br>4. <strong>Women Black T-Shirt</strong><br><em>Tip: Type "add controller" or "add rtx" to put it in your cart!</em>`;
      }

      // 5. Live Match & Odds Q&A
      if (q.includes('odds') || q.includes('win') || q.includes('live') || q.includes('tokyo') || q.includes('hunter')) {
        return `In the upcoming live clash (<strong>Tokyo Eagle vs NY Hunter7</strong> at 08:30), our Neural Engine gives <strong>Tokyo Eagle a 64% win probability</strong>. Click <em>Register Match</em> below the stream banner to join!`;
      }

      // 6. Tournament Rules & How to Join
      if (q.includes('tournament') || q.includes('rule') || q.includes('join') || q.includes('register')) {
        return `<strong>How to Join a Tournament:</strong><br>1. Login or use <strong>Google Sign-In</strong>.<br>2. Click <em>Register Match</em> on any free game or add a Tournament Pass to your cart.<br>3. Track all your registered matches in your <strong>Player Dashboard</strong>.`;
      }

      // 7. Payments, Checkout, Currency & Refunds
      if (q.includes('pay') || q.includes('upi') || q.includes('card') || q.includes('checkout') || q.includes('net banking')) {
        return `We support instant checkout in <strong>₹ (INR)</strong> via <strong>UPI / QR Code (GPay, PhonePe, Paytm)</strong>, <strong>Credit/Debit Cards</strong>, and <strong>Net Banking</strong> with 0% platform fee!`;
      }
      if (q.includes('refund') || q.includes('cancel') || q.includes('return')) {
        return `<strong>Refund Policy:</strong> Tournament entry passes can be cancelled up to 2 hours before match kickoff for a 100% refund. Hardware gear has a 7-day replacement guarantee.`;
      }

      // 8. Offers & Black Friday
      if (q.includes('offer') || q.includes('discount') || q.includes('black friday') || q.includes('sale')) {
        return `<strong>Exclusive Black Friday Offer:</strong> Enjoy special tournament passes and ₹29.00 flat pricing on select hardware for the next <strong>10 Days</strong>!`;
      }

      // 9. Account, Login & Dashboard
      if (q.includes('login') || q.includes('account') || q.includes('google') || q.includes('dashboard')) {
        return `Click <strong>Login</strong> in the top header to sign in with Email or <strong>Google Sign-In</strong>. Once logged in, click your Gamertag to open your <strong>Player Dashboard</strong> for receipts and tournament history.`;
      }

      // 10. Contact & Support
      if (q.includes('contact') || q.includes('support') || q.includes('email') || q.includes('phone') || q.includes('address')) {
        return `You can reach Gamics HQ at <strong>info@exemple.com</strong>, call <strong>+24 1245 654 235</strong>, or visit PO Box W75 Street lan West new queens.`;
      }

      // Fallback Response
      return `I'm not sure about that specific query, but I can help with:<br>• <strong>Game & Gear recommendations</strong><br>• <strong>Live match win predictions</strong><br>• <strong>UPI / Card payment & refund rules</strong><br>• <strong>Quick cart commands</strong> (e.g., <em>"add rtx"</em> or <em>"add vr"</em>)`;
    }

    aiChatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const userText = aiChatInput.value.trim();
      if (!userText) return;

      appendChatMessage(userText, 'user');
      aiChatInput.value = '';

      setTimeout(() => {
        const reply = generateAIResponse(userText);
        appendChatMessage(reply, 'bot');
      }, 450);
    });

    document.querySelectorAll('.ai-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const promptText = chip.dataset.prompt;
        appendChatMessage(promptText, 'user');
        setTimeout(() => {
          appendChatMessage(generateAIResponse(promptText), 'bot');
        }, 400);
      });
    });
  }