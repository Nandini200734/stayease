import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  limit,
  query,
  writeBatch,
  deleteDoc,
} from 'firebase/firestore';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  OperationType,
  auth,
  db,
  firebaseConfigured,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import { createInitialDemoState, DEMO_USERS } from '../data/demoData';
import type {
  AppNotification,
  AppView,
  Booking,
  BookingStatus,
  ClaimStatus,
  ComfortPreference,
  CustomerRecord,
  FoundItem,
  HousekeepingStatus,
  HousekeepingTask,
  Invoice,
  LostFoundMatch,
  LostReport,
  PaymentRecord,
  PriorityLevel,
  Room,
  RoomRating,
  RoomStatus,
  ServiceRequest,
  ServiceStatus,
  StaffMember,
  StayEaseState,
  UserProfile,
  UserRole,
} from '../types/stayease';
import {
  calculateInvoiceBreakdown,
  calculateNights,
  generateCode,
  generateId,
  hasBookingConflict,
} from '../utils/hotelLogic';

const DEMO_STORAGE_KEY = 'stayease_demo_state_v1';
const DEMO_SESSION_KEY = 'stayease_session_mode_v1';

export type ToastMessage = {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
};

interface StayEaseContextValue {
  mode: 'demo' | 'firebase';
  firebaseConnected: boolean;
  firebaseStatusMessage: string;
  authReady: boolean;
  currentUser: UserProfile | null;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  state: StayEaseState;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (type: ToastMessage['type'], message: string) => void;
  // Auth
  enterDemoRole: (role: UserRole) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string, phone: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateCurrentUserProfile: (patch: Partial<Pick<UserProfile, 'name' | 'phone' | 'address'>>) => Promise<void>;
  resetDemoData: () => void;
  seedFirebaseDemoRooms: () => Promise<void>;
  // Rooms
  saveRoom: (room: Omit<Room, 'id'> & { id?: string }) => Promise<void>;
  deleteRoom: (roomId: string) => Promise<void>;
  updateRoomStatus: (roomId: string, status: RoomStatus) => Promise<void>;
  // Bookings
  createBooking: (input: {
    roomId: string;
    checkIn: string;
    checkOut: string;
    guests: number;
    notes?: string;
    customerName?: string;
    customerEmail?: string;
    customerId?: string;
  }) => Promise<Booking>;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => Promise<void>;
  // Customers & Staff
  saveCustomer: (customer: Omit<CustomerRecord, 'id' | 'customerCode' | 'createdAt' | 'totalStays'> & { id?: string }) => Promise<void>;
  deleteCustomer: (customerId: string) => Promise<void>;
  saveStaff: (member: Omit<StaffMember, 'id' | 'staffCode' | 'createdAt' | 'assignedTasks' | 'completedTasks'> & { id?: string }) => Promise<void>;
  deleteStaff: (staffId: string) => Promise<void>;
  // Comfort Zone
  saveComfortPreference: (pref: ComfortPreference) => Promise<void>;
  submitRoomRating: (input: {
    bookingId: string;
    cleanliness: number;
    bedComfort: number;
    noiseLevel: number;
    lighting: number;
    ac: number;
    bathroom: number;
    roomView: number;
    overall: number;
    comment: string;
  }) => Promise<void>;
  // SilentService
  createServiceRequest: (input: {
    bookingId?: string;
    roomNumber: string;
    category: ServiceRequest['category'];
    priority: PriorityLevel;
    description: string;
  }) => Promise<ServiceRequest>;
  updateServiceRequest: (
    requestId: string,
    patch: {
      status?: ServiceStatus;
      assignedStaffId?: string;
      assignedStaffName?: string;
      completionNotes?: string;
      note?: string;
    }
  ) => Promise<void>;
  // Lost & Found
  registerFoundItem: (item: Omit<FoundItem, 'id' | 'itemCode' | 'createdAt' | 'status' | 'loggedBy'>) => Promise<FoundItem>;
  deleteFoundItem: (itemId: string) => Promise<void>;
  submitLostReport: (report: Omit<LostReport, 'id' | 'reportCode' | 'createdAt' | 'status' | 'customerId' | 'customerName'>) => Promise<LostReport>;
  upsertLostFoundMatches: (lostReportId: string, matches: Array<{ foundItemId: string; confidence: number; reasoning: string; matchedSignals: string[]; isAiGenerated: boolean }>) => Promise<void>;
  updateMatchStatus: (matchId: string, status: ClaimStatus, verificationDetails?: string) => Promise<void>;
  updateLostReportVerification: (reportId: string, verificationAnswer: string) => Promise<void>;
  // Housekeeping
  updateHousekeepingTask: (taskId: string, patch: Partial<Pick<HousekeepingTask, 'status' | 'assignedStaffId' | 'assignedStaffName' | 'notes' | 'priority'>>) => Promise<void>;
  createHousekeepingTask: (input: Omit<HousekeepingTask, 'id' | 'taskCode' | 'updatedAt'>) => Promise<void>;
  // Billing
  createOrUpdateInvoice: (input: {
    bookingId: string;
    foodCharges: number;
    serviceCharges: number;
    discount: number;
  }) => Promise<Invoice>;
  recordDemoPayment: (invoiceId: string, method: PaymentRecord['method']) => Promise<void>;
  refundInvoice: (invoiceId: string) => Promise<void>;
  // Notifications
  markNotificationRead: (notifId: string) => void;
  markAllNotificationsRead: () => void;
}

