/*
  Firebase connection: sign-in, Firestore sync and push notification tokens.
  Loaded only when firebase-config.js has real values.

  Firestore layout
    users/{uid}                    the reading plan (shared by all of a user's devices)
    users/{uid}/devices/{deviceId} one doc per device: its push token and whether
                                   reminders are switched on for that device
    users/{uid}/chapters/{bookId__chapterId}/attempts/{attemptId}
                                   one doc per Brain Dump attempt: the answer and its feedback,
                                   saved once and never changed
    users/{uid}/mocks/{mockId}     one doc per Mock Test attempt: the answers, marks and feedback,
                                   saved once and never changed
    users/{uid}/mistakes/{id}      Focus Mode: one doc per question the user got wrong, skipped or
                                   partly right (their first answer, the book answer, and whether it
                                   has since been answered fully right: open / improved)
*/
const V = self.SSP_FIREBASE_VERSION;
const CDN = `https://www.gstatic.com/firebasejs/${V}/`;

let appMod, authMod, fsMod;
try {
  [appMod, authMod, fsMod] = await Promise.all([
    import(CDN + "firebase-app.js"),
    import(CDN + "firebase-auth.js"),
    import(CDN + "firebase-firestore.js")
  ]);
} catch (e) {
  // Offline on first visit, or a preview that blocks Firebase: the app keeps working on this device.
  window.dispatchEvent(new Event("ssp-cloud-failed"));
  throw e;
}
const { initializeApp } = appMod;
const {
  getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail,
  sendEmailVerification, updateProfile
} = authMod;
const {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, getDoc, setDoc, onSnapshot, serverTimestamp,
  collection, getDocs, deleteDoc, query, orderBy, limit
} = fsMod;

const app = initializeApp(self.SSP_FIREBASE_CONFIG);
const auth = getAuth(app);
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
});

let user = null;
let unsubscribe = null;
const listeners = { auth: [], profile: [] };
const emit = (type, v) => listeners[type].forEach((fn) => { try { fn(v); } catch (e) { console.error(e); } });

/* Users sign in with email + password or Google. Until then the plan is kept on the device;
   after sign-in it is saved to Firestore and follows them to any device. */
onAuthStateChanged(auth, (u) => {
  user = u;
  if (unsubscribe) { unsubscribe(); unsubscribe = null; }
  if (u) {
    unsubscribe = onSnapshot(doc(db, "users", u.uid), (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      emit("profile", snap.exists() ? snap.data() : null);
    }, (e) => console.warn("Profile listener", e));
  }
  emit("auth", describe(u));
});

function describe(u) {
  return u ? { uid: u.uid, name: u.displayName || "", email: u.email || "", verified: !!u.emailVerified } : null;
}

async function signInGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  await signInWithPopup(auth, provider);
}

async function signUpEmail(email, password, name) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (name) await updateProfile(cred.user, { displayName: name }).catch(() => {});
  await sendEmailVerification(cred.user).catch(() => {});
}

const signInEmail = (email, password) => signInWithEmailAndPassword(auth, email, password);
const resetPassword = (email) => sendPasswordResetEmail(auth, email);

async function loadProfile() {
  if (!user) return null;
  const snap = await getDoc(doc(db, "users", user.uid));
  return snap.exists() ? snap.data() : null;
}

async function saveProfile(p) {
  if (!user) return;
  await setDoc(doc(db, "users", user.uid), { ...p, updatedAt: serverTimestamp() }, { merge: true });
}

