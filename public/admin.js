import {
  initFirebase,
  onAuthStateChanged,
  signInWithGoogle,
  logOut,
  checkIsAdminUser,
  collection,
  doc,
  query,
  limit,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  handleFirestoreError,
  OperationType,
  isQuotaError,
  rupiah,
  safeImageUrl,
  validateProductInput,
  validateContactInput,
  sortProducts,
  SEED_PRODUCTS,
  DEFAULT_CONTACT,
  formatWhatsappDisplay,
} from '/assets/firebase-client.js';

const FALLBACK_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Crect fill='%23eef2f7' width='120' height='120'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%238491a1' font-family='sans-serif' font-size='12'%3ENo Img%3C/text%3E%3C/svg%3E";

const el = {
  loadingView: document.getElementById('loadingView'),
  loginView: document.getElementById('loginView'),
  unauthorizedView: document.getElementById('unauthorizedView'),
  dashboardView: document.getElementById('dashboardView'),
  dashboardTitle: document.getElementById('dashboardTitle'),
  dashboardSubtitle: document.getElementById('dashboardSubtitle'),
  productHeadActions: document.getElementById('productHeadActions'),
  tabProducts: document.getElementById('tabProducts'),
  tabContact: document.getElementById('tabContact'),
  productsTabPanel: document.getElementById('productsTabPanel'),
  contactTabPanel: document.getElementById('contactTabPanel'),
  demoNotice: document.getElementById('demoNotice'),
  noticeSeedBtn: document.getElementById('noticeSeedBtn'),
  userControls: document.getElementById('userControls'),
  userEmail: document.getElementById('userEmail'),
  unauthEmail: document.getElementById('unauthEmail'),
  loginBtn: document.getElementById('loginBtn'),
  loginError: document.getElementById('loginError'),
  logoutBtn: document.getElementById('logoutBtn'),
  switchAccountBtn: document.getElementById('switchAccountBtn'),
  seedBtn: document.getElementById('seedBtn'),
  emptySeedBtn: document.getElementById('emptySeedBtn'),
  refreshBtn: document.getElementById('refreshBtn'),
  addProductBtn: document.getElementById('addProductBtn'),
  emptyAddBtn: document.getElementById('emptyAddBtn'),
  searchInput: document.getElementById('searchInput'),
  statusFilter: document.getElementById('statusFilter'),
  tableWrap: document.getElementById('tableWrap'),
  productTableBody: document.getElementById('productTableBody'),
  emptyState: document.getElementById('emptyState'),
  emptyStateText: document.getElementById('emptyStateText'),
  kpiTotal: document.getElementById('kpiTotal'),
  kpiActive: document.getElementById('kpiActive'),
  kpiInactive: document.getElementById('kpiInactive'),
  kpiRange: document.getElementById('kpiRange'),
  productModal: document.getElementById('productModal'),
  modalTitle: document.getElementById('modalTitle'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelModalBtn: document.getElementById('cancelModalBtn'),
  productForm: document.getElementById('productForm'),
  prodName: document.getElementById('prodName'),
  prodDesc: document.getElementById('prodDesc'),
  prodPrice: document.getElementById('prodPrice'),
  prodOldPrice: document.getElementById('prodOldPrice'),
  prodBadge: document.getElementById('prodBadge'),
  prodSortOrder: document.getElementById('prodSortOrder'),
  prodImage: document.getElementById('prodImage'),
  prodActive: document.getElementById('prodActive'),
  imagePreview: document.getElementById('imagePreview'),
  previewPlaceholder: document.getElementById('previewPlaceholder'),
  formErrorBox: document.getElementById('formErrorBox'),
  saveProductBtn: document.getElementById('saveProductBtn'),
  deleteModal: document.getElementById('deleteModal'),
  deleteProductName: document.getElementById('deleteProductName'),
  closeDeleteBtn: document.getElementById('closeDeleteBtn'),
  cancelDeleteBtn: document.getElementById('cancelDeleteBtn'),
  confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),
  contactForm: document.getElementById('contactForm'),
  cStoreName: document.getElementById('cStoreName'),
  cAddress: document.getElementById('cAddress'),
  cMapsName: document.getElementById('cMapsName'),
  cMapsUrl: document.getElementById('cMapsUrl'),
  cWhatsapp: document.getElementById('cWhatsapp'),
  cInstagram: document.getElementById('cInstagram'),
  cTiktok: document.getElementById('cTiktok'),
  cFacebook: document.getElementById('cFacebook'),
  contactErrorBox: document.getElementById('contactErrorBox'),
  resetContactBtn: document.getElementById('resetContactBtn'),
  saveContactBtn: document.getElementById('saveContactBtn'),
  pvStoreName: document.getElementById('pvStoreName'),
  pvAddress: document.getElementById('pvAddress'),
  pvMapsName: document.getElementById('pvMapsName'),
  pvWhatsapp: document.getElementById('pvWhatsapp'),
  pvInstagram: document.getElementById('pvInstagram'),
  pvTiktok: document.getElementById('pvTiktok'),
  pvFacebook: document.getElementById('pvFacebook'),
  toast: document.getElementById('toast'),
};

