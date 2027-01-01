import { addDoc, collection, deleteDoc, getDocs, query, serverTimestamp, where } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../firebase';
import {
  StatusZgody, chmuraDoUsuniecia, decyzjaZapisanaWChmurze, nasluchujZmianZgody,
  odczytajZgode, oznaczChmureUsunieta, oznaczDecyzjeZapisanaWChmurze,
} from './zgoda';

export type WynikChmury = 'ok' | 'blad' | 'brak-logowania';

/**
 * Usuwa wpisy o zdrowiu z chmury zalogowanego użytkownika. Obecnie synchronizuje się tylko
 * `routineHistory`; `healthLogs` i `hydrationLogs` sprawdzamy też, bo starsze wersje aplikacji
 * mogły je tam zapisać. Reguły pozwalają na `list` tylko z filtrem userId == uid.
 *
 * Zwraca 'brak-logowania' (nikt nie jest zalogowany), 'ok' albo 'blad'.
 */
export async function usunDaneZdrowiaZChmury(): Promise<WynikChmury> {
  const user = auth.currentUser;
  if (!user) return 'brak-logowania';
  try {
    for (const kolekcja of ['routineHistory', 'healthLogs', 'hydrationLogs']) {
      const q = query(collection(db, 'users', user.uid, kolekcja), where('userId', '==', user.uid));
      const snap = await getDocs(q);
      await Promise.all(snap.docs.map(d => deleteDoc(d.ref)));
    }
    return 'ok';
  } catch (e) {
    console.error('Usuwanie danych z chmury nie powiodło się', e);
    return 'blad';
  }
}

const STATUS_W_CHMURZE: Record<StatusZgody, 'zgoda' | 'odmowa' | 'wycofanie'> = {
  udzielona: 'zgoda',
  odmowa: 'odmowa',
  wycofana: 'wycofanie',
};

async function wykonajSynchronizacje(): Promise<WynikChmury> {
  const user = auth.currentUser;
  if (!user) return 'brak-logowania';
  let wynik: WynikChmury = 'ok';

  // 1. Zapis decyzji na koncie (art. 7 ust. 1 RODO) — bez żadnych danych o zdrowiu.
  //    Reguły pozwalają tylko na create przez właściciela; decyzji nie da się zmienić ani usunąć.
  const z = odczytajZgode();
  if (z && !decyzjaZapisanaWChmurze(user.uid, z)) {
    try {
      await addDoc(collection(db, 'users', user.uid, 'consents'), {
        status: STATUS_W_CHMURZE[z.status],
        version: z.wersja,
        decidedAt: z.data, // czas decyzji na urządzeniu (może być wcześniejszy niż zapis, np. offline)
        timestamp: serverTimestamp(),
      });
      oznaczDecyzjeZapisanaWChmurze(user.uid, z);
    } catch (e) {
      console.error('Zapis decyzji o zgodzie w chmurze nie powiódł się', e);
      wynik = 'blad';
    }
  }

  // 2. Po odmowie / wycofaniu kopia danych o zdrowiu w chmurze znika zawsze —
  //    także gdy użytkownik zostawił wpisy na urządzeniu.
  if (chmuraDoUsuniecia()) {
    const usuniecie = await usunDaneZdrowiaZChmury();
    if (usuniecie === 'ok') oznaczChmureUsunieta();
    else wynik = 'blad';
  }
  return wynik;
}

let kolejka: Promise<WynikChmury> = Promise.resolve('ok');

/**
 * Zapisuje bieżącą decyzję w Firestore i — po odmowie / wycofaniu — kasuje kopię danych
 * o zdrowiu w chmurze. Wywołania idą po kolei, więc można je powtarzać bez ryzyka.
 * Bez logowania nic nie robi: flagi zostają i zadziałają przy najbliższym logowaniu.
 */
export function synchronizujZgode(): Promise<WynikChmury> {
  kolejka = kolejka.then(wykonajSynchronizacje, wykonajSynchronizacje);
  return kolejka;
}

/** Uruchamia synchronizację przy starcie, każdym zalogowaniu i każdej zmianie decyzji. */
export function uruchomSynchronizacjeZgody() {
  const przestanAuth = onAuthStateChanged(auth, user => {
    if (user) void synchronizujZgode();
  });
  const przestanZgoda = nasluchujZmianZgody(() => void synchronizujZgode());
  return () => {
    przestanAuth();
    przestanZgoda();
  };
}
