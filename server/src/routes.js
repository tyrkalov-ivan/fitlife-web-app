import { Router } from 'express';
import { repo, getMode, getReason } from './repo.js';

export const router = Router();
const h = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
const who = req => String(req.query.email || req.body?.email || req.get('x-user-email') || '').trim().toLowerCase();
const ok = async (res, email) => res.json({ ok: true, state: await repo.state(email) });

router.get('/health', h(async (req, res) => res.json({ ok: true, uptime: process.uptime(), storage: getMode(), reason: getReason() })));
router.get('/bootstrap', h(async (req, res) => res.json(await repo.bootstrap())));
router.get('/state', h(async (req, res) => res.json(await repo.state(who(req)))));
router.get('/classes', h(async (req, res) => res.json(await repo.classes())));
router.get('/trainers', h(async (req, res) => res.json(await repo.trainers())));
router.get('/stats', h(async (req, res) => res.json(await repo.stats())));
router.get('/membership', h(async (req, res) => res.json(await repo.membership(who(req)))));
router.get('/bookings', h(async (req, res) => res.json(await repo.bookings(who(req)))));
router.get('/comments', h(async (req, res) => res.json(await repo.comments(req.query.name))));
router.get('/clients', h(async (req, res) => res.json(await repo.clients(req.query))));
router.get('/trainer/clients', h(async (req, res) => res.json(await repo.trainerClients(req.query.name || ''))));
router.get('/schedule', h(async (req, res) => res.json(await repo.schedule(req.query.day || 'Чт'))));
router.post('/schedule', h(async (req, res) => { await repo.addClass(req.body || {}); await ok(res, who(req)); }));
router.patch('/schedule/:key', h(async (req, res) => {
  const affected = await repo.setCancelled(decodeURIComponent(req.params.key), !!req.body?.cancelled);
  res.json({ ok: true, affected, state: await repo.state(who(req)) });
}));
router.post('/bookings', h(async (req, res) => { await repo.book(req.body?.classId, who(req)); await ok(res, who(req)); }));
router.delete('/bookings/:id', h(async (req, res) => { await repo.dropBooking(req.params.id, who(req)); await ok(res, who(req)); }));
router.delete('/history/by-booking/:id', h(async (req, res) => { await repo.removeHistoryByBooking(req.params.id, who(req)); await ok(res, who(req)); }));
router.post('/comments', h(async (req, res) => { await repo.addComment(req.body || {}); await ok(res, who(req)); }));
router.post('/auth/register', h(async (req, res) => { const session = await repo.register(req.body || {}); res.status(201).json({ ok: true, session }); }));
router.post('/auth/login', h(async (req, res) => { const session = await repo.login(req.body?.email, req.body?.password); res.json({ ok: true, session }); }));
router.post('/auth/logout', (req, res) => res.json({ ok: true }));
router.post('/membership/extend', h(async (req, res) => { await repo.extendMembership(who(req), req.body?.plan); await ok(res, who(req)); }));
router.post('/reset', h(async (req, res) => { await repo.reset(); await ok(res, ''); }));