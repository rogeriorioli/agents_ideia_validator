---
name: nodejs-express-solid
description: >
  Estrutura, gera e refatora projetos Node.js com Express seguindo os princípios SOLID e boas
  práticas de arquitetura. Use esta skill sempre que o usuário quiser criar uma API REST com
  Express, estruturar um projeto Node.js, aplicar SOLID em backend JavaScript/TypeScript,
  organizar camadas (controller, service, repository), implementar injeção de dependências,
  tratar erros de forma centralizada, escrever testes, configurar middlewares, ou refatorar
  código legado para uma arquitetura limpa. Também aciona quando o usuário mencionar:
  "API Node", "projeto Express", "estrutura de pastas backend", "camadas MVC", "clean
  architecture Node", "repository pattern", "service layer", "DI container Node",
  "middleware Express", "tratamento de erro global", "rotas Express organizadas", mesmo
  que não cite "SOLID" explicitamente.
---

# Node.js + Express — SOLID & Boas Práticas

## Visão Geral

Esta skill gera projetos Node.js/Express com:
- **Princípios SOLID** aplicados em cada camada
- **Arquitetura em camadas**: Routes → Controller → Service → Repository
- **Injeção de dependência** manual (sem framework pesado)
- **Tratamento de erro centralizado**
- **Validação** com Zod ou Joi
- **Testes** com Jest + Supertest
- **TypeScript** por padrão (JS puro quando explicitamente pedido)

---

## Estrutura de Pastas

```
src/
├── config/           # variáveis de ambiente, DB, logger
├── modules/
│   └── <feature>/
│       ├── dto/      # Data Transfer Objects (tipagem de entrada/saída)
│       ├── errors/   # erros de domínio específicos do módulo
│       ├── <feature>.controller.ts
│       ├── <feature>.service.ts
│       ├── <feature>.repository.ts
│       └── <feature>.routes.ts
├── shared/
│   ├── errors/       # AppError base, HttpError
│   ├── middlewares/  # errorHandler, auth, rateLimiter, ...
│   ├── utils/        # helpers genéricos
│   └── types/        # tipos globais
├── app.ts            # configuração do Express (sem listen)
└── server.ts         # bootstrap: listen + graceful shutdown
```

> **Regra**: nunca importe de uma camada inferior para uma superior.
> Routes → Controller → Service → Repository → DB (sentido único).

---

## Princípios SOLID Aplicados

| Princípio | Como aplicar no Express |
|-----------|------------------------|
| **S** – Single Responsibility | Controller só orquestra req/res. Service contém regra de negócio. Repository acessa dados. |
| **O** – Open/Closed | Use interfaces/abstrações para Repository; adicione implementações novas sem alterar o Service. |
| **L** – Liskov Substitution | `InMemoryUserRepository` e `PrismaUserRepository` são substituíveis sem quebrar o Service. |
| **I** – Interface Segregation | Crie interfaces pequenas (`IReadableRepository`, `IWritableRepository`) em vez de uma monolítica. |
| **D** – Dependency Inversion | Service recebe repository via construtor; Controller recebe service via construtor. |

---

## Padrões Obrigatórios

### 1. Controller (S + D)
```ts
// src/modules/users/users.controller.ts
import { Request, Response, NextFunction } from 'express';
import { UsersService } from './users.service';

export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await this.usersService.create(req.body);
      res.status(201).json(user);
    } catch (err) {
      next(err); // sempre delegar ao errorHandler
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

### 2. Service (S + D)
```ts
// src/modules/users/users.service.ts
import { IUsersRepository } from './users.repository';
import { CreateUserDto } from './dto/create-user.dto';
import { NotFoundError } from '../../shared/errors/not-found.error';

export class UsersService {
  constructor(private readonly usersRepository: IUsersRepository) {}

  async create(dto: CreateUserDto) {
    // regra de negócio aqui
    const exists = await this.usersRepository.findByEmail(dto.email);
    if (exists) throw new ConflictError('E-mail já cadastrado');
    return this.usersRepository.create(dto);
  }

