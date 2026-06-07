# Testes — Referência Completa

## Setup Geral

```bash
npm install -D jest @types/jest ts-jest supertest @types/supertest
```

```ts
// jest.config.ts
export default {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/*.spec.ts', '**/*.test.ts'],
};
```

---

## 1. Teste Unitário — Service

> Moque o repository; teste apenas a lógica de negócio.

```ts
// src/modules/users/users.service.spec.ts
import { UsersService } from './users.service';
import { IUsersRepository } from './users.repository';
import { ConflictError } from '../../shared/errors/conflict.error';
import { NotFoundError }  from '../../shared/errors/not-found.error';

const makeRepo = (): jest.Mocked<IUsersRepository> => ({
  create:       jest.fn(),
  findById:     jest.fn(),
  findByEmail:  jest.fn(),
});

describe('UsersService', () => {
  let repo: jest.Mocked<IUsersRepository>;
  let sut: UsersService;

  beforeEach(() => {
    repo = makeRepo();
    sut  = new UsersService(repo);
  });

  describe('create', () => {
    it('lança ConflictError quando e-mail já existe', async () => {
      repo.findByEmail.mockResolvedValueOnce({ id: '1', email: 'a@a.com', name: 'A' });

      await expect(sut.create({ name: 'A', email: 'a@a.com', password: '123456' }))
        .rejects.toBeInstanceOf(ConflictError);
    });

    it('cria usuário quando e-mail não existe', async () => {
      repo.findByEmail.mockResolvedValueOnce(null);
      repo.create.mockResolvedValueOnce({ id: '1', email: 'a@a.com', name: 'A' });

      const user = await sut.create({ name: 'A', email: 'a@a.com', password: '123456' });
      expect(user.email).toBe('a@a.com');
      expect(repo.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('findById', () => {
    it('lança NotFoundError quando usuário não existe', async () => {
      repo.findById.mockResolvedValueOnce(null);
      await expect(sut.findById('inexistente')).rejects.toBeInstanceOf(NotFoundError);
    });
  });
});
```

---

## 2. InMemoryRepository (para testes de integração)

```ts
// src/modules/users/users-in-memory.repository.ts
import { IUsersRepository } from './users.repository';
import { CreateUserDto } from './dto/create-user.dto';
import { User } from './user.entity';
import { randomUUID } from 'crypto';

export class InMemoryUsersRepository implements IUsersRepository {
  public items: User[] = [];

  async create(data: CreateUserDto): Promise<User> {
    const user: User = { id: randomUUID(), ...data };
    this.items.push(user);
    return user;
  }

  async findById(id: string): Promise<User | null> {
    return this.items.find((u) => u.id === id) ?? null;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.items.find((u) => u.email === email) ?? null;
  }
}
```

---

## 3. Teste de Integração — Rota com Supertest

```ts
// src/modules/users/users.routes.spec.ts
import request from 'supertest';
import express from 'express';
import { InMemoryUsersRepository } from './users-in-memory.repository';
import { UsersService }    from './users.service';
import { UsersController } from './users.controller';
import { errorHandler }    from '../../shared/middlewares/error-handler';
import { Router } from 'express';

function buildTestApp() {
  const repo       = new InMemoryUsersRepository();
  const service    = new UsersService(repo);
  const controller = new UsersController(service);
  const router     = Router();

  router.post('/', (req, res, next) => controller.create(req, res, next));
  router.get('/:id', (req, res, next) => controller.findById(req, res, next));

  const app = express();
  app.use(express.json());
  app.use('/api/users', router);
  app.use(errorHandler);

  return app;
}

describe('POST /api/users', () => {
  const app = buildTestApp();

  it('retorna 201 e o usuário criado', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Ana', email: 'ana@email.com', password: '12345678' });

    expect(res.status).toBe(201);
    expect(res.body.email).toBe('ana@email.com');
    expect(res.body).not.toHaveProperty('password'); // nunca retornar senha
  });

  it('retorna 409 ao tentar criar e-mail duplicado', async () => {
    const payload = { name: 'Bob', email: 'bob@email.com', password: '12345678' };
    await request(app).post('/api/users').send(payload);
    const res = await request(app).post('/api/users').send(payload);

    expect(res.status).toBe(409);
    expect(res.body.status).toBe('error');
  });

  it('retorna 422 com body inválido', async () => {
    const res = await request(app).post('/api/users').send({ email: 'invalido' });
    expect(res.status).toBe(422);
  });
});

describe('GET /api/users/:id', () => {
  const app = buildTestApp();

  it('retorna 404 para id inexistente', async () => {
    const res = await request(app).get('/api/users/id-qualquer');
    expect(res.status).toBe(404);
  });
});
```

---

## Convenções de Nomenclatura

| Tipo | Arquivo | Descreve |
|------|---------|---------|
| Unitário | `*.spec.ts` | Classe/função isolada com mocks |
| Integração | `*.test.ts` | Rota completa, sem banco real |
| E2E | `*.e2e.ts` | App completo com banco de teste |
