/**
 * Security rules TDD spec for RuangSablon Firestore database.
 * Intended to run against the Firebase Emulator Suite using
 * @firebase/rules-unit-testing when installed locally.
 */

export const DIRTY_DOZEN_PAYLOADS = [
  { name: 'Unauthenticated create', path: 'products/p1', auth: null, expect: 'PERMISSION_DENIED' },
  {
    name: 'Non-admin create',
    path: 'products/p2',
    auth: { uid: 'stranger', email: 'stranger@example.com', email_verified: true },
    expect: 'PERMISSION_DENIED',
  },
  {
    name: 'Unverified spoofed admin email',
    path: 'products/p3',
    auth: { uid: 'spoofer', email: 'agosst7@gmail.com', email_verified: false },
    expect: 'PERMISSION_DENIED',
  },
  {
    name: 'Shadow ghost field on create',
    path: 'products/p4',
    extra: { isAdmin: true },
    expect: 'PERMISSION_DENIED',
  },
  {
    name: 'Non-HTTPS javascript image URL',
    path: 'products/p5',
    override: { image: 'javascript:alert(1)' },
    expect: 'PERMISSION_DENIED',
  },
  {
    name: 'Negative price',
    path: 'products/p6',
    override: { price: -5000 },
    expect: 'PERMISSION_DENIED',
  },
  {
    name: 'Oversized name (>100 chars)',
    path: 'products/p7',
    override: { name: 'A'.repeat(120) },
    expect: 'PERMISSION_DENIED',
  },
  {
    name: 'Invalid document ID characters',
    path: 'products/bad id!',
    expect: 'PERMISSION_DENIED',
  },
  {
    name: 'Spoofed ownerId on create',
    path: 'products/p9',
    override: { ownerId: 'someone-else' },
    expect: 'PERMISSION_DENIED',
  },
  {
    name: 'Immutable ownerId mutation on update',
    path: 'products/p1',
    override: { ownerId: 'other-uid' },
    expect: 'PERMISSION_DENIED',
  },
  {
    name: 'Client-forged createdAt timestamp',
    path: 'products/p11',
    override: { createdAt: '2020-01-01T00:00:00Z' },
    expect: 'PERMISSION_DENIED',
  },
  {
    name: 'Self-assigned admin escalation',
    path: 'admins/stranger',
    override: { email: 'stranger@example.com', role: 'admin' },
    expect: 'PERMISSION_DENIED',
  },
  {
    name: 'Public read of inactive product',
    path: 'products/inactive_1',
    auth: null,
    expect: 'PERMISSION_DENIED',
  },
];