  async findById(id: string) {
    const user = await this.usersRepository.findById(id);
    if (!user) throw new NotFoundError('Usuário não encontrado');
    return user;
  }
}
```

### 3. Repository — Interface + Implementação (O + L + D)
```ts
// src/modules/users/users.repository.ts

// Interface (abstração)
export interface IUsersRepository {
  create(data: CreateUserDto): Promise<User>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
}

// Implementação concreta (Prisma)
export class PrismaUsersRepository implements IUsersRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: CreateUserDto) {
    return this.prisma.user.create({ data });
  }
  async findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }
  async findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }
}
```

### 4. Routes + Injeção de Dependências
```ts
// src/modules/users/users.routes.ts
import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { PrismaUsersRepository } from './users.repository';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { validate } from '../../shared/middlewares/validate';
import { createUserSchema } from './dto/create-user.dto';

export function usersRouter(prisma: PrismaClient): Router {
  const router = Router();

  // composição das dependências (poor man's DI)
  const repository = new PrismaUsersRepository(prisma);
  const service    = new UsersService(repository);
  const controller = new UsersController(service);

  router.post('/',    validate(createUserSchema), (req, res, next) => controller.create(req, res, next));
  router.get('/:id',                              (req, res, next) => controller.findById(req, res, next));

  return router;
}
```

### 5. App.ts (configuração pura)
```ts
// src/app.ts
import express from 'express';
import { PrismaClient } from '@prisma/client';
import { usersRouter } from './modules/users/users.routes';
import { errorHandler } from './shared/middlewares/error-handler';
import { notFoundHandler } from './shared/middlewares/not-found-handler';

export function createApp(prisma: PrismaClient) {
  const app = express();

  app.use(express.json());
  app.use('/api/users', usersRouter(prisma));

  app.use(notFoundHandler);
  app.use(errorHandler); // SEMPRE último

  return app;
}
```

### 6. Server.ts (bootstrap)
```ts
// src/server.ts
import { PrismaClient } from '@prisma/client';
import { createApp } from './app';

const prisma = new PrismaClient();
const app = createApp(prisma);
const PORT = process.env.PORT ?? 3000;

const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
});
```

---

## Middlewares Essenciais

Leia [`references/middlewares.md`](references/middlewares.md) para implementações completas de:
- `errorHandler` — tratamento centralizado com AppError
- `validate` — validação com Zod
- `asyncHandler` — wrapper para eliminar try/catch repetitivo
- `rateLimiter` — express-rate-limit
- `auth` — JWT middleware

---

## Erros de Domínio

Leia [`references/errors.md`](references/errors.md) para a hierarquia de erros:
- `AppError` (base)
- `NotFoundError` (404)
- `ConflictError` (409)
- `UnauthorizedError` (401)
- `ValidationError` (422)

---

## Testes

Leia [`references/testing.md`](references/testing.md) para exemplos de:
- Teste unitário de Service com repository mockado
- Teste de integração de rota com Supertest + InMemoryRepository
- Setup de `app.ts` sem banco real nos testes

---

## Checklist ao Gerar Código

- [ ] Controller não contém lógica de negócio
- [ ] Service não conhece `Request`/`Response`
- [ ] Repository retorna entidades, não detalhes de ORM
- [ ] Erros de domínio estendem `AppError`
- [ ] Rotas usam `next(err)` em todos os catch
- [ ] `errorHandler` é o último middleware registrado
- [ ] Variáveis de ambiente validadas no startup (`config/env.ts`)
- [ ] Injeção de dependência feita na camada de routes
- [ ] DTOs validados antes de chegar ao controller

---

## Quick-Start: o que gerar para um novo módulo

1. `dto/create-<feature>.dto.ts` — schema Zod + tipo inferido
2. `<feature>.repository.ts` — interface + implementação Prisma
3. `<feature>.service.ts` — regras de negócio
4. `<feature>.controller.ts` — orquestração req/res
5. `<feature>.routes.ts` — composição DI + registro de rotas
6. Registrar router em `app.ts`
7. Teste unitário do service + teste de integração da rota