const StayEaseContext = createContext<StayEaseContextValue | null>(null);

function loadDemoState(): StayEaseState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDemoState();
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as StayEaseState;
  } catch {
    return createInitialDemoState();
  }
}

function toFirestorePayload<T extends object>(record: T): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (key === 'isDemo' || value === undefined) continue;
    cleaned[key] = value;
  }
  return cleaned;
}

function formatSyncErrorMessage(err: unknown, emailVerified?: boolean): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.toLowerCase().includes('missing or insufficient permissions')) {
    if (emailVerified === false) {
      return 'Please verify your email address before syncing your StayEase profile.';
    }
    return 'Unable to sync your profile due to Firestore permissions. You can continue exploring in Demo Mode.';
  }
  return 'Could not sync your Firebase profile. Please try again.';
}

export const StayEaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<'demo' | 'firebase'>('demo');
  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [firebaseStatusMessage, setFirebaseStatusMessage] = useState('Checking Firestore connection...');
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [state, setState] = useState<StayEaseState>(() => loadDemoState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: ToastMessage['type'], message: string) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-1), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist demo state to localStorage when in demo mode
  useEffect(() => {
    if (mode === 'demo') {
      try {
        localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [state, mode]);

  // Test Firebase connection on boot
  useEffect(() => {
    let mounted = true;
    testConnection().then((res) => {
      if (!mounted) return;
      setFirebaseConnected(res.ok);
      setFirebaseStatusMessage(res.message);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Restore demo role or observe Firebase Auth state
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    if (!auth) {
      if (autostart) {
        setMode('demo');
        setCurrentUser(DEMO_USERS.admin);
      }
      setAuthReady(true);
      return;
    }

    const savedDemoRole = localStorage.getItem(DEMO_SESSION_KEY) as UserRole | null;
    if (savedDemoRole && DEMO_USERS[savedDemoRole]) {
      setMode('demo');
      setCurrentUser(DEMO_USERS[savedDemoRole]);
      setAuthReady(true);
    } else if (autostart) {
      setMode('demo');
      setCurrentUser(DEMO_USERS.admin);
      localStorage.setItem(DEMO_SESSION_KEY, 'admin');
      setAuthReady(true);
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser && db) {
        try {
          const userRef = doc(db, 'users', fbUser.uid);
          const snap = await getDoc(userRef);
          const defaultRole: UserRole =
            fbUser.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase() ? 'admin' : 'customer';
          let profile: UserProfile;
          if (snap.exists()) {
            profile = { ...(snap.data() as UserProfile), isDemo: false };
          } else {
            const rawName = fbUser.displayName || fbUser.email?.split('@')[0] || 'StayEase Guest';
            profile = {
              id: fbUser.uid,
              name: rawName.slice(0, 120),
              email: (fbUser.email || '').slice(0, 180),
              phone: (fbUser.phoneNumber || '').slice(0, 40),
              role: defaultRole,
              address: '',
              isDemo: false,
              createdAt: new Date().toISOString(),
            };
            if (!fbUser.emailVerified) {
              throw new Error('Missing or insufficient permissions: email address is not verified.');
            }
            await setDoc(userRef, toFirestorePayload(profile));
          }
          localStorage.removeItem(DEMO_SESSION_KEY);
          setMode('firebase');
          setCurrentUser(profile);
          setAuthReady(true);
          // Load live Firestore rooms and ratings (bounded queries)
          try {
            const roomSnap = await getDocs(query(collection(db, 'rooms'), limit(50)));
            const ratingSnap = await getDocs(query(collection(db, 'roomRatings'), limit(100)));
            if (!roomSnap.empty) {
              setState((prev) => ({
                ...prev,
                rooms: roomSnap.docs.map((d) => d.data() as Room),
                roomRatings: ratingSnap.docs.map((d) => d.data() as RoomRating),
              }));
            }
          } catch {
            // Keep existing local view gracefully if collections empty
          }
        } catch (err) {
          const errInfo = {
            error: err instanceof Error ? err.message : String(err),
            operationType: OperationType.WRITE,
            path: `users/${fbUser.uid}`,
            authInfo: {
              userId: fbUser.uid,
              email: fbUser.email,
              emailVerified: fbUser.emailVerified,
              isAnonymous: fbUser.isAnonymous,
            },
          };
          console.error('Firebase profile sync failed:', JSON.stringify(errInfo));
          notify('error', formatSyncErrorMessage(err, fbUser.emailVerified));
          setAuthReady(true);
        }
      } else {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, [notify]);

  const pushNotification = useCallback((notif: Omit<AppNotification, 'id' | 'read' | 'createdAt'>) => {
    const record: AppNotification = {
      ...notif,
      id: generateId('notif'),
      read: false,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      notifications: [record, ...prev.notifications].slice(0, 40),
    }));
  }, []);

  // Auth actions
  const enterDemoRole = useCallback((role: UserRole) => {
    setMode('demo');
    setCurrentUser(DEMO_USERS[role]);
    setActiveView('dashboard');
    localStorage.setItem(DEMO_SESSION_KEY, role);
    notify('info', `Entered clearly labelled Demo Mode as ${role.toUpperCase()}.`);
  }, [notify]);

  const signInWithGoogle = useCallback(async () => {
    if (!auth) {
      throw new Error('Firebase Auth is not configured.');
    }
    await signInWithPopup(auth, googleProvider);
    notify('success', 'Signed in with Google via Firebase Authentication.');
  }, [notify]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase Auth is not configured.');
    try {
      await signInWithEmailAndPassword(auth, email, password);
      notify('success', 'Signed in successfully.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operation-not-allowed')) {
        throw new Error('Email/Password sign-in is not enabled in Firebase Console yet. Use Google Sign-In or Demo Mode below.');
      }
      throw new Error(msg);
    }
  }, [notify]);

  const registerWithEmail = useCallback(async (name: string, email: string, password: string, phone: string) => {
    if (!auth || !db) throw new Error('Firebase Auth is not configured.');
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name });
      const profile: UserProfile = {
        id: cred.user.uid,
        name: name.trim().slice(0, 120),
        email: email.trim().slice(0, 180),
        phone: phone.trim().slice(0, 40),
        role: email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase() ? 'admin' : 'customer',
        createdAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'users', cred.user.uid), toFirestorePayload(profile));
      notify('success', 'Account created! Welcome to StayEase.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operation-not-allowed')) {
        throw new Error('Email/Password registration requires enabling the provider in Firebase Console. Use Google Sign-In or Demo Mode.');
      }
      throw new Error(msg);
    }
  }, [notify]);

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!auth) {
      notify('info', 'Demo Mode: Password reset instructions simulated for ' + email);
      return;
    }
    await sendPasswordResetEmail(auth, email);
    notify('success', `Password reset link sent to ${email}.`);
  }, [notify]);

  const logout = useCallback(async () => {
    localStorage.removeItem(DEMO_SESSION_KEY);
    if (mode === 'firebase' && auth) {
      await firebaseSignOut(auth);
    }
    setCurrentUser(null);
    setActiveView('dashboard');
    notify('info', 'You have been signed out.');
  }, [mode, notify]);

  const updateCurrentUserProfile = useCallback(
    async (patch: Partial<Pick<UserProfile, 'name' | 'phone' | 'address'>>) => {
      if (!currentUser) return;
      const updated = { ...currentUser, ...patch };
      setCurrentUser(updated);
      if (mode === 'firebase' && db) {
        try {
          await setDoc(
            doc(db, 'users', currentUser.id),
            toFirestorePayload({ ...patch, updatedAt: new Date().toISOString() }),
            { merge: true }
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.id}`);
        }
      }
      notify('success', 'Profile updated.');
    },
    [currentUser, mode, notify]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialDemoState();
    setState(fresh);
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
    notify('info', 'Demo data restored to initial sample records.');
  }, [notify]);

  const seedFirebaseDemoRooms = useCallback(async () => {
    const firestore = db;
    if (!firestore || mode !== 'firebase' || currentUser?.role !== 'admin') {
      notify('error', 'Sign in as a Firebase Admin to seed live Firestore rooms.');
      return;
    }
    const batch = writeBatch(firestore);
    const seedRooms = createInitialDemoState().rooms.slice(0, 6);
    seedRooms.forEach((r) => {
      batch.set(doc(firestore, 'rooms', r.id), {
        id: r.id,
        roomNumber: r.roomNumber,
        category: r.category,
        pricePerNight: r.pricePerNight,
        floor: r.floor,
        bedType: r.bedType,
        maxOccupancy: r.maxOccupancy,
        view: r.view,
        noiseLevel: r.noiseLevel,
        lighting: r.lighting,
        acProfile: r.acProfile,
        facilities: r.facilities,
        description: r.description,
        imageUrl: r.imageUrl,
        status: r.status,
      });
    });
    try {
      await batch.commit();
      setState((prev) => ({ ...prev, rooms: seedRooms }));
      notify('success', 'Seeded 6 starter rooms to Cloud Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'rooms');
    }
  }, [currentUser, mode, notify]);

  // Room CRUD
  const saveRoom = useCallback(
    async (roomInput: Omit<Room, 'id'> & { id?: string }) => {
      const id = roomInput.id || generateId('room');
      const room: Room = { ...roomInput, id, updatedAt: new Date().toISOString() };
      if (mode === 'firebase' && db) {
        try {
          await setDoc(doc(db, 'rooms', id), toFirestorePayload(room));
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `rooms/${id}`);
        }
      }
      setState((prev) => {
        const exists = prev.rooms.some((r) => r.id === id);
        return {
          ...prev,
          rooms: exists ? prev.rooms.map((r) => (r.id === id ? room : r)) : [room, ...prev.rooms],
        };
      });
      notify('success', `Room ${room.roomNumber} saved.`);
    },
    [mode, notify]
  );

  const deleteRoom = useCallback(
    async (roomId: string) => {
      if (mode === 'firebase' && db) {
        try {
          await deleteDoc(doc(db, 'rooms', roomId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `rooms/${roomId}`);
        }
      }
      setState((prev) => ({
        ...prev,
        rooms: prev.rooms.filter((r) => r.id !== roomId),
      }));
      notify('success', 'Room deleted.');
    },
    [mode, notify]
  );

  const updateRoomStatus = useCallback(
    async (roomId: string, status: RoomStatus) => {
      setState((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) => (r.id === roomId ? { ...r, status, updatedAt: new Date().toISOString() } : r)),
      }));
      if (mode === 'firebase' && db) {
        try {
          await setDoc(doc(db, 'rooms', roomId), { status, updatedAt: new Date().toISOString() }, { merge: true });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `rooms/${roomId}`);
        }
      }
    },
    [mode]
  );

  // Booking CRUD
  const createBooking = useCallback(
    async (input: {
      roomId: string;
      checkIn: string;
      checkOut: string;
      guests: number;
      notes?: string;
      customerName?: string;
      customerEmail?: string;
      customerId?: string;
    }): Promise<Booking> => {
      const room = state.rooms.find((r) => r.id === input.roomId);
      if (!room) throw new Error('Selected room was not found.');
      const nights = calculateNights(input.checkIn, input.checkOut);
      if (nights <= 0) throw new Error('Checkout date must be after check-in date.');
      if (input.guests > room.maxOccupancy) {
        throw new Error(`Room ${room.roomNumber} accommodates up to ${room.maxOccupancy} guests.`);
      }
      const conflict = hasBookingConflict(state.bookings, room.id, input.checkIn, input.checkOut);
      if (conflict) {
        throw new Error(
          `Room ${room.roomNumber} is already booked (${conflict.checkIn} to ${conflict.checkOut}) under ${conflict.bookingCode}.`
        );
      }

      const bookingId = generateId('bkg');
      const bookingCode = generateCode('SE');
      const totalPrice = Math.round(nights * room.pricePerNight * 100) / 100;
      const customerId = input.customerId || currentUser?.id || 'demo-customer';
      const customerName = input.customerName || currentUser?.name || 'Guest';
      const customerEmail = input.customerEmail || currentUser?.email || '';

      const booking: Booking = {
        id: bookingId,
        bookingCode,
        customerId,
        customerName,
        customerEmail,
        roomId: room.id,
        roomNumber: room.roomNumber,
        roomCategory: room.category,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        guests: input.guests,
        nights,
        totalPrice,
        status: 'Confirmed',
        notes: input.notes?.trim() || '',
        isDemo: mode === 'demo',
        createdAt: new Date().toISOString(),
      };

      const invoiceBreakdown = calculateInvoiceBreakdown({
        booking,
        roomPricePerNight: room.pricePerNight,
        foodCharges: 0,
        serviceCharges: 0,
        discount: 0,
      });
      const invoice: Invoice = {
        id: generateId('inv'),
        invoiceCode: generateCode('INV-'),
        bookingId,
        bookingCode,
        customerId,
        customerName,
        customerEmail,
        roomNumber: room.roomNumber,
        nights,
        ...invoiceBreakdown,
        paymentStatus: 'Pending',
        isDemo: mode === 'demo',
        createdAt: new Date().toISOString().slice(0, 10),
      };

      if (mode === 'firebase' && db) {
        try {
          await setDoc(doc(db, 'bookings', bookingId), toFirestorePayload(booking));
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `bookings/${bookingId}`);
        }
      }

      setState((prev) => ({
        ...prev,
        bookings: [booking, ...prev.bookings],
        invoices: [invoice, ...prev.invoices],
        rooms: prev.rooms.map((r) => (r.id === room.id && r.status === 'Available' ? { ...r, status: 'Reserved' } : r)),
      }));
      pushNotification({
        recipientRole: 'receptionist',
        title: `New booking ${bookingCode}`,
        message: `${customerName} booked Room ${room.roomNumber} (${nights} night${nights > 1 ? 's' : ''}).`,
        type: 'booking',
      });
      notify('success', `Booking ${bookingCode} confirmed for Room ${room.roomNumber}.`);
      return booking;
    },
    [currentUser, mode, notify, pushNotification, state.bookings, state.rooms]
  );

  const updateBookingStatus = useCallback(
    async (bookingId: string, status: BookingStatus) => {
      const target = state.bookings.find((b) => b.id === bookingId);
      if (!target) return;
      if (mode === 'firebase' && db) {
        try {
          await setDoc(doc(db, 'bookings', bookingId), { status, updatedAt: new Date().toISOString() }, { merge: true });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}`);
        }
      }
      setState((prev) => {
        const nextRoomStatus: RoomStatus | null =
          status === 'Checked In'
            ? 'Occupied'
            : status === 'Checked Out'
            ? 'Cleaning'
            : status === 'Cancelled'
            ? 'Available'
            : status === 'Confirmed'
            ? 'Reserved'
            : null;
        const newHkTask: HousekeepingTask[] =
          status === 'Checked Out'
            ? [
                {
                  id: generateId('hk'),
                  taskCode: generateCode('HK-'),
                  roomId: target.roomId,
                  roomNumber: target.roomNumber,
                  taskType: 'Turnover Cleaning',
                  priority: 'High',
                  status: 'Pending',
                  scheduledFor: new Date().toISOString().slice(0, 10),
                  notes: `Auto-scheduled after checkout of booking ${target.bookingCode}.`,
                  updatedAt: new Date().toISOString(),
                },
              ]
            : [];
        return {
          ...prev,
          bookings: prev.bookings.map((b) =>
            b.id === bookingId ? { ...b, status, updatedAt: new Date().toISOString() } : b
          ),
          rooms: nextRoomStatus
            ? prev.rooms.map((r) => (r.id === target.roomId ? { ...r, status: nextRoomStatus } : r))
            : prev.rooms,
          housekeepingTasks: [...newHkTask, ...prev.housekeepingTasks],
        };
      });
      notify('success', `Booking ${target.bookingCode} updated to ${status}.`);
    },
    [mode, notify, state.bookings]
  );

  // Customers & Staff
  const saveCustomer = useCallback(
    async (input: Omit<CustomerRecord, 'id' | 'customerCode' | 'createdAt' | 'totalStays'> & { id?: string }) => {
      const id = input.id || generateId('cust');
      setState((prev) => {
        const existing = prev.customers.find((c) => c.id === id);
        const record: CustomerRecord = existing
          ? { ...existing, ...input }
          : {
              ...input,
              id,
              customerCode: generateCode('CUST-'),
              totalStays: 0,
              createdAt: new Date().toISOString(),
            };
        return {
          ...prev,
          customers: existing
            ? prev.customers.map((c) => (c.id === id ? record : c))
            : [record, ...prev.customers],
        };
      });
      notify('success', 'Customer record saved.');
    },
    [notify]
  );

  const deleteCustomer = useCallback(
    async (customerId: string) => {
      setState((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== customerId),
      }));
      notify('success', 'Customer removed.');
    },
    [notify]
  );

  const saveStaff = useCallback(
    async (input: Omit<StaffMember, 'id' | 'staffCode' | 'createdAt' | 'assignedTasks' | 'completedTasks'> & { id?: string }) => {
      const id = input.id || generateId('staff');
      setState((prev) => {
        const existing = prev.staff.find((s) => s.id === id);
        const record: StaffMember = existing
          ? { ...existing, ...input }
          : {
              ...input,
              id,
              staffCode: generateCode('STF-'),
              assignedTasks: 0,
              completedTasks: 0,
              createdAt: new Date().toISOString(),
            };
        return {
          ...prev,
          staff: existing ? prev.staff.map((s) => (s.id === id ? record : s)) : [record, ...prev.staff],
        };
      });
      notify('success', 'Staff member saved.');
    },
    [notify]
  );

  const deleteStaff = useCallback(
    async (staffId: string) => {
      setState((prev) => ({
        ...prev,
        staff: prev.staff.filter((s) => s.id !== staffId),
      }));
      notify('success', 'Staff member deleted.');
    },
    [notify]
  );

  // Comfort Zone
  const saveComfortPreference = useCallback(
    async (pref: ComfortPreference) => {
      setState((prev) => ({
        ...prev,
        comfortPreferences: {
          ...prev.comfortPreferences,
          [pref.customerId]: pref,
        },
      }));
      if (mode === 'firebase' && db) {
        try {
          await setDoc(doc(db, 'comfortPreferences', pref.customerId), toFirestorePayload(pref));
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `comfortPreferences/${pref.customerId}`);
        }
      }
      notify('success', 'Comfort Zone preferences updated.');
    },
    [mode, notify]
  );

  const submitRoomRating = useCallback(
    async (input: {
      bookingId: string;
      cleanliness: number;
      bedComfort: number;
      noiseLevel: number;
      lighting: number;
      ac: number;
      bathroom: number;
      roomView: number;
      overall: number;
      comment: string;
    }) => {
      const booking = state.bookings.find((b) => b.id === input.bookingId);
      if (!booking || booking.status !== 'Checked Out') {
        throw new Error('Only guests with a completed (Checked Out) stay can submit a verified review.');
      }
      if (state.roomRatings.some((r) => r.bookingId === input.bookingId)) {
        throw new Error('A verified review has already been submitted for this booking.');
      }
      const rating: RoomRating = {
        id: generateId('rat'),
        roomId: booking.roomId,
        roomNumber: booking.roomNumber,
        customerId: currentUser?.id || booking.customerId,
        customerName: currentUser?.name || booking.customerName,
        ...input,
        comment: input.comment.trim(),
        verified: true,
        isDemo: mode === 'demo',
        createdAt: new Date().toISOString(),
      };
      if (mode === 'firebase' && db) {
        try {
          await setDoc(doc(db, 'roomRatings', rating.id), toFirestorePayload(rating));
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `roomRatings/${rating.id}`);
        }
      }
      setState((prev) => ({
        ...prev,
        roomRatings: [rating, ...prev.roomRatings],
      }));
      notify('success', `Verified review saved for Room ${booking.roomNumber}.`);
    },
    [currentUser, mode, notify, state.bookings, state.roomRatings]
  );

  // SilentService
  const createServiceRequest = useCallback(
    async (input: {
      bookingId?: string;
      roomNumber: string;
      category: ServiceRequest['category'];
      priority: PriorityLevel;
      description: string;
    }): Promise<ServiceRequest> => {
      const now = new Date().toISOString();
      const req: ServiceRequest = {
        id: generateId('sr'),
        requestCode: generateCode('SS'),
        customerId: currentUser?.id || 'demo-customer',
        customerName: currentUser?.name || 'Guest',
        bookingId: input.bookingId,
        roomNumber: input.roomNumber,
        category: input.category,
        priority: input.priority,
        description: input.description.trim(),
        status: 'Submitted',
        timeline: [
          {
            status: 'Submitted',
            timestamp: now,
            note: 'Submitted digitally via SilentService',
            actor: currentUser?.name || 'Guest',
          },
        ],
        isDemo: mode === 'demo',
        createdAt: now,
        updatedAt: now,
      };
      if (mode === 'firebase' && db) {
        try {
          await setDoc(doc(db, 'serviceRequests', req.id), toFirestorePayload(req));
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `serviceRequests/${req.id}`);
        }
      }
      setState((prev) => ({
        ...prev,
        serviceRequests: [req, ...prev.serviceRequests],
        housekeepingTasks:
          req.category === 'Housekeeping' || req.category === 'Room Cleaning' || req.category === 'Extra Towels'
            ? [
                {
                  id: generateId('hk'),
                  taskCode: generateCode('HK-'),
                  roomId: prev.rooms.find((r) => r.roomNumber === req.roomNumber)?.id || 'unknown',
                  roomNumber: req.roomNumber,
                  taskType: 'Guest Request',
                  priority: req.priority,
                  status: 'Pending',
                  scheduledFor: now.slice(0, 10),
                  notes: `Linked to SilentService ${req.requestCode} — ${req.category}`,
                  sourceRequestId: req.id,
                  updatedAt: now,
                },
                ...prev.housekeepingTasks,
              ]
            : prev.housekeepingTasks,
      }));
      pushNotification({
        recipientRole: 'staff',
        title: `New SilentService ${req.requestCode}`,
        message: `${req.category} requested for Room ${req.roomNumber} (${req.priority} priority).`,
        type: 'service',
      });
      notify('success', `SilentService request ${req.requestCode} submitted.`);
      return req;
    },
    [currentUser, mode, notify, pushNotification]
  );

  const updateServiceRequest = useCallback(
    async (
      requestId: string,
      patch: {
        status?: ServiceStatus;
        assignedStaffId?: string;
        assignedStaffName?: string;
        completionNotes?: string;
        note?: string;
      }
    ) => {
      const now = new Date().toISOString();
      const actor = currentUser?.name || 'Hotel Staff';
      setState((prev) => ({
        ...prev,
        serviceRequests: prev.serviceRequests.map((r) => {
          if (r.id !== requestId) return r;
          const nextStatus = patch.status ?? r.status;
          const entry =
            patch.status || patch.note
              ? [
                  ...r.timeline,
                  {
                    status: nextStatus,
                    timestamp: now,
                    note: patch.note || patch.completionNotes || `Status updated to ${nextStatus}`,
                    actor,
                  },
                ]
              : r.timeline;
          return {
            ...r,
            status: nextStatus,
            assignedStaffId: patch.assignedStaffId ?? r.assignedStaffId,
            assignedStaffName: patch.assignedStaffName ?? r.assignedStaffName,
            completionNotes: patch.completionNotes ?? r.completionNotes,
            timeline: entry,
            updatedAt: now,
          };
        }),
        staff: patch.status === 'Completed'
          ? prev.staff.map((s) =>
              s.id === (patch.assignedStaffId ?? prev.serviceRequests.find((r) => r.id === requestId)?.assignedStaffId)
                ? { ...s, completedTasks: s.completedTasks + 1 }
                : s
            )
          : prev.staff,
      }));
      notify('success', 'Service request updated.');
    },
    [currentUser, notify]
  );

  // Lost & Found
  const registerFoundItem = useCallback(
    async (item: Omit<FoundItem, 'id' | 'itemCode' | 'createdAt' | 'status' | 'loggedBy'>): Promise<FoundItem> => {
      const record: FoundItem = {
        ...item,
        id: generateId('fi'),
        itemCode: generateCode('LF'),
        loggedBy: currentUser?.name || 'Hotel Staff',
        status: 'In Storage',
        isDemo: mode === 'demo',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        foundItems: [record, ...prev.foundItems],
      }));
      notify('success', `Found item ${record.itemCode} registered.`);
      return record;
    },
    [currentUser, mode, notify]
  );

  const deleteFoundItem = useCallback(
    async (itemId: string) => {
      setState((prev) => ({
        ...prev,
        foundItems: prev.foundItems.filter((f) => f.id !== itemId),
      }));
      notify('success', 'Found item removed.');
    },
    [notify]
  );

  const submitLostReport = useCallback(
    async (report: Omit<LostReport, 'id' | 'reportCode' | 'createdAt' | 'status' | 'customerId' | 'customerName'>): Promise<LostReport> => {
      const record: LostReport = {
        ...report,
        id: generateId('lr'),
        reportCode: generateCode('LR'),
        customerId: currentUser?.id || 'demo-customer',
        customerName: currentUser?.name || 'Guest',
        status: 'Report Submitted',
        isDemo: mode === 'demo',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        lostReports: [record, ...prev.lostReports],
      }));
      pushNotification({
        recipientRole: 'admin',
        title: `New lost report ${record.reportCode}`,
        message: `${record.customerName} reported a missing ${record.itemName}.`,
        type: 'lostfound',
      });
      notify('success', `Lost item report ${record.reportCode} submitted.`);
      return record;
    },
    [currentUser, mode, notify, pushNotification]
  );

  const upsertLostFoundMatches = useCallback(
    async (
      lostReportId: string,
      matches: Array<{
        foundItemId: string;
        confidence: number;
        reasoning: string;
        matchedSignals: string[];
        isAiGenerated: boolean;
      }>
    ) => {
      const report = state.lostReports.find((r) => r.id === lostReportId);
      if (!report) return;
      const now = new Date().toISOString();
      const newRecords: LostFoundMatch[] = matches.map((m) => ({
        id: generateId('lfm'),
        lostReportId,
        foundItemId: m.foundItemId,
        customerId: report.customerId,
        confidence: m.confidence,
        reasoning: m.reasoning,
        matchedSignals: m.matchedSignals,
        status: 'Possible Match Found',
        isAiGenerated: m.isAiGenerated,
        createdAt: now,
        updatedAt: now,
      }));
      setState((prev) => ({
        ...prev,
        lostFoundMatches: [
          ...newRecords,
          ...prev.lostFoundMatches.filter((m) => m.lostReportId !== lostReportId),
        ],
        lostReports: prev.lostReports.map((r) =>
          r.id === lostReportId && newRecords.length > 0 ? { ...r, status: 'Possible Match Found' } : r
        ),
        foundItems: prev.foundItems.map((fi) =>
          newRecords.some((m) => m.foundItemId === fi.id) && fi.status === 'In Storage'
            ? { ...fi, status: 'Possible Match' }
            : fi
        ),
      }));
      if (newRecords.length > 0) {
        pushNotification({
          recipientRole: 'admin',
          title: 'AI Possible Match Identified',
          message: `${newRecords.length} possible match${newRecords.length > 1 ? 'es' : ''} found for report ${report.reportCode}. Verification required.`,
          type: 'lostfound',
        });
      }
    },
    [pushNotification, state.lostReports]
  );

  const updateMatchStatus = useCallback(
    async (matchId: string, status: ClaimStatus, verificationDetails?: string) => {
      const target = state.lostFoundMatches.find((m) => m.id === matchId);
      if (!target) return;
      setState((prev) => ({
        ...prev,
        lostFoundMatches: prev.lostFoundMatches.map((m) =>
          m.id === matchId
            ? {
                ...m,
                status,
                verificationDetails: verificationDetails ?? m.verificationDetails,
                reviewedBy: currentUser?.name || 'Admin',
                updatedAt: new Date().toISOString(),
              }
            : m
        ),
        lostReports: prev.lostReports.map((r) => (r.id === target.lostReportId ? { ...r, status } : r)),
        foundItems: prev.foundItems.map((f) =>
          f.id === target.foundItemId
            ? {
                ...f,
                status:
                  status === 'Recovered'
                    ? 'Recovered'
                    : status === 'Approved'
                    ? 'Claimed'
                    : status === 'Rejected'
                    ? 'In Storage'
                    : 'Possible Match',
              }
            : f
        ),
      }));
      notify('success', `Claim updated to ${status}.`);
    },
    [currentUser, notify, state.lostFoundMatches]
  );

  const updateLostReportVerification = useCallback(
    async (reportId: string, verificationAnswer: string) => {
      setState((prev) => ({
        ...prev,
        lostReports: prev.lostReports.map((r) =>
          r.id === reportId
            ? { ...r, verificationAnswer, status: 'Verification Pending' }
            : r
        ),
        lostFoundMatches: prev.lostFoundMatches.map((m) =>
          m.lostReportId === reportId ? { ...m, status: 'Verification Pending' } : m
        ),
      }));
      notify('success', 'Ownership details sent for administrator verification.');
    },
    [notify]
  );

  // Housekeeping
  const updateHousekeepingTask = useCallback(
    async (
      taskId: string,
      patch: Partial<Pick<HousekeepingTask, 'status' | 'assignedStaffId' | 'assignedStaffName' | 'notes' | 'priority'>>
    ) => {
      const target = state.housekeepingTasks.find((t) => t.id === taskId);
      setState((prev) => ({
        ...prev,
        housekeepingTasks: prev.housekeepingTasks.map((t) =>
          t.id === taskId ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t
        ),
        rooms:
          patch.status === 'Ready' && target
            ? prev.rooms.map((r) => (r.id === target.roomId && r.status === 'Cleaning' ? { ...r, status: 'Available' } : r))
            : prev.rooms,
      }));
      notify('success', 'Housekeeping task updated.');
    },
    [notify, state.housekeepingTasks]
  );

  const createHousekeepingTask = useCallback(
    async (input: Omit<HousekeepingTask, 'id' | 'taskCode' | 'updatedAt'>) => {
      const record: HousekeepingTask = {
        ...input,
        id: generateId('hk'),
        taskCode: generateCode('HK-'),
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        housekeepingTasks: [record, ...prev.housekeepingTasks],
      }));
      notify('success', `Task ${record.taskCode} scheduled.`);
    },
    [notify]
  );

  // Billing
  const createOrUpdateInvoice = useCallback(
    async (input: {
      bookingId: string;
      foodCharges: number;
      serviceCharges: number;
      discount: number;
    }): Promise<Invoice> => {
      const booking = state.bookings.find((b) => b.id === input.bookingId);
      if (!booking) throw new Error('Booking not found.');
      const room = state.rooms.find((r) => r.id === booking.roomId);
      const breakdown = calculateInvoiceBreakdown({
        booking,
        roomPricePerNight: room?.pricePerNight ?? Math.round(booking.totalPrice / Math.max(1, booking.nights)),
        foodCharges: input.foodCharges,
        serviceCharges: input.serviceCharges,
        discount: input.discount,
      });
      const existing = state.invoices.find((i) => i.bookingId === booking.id);
      const invoice: Invoice = existing
        ? { ...existing, ...breakdown }
        : {
            id: generateId('inv'),
            invoiceCode: generateCode('INV-'),
            bookingId: booking.id,
            bookingCode: booking.bookingCode,
            customerId: booking.customerId,
            customerName: booking.customerName,
            customerEmail: booking.customerEmail,
            roomNumber: booking.roomNumber,
            nights: booking.nights,
            ...breakdown,
            paymentStatus: 'Pending',
            isDemo: mode === 'demo',
            createdAt: new Date().toISOString().slice(0, 10),
          };
      setState((prev) => ({
        ...prev,
        invoices: existing
          ? prev.invoices.map((i) => (i.id === existing.id ? invoice : i))
          : [invoice, ...prev.invoices],
      }));
      notify('success', `Invoice ${invoice.invoiceCode} saved.`);
      return invoice;
    },
    [mode, notify, state.bookings, state.invoices, state.rooms]
  );

  const recordDemoPayment = useCallback(
    async (invoiceId: string, method: PaymentRecord['method']) => {
      const inv = state.invoices.find((i) => i.id === invoiceId);
      if (!inv) return;
      const payment: PaymentRecord = {
        id: generateId('pay'),
        paymentCode: generateCode('PAY-'),
        invoiceId: inv.id,
        invoiceCode: inv.invoiceCode,
        customerId: inv.customerId,
        customerName: inv.customerName,
        amount: inv.totalAmount,
        method,
        status: 'Paid',
        isDemo: true,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({
        ...prev,
        invoices: prev.invoices.map((i) => (i.id === invoiceId ? { ...i, paymentStatus: 'Paid' } : i)),
        payments: [payment, ...prev.payments],
      }));
      notify('success', `Demo payment ${payment.paymentCode} recorded for ${inv.invoiceCode}.`);
    },
    [notify, state.invoices]
  );

  const refundInvoice = useCallback(
    async (invoiceId: string) => {
      setState((prev) => ({
        ...prev,
        invoices: prev.invoices.map((i) => (i.id === invoiceId ? { ...i, paymentStatus: 'Refunded' } : i)),
        payments: prev.payments.map((p) => (p.invoiceId === invoiceId ? { ...p, status: 'Refunded' } : p)),
      }));
      notify('info', 'Invoice marked as Refunded.');
    },
    [notify]
  );

  const markNotificationRead = useCallback((notifId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === notifId ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const value = useMemo<StayEaseContextValue>(
    () => ({
      mode,
      firebaseConnected,
      firebaseStatusMessage,
      authReady,
      currentUser,
      activeView,
      setActiveView,
      state,
      toasts,
      dismissToast,
      notify,
      enterDemoRole,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      requestPasswordReset,
      logout,
      updateCurrentUserProfile,
      resetDemoData,
      seedFirebaseDemoRooms,
      saveRoom,
      deleteRoom,
      updateRoomStatus,
      createBooking,
      updateBookingStatus,
      saveCustomer,
      deleteCustomer,
      saveStaff,
      deleteStaff,
      saveComfortPreference,
      submitRoomRating,
      createServiceRequest,
      updateServiceRequest,
      registerFoundItem,
      deleteFoundItem,
      submitLostReport,
      upsertLostFoundMatches,
      updateMatchStatus,
      updateLostReportVerification,
      updateHousekeepingTask,
      createHousekeepingTask,
      createOrUpdateInvoice,
      recordDemoPayment,
      refundInvoice,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      mode,
      firebaseConnected,
      firebaseStatusMessage,
      authReady,
      currentUser,
      activeView,
      state,
      toasts,
      dismissToast,
      notify,
      enterDemoRole,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      requestPasswordReset,
      logout,
      updateCurrentUserProfile,
      resetDemoData,
      seedFirebaseDemoRooms,
      saveRoom,
      deleteRoom,
      updateRoomStatus,
      createBooking,
      updateBookingStatus,
      saveCustomer,
      deleteCustomer,
      saveStaff,
      deleteStaff,
      saveComfortPreference,
      submitRoomRating,
      createServiceRequest,
      updateServiceRequest,
      registerFoundItem,
      deleteFoundItem,
      submitLostReport,
      upsertLostFoundMatches,
      updateMatchStatus,
      updateLostReportVerification,
      updateHousekeepingTask,
      createHousekeepingTask,
      createOrUpdateInvoice,
      recordDemoPayment,
      refundInvoice,
      markNotificationRead,
      markAllNotificationsRead,
    ]
  );

  return <StayEaseContext.Provider value={value}>{children}</StayEaseContext.Provider>;
};

export function useStayEase(): StayEaseContextValue {
  const ctx = useContext(StayEaseContext);
  if (!ctx) throw new Error('useStayEase must be used within StayEaseProvider');
  return ctx;
}