let db = null;
let currentUser = null;
let allProducts = [];
let editingProductId = null;
let deletingProduct = null;
let toastTimer = null;

function createEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function toast(message) {
  if (!el.toast) return;
  el.toast.textContent = message;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2600);
}

function showView(name) {
  el.loadingView.hidden = name !== 'loading';
  el.loginView.hidden = name !== 'login';
  el.unauthorizedView.hidden = name !== 'unauthorized';
  el.dashboardView.hidden = name !== 'dashboard';
}

function switchTab(tab) {
  const isProducts = tab === 'products';
  el.tabProducts.classList.toggle('active', isProducts);
  el.tabProducts.setAttribute('aria-selected', String(isProducts));
  el.tabContact.classList.toggle('active', !isProducts);
  el.tabContact.setAttribute('aria-selected', String(!isProducts));
  el.productsTabPanel.hidden = !isProducts;
  el.contactTabPanel.hidden = isProducts;
  el.productHeadActions.hidden = !isProducts;
  el.dashboardTitle.textContent = isProducts ? 'Manajemen Produk' : 'Pengaturan Kontak Toko';
  el.dashboardSubtitle.textContent = isProducts
    ? 'Kelola daftar kaos yang tampil di halaman utama toko secara langsung.'
    : 'Edit nama toko, alamat, lokasi Google Maps, WhatsApp, dan tautan media sosial.';
}

function showErrorList(box, errors) {
  if (!errors.length) {
    box.hidden = true;
    box.replaceChildren();
    return;
  }
  box.replaceChildren();
  errors.forEach((msg) => {
    box.appendChild(createEl('div', '', `• ${msg}`));
  });
  box.hidden = false;
}

function updateImagePreview(urlValue) {
  const validUrl = safeImageUrl(urlValue);
  if (!validUrl) {
    el.imagePreview.hidden = true;
    el.imagePreview.removeAttribute('src');
    el.previewPlaceholder.hidden = false;
    el.previewPlaceholder.textContent =
      'Pratinjau gambar akan muncul di sini setelah URL HTTPS dimasukkan.';
    return;
  }
  el.imagePreview.src = validUrl;
  el.imagePreview.hidden = false;
  el.previewPlaceholder.hidden = true;
}

function updateContactPreview() {
  el.pvStoreName.textContent = el.cStoreName.value.trim() || '—';
  el.pvAddress.textContent = el.cAddress.value.trim() || '—';
  el.pvMapsName.textContent = el.cMapsName.value.trim() || '—';
  el.pvWhatsapp.textContent = formatWhatsappDisplay(el.cWhatsapp.value);
  el.pvInstagram.textContent = el.cInstagram.value.trim() || '—';
  el.pvTiktok.textContent = el.cTiktok.value.trim() || '—';
  el.pvFacebook.textContent = el.cFacebook.value.trim() || '—';
}

function fillContactForm(data) {
  const merged = { ...DEFAULT_CONTACT, ...data };
  el.cStoreName.value = merged.storeName ?? '';
  el.cAddress.value = merged.address ?? '';
  el.cMapsName.value = merged.mapsName ?? '';
  el.cMapsUrl.value = merged.mapsUrl ?? '';
  el.cWhatsapp.value = merged.whatsapp ?? '';
  el.cInstagram.value = merged.instagram ?? '';
  el.cTiktok.value = merged.tiktok ?? '';
  el.cFacebook.value = merged.facebook ?? '';
  updateContactPreview();
}

