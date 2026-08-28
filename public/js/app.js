(function () {
  const tg = window.Telegram ? window.Telegram.WebApp : null;

  const THEME_VAR_MAP = {
    bg_color: "--tg-theme-bg-color",
    text_color: "--tg-theme-text-color",
    hint_color: "--tg-theme-hint-color",
    link_color: "--tg-theme-link-color",
    button_color: "--tg-theme-button-color",
    button_text_color: "--tg-theme-button-text-color",
    secondary_bg_color: "--tg-theme-secondary-bg-color"
  };

  function applyTheme() {
    if (!tg) return;
    const params = tg.themeParams || {};
    Object.entries(THEME_VAR_MAP).forEach(([key, cssVar]) => {
      if (params[key]) document.documentElement.style.setProperty(cssVar, params[key]);
    });
    if (tg.setHeaderColor) tg.setHeaderColor("secondary_bg_color");
    if (tg.setBackgroundColor && params.bg_color) tg.setBackgroundColor(params.bg_color);
  }

  if (tg) {
    tg.ready();
    tg.expand();
    applyTheme();
    tg.onEvent("themeChanged", applyTheme);
  }

  let CATALOG = null;
  const cart = {}; // { productId: qty }
  let deliveryType = "pickup";

  const categoriesEl = document.getElementById("categories");
  const productListEl = document.getElementById("product-list");
  const bannerImg = document.getElementById("banner-img");
  const vkLink = document.getElementById("vk-link");

  const cartBtn = document.getElementById("cart-btn");
  const cartCountEl = document.getElementById("cart-count");
  const cartTotalEl = document.getElementById("cart-total");
  const cartOverlay = document.getElementById("cart-overlay");
  const cartItemsEl = document.getElementById("cart-items");
  const cartSummaryTotalEl = document.getElementById("cart-summary-total");
  const cartCloseBtn = document.getElementById("cart-close");
  const toCheckoutBtn = document.getElementById("to-checkout-btn");

  const checkoutOverlay = document.getElementById("checkout-overlay");
  const checkoutClose = document.getElementById("checkout-close");
  const checkoutForm = document.getElementById("checkout-form");
  const checkoutTotalEl = document.getElementById("checkout-total");
  const nameInput = document.getElementById("f-name");
  const phoneInput = document.getElementById("f-phone");
  const addressField = document.getElementById("address-field");
  const addressInput = document.getElementById("f-address");
  const commentInput = document.getElementById("f-comment");
  const requestContactBtn = document.getElementById("request-contact-btn");
  const toggleBtns = document.querySelectorAll(".toggle-btn");

  let activeCategory = "all";

  function formatPrice(value) {
    return value.toLocaleString("ru-RU") + " ₽";
  }

  function findProduct(id) {
    return CATALOG.products.find((p) => p.id === id);
  }

  function saveCart() {
    try {
      localStorage.setItem("vkusnoedem_cart", JSON.stringify(cart));
    } catch (e) {}
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem("vkusnoedem_cart");
      if (raw) Object.assign(cart, JSON.parse(raw));
    } catch (e) {}
  }

  function renderBrand() {
    if (CATALOG.brand && CATALOG.brand.banner) {
      bannerImg.src = CATALOG.brand.banner;
      bannerImg.alt = CATALOG.brand.name || "";
    }
    document.title = (CATALOG.brand && CATALOG.brand.name) || document.title;

    const vkUrl = CATALOG.brand && CATALOG.brand.vk;
    if (vkUrl) {
      vkLink.href = vkUrl;
      vkLink.hidden = false;
      vkLink.addEventListener("click", (e) => {
        if (tg && tg.openLink) {
          e.preventDefault();
          tg.openLink(vkUrl);
        }
      });
    }
  }

  function renderCategories() {
    const chips = [{ id: "all", title: "Все" }, ...CATALOG.categories];
    categoriesEl.innerHTML = "";
    chips.forEach((cat) => {
      const btn = document.createElement("button");
      btn.className = "category-chip" + (cat.id === activeCategory ? " active" : "");
      btn.textContent = cat.title;
      btn.addEventListener("click", () => {
        activeCategory = cat.id;
        renderCategories();
        renderProducts();
      });
      categoriesEl.appendChild(btn);
    });
  }

  function renderProducts() {
    const items = CATALOG.products.filter(
      (p) => activeCategory === "all" || p.category === activeCategory
    );
    productListEl.innerHTML = "";
    items.forEach((product) => {
      const card = document.createElement("div");
      card.className = "product-card";

      const img = document.createElement("img");
      img.src = product.photo;
      img.alt = product.name;
      img.loading = "lazy";
      card.appendChild(img);

      const info = document.createElement("div");
      info.className = "product-info";

      const name = document.createElement("div");
      name.className = "product-name";
      name.textContent = product.name;
      info.appendChild(name);

      if (product.description) {
        const desc = document.createElement("div");
        desc.className = "product-desc";
        desc.textContent = product.description;
        info.appendChild(desc);
      }

      const price = document.createElement("div");
      price.className = "product-price";
      price.textContent = formatPrice(product.price);
      info.appendChild(price);

      const actions = document.createElement("div");
      actions.className = "product-actions";
      renderProductActions(actions, product);
      info.appendChild(actions);

      card.appendChild(info);
      productListEl.appendChild(card);
    });
  }

  function renderProductActions(container, product) {
    container.innerHTML = "";
    const qty = cart[product.id] || 0;

    if (qty === 0) {
      const btn = document.createElement("button");
      btn.className = "add-btn";
      btn.textContent = "Добавить в корзину";
      btn.addEventListener("click", () => {
        changeQty(product.id, 1);
        renderProductActions(container, product);
      });
      container.appendChild(btn);
    } else {
      const control = document.createElement("div");
      control.className = "qty-control";

      const minus = document.createElement("button");
      minus.textContent = "−";
      minus.addEventListener("click", () => {
        changeQty(product.id, -1);
        renderProductActions(container, product);
      });

      const span = document.createElement("span");
      span.textContent = qty;

      const plus = document.createElement("button");
      plus.textContent = "+";
      plus.addEventListener("click", () => {
        changeQty(product.id, 1);
        renderProductActions(container, product);
      });

      control.appendChild(minus);
      control.appendChild(span);
      control.appendChild(plus);
      container.appendChild(control);
    }
  }

  function changeQty(productId, delta) {
    const current = cart[productId] || 0;
    const next = current + delta;
    if (next <= 0) {
      delete cart[productId];
    } else {
      cart[productId] = next;
    }
    saveCart();
    updateCartWidget();
  }

  function cartTotals() {
    let count = 0;
    let total = 0;
    Object.keys(cart).forEach((id) => {
      const product = findProduct(id);
      if (!product) return;
      count += cart[id];
      total += cart[id] * product.price;
    });
    return { count, total };
  }

  function updateCartWidget() {
    const { count, total } = cartTotals();
    cartCountEl.textContent = count;
    cartTotalEl.textContent = formatPrice(total);
    cartBtn.hidden = count === 0;

    if (tg) {
      if (count > 0) {
        tg.MainButton.setText(`Оформить заказ • ${formatPrice(total)}`);
        tg.MainButton.show();
        tg.MainButton.onClick(openCheckout);
      } else {
        tg.MainButton.hide();
      }
    }

    if (!cartOverlay.hidden) renderCartSheet();
    if (!checkoutOverlay.hidden) checkoutTotalEl.textContent = formatPrice(total);
  }

  function renderCartSheet() {
    const ids = Object.keys(cart);
    cartItemsEl.innerHTML = "";

    if (ids.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-cart";
      empty.textContent = "Корзина пуста";
      cartItemsEl.appendChild(empty);
    } else {
      ids.forEach((id) => {
        const product = findProduct(id);
        if (!product) return;
        const qty = cart[id];

        const row = document.createElement("div");
        row.className = "cart-item";

        const img = document.createElement("img");
        img.src = product.photo;
        img.alt = product.name;
        row.appendChild(img);

        const info = document.createElement("div");
        info.className = "cart-item-info";
        const name = document.createElement("div");
        name.className = "cart-item-name";
        name.textContent = product.name;
        const price = document.createElement("div");
        price.className = "cart-item-price";
        price.textContent = `${formatPrice(product.price)} × ${qty} = ${formatPrice(product.price * qty)}`;
        info.appendChild(name);
        info.appendChild(price);
        row.appendChild(info);

        const control = document.createElement("div");
        control.className = "qty-control";
        const minus = document.createElement("button");
        minus.textContent = "−";
        minus.addEventListener("click", () => {
          changeQty(id, -1);
          renderCartSheet();
          renderProducts();
        });
        const span = document.createElement("span");
        span.textContent = qty;
        const plus = document.createElement("button");
        plus.textContent = "+";
        plus.addEventListener("click", () => {
          changeQty(id, 1);
          renderCartSheet();
          renderProducts();
        });
        control.appendChild(minus);
        control.appendChild(span);
        control.appendChild(plus);
        row.appendChild(control);

        cartItemsEl.appendChild(row);
      });
    }

    const { total } = cartTotals();
    cartSummaryTotalEl.textContent = formatPrice(total);
  }

  function openCart() {
    renderCartSheet();
    cartOverlay.hidden = false;
  }

  function closeCart() {
    cartOverlay.hidden = true;
  }

  function openCheckout() {
    const { count, total } = cartTotals();
    if (count === 0) return;
    closeCart();
    checkoutTotalEl.textContent = formatPrice(total);
    checkoutOverlay.hidden = false;
    if (tg) tg.MainButton.hide();
  }

  function closeCheckout() {
    checkoutOverlay.hidden = true;
    updateCartWidget();
  }

  function prefillFromTelegram() {
    const user = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
    if (user) {
      nameInput.value = [user.first_name, user.last_name].filter(Boolean).join(" ");
    }
  }

  function setDeliveryType(value) {
    deliveryType = value;
    toggleBtns.forEach((btn) => btn.classList.toggle("active", btn.dataset.value === value));
    addressField.hidden = value !== "delivery";
    addressInput.required = value === "delivery";
  }

  async function submitOrder(event) {
    event.preventDefault();
    const { count } = cartTotals();
    if (count === 0) return;

    if (deliveryType === "delivery" && !addressInput.value.trim()) {
      addressInput.focus();
      return;
    }

    const payload = {
      initData: tg ? tg.initData : "",
      items: Object.keys(cart).map((id) => ({ id, qty: cart[id] })),
      customer: {
        name: nameInput.value.trim(),
        phone: phoneInput.value.trim(),
        delivery_type: deliveryType,
        address: addressInput.value.trim(),
        comment: commentInput.value.trim()
      }
    };

    const submitBtn = checkoutForm.querySelector("button[type=submit]");
    submitBtn.disabled = true;
    submitBtn.textContent = "Отправляем...";

    try {
      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(await res.text());

      Object.keys(cart).forEach((id) => delete cart[id]);
      saveCart();
      updateCartWidget();

      if (tg) {
        tg.showPopup({ title: "Заказ оформлен", message: "Чек придёт вам в этот чат с ботом." }, () => tg.close());
      } else {
        alert("Заказ оформлен! Проверьте чат с ботом.");
        closeCheckout();
      }
    } catch (err) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Подтвердить заказ";
      if (tg) {
        tg.showPopup({ title: "Не получилось отправить заказ", message: "Попробуйте ещё раз через минуту." });
      } else {
        alert("Не получилось отправить заказ, попробуйте ещё раз.");
      }
    }
  }

  function setupRequestContact() {
    if (!tg || !tg.requestContact) {
      requestContactBtn.hidden = true;
      return;
    }
    requestContactBtn.addEventListener("click", () => {
      tg.requestContact((sent, response) => {
        const contact = sent && response && response.responseUnsafe && response.responseUnsafe.contact;
        if (contact) {
          phoneInput.value = contact.phone_number;
          if (!nameInput.value) {
            nameInput.value = [contact.first_name, contact.last_name].filter(Boolean).join(" ");
          }
        }
      });
    });
  }

  cartBtn.addEventListener("click", openCart);
  cartCloseBtn.addEventListener("click", closeCart);
  toCheckoutBtn.addEventListener("click", openCheckout);
  cartOverlay.addEventListener("click", (e) => {
    if (e.target === cartOverlay) closeCart();
  });

  checkoutClose.addEventListener("click", closeCheckout);
  checkoutOverlay.addEventListener("click", (e) => {
    if (e.target === checkoutOverlay) closeCheckout();
  });
  checkoutForm.addEventListener("submit", submitOrder);
  toggleBtns.forEach((btn) => btn.addEventListener("click", () => setDeliveryType(btn.dataset.value)));

  async function init() {
    const res = await fetch("/api/catalog");
    CATALOG = await res.json();

    loadCart();
    renderBrand();
    renderCategories();
    renderProducts();
    updateCartWidget();
    prefillFromTelegram();
    setDeliveryType("pickup");
    setupRequestContact();
  }

  init();
})();
