import { collection, deleteDoc, getDocs, query, where } from 'firebase/firestore';
import { auth, db } from '../firebase';

/**
 * Usuwa wpisy o zdrowiu z chmury zalogowanego użytkownika. Obecnie synchronizuje się tylko
 * `routineHistory`; `healthLogs` i `hydrationLogs` sprawdzamy też, bo starsze wersje aplikacji
 * mogły je tam zapisać. Reguły pozwalają na `list` tylko z filtrem userId == uid.
 *
 * Zwraca 'brak-logowania' (nikt nie jest zalogowany), 'ok' albo 'blad'.
 */
export async function usunDaneZdrowiaZChmury(): Promise<'ok' | 'blad' | 'brak-logowania'> {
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
