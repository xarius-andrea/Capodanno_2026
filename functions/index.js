const {createHash, timingSafeEqual} = require('node:crypto');
const {initializeApp} = require('firebase-admin/app');
const {getAuth} = require('firebase-admin/auth');
const {getDatabase} = require('firebase-admin/database');
const {defineSecret} = require('firebase-functions/params');
const {HttpsError, onCall} = require('firebase-functions/v2/https');

initializeApp({
  databaseURL: 'https://capodanno-c2669-default-rtdb.europe-west1.firebasedatabase.app'
});

const ADMIN_PASSWORD = defineSecret('ADMIN_PASSWORD');
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function digest(value) {
  return createHash('sha256').update(value, 'utf8').digest();
}

exports.adminLogin = onCall({
  region: 'europe-west1',
  secrets: [ADMIN_PASSWORD],
  maxInstances: 3
}, async (request) => {
  const password = request.data && request.data.password;
  if (typeof password !== 'string' || password.length === 0 || password.length > 256) {
    throw new HttpsError('invalid-argument', 'Inserisci una password valida.');
  }

  const configuredPassword = ADMIN_PASSWORD.value();
  if (configuredPassword.length < 24) {
    throw new HttpsError('internal', 'La password amministratore configurata non è valida.');
  }

  const address = request.rawRequest.ip || 'unknown';
  const rateKey = digest(address).toString('hex');
  const attempts = getDatabase().ref(`_security/adminLoginAttempts/${rateKey}`);
  const now = Date.now();
  const result = await attempts.transaction((current) => {
    if (!current || now - current.windowStartedAt >= RATE_LIMIT_WINDOW_MS) {
      return {windowStartedAt: now, count: 1};
    }
    if (current.count >= MAX_ATTEMPTS) return;
    return {windowStartedAt: current.windowStartedAt, count: current.count + 1};
  });
  if (!result.committed) {
    throw new HttpsError('resource-exhausted', 'Troppi tentativi. Riprova tra 15 minuti.');
  }

  if (!timingSafeEqual(digest(password), digest(configuredPassword))) {
    throw new HttpsError('unauthenticated', 'Password non corretta.');
  }

  const token = await getAuth().createCustomToken('capodanno-admin', {admin: true});
  return {token};
});
