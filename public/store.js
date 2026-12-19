import {
  initFirebase,
  collection,
  doc,
  query,
  where,
  limit,
  getDoc,
  getDocs,
  handleFirestoreError,
  OperationType,
  rupiah,
  safeImageUrl,
  sortProducts,
  isQuotaError,
  SEED_PRODUCTS,
  DEFAULT_CONTACT,
  normalizeWhatsapp,
  formatWhatsappDisplay,
  buildMapsUrl,
  buildSocialUrl,
} from '/assets/firebase-client.js';

const FALLBACK_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='400' viewBox='0 0 600 400'%3E%3Crect fill='%23eef2f7' width='600' height='400'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%238491a1' font-family='sans-serif' font-size='20'%3EGambar tidak tersedia%3C/text%3E%3C/svg%3E";

const DEMO_FALLBACK_PRODUCTS = SEED_PRODUCTS.map((item, idx) => ({
  id: `demo-${idx + 1}`,
  ...item,
}));

let activeContact = { ...DEFAULT_CONTACT };
let products = [...DEMO_FALLBACK_PRODUCTS];
let cart = [];
let toastTimer = null;

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function toast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
}

function renderContact(data) {
  activeContact = {
    ...DEFAULT_CONTACT,
    ...data,
    whatsapp: normalizeWhatsapp(data?.whatsapp || DEFAULT_CONTACT.whatsapp),
  };

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };
  const setHref = (id, url) => {
    const el = document.getElementById(id);
    if (el) el.href = url;
  };

  setText('contactStoreName', activeContact.storeName);
  setText('contactAddress', activeContact.address);
  setText('contactMapsName', activeContact.mapsName);
  setHref(
    'contactMapsLink',
    buildMapsUrl(activeContact.mapsName, activeContact.address, activeContact.mapsUrl)
  );

  setText('contactWhatsapp', formatWhatsappDisplay(activeContact.whatsapp));
  setHref(
    'contactWhatsappLink',
    `https://wa.me/${activeContact.whatsapp}?text=${encodeURIComponent(
      `Halo ${activeContact.storeName}, saya ingin bertanya tentang kaos custom.`
    )}`
  );

  setText('contactInstagram', activeContact.instagram);
  setHref('contactInstagramLink', buildSocialUrl('instagram', activeContact.instagram));

  setText('contactTiktok', activeContact.tiktok);
  setHref('contactTiktokLink', buildSocialUrl('tiktok', activeContact.tiktok));

  setText('contactFacebook', activeContact.facebook);
  setHref('contactFacebookLink', buildSocialUrl('facebook', activeContact.facebook));
}

function setStoreMessage(title, subtitle, showAdminLink = false) {
  const grid = document.getElementById('productGrid');
  if (!grid) return;
  grid.replaceChildren();
  const box = createEl('div', 'store-state');
  box.style.gridColumn = '1 / -1';
  box.style.textAlign = 'center';
  box.style.padding = '48px 20px';
  box.style.border = '1px dashed #d5e0ec';
  box.style.borderRadius = '19px';
  box.style.background = '#f8fbff';
  box.style.color = '#596a7e';

  const heading = createEl('h3', '', title);
  heading.style.margin = '0 0 8px';
  heading.style.color = '#102b50';
  heading.style.fontSize = '18px';
  box.appendChild(heading);

  const desc = createEl('p', '', subtitle);
  desc.style.margin = '0';
  desc.style.fontSize = '14px';
  box.appendChild(desc);

  if (showAdminLink) {
    const link = createEl('a', 'btn btn-primary', 'Buka Halaman Admin');
    link.href = '/admin';
    link.style.marginTop = '18px';
    box.appendChild(link);
  }

  grid.appendChild(box);
}

function renderProducts() {
  const grid = document.getElementById('productGrid');
  if (!grid) return;
  if (!products.length) {
    setStoreMessage(
      'Belum ada produk aktif',
      'Tambahkan atau muat katalog awal melalui halaman Admin untuk menampilkannya di toko.',
      true
    );
    return;
  }

  const fragment = document.createDocumentFragment();
  products.forEach((p) => {
    const card = createEl('article', 'product-card');

    const imgWrap = createEl('div', 'product-image');
    const img = document.createElement('img');
    const safeSrc = safeImageUrl(p.image);
    img.src = safeSrc || FALLBACK_SVG;
    img.alt = p.name;
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      img.src = FALLBACK_SVG;
    });
    imgWrap.appendChild(img);
    imgWrap.appendChild(createEl('span', 'product-badge', p.badge));
    card.appendChild(imgWrap);

    const info = createEl('div', 'product-info');
    info.appendChild(createEl('h3', '', p.name));
    info.appendChild(createEl('p', 'product-desc', p.desc));

    const priceRow = createEl('div');
    priceRow.appendChild(createEl('span', 'price', rupiah(p.price)));
    if (typeof p.oldPrice === 'number' && p.oldPrice > 0) {
      priceRow.appendChild(createEl('span', 'old-price', rupiah(p.oldPrice)));
    }
    info.appendChild(priceRow);

    const bottom = createEl('div', 'product-bottom');
    const label = createEl('span', '', 'Harga per pcs');
    label.style.fontSize = '11px';
    label.style.color = '#8491a1';
    bottom.appendChild(label);

    const addBtn = createEl('button', 'add-btn', '+');
    addBtn.type = 'button';
    addBtn.setAttribute('aria-label', `Tambah ${p.name}`);
    addBtn.addEventListener('click', () => addToCart(p.id));
    bottom.appendChild(addBtn);

    info.appendChild(bottom);
    card.appendChild(info);
    fragment.appendChild(card);
  });

  grid.replaceChildren(fragment);
}

