import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  collection,
  query,
  where,
  limit,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

export const ADMIN_EMAIL = 'agosst7@gmail.com';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const PRODUCT_CONSTRAINTS = {
  name: { minLength: 1, maxLength: 100 },
  desc: { minLength: 1, maxLength: 240 },
  badge: { minLength: 1, maxLength: 40 },
  image: {
    minLength: 10,
    maxLength: 500,
    pattern: '^https://[^\\s]+$',
  },
  price: { min: 0, max: 100000000 },
  oldPrice: { min: 0, max: 100000000 },
  sortOrder: { min: 0, max: 10000 },
  idPattern: '^[a-zA-Z0-9_\\-]+$',
};

export const CONTACT_CONSTRAINTS = {
  storeName: { minLength: 1, maxLength: 100 },
  address: { minLength: 1, maxLength: 300 },
  mapsName: { minLength: 1, maxLength: 120 },
  mapsUrl: { minLength: 10, maxLength: 500 },
  whatsapp: { minLength: 8, maxLength: 20, pattern: '^[0-9]+$' },
  instagram: { minLength: 1, maxLength: 150 },
  tiktok: { minLength: 1, maxLength: 150 },
  facebook: { minLength: 1, maxLength: 150 },
};

export const DEFAULT_CONTACT = {
  storeName: 'RuangSablon Studio',
  address: 'Jl. Slamet Riyadi No. 120, Laweyan, Surakarta, Jawa Tengah 57141',
  mapsName: 'RuangSablon — Kaos Custom Surakarta',
  mapsUrl: '',
  whatsapp: '6281234567890',
  instagram: '@ruangsablon.id',
  tiktok: '@ruangsablon.id',
  facebook: 'RuangSablon Official',
};

export const IMAGE_URL_REGEX = new RegExp(PRODUCT_CONSTRAINTS.image.pattern);
export const VALID_ID_REGEX = new RegExp(PRODUCT_CONSTRAINTS.idPattern);
export const WHATSAPP_REGEX = new RegExp(CONTACT_CONSTRAINTS.whatsapp.pattern);

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

export const SEED_PRODUCTS = [
  {
    name: 'Kaos Basic Cotton',
    desc: 'Kaos daily wear · bahan nyaman',
    price: 79000,
    oldPrice: 99000,
    badge: 'Best Seller',
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=80',
    active: true,
    sortOrder: 1,
  },
  {
    name: 'Kaos Oversize',
    desc: 'Potongan loose fit · gaya streetwear',
    price: 99000,
    oldPrice: 119000,
    badge: 'Favorit',
    image: 'https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=700&q=80',
    active: true,
    sortOrder: 2,
  },
  {
    name: 'Kaos Custom Sablon',
    desc: 'Bebas desain · cocok untuk komunitas',
    price: 89000,
    oldPrice: 109000,
    badge: 'Custom',
    image: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=700&q=80',
    active: true,
    sortOrder: 3,
  },
  {
    name: 'Kaos Premium',
    desc: 'Tampilan clean · bahan pilihan',
    price: 119000,
    oldPrice: 139000,
    badge: 'Premium',
    image: 'https://images.unsplash.com/photo-1527719327859-c6ce80353573?auto=format&fit=crop&w=700&q=80',
    active: true,
    sortOrder: 4,
  },
  {
    name: 'Kaos Raglan',
    desc: 'Model sporty · nyaman untuk aktivitas',
    price: 95000,
    oldPrice: 115000,
    badge: 'Sporty',
    image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=700&q=80',
    active: true,
    sortOrder: 5,
  },
  {
    name: 'Kaos Polos Hitam',
    desc: 'Warna versatile · mudah dipadukan',
    price: 69000,
    oldPrice: 85000,
    badge: 'Essential',
    image: 'https://images.unsplash.com/photo-1582058091505-f87a2e55a40f?auto=format&fit=crop&w=700&q=80',
    active: true,
    sortOrder: 6,
  },
  {
    name: 'Kaos Typography',
    desc: 'Desain tulisan · gaya minimalis',
    price: 89000,
    oldPrice: 105000,
    badge: 'Graphic',
    image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=700&q=80',
    active: true,
    sortOrder: 7,
  },
  {
    name: 'Kaos Komunitas',
    desc: 'Cocok untuk gathering dan event',
    price: 85000,
    oldPrice: 100000,
    badge: 'Komunitas',
    image: 'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=700&q=80',
    active: true,
    sortOrder: 8,
  },
  {
    name: 'Kaos Streetwear',
    desc: 'Tampilan kasual · karakter lebih bold',
    price: 109000,
    oldPrice: 129000,
    badge: 'Streetwear',
    image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=700&q=80',
    active: true,
    sortOrder: 9,
  },
  {
    name: 'Kaos Couple',
    desc: 'Pilihan serasi untuk pasangan',
    price: 159000,
    oldPrice: 189000,
    badge: 'Bundle',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=700&q=80',
    active: true,
    sortOrder: 10,
  },
];