function updateKpis() {
  const totalCount = allProducts.length;
  const activeCount = allProducts.filter((p) => p.active === true).length;
  const inactiveCount = totalCount - activeCount;

  el.kpiTotal.textContent = String(totalCount);
  el.kpiActive.textContent = String(activeCount);
  el.kpiInactive.textContent = String(inactiveCount);

  if (!totalCount) {
    el.kpiRange.textContent = '—';
  } else {
    const prices = allProducts.map((p) => Number(p.price) || 0);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    el.kpiRange.textContent = min === max ? rupiah(min) : `${rupiah(min)} – ${rupiah(max)}`;
  }

  const missingDemo = getMissingDemoProducts();
  el.seedBtn.hidden = missingDemo.length === 0;
  el.seedBtn.textContent =
    totalCount === 0
      ? 'Tambah 10 Produk Demo'
      : `Tambah Produk Demo (${missingDemo.length})`;
  el.demoNotice.hidden = totalCount > 0;
}

function getMissingDemoProducts() {
  const existingNames = new Set(
    allProducts.map((p) => String(p.name ?? '').trim().toLowerCase())
  );
  return SEED_PRODUCTS.filter(
    (item) => !existingNames.has(item.name.trim().toLowerCase())
  );
}

function getFilteredProducts() {
  const keyword = el.searchInput.value.trim().toLowerCase();
  const status = el.statusFilter.value;

  return allProducts.filter((p) => {
    if (status === 'active' && !p.active) return false;
    if (status === 'inactive' && p.active) return false;
    if (!keyword) return true;
    const haystack = `${p.name} ${p.desc} ${p.badge}`.toLowerCase();
    return haystack.includes(keyword);
  });
}

function renderTable() {
  const rows = getFilteredProducts();
  updateKpis();

  if (!rows.length) {
    el.tableWrap.hidden = true;
    el.emptyState.hidden = false;
    el.emptySeedBtn.hidden = allProducts.length > 0;
    el.emptyStateText.textContent = allProducts.length
      ? 'Tidak ada produk yang cocok dengan pencarian atau filter status.'
      : 'Klik "+ Tambah Produk" untuk membuat produk baru, atau muat 10 produk awal bawaan toko.';
    return;
  }

  el.tableWrap.hidden = false;
  el.emptyState.hidden = true;

  const fragment = document.createDocumentFragment();
  rows.forEach((p) => {
    const tr = document.createElement('tr');

    const tdProd = document.createElement('td');
    const prodCell = createEl('div', 'prod-cell');
    const img = document.createElement('img');
    img.className = 'prod-thumb';
    img.src = safeImageUrl(p.image) || FALLBACK_SVG;
    img.alt = p.name;
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      img.src = FALLBACK_SVG;
    });
    const textWrap = document.createElement('div');
    textWrap.appendChild(createEl('div', 'prod-name', p.name));
    textWrap.appendChild(createEl('div', 'prod-desc', p.desc));
    prodCell.append(img, textWrap);
    tdProd.appendChild(prodCell);
    tr.appendChild(tdProd);

    const tdBadge = document.createElement('td');
    tdBadge.appendChild(createEl('span', 'badge-tag', p.badge));
    tr.appendChild(tdBadge);

    const tdPrice = document.createElement('td');
    tdPrice.appendChild(createEl('span', 'price-main', rupiah(p.price)));
    if (typeof p.oldPrice === 'number' && p.oldPrice > 0) {
      tdPrice.appendChild(createEl('span', 'price-old', rupiah(p.oldPrice)));
    }
    tr.appendChild(tdPrice);

    const tdSort = document.createElement('td');
    tdSort.textContent = typeof p.sortOrder === 'number' ? String(p.sortOrder) : '—';
    tr.appendChild(tdSort);

    const tdStatus = document.createElement('td');
    const statusBtn = createEl(
      'button',
      `status-btn ${p.active ? 'status-btn-active' : 'status-btn-inactive'}`,
      p.active ? 'Aktif' : 'Nonaktif'
    );
    statusBtn.type = 'button';
    statusBtn.title = 'Klik untuk mengubah status tampil';
    statusBtn.addEventListener('click', () => handleToggleActive(p, statusBtn));
    tdStatus.appendChild(statusBtn);
    tr.appendChild(tdStatus);

    const tdActions = createEl('td', 'col-actions');
    const actionWrap = createEl('div', 'row-actions');

    const editBtn = createEl('button', 'action-btn', 'Edit');
    editBtn.type = 'button';
    editBtn.addEventListener('click', () => openEditModal(p));

    const delBtn = createEl('button', 'action-btn action-btn-delete', 'Hapus');
    delBtn.type = 'button';
    delBtn.addEventListener('click', () => openDeleteModal(p));

    actionWrap.append(editBtn, delBtn);
    tdActions.appendChild(actionWrap);
    tr.appendChild(tdActions);

    fragment.appendChild(tr);
  });

  el.productTableBody.replaceChildren(fragment);
}

