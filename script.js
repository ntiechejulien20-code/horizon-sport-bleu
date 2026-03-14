/* Horizon Sport Bleu - Script */

function initAutoScrollRows() {
  const rows = document.querySelectorAll(".auto-scroll-row");

  rows.forEach((row) => {
    const intervalMs = parseInt(row.dataset.interval, 10) || 1000;
    let intervalId = null;

    const start = () => {
      if (intervalId) return;
      intervalId = setInterval(() => {
        const firstCard = row.querySelector(".card");
        if (!firstCard) return;

        const gap = parseFloat(getComputedStyle(row).gap) || 16;
        const step = firstCard.getBoundingClientRect().width + gap;

        const maxScroll = row.scrollWidth - row.clientWidth;

        if (Math.abs(row.scrollLeft - maxScroll) < 1) {
          row.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          row.scrollBy({ left: step, behavior: "smooth" });
        }
      }, intervalMs);
    };

    const stop = () => {
      if (!intervalId) return;
      clearInterval(intervalId);
      intervalId = null;
    };

    row.addEventListener("mouseenter", stop);
    row.addEventListener("mouseleave", start);
    row.addEventListener("touchstart", stop, { passive: true });
    row.addEventListener("touchend", start);

    start();
  });
}

function initScrollProgress() {
  const progress = document.getElementById("scroll-progress");
  if (!progress) return;

  const update = () => {
    const scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
    const percent = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
    progress.style.width = `${Math.min(100, Math.max(0, percent))}%`;
  };

  document.addEventListener("scroll", update, { passive: true });
  update();
}

function initScrollReveal() {
  const elements = document.querySelectorAll("section");
  if (!elements.length) return;

  elements.forEach((el) => el.classList.add("scroll-animate"));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
        }
      });
    },
    {
      threshold: 0.2,
      rootMargin: "0px 0px -10% 0px",
    }
  );

  elements.forEach((el) => observer.observe(el));
}

function initProductSearch() {
  const input = document.getElementById("product-search");
  const list = document.getElementById("search-autocomplete");
  const cards = Array.from(document.querySelectorAll(".card[data-product-name]"));
  if (!input || !list || !cards.length) return;

  const products = cards.map((card) => ({
    name: card.dataset.productName || "",
    id: card.dataset.productId || "",
    card,
  }));

  const updateResults = (query) => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      list.innerHTML = "";
      list.classList.remove("is-open");
      cards.forEach((c) => (c.style.display = ""));
      return;
    }

    const matches = products
      .filter((product) => product.name.toLowerCase().includes(normalized))
      .slice(0, 6);

    list.innerHTML = matches
      .map(
        (p) =>
          `<li role="option" class="autocomplete-item" data-product-id="${p.id}"><strong>${p.name}</strong></li>`
      )
      .join("");

    list.classList.toggle("is-open", matches.length > 0);

    cards.forEach((c) => {
      const name = (c.dataset.productName || "").toLowerCase();
      c.style.display = name.includes(normalized) ? "" : "none";
    });
  };

  input.addEventListener("input", (event) => {
    updateResults(event.target.value);
  });

  input.addEventListener("keydown", (event) => {
    const items = Array.from(list.querySelectorAll(".autocomplete-item"));
    if (!items.length) return;

    const currentIndex = items.findIndex((item) => item.getAttribute("aria-selected") === "true");
    let nextIndex = -1;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      nextIndex = currentIndex + 1;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      nextIndex = currentIndex - 1;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const active = items.find((item) => item.getAttribute("aria-selected") === "true");
      if (active) {
        const productId = active.dataset.productId;
        const targetCard = cards.find((c) => c.dataset.productId === productId);
        if (targetCard) {
          targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
          targetCard.classList.add("highlight");
          setTimeout(() => targetCard.classList.remove("highlight"), 1200);
        }
        list.classList.remove("is-open");
      }
      return;
    }

    if (nextIndex >= 0) {
      if (currentIndex >= 0) items[currentIndex].removeAttribute("aria-selected");
      if (nextIndex >= items.length) nextIndex = 0;
      if (nextIndex < 0) nextIndex = items.length - 1;
      items[nextIndex].setAttribute("aria-selected", "true");
      items[nextIndex].scrollIntoView({ block: "nearest" });
    }
  });

  list.addEventListener("click", (event) => {
    const target = event.target.closest(".autocomplete-item");
    if (!target) return;
    const productId = target.dataset.productId;
    const targetCard = cards.find((c) => c.dataset.productId === productId);
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
      targetCard.classList.add("highlight");
      setTimeout(() => targetCard.classList.remove("highlight"), 1200);
    }
    list.classList.remove("is-open");
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".search-bar")) {
      list.classList.remove("is-open");
    }
  });
}

