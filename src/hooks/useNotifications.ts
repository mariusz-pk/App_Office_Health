import { useEffect, useState } from 'react';
import { HABITS_LIST } from '../data';
import { maZgode } from '../lib/zgoda';

export function useNotifications() {
  const [showBigModal, setShowBigModal] = useState(false);
  const [missingCount, setMissingCount] = useState(0);

  useEffect(() => {
    // We run checking interval every minute
    const interval = setInterval(() => {
      checkAndSendNotification();
    }, 60000);
    
    // Initial check on mount for Big Modal and missed notifications
    checkAndSendNotification();

    return () => clearInterval(interval);
  }, []);

  const checkAndSendNotification = () => {
    const isEnabled = window.localStorage.getItem('corp_notificationsEnabled') === 'true';
    if (!isEnabled) return;
    // Bez zgody na dane o zdrowiu Rutyny nie da się odhaczyć — nie przypominamy o niej.
    if (!maZgode()) return;

    const timeStr = window.localStorage.getItem('corp_notificationTime') || '17:00';
    const [targetHour, targetMinute] = timeStr.split(':').map(Number);
    
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();

    const targetTimeMinutes = targetHour * 60 + targetMinute;
    const currentTimeMinutes = currentHour * 60 + currentMinute;

    const todayStr = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
    const lastSentDate = window.localStorage.getItem('corp_notificationLastSent_DATE');

    // Make sure it's past the target time today
    if (currentTimeMinutes >= targetTimeMinutes) {
      
      // Get missing habits for today
      let missing = 0;
      try {
        const historyDataRaw = window.localStorage.getItem('corp_dailyRoutineHistory');
        const historyData = historyDataRaw ? JSON.parse(historyDataRaw) : {};
        const todayData = historyData[todayStr] || { checkedHabits: [] };
        missing = HABITS_LIST.length - (todayData.checkedHabits?.length || 0);
      } catch (e) {
        missing = HABITS_LIST.length;
      }
      
      setMissingCount(missing);

      if (missing > 0) {
        // Send actual push notification if it wasn't sent today
        if (lastSentDate !== todayStr && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification('Uzupełnij Rutynę!', {
              body: `Hej! Czas odznaczyć dzisiejsze zadania w zakładce Rutyna!`,
              icon: 'https://www.google.com/favicon.ico' // optional
            });
          } catch (e) {
            console.error('Failed to send notification (likely requires Service Worker on mobile):', e);
            // Fallback for mobile PWA using ServiceWorkerRegistration.showNotification
            if ('serviceWorker' in navigator) {
              navigator.serviceWorker.ready.then(registration => {
                registration.showNotification('Uzupełnij Rutynę!', {
                  body: `Hej! Czas odznaczyć dzisiejsze zadania w zakładce Rutyna!`,
                  icon: 'https://www.google.com/favicon.ico'
                });
              }).catch(err => console.error("SW notification fallback failed", err));
            }
          }
          window.localStorage.setItem('corp_notificationLastSent_DATE', todayStr);
        }

        // Show Big Modal if past the time and we have missing habits + we haven't dismissed it today
        const dismissedDate = window.localStorage.getItem('corp_bigModalDismissed_DATE');
        if (dismissedDate !== todayStr) {
          setShowBigModal(true);
        }
      }
    }
  };

  const dismissBigModal = () => {
    const now = new Date();
    const todayStr = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
    window.localStorage.setItem('corp_bigModalDismissed_DATE', todayStr);
    setShowBigModal(false);
  };

  return { showBigModal, dismissBigModal, missingCount };
}

