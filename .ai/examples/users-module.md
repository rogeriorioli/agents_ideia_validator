# Exemplo Completo — Módulo Users

Arquivo de referência com todos os arquivos do módulo `users` prontos para uso.

---

## src/config/env.ts

```ts
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV:   z.enum(['development', 'production', 'test']).default('development'),
  PORT:       z.coerce.number().default(3000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
});

export const env = envSchema.parse(process.env);
```

---

## src/modules/users/dto/create-user.dto.ts

```ts
import { z } from 'zod';

export const createUserSchema = z.object({
  name:     z.string().min(2),
  email:    z.string().email(),
  password: z.string().min(8),
});

export type CreateUserDto = z.infer<typeof createUserSchema>;
```

---

## src/modules/users/user.entity.ts

```ts
export interface User {
  id:        string;
  name:      string;
  email:     string;
  createdAt: Date;
}
```

---

## src/modules/users/users.repository.ts

```ts
import { PrismaClient } from '@prisma/client';
import { CreateUserDto } from './dto/create-user.dto';
import { User } from './user.entity';
import * as bcrypt from 'bcryptjs';

// Interface (O, L, D)
export interface IUsersRepository {
  create(data: CreateUserDto): Promise<User>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
}

// Implementação Prisma
export class PrismaUsersRepository implements IUsersRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: CreateUserDto): Promise<User> {
    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await this.prisma.user.create({
      data: { name: data.name, email: data.email, passwordHash },
      select: { id: true, name: true, email: true, createdAt: true },
    });
    return user;
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, createdAt: true },
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, createdAt: true },
    });
  }
}
```

---

## src/modules/users/users.service.ts

```ts
import { IUsersRepository } from './users.repository';
import { CreateUserDto } from './dto/create-user.dto';
import { NotFoundError } from '../../shared/errors/not-found.error';
import { ConflictError }  from '../../shared/errors/conflict.error';

export class UsersService {
  constructor(private readonly usersRepository: IUsersRepository) {}

  async create(dto: CreateUserDto) {
    const emailInUse = await this.usersRepository.findByEmail(dto.email);
    if (emailInUse) throw new ConflictError('E-mail já está em uso');
    return this.usersRepository.create(dto);
  }

  async findById(id: string) {
    const user = await this.usersRepository.findById(id);
    if (!user) throw new NotFoundError('Usuário não encontrado');
    return user;
  }
}
```

---

## src/modules/users/users.controller.ts

```ts
import { Request, Response, NextFunction } from 'express';
import { UsersService } from './users.service';

export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await this.usersService.create(req.body);
      res.status(201).json(user);
    } catch (err) {
      next(err);
    }
  }

  async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await this.usersService.findById(req.params.id);
      res.json(user);
    } catch (err) {
      next(err);
    }
  }
}
```

---

## src/modules/users/users.routes.ts

```ts
import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { PrismaUsersRepository } from './users.repository';
import { UsersService }    from './users.service';
import { UsersController } from './users.controller';
import { validate } from '../../shared/middlewares/validate';
import { createUserSchema } from './dto/create-user.dto';

export function usersRouter(prisma: PrismaClient): Router {
  const router = Router();

  const repository = new PrismaUsersRepository(prisma);
  const service    = new UsersService(repository);
  const controller = new UsersController(service);

  router.post('/',    validate(createUserSchema), (req, res, next) => controller.create(req, res, next));
  router.get('/:id',                              (req, res, next) => controller.findById(req, res, next));

  return router;
}
```

---

## src/app.ts

```ts
import express from 'express';
import { PrismaClient } from '@prisma/client';
import cors from 'cors';
import helmet from 'helmet';
import { usersRouter }      from './modules/users/users.routes';
import { errorHandler }     from './shared/middlewares/error-handler';
import { notFoundHandler }  from './shared/middlewares/not-found-handler';
import { rateLimiter }      from './shared/middlewares/rate-limiter';
import { httpLogger }       from './shared/middlewares/http-logger';

export function createApp(prisma: PrismaClient) {
  const app = express();

  // Segurança e parsing
  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(rateLimiter);
  app.use(httpLogger);

  // Rotas
  app.use('/api/users', usersRouter(prisma));

  // Erro 404 e handler global (SEMPRE no final)
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
```

---

## src/server.ts

```ts
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app';
import { env }       from './config/env';
import { logger }    from './config/logger';

async function bootstrap() {
  const prisma = new PrismaClient();

  try {
    await prisma.$connect();
    logger.info('Database connected');
  } catch (err) {
    logger.error('Database connection failed', err);
    process.exit(1);
  }

  const app    = createApp(prisma);
  const server = app.listen(env.PORT, () => {
    logger.info(`Server running on port ${env.PORT}`);
  });

  const shutdown = async () => {
    logger.info('Shutting down...');
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT',  shutdown);
}

bootstrap();
```

---

## package.json (scripts relevantes)

```json
{
  "scripts": {
    "dev":   "ts-node-dev --respawn --transpile-only src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "test":  "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "lint":  "eslint src --ext .ts",
    "typecheck": "tsc --noEmit"
  }
}
```
