# Middlewares — Referência Completa

## errorHandler (centralizado)

```ts
// src/shared/middlewares/error-handler.ts
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/app.error';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // erro inesperado — nunca exponha stack em produção
  console.error(err);
  return res.status(500).json({
    status: 'error',
    message: 'Internal server error',
  });
}
```

---

## notFoundHandler

```ts
// src/shared/middlewares/not-found-handler.ts
import { Request, Response } from 'express';

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    status: 'error',
    message: `Route ${req.method} ${req.path} not found`,
  });
}
```

---

## validate (Zod)

```ts
// src/shared/middlewares/validate.ts
import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError } from '../errors/validation.error';

export function validate(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }));
      return next(new ValidationError('Dados inválidos', details));
    }
    req.body = result.data; // body tipado e coercido
    next();
  };
}
```

---

## asyncHandler (elimina try/catch repetitivo)

```ts
// src/shared/utils/async-handler.ts
import { Request, Response, NextFunction, RequestHandler } from 'express';

export function asyncHandler(fn: RequestHandler): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// Uso no router:
router.post('/', asyncHandler(async (req, res) => {
  const user = await service.create(req.body);
  res.status(201).json(user);
}));
```

---

## auth (JWT)

```ts
// src/shared/middlewares/auth.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../errors/unauthorized.error';
import { env } from '../../config/env';

export interface AuthRequest extends Request {
  user?: { id: string; email: string };
}

export function auth(req: AuthRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Token não fornecido'));
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as { id: string; email: string };
    req.user = payload;
    next();
  } catch {
    next(new UnauthorizedError('Token inválido ou expirado'));
  }
}
```

---

## rateLimiter

```ts
// src/shared/middlewares/rate-limiter.ts
import rateLimit from 'express-rate-limit';

export const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'error', message: 'Muitas requisições, tente novamente mais tarde' },
});
```

---

## logger (Morgan + Winston)

```ts
// src/config/logger.ts
import winston from 'winston';

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL ?? 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json(),
  ),
  transports: [new winston.transports.Console()],
});

// src/shared/middlewares/http-logger.ts
import morgan from 'morgan';
import { logger } from '../../config/logger';

const stream = { write: (msg: string) => logger.http(msg.trim()) };

export const httpLogger = morgan('combined', { stream });
```
