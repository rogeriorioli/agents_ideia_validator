import { Router } from 'express';
import { GoogleGenAI } from '@google/genai';
import { BrainstormService } from './brainstorm.service';
import { BrainstormController } from './brainstorm.controller';
import { validate } from '../../shared/middlewares/validate';
import { runBrainstormSchema } from './dto/run-brainstorm.dto';

export function brainstormRouter(aiClient: GoogleGenAI): Router {
  const router = Router();

  // Injeção de dependências manual
  const service = new BrainstormService(aiClient);
  const controller = new BrainstormController(service);

  // Validação no nível da rota
  router.post('/', validate(runBrainstormSchema), (req, res, next) => controller.run(req, res, next));

  return router;
}
