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

export const IMAGE_URL_REGEX = new RegExp(PRODUCT_CONSTRAINTS.image.pattern);
export const VALID_ID_REGEX = new RegExp(PRODUCT_CONSTRAINTS.idPattern);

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
