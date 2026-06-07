import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

// Middleware genérico para validação de Zod
export function validate(schema: z.ZodSchema) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = await schema.parseAsync(req.body);
      next();
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(422).json({
          message: 'Erro de validação',
          errors: err.issues,
        });
        return;
      }
      next(err);
    }
  };
}
