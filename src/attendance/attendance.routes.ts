import { Router } from 'express';
import { z } from 'zod';
import { AttendanceInput } from './attendance.model.ts';
import type { AttendanceRepository } from './attendance.repository.ts';

const IdParam = z.coerce.number().int().positive();

export function createAttendanceRouter(attendance: AttendanceRepository): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(await attendance.list());
  });

  router.get('/:id', async (req, res) => {
    const record = await attendance.findById(IdParam.parse(req.params.id));
    if (!record) {
      res.status(404).json({ error: 'Registro de asistencia no encontrado' });
      return;
    }
    res.json(record);
  });

  router.post('/', async (req, res) => {
    const input = AttendanceInput.parse(req.body);
    res.status(201).json(await attendance.create(input));
  });

  router.put('/:id', async (req, res) => {
    const record = await attendance.update(
      IdParam.parse(req.params.id),
      AttendanceInput.parse(req.body),
    );
    if (!record) {
      res.status(404).json({ error: 'Registro de asistencia no encontrado' });
      return;
    }
    res.json(record);
  });

  router.delete('/:id', async (req, res) => {
    const removed = await attendance.remove(IdParam.parse(req.params.id));
    res.status(removed ? 204 : 404).end();
  });

  return router;
}