async function fetchProducts() {
  if (!db || !currentUser) return;
  el.refreshBtn.disabled = true;
  try {
    const q = query(collection(db, 'products'), limit(100));
    const snap = await getDocs(q);
    allProducts = sortProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    renderTable();
  } catch (error) {
    if (isQuotaError(error)) {
      toast('Kuota harian Firestore tercapai. Coba lagi besok.');
      return;
    }
    toast('Gagal memuat daftar produk.');
    try {
      handleFirestoreError(error, OperationType.LIST, 'products');
    } catch {
      // Structured error logged
    }
  } finally {
    el.refreshBtn.disabled = false;
  }
}

async function fetchContactSettings() {
  if (!db || !currentUser) return;
  el.resetContactBtn.disabled = true;
  try {
    const snap = await getDoc(doc(db, 'settings', 'contact'));
    fillContactForm(snap.exists() ? snap.data() : DEFAULT_CONTACT);
    showErrorList(el.contactErrorBox, []);
  } catch (error) {
    if (isQuotaError(error)) {
      toast('Kuota harian Firestore tercapai. Coba lagi besok.');
      return;
    }
    fillContactForm(DEFAULT_CONTACT);
    try {
      handleFirestoreError(error, OperationType.GET, 'settings/contact');
    } catch {
      // Structured error logged
    }
  } finally {
    el.resetContactBtn.disabled = false;
  }
}

function openCreateModal() {
  editingProductId = null;
  el.modalTitle.textContent = 'Tambah Produk Baru';
  el.productForm.reset();
  el.prodActive.checked = true;
  el.prodSortOrder.value = String(allProducts.length + 1);
  showErrorList(el.formErrorBox, []);
  updateImagePreview('');
  el.productModal.hidden = false;
  el.prodName.focus();
}

function openEditModal(product) {
  editingProductId = product.id;
  el.modalTitle.textContent = 'Edit Produk';
  el.prodName.value = product.name ?? '';
  el.prodDesc.value = product.desc ?? '';
  el.prodPrice.value = product.price ?? 0;
  el.prodOldPrice.value =
    typeof product.oldPrice === 'number' && product.oldPrice >= 0 ? String(product.oldPrice) : '';
  el.prodBadge.value = product.badge ?? '';
  el.prodSortOrder.value = typeof product.sortOrder === 'number' ? String(product.sortOrder) : '';
  el.prodImage.value = product.image ?? '';
  el.prodActive.checked = Boolean(product.active);
  showErrorList(el.formErrorBox, []);
  updateImagePreview(product.image ?? '');
  el.productModal.hidden = false;
  el.prodName.focus();
}

function closeProductModal() {
  el.productModal.hidden = true;
  editingProductId = null;
}

function openDeleteModal(product) {
  deletingProduct = product;
  el.deleteProductName.textContent = product.name;
  el.deleteModal.hidden = false;
}

function closeDeleteModal() {
  el.deleteModal.hidden = true;
  deletingProduct = null;
}