let appInstance = null;
let dbInstance = null;
let authInstance = null;
let googleProviderInstance = null;
let initPromise = null;

export async function initFirebase() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const res = await fetch('/firebase-applet-config.json', { cache: 'no-store' });
    if (!res.ok) {
      throw new Error('Gagal memuat konfigurasi Firebase.');
    }
    const cfg = await res.json();
    appInstance = getApps().length ? getApp() : initializeApp(cfg);
    // CRITICAL: always pass firestoreDatabaseId explicitly
    dbInstance = getFirestore(appInstance, cfg.firestoreDatabaseId);
    authInstance = getAuth(appInstance);
    googleProviderInstance = new GoogleAuthProvider();
    googleProviderInstance.setCustomParameters({ prompt: 'select_account' });

    if (typeof window !== 'undefined') {
      testConnection(dbInstance);
    }

    return {
      app: appInstance,
      db: dbInstance,
      auth: authInstance,
      googleProvider: googleProviderInstance,
      config: cfg,
    };
  })();
  return initPromise;
}

export async function testConnection(db) {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function handleFirestoreError(error, operationType, path) {
  const user = authInstance?.currentUser ?? null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid ?? null,
      email: user?.email ?? null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId ?? null,
      providerInfo:
        user?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path: path ?? null,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isQuotaError(error) {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.toLowerCase().includes('quota exceeded');
}

export async function signInWithGoogle() {
  const { auth, googleProvider } = await initFirebase();
  return signInWithPopup(auth, googleProvider);
}

export async function logOut() {
  const { auth } = await initFirebase();
  return signOut(auth);
}

export function rupiah(value) {
  const num = Number.isFinite(Number(value)) ? Number(value) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function safeImageUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!IMAGE_URL_REGEX.test(trimmed)) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export function validateProductInput(raw) {
  const errors = [];

  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (name.length < PRODUCT_CONSTRAINTS.name.minLength || name.length > PRODUCT_CONSTRAINTS.name.maxLength) {
    errors.push(`Nama produk wajib diisi (maks. ${PRODUCT_CONSTRAINTS.name.maxLength} karakter).`);
  }

  const desc = typeof raw.desc === 'string' ? raw.desc.trim() : '';
  if (desc.length < PRODUCT_CONSTRAINTS.desc.minLength || desc.length > PRODUCT_CONSTRAINTS.desc.maxLength) {
    errors.push(`Deskripsi wajib diisi (maks. ${PRODUCT_CONSTRAINTS.desc.maxLength} karakter).`);
  }

  const badge = typeof raw.badge === 'string' ? raw.badge.trim() : '';
  if (badge.length < PRODUCT_CONSTRAINTS.badge.minLength || badge.length > PRODUCT_CONSTRAINTS.badge.maxLength) {
    errors.push(`Label / badge wajib diisi (maks. ${PRODUCT_CONSTRAINTS.badge.maxLength} karakter).`);
  }

  const image = typeof raw.image === 'string' ? raw.image.trim() : '';
  if (
    image.length < PRODUCT_CONSTRAINTS.image.minLength ||
    image.length > PRODUCT_CONSTRAINTS.image.maxLength ||
    !safeImageUrl(image)
  ) {
    errors.push('URL gambar wajib valid dan diawali https:// (tanpa spasi, maks. 500 karakter).');
  }

  const priceNum = Number(raw.price);
  const price = Number.isFinite(priceNum) ? Math.round(priceNum) : NaN;
  if (
    !Number.isInteger(price) ||
    price < PRODUCT_CONSTRAINTS.price.min ||
    price > PRODUCT_CONSTRAINTS.price.max
  ) {
    errors.push('Harga wajib berupa angka bulat 0 – 100.000.000.');
  }

  let oldPrice = null;
  if (raw.oldPrice !== '' && raw.oldPrice !== null && raw.oldPrice !== undefined) {
    const oldNum = Number(raw.oldPrice);
    const oldRounded = Number.isFinite(oldNum) ? Math.round(oldNum) : NaN;
    if (
      !Number.isInteger(oldRounded) ||
      oldRounded < PRODUCT_CONSTRAINTS.oldPrice.min ||
      oldRounded > PRODUCT_CONSTRAINTS.oldPrice.max
    ) {
      errors.push('Harga lama wajib berupa angka bulat 0 – 100.000.000 atau dikosongkan.');
    } else {
      oldPrice = oldRounded;
    }
  }

  let sortOrder = null;
  if (raw.sortOrder !== '' && raw.sortOrder !== null && raw.sortOrder !== undefined) {
    const sortNum = Number(raw.sortOrder);
    const sortRounded = Number.isFinite(sortNum) ? Math.round(sortNum) : NaN;
    if (
      !Number.isInteger(sortRounded) ||
      sortRounded < PRODUCT_CONSTRAINTS.sortOrder.min ||
      sortRounded > PRODUCT_CONSTRAINTS.sortOrder.max
    ) {
      errors.push('Urutan tampil wajib berupa angka bulat 0 – 10.000.');
    } else {
      sortOrder = sortRounded;
    }
  }

  const active = Boolean(raw.active);

  return {
    valid: errors.length === 0,
    errors,
    data: {
      name: name.slice(0, PRODUCT_CONSTRAINTS.name.maxLength),
      desc: desc.slice(0, PRODUCT_CONSTRAINTS.desc.maxLength),
      price,
      oldPrice,
      badge: badge.slice(0, PRODUCT_CONSTRAINTS.badge.maxLength),
      image: image.slice(0, PRODUCT_CONSTRAINTS.image.maxLength),
      active,
      sortOrder,
    },
  };
}

export function normalizeWhatsapp(raw) {
  const digits = String(raw ?? '').replace(/\D+/g, '');
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

export function formatWhatsappDisplay(raw) {
  const digits = normalizeWhatsapp(raw);
  if (!digits) return '-';
  if (digits.startsWith('62') && digits.length >= 10) {
    const rest = digits.slice(2);
    return `+62 ${rest.slice(0, 3)}-${rest.slice(3, 7)}-${rest.slice(7)}`.replace(/-$/, '');
  }
  return `+${digits}`;
}

export function buildMapsUrl(mapsName, address, explicitUrl) {
  const safeExplicit = safeImageUrl(explicitUrl);
  if (safeExplicit) return safeExplicit;
  const queryText = `${String(mapsName ?? '').trim()} ${String(address ?? '').trim()}`.trim();
  if (!queryText) return 'https://www.google.com/maps';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryText)}`;
}

export function buildSocialUrl(platform, value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return '#kontak';
  const asUrl = safeImageUrl(trimmed);
  if (asUrl) return asUrl;
  const handle = trimmed.replace(/^@+/, '').trim();
  if (!handle) return '#kontak';
  if (platform === 'instagram') {
    return `https://www.instagram.com/${encodeURIComponent(handle)}/`;
  }
  if (platform === 'tiktok') {
    return `https://www.tiktok.com/@${encodeURIComponent(handle)}`;
  }
  if (platform === 'facebook') {
    if (/\s/.test(handle)) {
      return `https://www.facebook.com/search/top?q=${encodeURIComponent(handle)}`;
    }
    return `https://www.facebook.com/${encodeURIComponent(handle)}`;
  }
  return '#kontak';
}

