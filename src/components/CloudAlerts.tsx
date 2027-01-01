import React, { useState, useEffect } from 'react';
import { Share2, BellOff, Bell, Clock, Cloud, User } from 'lucide-react';

import { useAuth } from './AuthProvider';
import { UstawieniaZgody } from './ZgodaDaneZdrowia';
import { useZgoda } from '../hooks/useZgoda';

export default function CloudAlerts() {
  const { user, signIn, logOut } = useAuth();
  
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [notificationTime, setNotificationTime] = useState('17:00');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const { maZgode: zgodaUdzielona } = useZgoda();

  useEffect(() => {
    const savedEnabled = window.localStorage.getItem('corp_notificationsEnabled') === 'true';
    const savedTime = window.localStorage.getItem('corp_notificationTime') || '17:00';
    setNotificationsEnabled(savedEnabled);
    setNotificationTime(savedTime);
  }, []);

  const handleToggleNotifications = async () => {
    setPermissionError(null);
    if (!notificationsEnabled) {
      // Trying to enable
      if (!('Notification' in window)) {
        setPermissionError('Twoja przeglądarka nie wspiera powiadomień.');
        setTimeout(() => setPermissionError(null), 5000);
        return;
      }
      
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setNotificationsEnabled(true);
        window.localStorage.setItem('corp_notificationsEnabled', 'true');
      } else {
        setPermissionError('Brak uprawnień. Kliknij kłódkę/ikonę obok adresu URL i zezwól na powiadomienia.');
        setTimeout(() => setPermissionError(null), 8000);
      }
    } else {
      // Trying to disable
      setNotificationsEnabled(false);
      window.localStorage.setItem('corp_notificationsEnabled', 'false');
    }
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = e.target.value;
    setNotificationTime(newTime);
    setSaveSuccess(false);
  };

  const handleSaveTime = () => {
    window.localStorage.setItem('corp_notificationTime', notificationTime);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="space-y-8 pb-10 fade-in">
      {/* Przypomnienia */}
      <section>
        <div className="text-[10px] font-bold tracking-[0.15em] text-slate-500 uppercase mb-3 pl-1">
          Przypomnienia
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 shadow-lg shadow-slate-900/50 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div className="flex gap-4">
              <div className="mt-1">
                {notificationsEnabled ? (
                  <Bell className="w-5 h-5 text-emerald-500" />
                ) : (
                  <BellOff className="w-5 h-5 text-slate-500" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-200 mb-1">
                  Powiadomienia o zadaniach
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed max-w-[200px]">
                  Przypomni Tobie o zaznaczeniu punktów w zakładce Rutyna o wybranej godzinie.
                </p>
              </div>
            </div>
            
            {/* Toggle Switch */}
            <div className="flex flex-col items-end gap-2">
              <button
                onClick={handleToggleNotifications}
                className={`w-11 h-6 shrink-0 rounded-full transition-colors relative focus:outline-none ${
                  notificationsEnabled ? 'bg-emerald-500' : 'bg-slate-600'
                }`}
              >
                <div
                  className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                    notificationsEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {permissionError && (
             <div className="mt-3 text-xs text-rose-400 font-medium bg-rose-500/10 border border-rose-500/20 rounded-lg p-2.5 flex items-center justify-between animate-in fade-in slide-in-from-top-1">
               <span>{permissionError}</span>
               <button 
                 onClick={() => setPermissionError(null)}
                 className="w-5 h-5 flex items-center justify-center shrink-0 opacity-70 hover:opacity-100"
               >
                 ✕
               </button>
             </div>
          )}

          {notificationsEnabled && (
            <div className="mt-5 pt-5 border-t border-slate-700/50 flex flex-col gap-4 animate-in fade-in slide-in-from-top-2">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <Clock className="w-4 h-4 text-emerald-500" />
                  Godzina przypomnienia
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={notificationTime}
                    onChange={handleTimeChange}
                    className="bg-slate-900 text-slate-200 text-sm font-bold border border-slate-700 rounded-lg px-3 py-1.5 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    onClick={handleSaveTime}
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-900 px-3 py-1.5 rounded-lg text-sm font-bold transition-colors"
                  >
                    Zapisz
                  </button>
                </div>
              </div>
              {saveSuccess && (
                <div className="text-xs text-emerald-400 text-right animate-in fade-in slide-in-from-top-1">
                  Godzina przypomnienia została zapisana.
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <section>
        <UstawieniaZgody />
      </section>

      {/* Cloud Sync */}
      <section>
        <div className="flex items-center gap-4 mb-4">
          <div className="text-[11px] font-bold tracking-[0.15em] text-slate-400 uppercase">
            SYNCHRONIZACJA Z CHMURĄ
          </div>
          <div className="h-[1px] bg-slate-800 flex-1"></div>
        </div>

        {!user ? (
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 shadow-lg shadow-slate-900/50 flex flex-col items-center text-center">
            <div className="mb-6 opacity-60">
              <Share2 className="w-10 h-10 text-emerald-500" />
            </div>
            
            <p className="text-sm text-slate-300 leading-relaxed mb-6 max-w-[260px]">
              Zaloguj się kontem Google, aby odblokować synchronizację danych z chmurą i kopie zapasowe.
            </p>
            
            <button 
              onClick={signIn}
              className="w-full max-w-[220px] bg-slate-900 hover:bg-slate-950 text-white border border-slate-700 hover:border-emerald-500/50 font-bold py-3.5 rounded-xl flex items-center justify-center gap-3 transition-all cursor-pointer"
            >
              <img src="https://www.google.com/favicon.ico" alt="Google" className="w-4 h-4" />
              Zaloguj przez Google
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-[#0f172a]/80 border border-slate-800 rounded-xl p-5 flex items-center justify-between shadow-lg shadow-slate-950/30">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-black rounded-full flex items-center justify-center ring-2 ring-[#4cd9e4] shrink-0 border-[3px] border-[#0f172a]">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="Avatar" className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <div className="w-full h-full rounded-full bg-black flex items-center justify-center">
                      <div className="w-5 h-5 border-2 border-white rounded-full relative flex items-center justify-center">
                        <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-[17px] font-bold text-white mb-0.5 tracking-tight">{user.displayName || user.email?.split('@')[0] || 'Użytkownik'}</span>
                  <span className="text-[13px] text-slate-500 font-medium">Zalogowano pomyślnie</span>
                </div>
              </div>
              <button 
                onClick={logOut}
                className="text-[11px] font-bold tracking-[0.1em] text-slate-400 hover:text-white uppercase transition-colors px-2 py-1 shrink-0"
              >
                WYLOGUJ
              </button>
            </div>

            {zgodaUdzielona ? (
            <div className="bg-[#022c22]/40 border border-[#064e3b] rounded-xl p-5 flex items-start gap-4 shadow-lg shadow-slate-950/30">
              <Cloud className="w-[22px] h-[22px] text-emerald-400 shrink-0 mt-0.5" />
              <div className="flex flex-col text-left">
                <span className="text-[15px] font-bold text-white mb-1.5 leading-none">Backup automatyczny</span>
                <span className="text-[13px] text-emerald-500/90 leading-[1.6]">
                  Twoje postępy są automatycznie zabezpieczane na Twoim własnym koncie w chmurze bez limitów.
                </span>
              </div>
            </div>
            ) : (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-5 text-[13px] text-amber-100 leading-[1.6]">
              Jesteś zalogowany, ale bez zgody na dane o zdrowiu nie synchronizujemy zakładki Rutyna z chmurą.
              Samo logowanie nie jest zgodą — wyrazisz ją w sekcji „Dane o zdrowiu” powyżej.
            </div>
            )}
          </div>
        )}
      </section>

      {/* Wymagane przy publikacji w sklepach: polityka prywatności oraz osobna
          ścieżka usunięcia konta i danych. Widoczne niezależnie od zalogowania. */}
      <div className="flex items-center justify-center gap-2 pt-2 text-[11px] text-slate-500">
        <a
          href="/prywatnosc.html"
          target="_blank"
          rel="noopener"
          className="inline-flex items-center min-h-11 px-2 hover:text-slate-300 underline"
        >
          Polityka prywatności
        </a>
        <span aria-hidden="true">·</span>
        <a
          href="/usuniecie-konta.html"
          target="_blank"
          rel="noopener"
          className="inline-flex items-center min-h-11 px-2 hover:text-slate-300 underline"
        >
          Usunięcie konta
        </a>
      </div>
    </div>
  );
}