function addToCart(id) {
  const product = products.find((p) => p.id === id);
  if (!product) return;
  const found = cart.find((x) => x.id === id);
  if (found) found.qty += 1;
  else cart.push({ ...product, qty: 1 });
  renderCart();
  toast('Produk ditambahkan ke keranjang');
}

function changeQty(id, delta) {
  const item = cart.find((x) => x.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter((x) => x.id !== id);
  renderCart();
}

function removeItem(id) {
  cart = cart.filter((x) => x.id !== id);
  renderCart();
}

function total() {
  return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
}

function renderCart() {
  const countEl = document.getElementById('cartCount');
  const totalEl = document.getElementById('cartTotal');
  const area = document.getElementById('cartItems');
  const checkoutTotal = document.getElementById('checkoutTotal');
  const checkoutItems = document.getElementById('checkoutItems');

  if (countEl) countEl.textContent = String(cart.reduce((s, x) => s + x.qty, 0));
  if (totalEl) totalEl.textContent = rupiah(total());

  if (area) {
    if (!cart.length) {
      const empty = createEl('div', 'empty-cart');
      const icon = createEl('div', '', '🛍️');
      icon.style.fontSize = '38px';
      icon.style.marginBottom = '12px';
      empty.appendChild(icon);
      empty.appendChild(document.createTextNode('Keranjangmu masih kosong.'));
      empty.appendChild(document.createElement('br'));
      empty.appendChild(document.createTextNode('Yuk, pilih kaos favoritmu!'));
      area.replaceChildren(empty);
    } else {
      const fragment = document.createDocumentFragment();
      cart.forEach((x) => {
        const row = createEl('div', 'cart-item');

        const img = document.createElement('img');
        img.src = safeImageUrl(x.image) || FALLBACK_SVG;
        img.alt = x.name;
        img.addEventListener('error', () => {
          img.src = FALLBACK_SVG;
        });
        row.appendChild(img);

        const body = createEl('div');
        body.appendChild(createEl('h4', '', x.name));
        body.appendChild(createEl('small', '', `${rupiah(x.price)} / pcs`));

        const qty = createEl('div', 'qty');
        const decBtn = createEl('button', '', '−');
        decBtn.type = 'button';
        decBtn.setAttribute('aria-label', `Kurangi ${x.name}`);
        decBtn.addEventListener('click', () => changeQty(x.id, -1));

        const qtyVal = createEl('span', '', String(x.qty));

        const incBtn = createEl('button', '', '+');
        incBtn.type = 'button';
        incBtn.setAttribute('aria-label', `Tambah jumlah ${x.name}`);
        incBtn.addEventListener('click', () => changeQty(x.id, 1));

        qty.append(decBtn, qtyVal, incBtn);
        body.appendChild(qty);
        row.appendChild(body);

        const removeBtn = createEl('button', 'remove', '×');
        removeBtn.type = 'button';
        removeBtn.setAttribute('aria-label', `Hapus ${x.name}`);
        removeBtn.addEventListener('click', () => removeItem(x.id));
        row.appendChild(removeBtn);

        fragment.appendChild(row);
      });
      area.replaceChildren(fragment);
    }
  }

  if (checkoutTotal) checkoutTotal.textContent = rupiah(total());
  if (checkoutItems) {
    checkoutItems.textContent = cart.map((x) => `${x.name} (${x.qty} pcs)`).join(' · ');
  }
}

function toggleMobileMenu() {
  const nav = document.getElementById('mainNav');
  const btn = document.getElementById('menuToggle');
  if (!nav || !btn) return;
  const isOpen = nav.classList.toggle('open');
  btn.setAttribute('aria-expanded', String(isOpen));
  btn.setAttribute('aria-label', isOpen ? 'Tutup menu' : 'Buka menu');
  btn.textContent = isOpen ? '×' : '☰';
}

function closeMobileMenu() {
  const nav = document.getElementById('mainNav');
  const btn = document.getElementById('menuToggle');
  if (!nav || !btn) return;
  nav.classList.remove('open');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-label', 'Buka menu');
  btn.textContent = '☰';
}

function openCart() {
  document.getElementById('overlay')?.classList.add('show');
  document.getElementById('cartDrawer')?.classList.add('show');
}

function closeCart() {
  document.getElementById('overlay')?.classList.remove('show');
  document.getElementById('cartDrawer')?.classList.remove('show');
}

function startCheckout() {
  if (!cart.length) {
    toast('Keranjang masih kosong');
    return;
  }
  closeCart();
  document.getElementById('checkoutModal')?.classList.add('show');
}

function openCheckoutFromHero() {
  if (!cart.length) {
    const text = `Halo ${activeContact.storeName}, saya ingin konsultasi tentang kaos custom. Mohon info produk, harga, dan proses pemesanan.`;
    window.open(
      `https://wa.me/${activeContact.whatsapp}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener'
    );
    return;
  }
  startCheckout();
}

function closeCheckout() {
  document.getElementById('checkoutModal')?.classList.remove('show');
}

async function loadPublicData() {
  // Show ready-to-demo catalog & default contact immediately while live Firestore data loads
  renderProducts();
  renderContact(DEFAULT_CONTACT);

  try {
    const { db } = await initFirebase();

    const productsPromise = getDocs(
      query(collection(db, 'products'), where('active', '==', true), limit(50))
    );
    const contactPromise = getDoc(doc(db, 'settings', 'contact'));

    const [productsRes, contactRes] = await Promise.allSettled([productsPromise, contactPromise]);

    if (productsRes.status === 'fulfilled') {
      const liveProducts = sortProducts(
        productsRes.value.docs.map((d) => ({ id: d.id, ...d.data() }))
      );
      if (liveProducts.length > 0) {
        products = liveProducts;
        renderProducts();
      }
    } else if (!isQuotaError(productsRes.reason)) {
      try {
        handleFirestoreError(productsRes.reason, OperationType.LIST, 'products');
      } catch {
        // Structured error already logged
      }
    }

    if (contactRes.status === 'fulfilled') {
      if (contactRes.value.exists()) {
        renderContact(contactRes.value.data());
      }
    } else if (!isQuotaError(contactRes.reason)) {
      try {
        handleFirestoreError(contactRes.reason, OperationType.GET, 'settings/contact');
      } catch {
        // Structured error already logged
      }
    }
  } catch (error) {
    console.warn('Menggunakan data demo bawaan karena layanan data belum merespons.', error);
  }
}

window.openCart = openCart;
window.closeCart = closeCart;
window.startCheckout = startCheckout;
window.openCheckoutFromHero = openCheckoutFromHero;
window.closeCheckout = closeCheckout;
window.toggleMobileMenu = toggleMobileMenu;
window.closeMobileMenu = closeMobileMenu;

document.addEventListener('click', (e) => {
  const nav = document.getElementById('mainNav');
  const btn = document.getElementById('menuToggle');
  if (nav && btn && !nav.contains(e.target) && !btn.contains(e.target)) {
    closeMobileMenu();
  }
});

document.getElementById('checkoutModal')?.addEventListener('click', (e) => {
  if (e.target && e.target.id === 'checkoutModal') closeCheckout();
});

document.getElementById('checkoutForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!cart.length) {
    closeCheckout();
    toast('Keranjang masih kosong');
    return;
  }
  const val = (id) => document.getElementById(id)?.value.trim() ?? '';
  const lines = cart
    .map((x, i) => `${i + 1}. ${x.name} — ${x.qty} pcs x ${rupiah(x.price)} = ${rupiah(x.qty * x.price)}`)
    .join('\n');
  const message = `Halo ${activeContact.storeName}, saya ingin memesan:\n\n${lines}\n\n*Subtotal: ${rupiah(total())}*\n\n*DATA PEMBELI*\nNama: ${val('buyerName')}\nWhatsApp: ${val('buyerPhone')}\nEmail: ${val('buyerEmail') || '-'}\nKota: ${val('buyerCity')}\nAlamat: ${val('buyerAddress')}\nUkuran: ${val('shirtSize')}\nWarna: ${val('shirtColor')}\nJenis sablon: ${val('printType')}\nPembayaran: ${val('payment')}\nCatatan: ${val('buyerNote') || '-'}\n\nMohon info ketersediaan, ongkir, dan proses selanjutnya. Terima kasih.`;
  window.open(
    `https://wa.me/${activeContact.whatsapp}?text=${encodeURIComponent(message)}`,
    '_blank',
    'noopener'
  );
});

renderCart();
loadPublicData();