export function validateContactInput(raw) {
  const errors = [];

  const storeName = typeof raw.storeName === 'string' ? raw.storeName.trim() : '';
  if (
    storeName.length < CONTACT_CONSTRAINTS.storeName.minLength ||
    storeName.length > CONTACT_CONSTRAINTS.storeName.maxLength
  ) {
    errors.push(`Nama toko wajib diisi (maks. ${CONTACT_CONSTRAINTS.storeName.maxLength} karakter).`);
  }

  const address = typeof raw.address === 'string' ? raw.address.trim() : '';
  if (
    address.length < CONTACT_CONSTRAINTS.address.minLength ||
    address.length > CONTACT_CONSTRAINTS.address.maxLength
  ) {
    errors.push(`Alamat toko wajib diisi (maks. ${CONTACT_CONSTRAINTS.address.maxLength} karakter).`);
  }

  const mapsName = typeof raw.mapsName === 'string' ? raw.mapsName.trim() : '';
  if (
    mapsName.length < CONTACT_CONSTRAINTS.mapsName.minLength ||
    mapsName.length > CONTACT_CONSTRAINTS.mapsName.maxLength
  ) {
    errors.push(`Nama di Google Maps wajib diisi (maks. ${CONTACT_CONSTRAINTS.mapsName.maxLength} karakter).`);
  }

  const mapsUrlRaw = typeof raw.mapsUrl === 'string' ? raw.mapsUrl.trim() : '';
  let mapsUrl = '';
  if (mapsUrlRaw) {
    if (
      mapsUrlRaw.length < CONTACT_CONSTRAINTS.mapsUrl.minLength ||
      mapsUrlRaw.length > CONTACT_CONSTRAINTS.mapsUrl.maxLength ||
      !safeImageUrl(mapsUrlRaw)
    ) {
      errors.push('Link Google Maps (opsional) harus diawali https:// tanpa spasi.');
    } else {
      mapsUrl = mapsUrlRaw;
    }
  }

  const whatsapp = normalizeWhatsapp(raw.whatsapp);
  if (
    whatsapp.length < CONTACT_CONSTRAINTS.whatsapp.minLength ||
    whatsapp.length > CONTACT_CONSTRAINTS.whatsapp.maxLength ||
    !WHATSAPP_REGEX.test(whatsapp)
  ) {
    errors.push('Nomor WhatsApp wajib berisi 8–20 digit angka (contoh: 6281234567890 atau 081234567890).');
  }

  const instagram = typeof raw.instagram === 'string' ? raw.instagram.trim() : '';
  if (
    instagram.length < CONTACT_CONSTRAINTS.instagram.minLength ||
    instagram.length > CONTACT_CONSTRAINTS.instagram.maxLength
  ) {
    errors.push(`Instagram wajib diisi (maks. ${CONTACT_CONSTRAINTS.instagram.maxLength} karakter).`);
  }

  const tiktok = typeof raw.tiktok === 'string' ? raw.tiktok.trim() : '';
  if (
    tiktok.length < CONTACT_CONSTRAINTS.tiktok.minLength ||
    tiktok.length > CONTACT_CONSTRAINTS.tiktok.maxLength
  ) {
    errors.push(`TikTok wajib diisi (maks. ${CONTACT_CONSTRAINTS.tiktok.maxLength} karakter).`);
  }

  const facebook = typeof raw.facebook === 'string' ? raw.facebook.trim() : '';
  if (
    facebook.length < CONTACT_CONSTRAINTS.facebook.minLength ||
    facebook.length > CONTACT_CONSTRAINTS.facebook.maxLength
  ) {
    errors.push(`Facebook wajib diisi (maks. ${CONTACT_CONSTRAINTS.facebook.maxLength} karakter).`);
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      storeName: storeName.slice(0, CONTACT_CONSTRAINTS.storeName.maxLength),
      address: address.slice(0, CONTACT_CONSTRAINTS.address.maxLength),
      mapsName: mapsName.slice(0, CONTACT_CONSTRAINTS.mapsName.maxLength),
      mapsUrl,
      whatsapp,
      instagram: instagram.slice(0, CONTACT_CONSTRAINTS.instagram.maxLength),
      tiktok: tiktok.slice(0, CONTACT_CONSTRAINTS.tiktok.maxLength),
      facebook: facebook.slice(0, CONTACT_CONSTRAINTS.facebook.maxLength),
    },
  };
}

export function sortProducts(list) {
  return [...list].sort((a, b) => {
    const orderA = typeof a.sortOrder === 'number' ? a.sortOrder : Number.MAX_SAFE_INTEGER;
    const orderB = typeof b.sortOrder === 'number' ? b.sortOrder : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    const timeA = a.createdAt?.toMillis?.() ?? 0;
    const timeB = b.createdAt?.toMillis?.() ?? 0;
    return timeB - timeA;
  });
}

export async function checkIsAdminUser(db, user) {
  if (!user || !user.emailVerified) return false;
  if (user.email === ADMIN_EMAIL) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export {
  doc,
  getDoc,
  getDocs,
  collection,
  query,
  where,
  limit,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  onAuthStateChanged,
};
