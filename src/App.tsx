import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { Gamepad2, Menu, ShieldCheck, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminModal } from './components/AdminModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GamesSidebar } from './components/GamesSidebar';
import { LessonPlansView } from './components/LessonPlansView';
import { LiveClock } from './components/LiveClock';
import { OverviewView } from './components/OverviewView';
import { ParticipationPickerView } from './components/ParticipationPickerView';
import { QuoteCard } from './components/QuoteCard';
import { ResourcesView } from './components/ResourcesView';
import { TrackingView } from './components/TrackingView';
import { getCurrentWeekKey } from './lib/dates';
import {
  buildInitialAttendance,
  buildInitialGames,
  buildInitialHomework,
  buildInitialHomeworkChecks,
  buildInitialLessonPlans,
  buildInitialResources,
  buildLocalFallbackStudents,
  INITIAL_STUDENTS,
} from './lib/defaultData';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import {
  ADMIN_EMAIL,
  type AttendanceRecord,
  type AttendanceStatus,
  type GameItem,
  type Homework,
  type HomeworkCheck,
  type HomeworkStatus,
  type LessonPlanItem,
  type NavTab,
  type PortalSettings,
  type ResourceItem,
  type ResourceKind,
  type Student,
} from './lib/types';

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'overview', label: 'Genel Bakış' },
  { id: 'tracking', label: 'Haftalık Takip' },
  { id: 'picker', label: 'Söz Hakkı' },
  { id: 'plans', label: 'Ders Planları' },
  { id: 'resources', label: 'Kaynaklar' },
];