async function saveDevice(deviceId, data) {
  if (!user) return;
  await setDoc(doc(db, "users", user.uid, "devices", deviceId),
    { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

async function getDevice(deviceId) {
  if (!user) return null;
  const snap = await getDoc(doc(db, "users", user.uid, "devices", deviceId));
  return snap.exists() ? snap.data() : null;
}

/* Brain Dump attempts for one chapter. Newest first; no index needed (one orderBy in one subcollection). */
const attemptsRef = (bookId, chapterId) => collection(db, "users", user.uid, "chapters", bookId + "__" + chapterId, "attempts");

async function saveAttempt(bookId, chapterId, a) {
  if (!user) throw new Error("Not signed in");
  // Write to the local cache right away (works offline); Firestore uploads it when online.
  const ref = doc(attemptsRef(bookId, chapterId));
  const done = setDoc(ref, { ...a, bookId, chapterId, createdAt: serverTimestamp() });
  done.catch((e) => console.warn("Attempt not saved", e));
  return ref.id;
}

async function listAttempts(bookId, chapterId, max = 20) {
  if (!user) return [];
  const snap = await getDocs(query(attemptsRef(bookId, chapterId), orderBy("createdAt", "desc"), limit(max)));
  return snap.docs.map((d) => {
    const x = d.data({ serverTimestamps: "estimate" });
    return { ...x, id: d.id, createdAt: x.createdAt && x.createdAt.toMillis ? x.createdAt.toMillis() : Date.now() };
  });
}

async function deleteAttempt(bookId, chapterId, id) {
  if (!user) return;
  await deleteDoc(doc(attemptsRef(bookId, chapterId), id));
}

/* Mock Test attempts. Each attempt is its own doc, saved once. Newest first; no index needed. */
const mocksRef = () => collection(db, "users", user.uid, "mocks");
async function saveMock(m) {
  if (!user) throw new Error("Not signed in");
  const ref = doc(mocksRef());
  setDoc(ref, { ...m, createdAt: serverTimestamp() }).catch((e) => console.warn("Mock not saved", e));
  return ref.id;
}
async function listMocks(max = 50) {
  if (!user) return [];
  const snap = await getDocs(query(mocksRef(), orderBy("createdAt", "desc"), limit(max)));
  return snap.docs.map((d) => { const x = d.data({ serverTimestamps: "estimate" });
    return { ...x, id: d.id, createdAt: x.createdAt && x.createdAt.toMillis ? x.createdAt.toMillis() : Date.now() }; });
}

/* Focus Mode mistakes. One doc per question, id made by the app from the question, so the same
   question always updates the same doc. Fewer than a few hundred per user; no index needed. */
const mistakesRef = () => collection(db, "users", user.uid, "mistakes");
async function saveMistake(id, m) {
  if (!user) throw new Error("Not signed in");
  await setDoc(doc(mistakesRef(), id), m);
}
async function listMistakes(max = 1000) {
  if (!user) return [];
  const snap = await getDocs(query(mistakesRef(), limit(max)));
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
}
async function deleteMistake(id) {
  if (!user) return;
  await deleteDoc(doc(mistakesRef(), id));
}

/* Push: ask this device for permission and register its token. */
async function enablePush(deviceId) {
  const msgMod = await import(CDN + "firebase-messaging.js");
  if (!(await msgMod.isSupported())) return { ok: false, reason: "unsupported" };
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return { ok: false, reason: "denied" };
  const reg = await navigator.serviceWorker.ready;
  const token = await msgMod.getToken(msgMod.getMessaging(app), {
    vapidKey: self.SSP_VAPID_KEY, serviceWorkerRegistration: reg
  });
  await saveDevice(deviceId, { token, enabled: true, userAgent: navigator.userAgent.slice(0, 200) });
  return { ok: true };
}

async function disablePush(deviceId) {
  await saveDevice(deviceId, { enabled: false });
  return { ok: true };
}

window.SSPCloud = {
  on: (type, fn) => listeners[type].push(fn),
  get user() { return describe(user); },
  signInGoogle, signUpEmail, signInEmail, resetPassword,
  signOut: () => signOut(auth),
  loadProfile, saveProfile, getDevice, enablePush, disablePush,
  saveAttempt, listAttempts, deleteAttempt, saveMock, listMocks,
  saveMistake, listMistakes, deleteMistake
};
window.dispatchEvent(new Event("ssp-cloud-ready"));
