import { useCallback, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { usePersistentState } from './usePersistentState.js';
import { EMPTY_PROFILE } from '../lib/profile.js';

/* Signed-in user, their profile and applications, and the jobs recruiters posted. */
export function useAccount() {
  const [user, setUserState] = useState(null);
  const [guest, setGuest] = usePersistentState('gp_profile', EMPTY_PROFILE);
  const [posted, setPosted] = useState([]);
  const [applications, setApplications] = useState([]);
  const [announcement, setAnnouncement] = useState('');
  const timer = useRef(null);

  const loadApplications = useCallback(async u => {
    if (u?.role !== 'candidate') return setApplications([]);
    const list = await api.myApplications();
    setApplications(list.map(a => ({ ...a, jobId: /^\d+$/.test(a.jobId) ? Number(a.jobId) : a.jobId })));
  }, []);

  const setUser = useCallback(u => { setUserState(u); loadApplications(u).catch(() => {}); }, [loadApplications]);

  const refresh = useCallback(async () => {
    try {
      const [u, info] = await Promise.all([api.me(), api.publicInfo()]);
      setUser(u);
      setPosted(info.jobs);
      setAnnouncement(info.announcement);
    } catch { /* server unreachable: keep what we have */ }
  }, [setUser]);

  const profile = user ? { ...EMPTY_PROFILE, ...user.profile, role: user.role } : guest;
  const setProfile = useCallback(next => {
    const apply = p => (typeof next === 'function' ? next(p) : next);
    if (!user) return setGuest(apply);
    setUserState(u => {
      const value = apply({ ...EMPTY_PROFILE, ...u.profile, role: u.role });
      clearTimeout(timer.current);
      timer.current = setTimeout(() => api.saveProfile(value).catch(() => {}), api.demo ? 0 : 600);
      return { ...u, profile: value };
    });
  }, [user, setGuest]);

  const apply = async jobId => { await api.apply(jobId); await loadApplications(user); };
  const withdraw = async jobId => { await api.withdraw(jobId); await loadApplications(user); };
  const logout = async () => { await api.logout(); setUser(null); };

  return { user, setUser, profile, setProfile, posted, applications, announcement, refresh, apply, withdraw, logout };
}