const HW_CYCLE: HomeworkStatus[] = ['done', 'missing', 'pending', 'excused'];
const ATT_CYCLE: AttendanceStatus[] = ['present', 'absent', 'late', 'excused'];

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [weekKey, setWeekKey] = useState<string>(() => getCurrentWeekKey());
  const [adminOpen, setAdminOpen] = useState(false);
  const [mobileGamesOpen, setMobileGamesOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Firebase Auth state
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);

  // Custom server-verified admin session (token strictly in JS memory, never localStorage)
  const [customAuthToken, setCustomAuthToken] = useState<string | null>(null);
  const [customAuthUser, setCustomAuthUser] = useState<string | null>(null);

  const canEdit = isFirebaseAdmin || Boolean(customAuthUser);

  // Portal settings & data state
  const [settings, setSettings] = useState<PortalSettings>({
    hideSurnames: true,
    seeded: false,
    welcomeNote:
      'Haftalık ödev ve devamsızlık takibi, söz hakkı seçimi, ders planları ve kaynak paylaşımı tek çatı altında.',
  });

  const [cloudLoaded, setCloudLoaded] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [homework, setHomework] = useState<Homework[]>([]);
  const [homeworkChecks, setHomeworkChecks] = useState<HomeworkCheck[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [games, setGames] = useState<GameItem[]>([]);
  const [lessonPlans, setLessonPlans] = useState<LessonPlanItem[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);

  // Local fallback preview data when Firestore hasn't been seeded yet
  const [localSeedStudents, setLocalSeedStudents] = useState<Student[]>(() =>
    buildLocalFallbackStudents()
  );
  const [localSeedHomework, setLocalSeedHomework] = useState<Homework[]>(() =>
    buildInitialHomework()
  );
  const [localSeedChecks, setLocalSeedChecks] = useState<HomeworkCheck[]>(() =>
    buildInitialHomeworkChecks()
  );
  const [localSeedAttendance, setLocalSeedAttendance] = useState<AttendanceRecord[]>(() =>
    buildInitialAttendance()
  );
  const [localSeedGames, setLocalSeedGames] = useState<GameItem[]>(() =>
    buildInitialGames()
  );
  const [localSeedPlans, setLocalSeedPlans] = useState<LessonPlanItem[]>(() =>
    buildInitialLessonPlans()
  );
  const [localSeedResources, setLocalSeedResources] = useState<ResourceItem[]>(() =>
    buildInitialResources()
  );

  // Auth listener & admin check
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      if (!user) {
        setIsFirebaseAdmin(false);
        return;
      }
      if (user.emailVerified && user.email === ADMIN_EMAIL) {
        setIsFirebaseAdmin(true);
        return;
      }
      try {
        const marker = await getDoc(doc(db, 'admins', user.uid));
        setIsFirebaseAdmin(marker.exists() && Boolean(user.emailVerified));
      } catch {
        setIsFirebaseAdmin(false);
      }
    });
    return unsub;
  }, []);

  // Load portal settings once on mount
  useEffect(() => {
    let active = true;
    getDoc(doc(db, 'portalMeta', 'settings'))
      .then((snap) => {
        if (!active || !snap.exists()) return;
        const d = snap.data();
        setSettings({
          hideSurnames: Boolean(d.hideSurnames ?? true),
          seeded: Boolean(d.seeded ?? false),
          welcomeNote: typeof d.welcomeNote === 'string' ? d.welcomeNote : '',
        });
      })
      .catch(() => {
        // Default settings remain active if document not yet created
      });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to bounded public collections for live updates across devices
  useEffect(() => {
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'students'), orderBy('orderIndex'), limit(100)),
        (snap) => {
          setStudents(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                firstName: String(data.firstName ?? ''),
                surnameInitial: String(data.surnameInitial ?? ''),
                orderIndex: Number(data.orderIndex ?? 0),
                inWeeklyTracker: Boolean(data.inWeeklyTracker),
                handRaised: Boolean(data.handRaised),
                pickedInRound: Boolean(data.pickedInRound),
                pickCount: Number(data.pickCount ?? 0),
              };
            })
          );
          setCloudLoaded(true);
        },
        (err) => {
          console.warn('Students snapshot:', err.message);
          setCloudLoaded(true);
        }
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'homework'), limit(100)),
        (snap) => {
          setHomework(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                weekKey: String(data.weekKey ?? ''),
                title: String(data.title ?? ''),
                subject: String(data.subject ?? ''),
                dueDate: String(data.dueDate ?? ''),
                description: String(data.description ?? ''),
                authorId: String(data.authorId ?? ''),
              };
            })
          );
        },
        (err) => console.warn('Homework snapshot:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'homeworkChecks'), limit(300)),
        (snap) => {
          setHomeworkChecks(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                homeworkId: String(data.homeworkId ?? ''),
                studentId: String(data.studentId ?? ''),
                weekKey: String(data.weekKey ?? ''),
                status: (data.status as HomeworkStatus) ?? 'pending',
              };
            })
          );
        },
        (err) => console.warn('HomeworkChecks snapshot:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'attendance'), limit(300)),
        (snap) => {
          setAttendance(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                studentId: String(data.studentId ?? ''),
                weekKey: String(data.weekKey ?? ''),
                dateKey: String(data.dateKey ?? ''),
                status: (data.status as AttendanceStatus) ?? 'present',
              };
            })
          );
        },
        (err) => console.warn('Attendance snapshot:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'games'), orderBy('orderIndex'), limit(60)),
        (snap) => {
          setGames(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                name: String(data.name ?? ''),
                url: String(data.url ?? ''),
                category: String(data.category ?? ''),
                orderIndex: Number(data.orderIndex ?? 0),
                authorId: String(data.authorId ?? ''),
              };
            })
          );
        },
        (err) => console.warn('Games snapshot:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'lessonPlans'), limit(100)),
        (snap) => {
          setLessonPlans(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                weekKey: String(data.weekKey ?? ''),
                dayIndex: Number(data.dayIndex ?? 0),
                timeSlot: String(data.timeSlot ?? ''),
                subject: String(data.subject ?? ''),
                topic: String(data.topic ?? ''),
                materials: String(data.materials ?? ''),
                notes: String(data.notes ?? ''),
                resourceUrl: String(data.resourceUrl ?? ''),
                authorId: String(data.authorId ?? ''),
              };
            })
          );
        },
        (err) => console.warn('LessonPlans snapshot:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'resources'), limit(100)),
        (snap) => {
          setResources(
            snap.docs.map((d) => {
              const data = d.data();
              const ts = data.createdAt?.toMillis?.() ?? 0;
              return {
                id: d.id,
                kind: (data.kind as ResourceKind) ?? 'duyuru',
                title: String(data.title ?? ''),
                content: String(data.content ?? ''),
                url: String(data.url ?? ''),
                pinned: Boolean(data.pinned),
                authorId: String(data.authorId ?? ''),
                createdAtMs: ts,
              };
            })
          );
        },
        (err) => console.warn('Resources snapshot:', err.message)
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, []);

  // Determine whether we are viewing live Firestore docs or initial starter preview before seeding
  const usingCloud = cloudLoaded && (students.length > 0 || settings.seeded || games.length > 0 || homework.length > 0);
  const activeStudents = usingCloud ? students : localSeedStudents;
  const activeHomework = usingCloud ? homework : localSeedHomework;
  const activeChecks = usingCloud ? homeworkChecks : localSeedChecks;
  const activeAttendance = usingCloud ? attendance : localSeedAttendance;
  const activeGames = usingCloud ? games : localSeedGames;
  const activePlans = usingCloud ? lessonPlans : localSeedPlans;
  const activeResources = usingCloud ? resources : localSeedResources;

  const currentWeekKey = getCurrentWeekKey();
  const currentWeekHomework = useMemo(
    () => activeHomework.filter((h) => h.weekKey === currentWeekKey),
    [activeHomework, currentWeekKey]
  );
  const currentWeekPlans = useMemo(
    () => activePlans.filter((p) => p.weekKey === currentWeekKey),
    [activePlans, currentWeekKey]
  );
  const trackedCount = useMemo(
    () => activeStudents.filter((s) => s.inWeeklyTracker).length,
    [activeStudents]
  );

  // Auth handlers
  const handleGoogleSignIn = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const handleGoogleSignOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  const handleCustomLogout = useCallback(async () => {
    if (customAuthToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${customAuthToken}` },
      }).catch(() => {});
    }
    setCustomAuthToken(null);
    setCustomAuthUser(null);
  }, [customAuthToken]);

  // One-time guarded seed to Firestore
  const handleSeedInitialData = useCallback(async () => {
    if (!isFirebaseAdmin || !fbUser) return;
    const batch = writeBatch(db);
    const currentWeek = getCurrentWeekKey();

    INITIAL_STUDENTS.forEach((s, idx) => {
      batch.set(doc(db, 'students', s.id), {
        firstName: s.firstName,
        surnameInitial: s.surnameInitial,
        orderIndex: idx,
        inWeeklyTracker: s.inWeeklyTracker,
        handRaised: idx % 3 === 0,
        pickedInRound: false,
        pickCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    buildInitialHomework(currentWeek).forEach((hw) => {
      batch.set(doc(db, 'homework', hw.id), {
        weekKey: hw.weekKey,
        title: hw.title,
        subject: hw.subject,
        dueDate: hw.dueDate,
        description: hw.description,
        authorId: fbUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    buildInitialLessonPlans(currentWeek).forEach((pl) => {
      batch.set(doc(db, 'lessonPlans', pl.id), {
        weekKey: pl.weekKey,
        dayIndex: pl.dayIndex,
        timeSlot: pl.timeSlot,
        subject: pl.subject,
        topic: pl.topic,
        materials: pl.materials,
        notes: pl.notes,
        resourceUrl: pl.resourceUrl,
        authorId: fbUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    buildInitialResources().forEach((r) => {
      batch.set(doc(db, 'resources', r.id), {
        kind: r.kind,
        title: r.title,
        content: r.content,
        url: r.url,
        pinned: r.pinned,
        authorId: fbUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    buildInitialGames().forEach((g) => {
      batch.set(doc(db, 'games', g.id), {
        name: g.name,
        url: g.url,
        category: g.category,
        orderIndex: g.orderIndex,
        authorId: fbUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    batch.set(doc(db, 'portalMeta', 'settings'), {
      hideSurnames: settings.hideSurnames,
      seeded: true,
      welcomeNote: settings.welcomeNote,
      updatedAt: serverTimestamp(),
      updatedBy: fbUser.uid,
    });

    try {
      await batch.commit();
      setSettings((prev) => ({ ...prev, seeded: true }));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch-seed');
    }
  }, [isFirebaseAdmin, fbUser, settings.hideSurnames, settings.welcomeNote]);

  // Settings
  const handleToggleHideSurnames = async (next: boolean) => {
    setSettings((prev) => ({ ...prev, hideSurnames: next }));
    if (isFirebaseAdmin && fbUser) {
      try {
        await setDoc(
          doc(db, 'portalMeta', 'settings'),
          {
            hideSurnames: next,
            seeded: settings.seeded,
            welcomeNote: settings.welcomeNote,
            updatedAt: serverTimestamp(),
            updatedBy: fbUser.uid,
          },
          { merge: false }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'portalMeta/settings');
      }
    }
  };

  // Students CRUD
  const handleAddStudent = async (
    firstName: string,
    surnameInitial: string,
    inWeeklyTracker: boolean,
    lastName?: string
  ) => {
    const id = makeId('ogr');
    const orderIndex = activeStudents.length;
    const newStudent: Student = {
      id,
      firstName,
      surnameInitial,
      orderIndex,
      inWeeklyTracker,
      handRaised: false,
      pickedInRound: false,
      pickCount: 0,
    };

    if (isFirebaseAdmin && fbUser && usingCloud) {
      try {
        await setDoc(doc(db, 'students', id), {
          firstName,
          surnameInitial,
          orderIndex,
          inWeeklyTracker,
          handRaised: false,
          pickedInRound: false,
          pickCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        if (lastName && lastName.trim()) {
          await setDoc(doc(db, 'studentPrivate', id), {
            lastName: lastName.trim(),
            teacherNote: '',
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `students/${id}`);
      }
    } else {
      setLocalSeedStudents((prev) => [...prev, newStudent]);
    }
  };

  const handleToggleWeeklyTracker = async (student: Student) => {
    const next = !student.inWeeklyTracker;
    if (isFirebaseAdmin && fbUser && usingCloud) {
      try {
        await updateDoc(doc(db, 'students', student.id), {
          inWeeklyTracker: next,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `students/${student.id}`);
      }
    } else {
      setLocalSeedStudents((prev) =>
        prev.map((s) => (s.id === student.id ? { ...s, inWeeklyTracker: next } : s))
      );
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    if (isFirebaseAdmin && fbUser && usingCloud) {
      try {
        await deleteDoc(doc(db, 'students', studentId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `students/${studentId}`);
      }
    } else {
      setLocalSeedStudents((prev) => prev.filter((s) => s.id !== studentId));
    }
  };

  // Participation Picker handlers
  const handleToggleHandRaised = async (student: Student) => {
    const next = !student.handRaised;
    if (isFirebaseAdmin && fbUser && usingCloud) {
      try {
        await updateDoc(doc(db, 'students', student.id), {
          handRaised: next,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `students/${student.id}`);
      }
    } else {
      setLocalSeedStudents((prev) =>
        prev.map((s) => (s.id === student.id ? { ...s, handRaised: next } : s))
      );
    }
  };

  const handleMarkPicked = async (student: Student) => {
    const nextCount = student.pickCount + 1;
    if (isFirebaseAdmin && fbUser && usingCloud) {
      try {
        await updateDoc(doc(db, 'students', student.id), {
          pickedInRound: true,
          pickCount: nextCount,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `students/${student.id}`);
      }
    } else {
      setLocalSeedStudents((prev) =>
        prev.map((s) =>
          s.id === student.id ? { ...s, pickedInRound: true, pickCount: nextCount } : s
        )
      );
    }
  };

  const handleResetRound = async () => {
    if (isFirebaseAdmin && fbUser && usingCloud) {
      const batch = writeBatch(db);
      activeStudents.forEach((s) => {
        if (s.pickedInRound) {
          batch.update(doc(db, 'students', s.id), {
            pickedInRound: false,
            updatedAt: serverTimestamp(),
          });
        }
      });
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'students');
      }
    } else {
      setLocalSeedStudents((prev) => prev.map((s) => ({ ...s, pickedInRound: false })));
    }
  };

  // Games CRUD
  const handleAddGame = async (data: { name: string; url: string; category: string }) => {
    const id = makeId('oyun');
    const orderIndex = activeGames.length;
    if (isFirebaseAdmin && fbUser && usingCloud) {
      try {
        await setDoc(doc(db, 'games', id), {
          name: data.name,
          url: data.url,
          category: data.category,
          orderIndex,
          authorId: fbUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `games/${id}`);
      }
    } else {
      setLocalSeedGames((prev) => [
        ...prev,
        { id, name: data.name, url: data.url, category: data.category, orderIndex, authorId: 'local' },
      ]);
    }
  };

  const handleDeleteGame = async (id: string) => {
    if (isFirebaseAdmin && fbUser && usingCloud) {
      try {
        await deleteDoc(doc(db, 'games', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `games/${id}`);
      }
    } else {
      setLocalSeedGames((prev) => prev.filter((g) => g.id !== id));
    }
  };

  // Homework CRUD
  const handleAddHomework = async (data: {
    title: string;
    subject: string;
    dueDate: string;
    description: string;
  }) => {
    const id = makeId('odev');
    if (isFirebaseAdmin && fbUser && usingCloud) {
      try {
        await setDoc(doc(db, 'homework', id), {
          weekKey,
          title: data.title,
          subject: data.subject,
          dueDate: data.dueDate,
          description: data.description,
          authorId: fbUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `homework/${id}`);
      }
    } else {
      setLocalSeedHomework((prev) => [
        ...prev,
        { id, weekKey, ...data, authorId: 'local' },
      ]);
    }
  };

  const handleDeleteHomework = async (id: string) => {
    if (isFirebaseAdmin && fbUser && usingCloud) {
      try {
        await deleteDoc(doc(db, 'homework', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `homework/${id}`);
      }
    } else {
      setLocalSeedHomework((prev) => prev.filter((h) => h.id !== id));
    }
  };

  const handleCycleHomeworkCheck = async (
    homeworkId: string,
    studentId: string,
    current: HomeworkStatus
  ) => {
    const next = HW_CYCLE[(HW_CYCLE.indexOf(current) + 1) % HW_CYCLE.length];
    const checkId = `${homeworkId}_${studentId}`;
    if (isFirebaseAdmin && fbUser && usingCloud) {
      const existingCheck = activeChecks.find((c) => c.id === checkId);
      try {
        if (existingCheck) {
          await updateDoc(doc(db, 'homeworkChecks', checkId), {
            status: next,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'homeworkChecks', checkId), {
            homeworkId,
            studentId,
            weekKey,
            status: next,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `homeworkChecks/${checkId}`);
      }
    } else {
      setLocalSeedChecks((prev) => {
        const exists = prev.some((c) => c.id === checkId);
        if (exists) {
          return prev.map((c) => (c.id === checkId ? { ...c, status: next } : c));
        }
        return [...prev, { id: checkId, homeworkId, studentId, weekKey, status: next }];
      });
    }
  };

  const handleCycleAttendance = async (
    dateKey: string,
    studentId: string,
    current: AttendanceStatus
  ) => {
    const next = ATT_CYCLE[(ATT_CYCLE.indexOf(current) + 1) % ATT_CYCLE.length];
    const recId = `${dateKey}_${studentId}`;
    if (isFirebaseAdmin && fbUser && usingCloud) {
      const existingRec = activeAttendance.find((r) => r.id === recId);
      try {
        if (existingRec) {
          await updateDoc(doc(db, 'attendance', recId), {
            status: next,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'attendance', recId), {
            studentId,
            weekKey,
            dateKey,
            status: next,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `attendance/${recId}`);
      }
    } else {
      setLocalSeedAttendance((prev) => {
        const exists = prev.some((r) => r.id === recId);
        if (exists) {
          return prev.map((r) => (r.id === recId ? { ...r, status: next } : r));
        }
        return [...prev, { id: recId, studentId, weekKey, dateKey, status: next }];
      });
    }
  };

  // Lesson Plans CRUD
  const handleAddPlan = async (data: {
    dayIndex: number;
    timeSlot: string;
    subject: string;
    topic: string;
    materials: string;
    notes: string;
    resourceUrl: string;
  }) => {
    const id = makeId('plan');
    if (isFirebaseAdmin && fbUser && usingCloud) {
      try {
        await setDoc(doc(db, 'lessonPlans', id), {
          weekKey,
          ...data,
          authorId: fbUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `lessonPlans/${id}`);
      }
    } else {
      setLocalSeedPlans((prev) => [...prev, { id, weekKey, ...data, authorId: 'local' }]);
    }
  };

  const handleDeletePlan = async (id: string) => {
    if (isFirebaseAdmin && fbUser && usingCloud) {
      try {
        await deleteDoc(doc(db, 'lessonPlans', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `lessonPlans/${id}`);
      }
    } else {
      setLocalSeedPlans((prev) => prev.filter((p) => p.id !== id));
    }
  };

  // Resources CRUD
  const handleAddResource = async (data: {
    kind: ResourceKind;
    title: string;
    content: string;
    url: string;
    pinned: boolean;
  }) => {
    const id = makeId('kaynak');
    if (isFirebaseAdmin && fbUser && usingCloud) {
      try {
        await setDoc(doc(db, 'resources', id), {
          ...data,
          authorId: fbUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `resources/${id}`);
      }
    } else {
      setLocalSeedResources((prev) => [
        { id, ...data, authorId: 'local', createdAtMs: Date.now() },
        ...prev,
      ]);
    }
  };

  const handleTogglePin = async (item: ResourceItem) => {
    const next = !item.pinned;
    if (isFirebaseAdmin && fbUser && usingCloud) {
      try {
        await updateDoc(doc(db, 'resources', item.id), {
          pinned: next,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `resources/${item.id}`);
      }
    } else {
      setLocalSeedResources((prev) =>
        prev.map((r) => (r.id === item.id ? { ...r, pinned: next } : r))
      );
    }
  };

  const handleDeleteResource = async (id: string) => {
    if (isFirebaseAdmin && fbUser && usingCloud) {
      try {
        await deleteDoc(doc(db, 'resources', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `resources/${id}`);
      }
    } else {
      setLocalSeedResources((prev) => prev.filter((r) => r.id !== id));
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A] flex flex-col">
        {/* Strict 3-zone Top Bar Contract */}
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E2E7EE]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single text element wordmark */}
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#0F172A] hover:text-[#C8102E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Yasemin BALTA Portalı
            </button>

            {/* Zone 2: 5 concise single-line text nav links */}
            <nav aria-label="Ana menü" className="hidden lg:flex items-center gap-6 text-sm font-medium">
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                      active
                        ? 'text-[#C8102E] border-[#C8102E]'
                        : 'text-[#526071] border-transparent hover:text-[#0F172A]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: 1 primary action */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAdminOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-medium hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{canEdit ? 'Yönetici' : 'Yönetici Girişi'}</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileNavOpen((prev) => !prev)}
                aria-label="Menüyü aç"
                className="lg:hidden p-2 rounded-lg text-[#334155] hover:bg-[#F1F5F9] cursor-pointer shrink-0"
              >
                {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile dropdown navigation */}
          {mobileNavOpen && (
            <div className="lg:hidden border-t border-[#E2E7EE] bg-white px-4 py-3 flex flex-wrap gap-2">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                    activeTab === item.id
                      ? 'bg-[#FEF2F2] text-[#C8102E]'
                      : 'text-[#526071] hover:bg-[#F1F5F9]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setMobileGamesOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#334155] hover:bg-[#F1F5F9] whitespace-nowrap cursor-pointer"
              >
                <Gamepad2 className="w-3.5 h-3.5 text-[#C8102E]" />
                <span>Oyun Alanı</span>
              </button>
            </div>
          )}
        </header>

        {/* Subtle cloud sync notice for custom username session without Google verification */}
        {customAuthUser && !isFirebaseAdmin && (
          <div className="bg-[#FFFBEB] border-b border-[#FDE68A] px-4 py-2 text-center text-xs text-[#92400E]">
            Yönetici oturumunuz bu tarayıcıda açık. Değişikliklerin tüm öğrencilere buluttan yansıması için{' '}
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="font-semibold underline cursor-pointer"
            >
              Google ile doğrulayın
            </button>
            .
          </div>
        )}

        {/* Main 3-Column Academic Portal Layout */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)_272px] gap-6 items-start">
          {/* Left Sidebar: Oyun Alanı */}
          <div className="hidden lg:block sticky top-[88px]">
            <GamesSidebar
              games={activeGames}
              canEdit={canEdit}
              onAddGame={handleAddGame}
              onDeleteGame={handleDeleteGame}
            />
          </div>

          {/* Center Main Content */}
          <div className="min-w-0">
            {activeTab === 'overview' && (
              <OverviewView
                currentWeekKey={currentWeekKey}
                trackedCount={trackedCount}
                totalStudentsCount={activeStudents.length}
                weeklyHomework={currentWeekHomework}
                weeklyPlans={currentWeekPlans}
                resources={activeResources}
                welcomeNote={settings.welcomeNote}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'tracking' && (
              <TrackingView
                weekKey={weekKey}
                onWeekChange={setWeekKey}
                students={activeStudents}
                settings={settings}
                homeworkList={activeHomework}
                homeworkChecks={activeChecks}
                attendanceRecords={activeAttendance}
                canEdit={canEdit}
                onOpenAdminStudents={() => setAdminOpen(true)}
                onAddHomework={handleAddHomework}
                onDeleteHomework={handleDeleteHomework}
                onCycleHomeworkCheck={handleCycleHomeworkCheck}
                onCycleAttendance={handleCycleAttendance}
              />
            )}

            {activeTab === 'picker' && (
              <ParticipationPickerView
                students={activeStudents}
                settings={settings}
                canEdit={canEdit}
                onToggleHandRaised={handleToggleHandRaised}
                onMarkPicked={handleMarkPicked}
                onResetRound={handleResetRound}
              />
            )}

            {activeTab === 'plans' && (
              <LessonPlansView
                weekKey={weekKey}
                onWeekChange={setWeekKey}
                plans={activePlans}
                canEdit={canEdit}
                onAddPlan={handleAddPlan}
                onDeletePlan={handleDeletePlan}
              />
            )}

            {activeTab === 'resources' && (
              <ResourcesView
                resources={activeResources}
                canEdit={canEdit}
                onAddResource={handleAddResource}
                onTogglePin={handleTogglePin}
                onDeleteResource={handleDeleteResource}
              />
            )}
          </div>

          {/* Right Sidebar: Live Clock + Turkish Literary Quotes */}
          <div className="space-y-6 lg:sticky lg:top-[88px]">
            <LiveClock />
            <QuoteCard />
          </div>
        </main>

        {/* Quiet Footer */}
        <footer className="border-t border-[#E2E7EE] bg-white mt-8">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
            <span>Yasemin BALTA Portalı</span>
            <span>Eğitim, haftalık takip ve sınıf paylaşım alanı</span>
          </div>
        </footer>

        {/* Mobile Games Drawer */}
        {mobileGamesOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex bg-slate-900/40 backdrop-blur-[1px]">
            <div className="w-80 max-w-[86vw] bg-[#F7F8FA] h-full p-4 overflow-y-auto shadow-xl">
              <GamesSidebar
                games={activeGames}
                canEdit={canEdit}
                onAddGame={handleAddGame}
                onDeleteGame={handleDeleteGame}
                onCloseMobile={() => setMobileGamesOpen(false)}
              />
            </div>
            <button
              type="button"
              aria-label="Oyun çekmecesini kapat"
              onClick={() => setMobileGamesOpen(false)}
              className="flex-1 cursor-pointer"
            />
          </div>
        )}

        {/* Admin Login & Management Modal */}
        <AdminModal
          open={adminOpen}
          onClose={() => setAdminOpen(false)}
          firebaseUserEmail={fbUser?.email ?? null}
          firebaseVerified={Boolean(fbUser?.emailVerified)}
          isFirebaseAdmin={isFirebaseAdmin}
          customAuthUser={customAuthUser}
          customAuthToken={customAuthToken}
          onGoogleSignIn={handleGoogleSignIn}
          onGoogleSignOut={handleGoogleSignOut}
          onCustomLoginSuccess={(token, user) => {
            setCustomAuthToken(token);
            setCustomAuthUser(user);
          }}
          onCustomLogout={handleCustomLogout}
          settings={settings}
          onToggleHideSurnames={handleToggleHideSurnames}
          onSeedInitialData={handleSeedInitialData}
          canWrite={isFirebaseAdmin}
          studentsCount={activeStudents.length}
          students={activeStudents}
          onAddStudent={handleAddStudent}
          onToggleWeeklyTracker={handleToggleWeeklyTracker}
          onDeleteStudent={handleDeleteStudent}
        />
      </div>
    </ErrorBoundary>
  );
}
