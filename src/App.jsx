import { useCallback, useEffect, useRef, useState } from 'react';
import GardenCanvas from './components/Garden/GardenCanvas.jsx';
import PhotoGarden from './components/Garden/PhotoGarden.jsx';
import HintSign from './components/Garden/HintSign.jsx';
import Welcome from './components/Welcome/Welcome.jsx';
import Navigation from './components/Navigation/Navigation.jsx';
import DailyGreeting from './components/DailyGreeting/DailyGreeting.jsx';
import FlowerCards from './components/FlowerCards/FlowerCards.jsx';
import MessageCard from './components/MessageCard/MessageCard.jsx';
import MusicPlayer from './components/MusicPlayer/MusicPlayer.jsx';
import { FLOWERS, FLOWER_BY_KEY } from './data/flowers.js';
import { PERIOD_INFO } from './data/environments.js';
import { useTimeOfDay, TIME_MODES } from './hooks/useTimeOfDay.js';
import { useWeather } from './hooks/useWeather.js';
import ReminderCard from './components/Weather/ReminderCard.jsx';
import NewYearWish from './components/NewYear/NewYearWish.jsx';
import { useNewYear } from './hooks/useNewYear.js';
import { useCalendarPrefs } from './hooks/useCalendarPrefs.js';
import { useDailyMessages, useSurpriseMessages } from './hooks/useDailyMessages.js';
import { useMusicPlayer } from './hooks/useMusicPlayer.js';
import { useReducedMotion } from './hooks/useReducedMotion.js';
import { loadPref, savePref } from './utils/storage.js';

// The photographic garden is the default; ?classic shows the original illustrated garden.
const CLASSIC = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('classic');

const wideScreen = () => typeof window !== 'undefined' && window.innerWidth >= 900 && window.innerHeight >= 680;