async function handleFormSubmit(e) {
  e.preventDefault();
  if (!db || !currentUser) return;

  const { valid, errors, data } = validateProductInput({
    name: el.prodName.value,
    desc: el.prodDesc.value,
    price: el.prodPrice.value,
    oldPrice: el.prodOldPrice.value,
    badge: el.prodBadge.value,
    sortOrder: el.prodSortOrder.value,
    image: el.prodImage.value,
    active: el.prodActive.checked,
  });

  if (!valid) {
    showErrorList(el.formErrorBox, errors);
    return;
  }

  showErrorList(el.formErrorBox, []);
  el.saveProductBtn.disabled = true;
  el.saveProductBtn.textContent = 'Menyimpan...';

  try {
    if (editingProductId) {
      const path = `products/${editingProductId}`;
      const payload = {
        name: data.name,
        desc: data.desc,
        price: data.price,
        oldPrice: data.oldPrice,
        badge: data.badge,
        image: data.image,
        active: data.active,
        sortOrder: data.sortOrder,
        updatedAt: serverTimestamp(),
      };
      try {
        await updateDoc(doc(db, 'products', editingProductId), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
      toast('Produk berhasil diperbarui');
    } else {
      const payload = {
        name: data.name,
        desc: data.desc,
        price: data.price,
        oldPrice: data.oldPrice,
        badge: data.badge,
        image: data.image,
        active: data.active,
        sortOrder: data.sortOrder,
        ownerId: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await addDoc(collection(db, 'products'), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'products');
      }
      toast('Produk baru berhasil ditambahkan');
    }

    closeProductModal();
    await fetchProducts();
  } catch (error) {
    if (isQuotaError(error)) {
      showErrorList(el.formErrorBox, ['Kuota tulis harian Firestore tercapai. Silakan coba lagi besok.']);
    } else {
      showErrorList(el.formErrorBox, ['Gagal menyimpan produk. Periksa koneksi dan izin admin Anda.']);
    }
  } finally {
    el.saveProductBtn.disabled = false;
    el.saveProductBtn.textContent = 'Simpan Produk';
  }
}

async function handleContactSubmit(e) {
  e.preventDefault();
  if (!db || !currentUser) return;

  const { valid, errors, data } = validateContactInput({
    storeName: el.cStoreName.value,
    address: el.cAddress.value,
    mapsName: el.cMapsName.value,
    mapsUrl: el.cMapsUrl.value,
    whatsapp: el.cWhatsapp.value,
    instagram: el.cInstagram.value,
    tiktok: el.cTiktok.value,
    facebook: el.cFacebook.value,
  });

  if (!valid) {
    showErrorList(el.contactErrorBox, errors);
    return;
  }

  showErrorList(el.contactErrorBox, []);
  el.saveContactBtn.disabled = true;
  el.saveContactBtn.textContent = 'Menyimpan...';

  try {
    const payload = {
      ...data,
      updatedBy: currentUser.uid,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'settings', 'contact'), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/contact');
    }
    el.cWhatsapp.value = data.whatsapp;
    updateContactPreview();
    toast('Informasi kontak berhasil disimpan');
  } catch (error) {
    if (isQuotaError(error)) {
      showErrorList(el.contactErrorBox, ['Kuota tulis harian Firestore tercapai. Coba lagi besok.']);
    } else {
      showErrorList(el.contactErrorBox, ['Gagal menyimpan kontak. Pastikan Anda login sebagai admin.']);
    }
  } finally {
    el.saveContactBtn.disabled = false;
    el.saveContactBtn.textContent = 'Simpan Info Kontak';
  }
}

async function handleToggleActive(product, btn) {
  if (!db || !currentUser) return;
  btn.disabled = true;
  const path = `products/${product.id}`;
  try {
    await updateDoc(doc(db, 'products', product.id), {
      active: !product.active,
      updatedAt: serverTimestamp(),
    });
    product.active = !product.active;
    renderTable();
    toast(product.active ? 'Produk diaktifkan di toko' : 'Produk disembunyikan dari toko');
  } catch (error) {
    toast(
      isQuotaError(error) ? 'Kuota tulis harian Firestore tercapai.' : 'Gagal mengubah status produk.'
    );
    try {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } catch {
      // Logged
    }
  } finally {
    btn.disabled = false;
  }
}

async function handleConfirmDelete() {
  if (!db || !currentUser || !deletingProduct) return;
  el.confirmDeleteBtn.disabled = true;
  el.confirmDeleteBtn.textContent = 'Menghapus...';
  const path = `products/${deletingProduct.id}`;

  try {
    await deleteDoc(doc(db, 'products', deletingProduct.id));
    allProducts = allProducts.filter((p) => p.id !== deletingProduct.id);
    closeDeleteModal();
    renderTable();
    toast('Produk berhasil dihapus');
  } catch (error) {
    toast(isQuotaError(error) ? 'Kuota tulis harian Firestore tercapai.' : 'Gagal menghapus produk.');
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch {
      // Logged
    }
  } finally {
    el.confirmDeleteBtn.disabled = false;
    el.confirmDeleteBtn.textContent = 'Ya, Hapus';
  }
}

async function handleSeedProducts(triggerBtn) {
  if (!db || !currentUser) return;
  const toInsert = getMissingDemoProducts();
  if (toInsert.length === 0) {
    toast('Semua 10 produk demo sudah ada di katalog.');
    return;
  }
  triggerBtn.disabled = true;
  triggerBtn.textContent = 'Menambahkan...';

  try {
    const maxSort = allProducts.reduce(
      (max, p) => (typeof p.sortOrder === 'number' && p.sortOrder > max ? p.sortOrder : max),
      0
    );
    const batch = writeBatch(db);
    toInsert.forEach((item, index) => {
      const ref = doc(collection(db, 'products'));
      batch.set(ref, {
        ...item,
        sortOrder: maxSort + index + 1,
        ownerId: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    toast(`${toInsert.length} produk demo berhasil ditambahkan`);
    await fetchProducts();
  } catch (error) {
    toast(
      isQuotaError(error) ? 'Kuota tulis harian Firestore tercapai.' : 'Gagal memuat produk demo.'
    );
    try {
      handleFirestoreError(error, OperationType.WRITE, 'products');
    } catch {
      // Logged
    }
  } finally {
    triggerBtn.disabled = false;
    updateKpis();
  }
}

async function handleLogin() {
  el.loginError.hidden = true;
  el.loginBtn.disabled = true;
  try {
    await signInWithGoogle();
  } catch (error) {
    const code = error?.code ?? '';
    if (code !== 'auth/popup-closed-by-user') {
      el.loginError.textContent = 'Login Google gagal. Pastikan pop-up diizinkan lalu coba lagi.';
      el.loginError.hidden = false;
    }
  } finally {
    el.loginBtn.disabled = false;
  }
}

async function handleLogout() {
  try {
    await logOut();
  } catch {
    toast('Gagal keluar akun.');
  }
}

function bindEvents() {
  el.tabProducts.addEventListener('click', () => switchTab('products'));
  el.tabContact.addEventListener('click', () => switchTab('contact'));

  el.loginBtn.addEventListener('click', handleLogin);
  el.logoutBtn.addEventListener('click', handleLogout);
  el.switchAccountBtn.addEventListener('click', async () => {
    await handleLogout();
    handleLogin();
  });

  el.refreshBtn.addEventListener('click', fetchProducts);
  el.seedBtn.addEventListener('click', () => handleSeedProducts(el.seedBtn));
  el.noticeSeedBtn.addEventListener('click', () => handleSeedProducts(el.noticeSeedBtn));
  el.emptySeedBtn.addEventListener('click', () => handleSeedProducts(el.emptySeedBtn));
  el.addProductBtn.addEventListener('click', openCreateModal);
  el.emptyAddBtn.addEventListener('click', openCreateModal);
  el.closeModalBtn.addEventListener('click', closeProductModal);
  el.cancelModalBtn.addEventListener('click', closeProductModal);
  el.productForm.addEventListener('submit', handleFormSubmit);
  el.prodImage.addEventListener('input', () => updateImagePreview(el.prodImage.value));
  el.imagePreview.addEventListener('error', () => {
    el.imagePreview.hidden = true;
    el.previewPlaceholder.hidden = false;
    el.previewPlaceholder.textContent = 'Gambar tidak dapat dimuat dari URL tersebut.';
  });

  el.closeDeleteBtn.addEventListener('click', closeDeleteModal);
  el.cancelDeleteBtn.addEventListener('click', closeDeleteModal);
  el.confirmDeleteBtn.addEventListener('click', handleConfirmDelete);

  el.productModal.addEventListener('click', (e) => {
    if (e.target === el.productModal) closeProductModal();
  });
  el.deleteModal.addEventListener('click', (e) => {
    if (e.target === el.deleteModal) closeDeleteModal();
  });

  el.searchInput.addEventListener('input', renderTable);
  el.statusFilter.addEventListener('change', renderTable);

  el.contactForm.addEventListener('submit', handleContactSubmit);
  el.resetContactBtn.addEventListener('click', fetchContactSettings);
  [
    el.cStoreName,
    el.cAddress,
    el.cMapsName,
    el.cWhatsapp,
    el.cInstagram,
    el.cTiktok,
    el.cFacebook,
  ].forEach((input) => input.addEventListener('input', updateContactPreview));
}

async function bootstrap() {
  bindEvents();
  showView('loading');
  try {
    const firebase = await initFirebase();
    db = firebase.db;

    onAuthStateChanged(firebase.auth, async (user) => {
      currentUser = user;
      if (!user) {
        allProducts = [];
        el.userControls.hidden = true;
        showView('login');
        return;
      }

      el.userEmail.textContent = user.email ?? '';
      el.userControls.hidden = false;

      let allowed = false;
      try {
        allowed = await checkIsAdminUser(db, user);
      } catch {
        allowed = false;
      }

      if (!allowed) {
        allProducts = [];
        el.unauthEmail.textContent = user.email ?? 'Akun ini';
        showView('unauthorized');
        return;
      }

      showView('dashboard');
      await Promise.all([fetchProducts(), fetchContactSettings()]);
    });
  } catch {
    showView('login');
    el.loginError.textContent = 'Gagal menginisialisasi layanan Firebase.';
    el.loginError.hidden = false;
  }
}

bootstrap();
