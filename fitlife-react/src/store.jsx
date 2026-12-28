import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api.js';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const EMPTY_DATA = { week: [], classes: [], trainers: [], clients: [], history: [], reviews: [], goal: { done: 0, target: 1 }, membership: { plan: '', until: '' }, coach: '', stats: null };
const SESSION_KEY = 'fitlife-session-v1';
const readSession = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || '{}'); } catch { return {}; } };
const mineOf = bookings => (bookings || []).map(b => b.classId).filter(Boolean);

export function FitLifeProvider({ children }) {
  const [DATA, setDATA] = useState(EMPTY_DATA);
  const [state, setState] = useState(() => ({
    booked: {}, cancelled: {}, extra: [], bookings: [], comments: [], users: [], history: [],
    membershipUntil: '', membership: null, mine: [], session: null, rememberEmail: '', selectedPlan: null,
    ...readSession()
  }));
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const [toasts, setToasts] = useState([]);
  const stateRef = useRef(state);
  const stateSig = useRef('');
  const dataSig = useRef('');

  const patch = useCallback(partial => { const next = { ...stateRef.current, ...partial }; stateRef.current = next; setState(next); }, []);
  const dismiss = useCallback(id => setToasts(t => t.filter(x => x.id !== id)), []);
  const toast = useCallback((msg, type = 'ok', undo) => { const id = Date.now() + Math.random(); setToasts(t => [...t, { id, msg, type, undo }]); setTimeout(() => dismiss(id), 6000); }, [dismiss]);

  const applyServer = useCallback(st => {
    const sig = JSON.stringify(st);
    if (sig === stateSig.current) return;
    stateSig.current = sig;
    patch({ ...st, mine: mineOf(st.bookings) });
  }, [patch]);
  const ingestData = useCallback(boot => {
    const sig = JSON.stringify(boot);
    if (sig === dataSig.current) return;
    dataSig.current = sig;
    setDATA(boot);
  }, []);

  const emailOf = () => stateRef.current.session?.email || '';
  const q = () => '?email=' + encodeURIComponent(emailOf());

  const refreshData = useCallback(async () => { try { ingestData(await api.get('/bootstrap')); } catch { /* справочник останется прежним */ } }, [ingestData]);
  const refreshState = useCallback(async () => { try { applyServer(await api.get('/state' + q())); } catch { /* сервер недоступен */ } }, [applyServer]);

  const reload = useCallback(async () => {
    setError(null);
    try {
      const email = readSession().session?.email || '';
      const [boot, st] = await Promise.all([api.get('/bootstrap'), api.get('/state?email=' + encodeURIComponent(email))]);
      ingestData(boot); applyServer(st); setReady(true);
    } catch (e) { setError(e.message); }
  }, [applyServer, ingestData]);

  useEffect(() => { reload(); }, [reload]);
  useEffect(() => {
    const tick = () => { if (stateRef.current.session) { refreshState(); refreshData(); } };
    const iv = setInterval(tick, 10000);
    const onFocus = () => tick();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => { clearInterval(iv); window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onFocus); };
  }, [refreshState, refreshData]);

  const commit = useCallback((localFn, request) => {
    const snapshot = stateRef.current;
    patch(localFn(snapshot));
    request().then(res => { if (res?.state) applyServer(res.state); })
      .catch(e => { stateRef.current = snapshot; setState(snapshot); toast('Сервер: ' + e.message, 'danger'); });
  }, [patch, applyServer, toast]);

  const actions = useMemo(() => ({
    bookedOf: c => state.booked[c.id] ?? c.booked,
    classById: id => DATA.classes.find(c => c.id === id),
    selectPlan(id) { patch({ selectedPlan: id }); },
    book(id) {
      const c = DATA.classes.find(x => x.id === id); if (!c) return;
      commit(s => ({ mine: [...s.mine, id], booked: { ...s.booked, [id]: (s.booked[id] ?? c.booked) + 1 }, bookings: [...s.bookings, { id: 'tmp'+Date.now(), classId: id, title: c.title, trainer: c.trainer, hall: c.hall, day: c.days[0], time: c.time }] }),
        () => api.post('/bookings', { classId: id, email: emailOf() }));
    },
    unbook(id) {
      const b = stateRef.current.bookings.find(x => x.classId === id);
      const c = DATA.classes.find(x => x.id === id); if (!c) return;
      commit(s => ({ mine: s.mine.filter(x => x !== id), booked: { ...s.booked, [id]: Math.max(0, (s.booked[id] ?? c.booked) - 1) }, bookings: s.bookings.filter(x => x.classId !== id) }),
        () => (b ? api.del('/bookings/' + b.id + q()) : Promise.resolve({})));
    },
    cancelClass(key) {
      commit(s => ({ cancelled: { ...s.cancelled, [key]: true } }), () => api.patch('/schedule/' + encodeURIComponent(key), { cancelled: true, email: emailOf() }));
    },
    restoreClass(key) {
      commit(s => { const c = { ...s.cancelled }; delete c[key]; return { cancelled: c }; }, () => api.patch('/schedule/' + encodeURIComponent(key), { cancelled: false, email: emailOf() }));
    },
    addClass(item) {
      commit(() => ({}), async () => { const r = await api.post('/schedule', { ...item, email: emailOf() }); await refreshData(); return r; });
    },
    dropBooking(bid) {
      const idx = stateRef.current.bookings.findIndex(b => b.id === bid); if (idx < 0) return null;
      const removed = stateRef.current.bookings[idx];
      commit(s => {
        let mine = s.mine, booked = s.booked;
        if (removed.classId && mine.includes(removed.classId)) { const c = DATA.classes.find(x => x.id === removed.classId); mine = mine.filter(x => x !== removed.classId); booked = { ...booked, [removed.classId]: Math.max(0, (booked[removed.classId] ?? c.booked) - 1) }; }
        return { mine, booked, bookings: s.bookings.filter(b => b.id !== bid) };
      }, () => api.del('/bookings/' + bid + q()));
      return { idx, removed };
    },
    restoreBooking(idx, removed) {
      commit(s => {
        const bookings = [...s.bookings]; bookings.splice(Math.min(idx, bookings.length), 0, removed);
        let mine = s.mine, booked = s.booked;
        if (removed.classId && !mine.includes(removed.classId)) { const c = DATA.classes.find(x => x.id === removed.classId); mine = [...mine, removed.classId]; booked = { ...booked, [removed.classId]: (booked[removed.classId] ?? c.booked) + 1 }; }
        return { mine, booked, bookings };
      }, async () => { await api.del('/history/by-booking/' + removed.id + q()); return api.post('/bookings', { classId: removed.classId, email: emailOf() }); });
    },
    addComment(c) { commit(s => ({ comments: [...s.comments, c] }), () => api.post('/comments', c)); },
    async login(email, password, remember) {
      const res = await api.post('/auth/login', { email, password });
      const session = { session: res.session, rememberEmail: remember ? email : '' };
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* приватный режим */ }
      stateSig.current = '';
      patch({ ...session, selectedPlan: null }); await Promise.all([refreshData(), refreshState()]); return res.session;
    },
    async register(user) {
      const res = await api.post('/auth/register', user);
      const session = { session: res.session, rememberEmail: '' };
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* приватный режим */ }
      stateSig.current = '';
      patch({ ...session, selectedPlan: null }); await Promise.all([refreshData(), refreshState()]); return res.session;
    },
    async logout() {
      try { await api.post('/auth/logout', {}); } catch { /* выходим локально */ }
      try { localStorage.removeItem(SESSION_KEY); } catch { /* приватный режим */ }
      stateSig.current = '';
      patch({ session: null, rememberEmail: '', bookings: [], mine: [], comments: [], booked: {}, cancelled: {}, extra: [], history: [], membershipUntil: '', membership: null, selectedPlan: null });
      await refreshData();
    },
    async pay(planId) {
      const plan = planId || stateRef.current.selectedPlan || 'basic';
      const res = await api.post('/membership/extend', { email: emailOf(), plan });
      stateSig.current = '';
      applyServer(res.state);
      patch({ selectedPlan: null });
      await refreshState();
      return res.state?.membership || null;
    },
    async resetDemo() {
      const res = await api.post('/reset', {});
      try { localStorage.removeItem(SESSION_KEY); } catch { /* приватный режим */ }
      stateSig.current = '';
      patch({ session: null, rememberEmail: '', bookings: [], mine: [], comments: [], booked: {}, cancelled: {}, extra: [], history: [], membershipUntil: '', membership: null, selectedPlan: null });
      applyServer(res.state); await refreshData(); return true;
    }
  }), [state, DATA, commit, applyServer, patch, refreshData, refreshState]);

  const value = useMemo(() => ({ state, DATA, ready, error, reload, refreshState, refreshData, ...actions, toasts, toast, dismiss }),
    [state, DATA, ready, error, reload, refreshState, refreshData, actions, toasts, toast, dismiss]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}