export default function App() {
  const engineRef = useRef(null);
  const weather = useWeather();
  const time = useTimeOfDay(weather.sun);
  const { getDaily, dayLabel } = useDailyMessages();
  const nextSurprise = useSurpriseMessages();
  // during the time-lapse the music keeps to the real clock instead of skipping every half minute
  const music = useMusicPlayer(time.mode === 'cycle' ? time.autoPeriod : time.period);
  const reduced = useReducedMotion();

  const [entered, setEntered] = useState(false);
  const [focused, setFocused] = useState(null);
  const cal = useCalendarPrefs();
  const newYear = useNewYear(entered, cal.prefs);
  const [trayOpen, setTrayOpen] = useState(wideScreen);
  const [surprise, setSurprise] = useState(null);
  const [visited, setVisited] = useState(() => loadPref('visited', []));
  const [toast, setToast] = useState('');

  useEffect(() => {
    document.body.classList.toggle('is-intro', !entered);
    document.body.classList.toggle('is-focused', !!focused);
  }, [entered, focused]);

  useEffect(() => {
    if (!music.notice) return undefined;
    setToast(music.notice);
    const id = setTimeout(() => { setToast(''); music.clearNotice(); }, 6000);
    return () => clearTimeout(id);
  }, [music.notice]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleEnter = useCallback((withMusic) => {
    setEntered(true);
    engineRef.current?.enter();
    if (withMusic) music.start(true);
  }, [music]);

  const handleFocus = useCallback((type) => {
    setFocused(type);
    setSurprise(null);
    setVisited((v) => {
      if (v.includes(type)) return v;
      const nv = [...v, type];
      savePref('visited', nv);
      if (nv.length === FLOWERS.length) setToast('You’ve visited every flower in the garden. Come back tomorrow for new messages ♡');
      return nv;
    });
  }, []);

  const handleUnfocus = useCallback(() => {
    setFocused(null);
  }, []);

  const back = () => engineRef.current?.unfocus();
  const next = () => {
    const i = FLOWERS.findIndex((f) => f.key === focused);
    engineRef.current?.focusType(FLOWERS[(i + 1) % FLOWERS.length].key);
  };
  const visit = (key) => {
    if (!wideScreen()) setTrayOpen(false);
    engineRef.current?.focusType(key);
  };
  const askSurprise = () => {
    if (!focused) return;
    setSurprise(nextSurprise(focused));
    engineRef.current?.bloomFocused();
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && focused) engineRef.current?.unfocus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focused]);

  // Development-only test hooks, e.g. /?enter&time=evening&tray=0&focus=rose
  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    const q = new URLSearchParams(window.location.search);
    if (TIME_MODES.includes(q.get('time'))) time.setMode(q.get('time'));
    if (q.has('tray')) setTrayOpen(q.get('tray') !== '0');
    window.__garden = engineRef; // lets tests set the sky clock: __garden.current.setHour(6.2)
    if (q.has('fps')) {
      // measure real frame intervals for 6 s after the garden has settled
      setTimeout(() => {
        const gaps = [];
        let last = performance.now();
        const tick = (now) => {
          gaps.push(now - last);
          last = now;
          if (gaps.length < 360) requestAnimationFrame(tick);
          else {
            gaps.sort((x, y) => x - y);
            const avg = gaps.reduce((x, y) => x + y, 0) / gaps.length;
            console.log(`FPS_REPORT avg=${avg.toFixed(1)}ms fps=${(1000 / avg).toFixed(0)} p95=${gaps[Math.floor(gaps.length * 0.95)].toFixed(1)}ms visible=${engineRef.current?.flowers?.filter((f) => f.onscreen).length ?? 0}`);
          }
        };
        requestAnimationFrame(tick);
      }, Number(q.get('fps') || 20000));
    }
    if (!q.has('enter')) return undefined;
    const id = setTimeout(() => {
      handleEnter(false);
      if (q.has('focus')) setTimeout(() => engineRef.current?.focusType(q.get('focus')), Number(q.get('delay') || 6000));
    }, 300);
    return () => clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const flower = focused ? FLOWER_BY_KEY[focused] : null;
  const ui = entered;

  return (
    <div className="app" style={{ '--tray-h': trayOpen && !focused ? '402px' : '128px' }}>
      {CLASSIC
        ? <GardenCanvas engineRef={engineRef} env={time.env} reduced={reduced} onFocus={handleFocus} onUnfocus={handleUnfocus} />
        : <PhotoGarden engineRef={engineRef} period={time.period} hour={time.targetHour} cycle={time.mode === 'cycle'} onPeriod={time.setScenePeriod} weather={weather.scene} sun={weather.sun} tint={weather.seasonInfo?.tint} fireworks={newYear.show?.fireworks === false ? null : newYear.show} sound={{ on: music.prefs.enabled !== false && !music.prefs.muted, volume: music.prefs.volume }} reduced={reduced} onFocus={handleFocus} onUnfocus={handleUnfocus} />}

      <Navigation timeMode={time.mode} period={time.period} onTimeChange={time.setMode} visible={ui} />
      <DailyGreeting period={time.period} dayLabel={dayLabel} visible={ui} weather={weather} newYear={newYear.greetingTitle} cal={cal} />
      <ReminderCard reminders={weather.reminders} visible={ui && !newYear.show} />
      <NewYearWish show={newYear.show} countdown={newYear.countdown} onClose={newYear.dismiss} />
      <MusicPlayer music={music} period={time.period} visible={ui} />
      <HintSign visible={ui && !focused && visited.length === 0} />

      <FlowerCards
        open={trayOpen}
        onToggle={() => setTrayOpen((o) => !o)}
        visited={visited}
        onVisit={visit}
        hidden={!ui || !!focused}
      />

      <MessageCard
        visible={!!focused}
        flower={flower}
        daily={focused ? getDaily(focused) : ''}
        dayLabel={dayLabel}
        surprise={surprise}
        onSurprise={askSurprise}
        onBack={back}
        onNext={next}
      />

      <p className={`footer-note ${ui && !focused ? 'show' : ''}`} aria-hidden="true">— A garden of positivity ♡ —</p>
      <div className={`toast glass-pill ${toast ? 'show' : ''}`} role="status">{toast}</div>

      <Welcome visible={!entered} onEnter={handleEnter} greeting={PERIOD_INFO[time.period].greeting} />
    </div>
  );
}