function formatPriceFCFA(value) {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

function getCart() {
  try {
    const stored = localStorage.getItem("horizonCart");
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function setCart(cart) {
  localStorage.setItem("horizonCart", JSON.stringify(cart));
}

function updateCartCount() {
  const countEl = document.getElementById("cart-count");
  const cart = getCart();
  const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (countEl) countEl.textContent = totalQty;
}

function renderCartDrawer() {
  const drawer = document.getElementById("cart-drawer");
  const itemsContainer = document.getElementById("cart-items");
  const totalEl = document.getElementById("cart-total");
  if (!drawer || !itemsContainer || !totalEl) return;

  const cart = getCart();
  itemsContainer.innerHTML = "";

  if (!cart.length) {
    itemsContainer.innerHTML = '<p class="cart-empty">Votre panier est vide.</p>';
    totalEl.textContent = "0";
    return;
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  totalEl.textContent = formatPriceFCFA(total);

  cart.forEach((item) => {
    const row = document.createElement("div");
    row.className = "cart-item";
    row.innerHTML = `
      <img src="${item.image}" alt="${item.name}" />
      <div class="cart-item-info">
        <h4>${item.name}</h4>
        <span>${formatPriceFCFA(item.price)} FCFA</span>
      </div>
      <div class="cart-item-actions">
        <button type="button" class="cart-qty" data-action="decrease" data-id="${item.id}">-</button>
        <span>${item.quantity}</span>
        <button type="button" class="cart-qty" data-action="increase" data-id="${item.id}">+</button>
        <button type="button" class="cart-remove" data-id="${item.id}">Supprimer</button>
      </div>
    `;

    itemsContainer.appendChild(row);
  });
}

function addToCart(item) {
  const cart = getCart();
  const existing = cart.find((p) => p.id === item.id);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ ...item, quantity: 1 });
  }
  setCart(cart);
  updateCartCount();
  renderCartDrawer();
}

function removeFromCart(id) {
  const cart = getCart().filter((item) => item.id !== id);
  setCart(cart);
  updateCartCount();
  renderCartDrawer();
}

function changeCartQuantity(id, delta) {
  const cart = getCart();
  const item = cart.find((i) => i.id === id);
  if (!item) return;
  item.quantity = Math.max(1, item.quantity + delta);
  setCart(cart);
  updateCartCount();
  renderCartDrawer();
}

function openCart() {
  document.getElementById("cart-drawer")?.classList.add("is-open");
  document.getElementById("cart-overlay")?.classList.add("is-open");
  renderCartDrawer();
}

function closeCart() {
  document.getElementById("cart-drawer")?.classList.remove("is-open");
  document.getElementById("cart-overlay")?.classList.remove("is-open");
}

function initCart() {
  updateCartCount();

  document.body.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    if (target.matches(".add-to-cart")) {
      const card = target.closest(".card");
      if (!card) return;
      const item = {
        id: card.dataset.productId,
        name: card.dataset.productName,
        price: Number(card.dataset.productPrice),
        image: card.dataset.productImage,
      };
      addToCart(item);
      return;
    }

    if (target.matches("#cart-toggle")) {
      openCart();
      return;
    }

    if (target.matches("#cart-close") || target.matches("#cart-overlay")) {
      closeCart();
      return;
    }

    if (target.matches(".cart-remove")) {
      removeFromCart(target.dataset.id);
      return;
    }

    if (target.matches(".cart-qty")) {
      const id = target.dataset.id;
      const action = target.dataset.action;
      if (action === "increase") changeCartQuantity(id, 1);
      if (action === "decrease") changeCartQuantity(id, -1);
    }

    if (target.matches("#checkout-btn")) {
      const cart = getCart();
      if (!cart.length) {
        alert("Votre panier est vide.");
        return;
      }

      const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const lines = [
        "Bonjour, voici ma commande :",
        ...cart.map((item) => `- ${item.quantity} × ${item.name} (${formatPriceFCFA(item.price)} FCFA)`),
        `Total : ${formatPriceFCFA(total)} FCFA`,
      ];

      const message = encodeURIComponent(lines.join("\n"));
      const phone = "237689786064";
      const url = `https://wa.me/${phone}?text=${message}`;

      if (confirm("Vous allez envoyer votre commande via WhatsApp. Continuer ?")) {
        window.open(url, "_blank");
        setCart([]);
        updateCartCount();
        renderCartDrawer();
        closeCart();
      }
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initAutoScrollRows();
  initScrollProgress();
  initScrollReveal();
  initProductSearch();
  initCart();
});
