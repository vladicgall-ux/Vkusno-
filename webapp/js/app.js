(function () {
  const tg = window.Telegram ? window.Telegram.WebApp : null;
  if (tg) {
    tg.ready();
    tg.expand();
  }

  const cart = {}; // { productId: qty }

  const categoriesEl = document.getElementById("categories");
  const productListEl = document.getElementById("product-list");
  const cartBtn = document.getElementById("cart-btn");
  const cartCountEl = document.getElementById("cart-count");
  const cartTotalEl = document.getElementById("cart-total");
  const cartOverlay = document.getElementById("cart-overlay");
  const cartItemsEl = document.getElementById("cart-items");
  const cartSummaryTotalEl = document.getElementById("cart-summary-total");
  const cartCloseBtn = document.getElementById("cart-close");
  const checkoutBtn = document.getElementById("checkout-btn");
  const bannerImg = document.getElementById("banner-img");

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
        tg.MainButton.onClick(submitOrder);
      } else {
        tg.MainButton.hide();
      }
    }

    if (!cartOverlay.hidden) {
      renderCartSheet();
    }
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

  function submitOrder() {
    const { count, total } = cartTotals();
    if (count === 0) return;

    const order = {
      items: Object.keys(cart).map((id) => {
        const product = findProduct(id);
        return {
          id,
          name: product.name,
          price: product.price,
          qty: cart[id]
        };
      }),
      total
    };

    if (tg && tg.sendData) {
      tg.sendData(JSON.stringify(order));
      tg.close();
    } else {
      alert("Заказ оформлен на сумму " + formatPrice(total) + "\n(откройте приложение через Telegram-бота, чтобы заказ ушёл в бот)");
    }
  }

  cartBtn.addEventListener("click", openCart);
  cartCloseBtn.addEventListener("click", closeCart);
  checkoutBtn.addEventListener("click", submitOrder);
  cartOverlay.addEventListener("click", (e) => {
    if (e.target === cartOverlay) closeCart();
  });

  loadCart();
  renderBrand();
  renderCategories();
  renderProducts();
  updateCartWidget();
})();
