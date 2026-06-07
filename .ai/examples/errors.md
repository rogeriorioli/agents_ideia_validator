# Hierarquia de Erros de Domínio

## AppError (base)

```ts
// src/shared/errors/app.error.ts
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(message: string, statusCode = 400, details?: unknown) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}
```

---

## Erros HTTP Específicos

```ts
// src/shared/errors/not-found.error.ts
import { AppError } from './app.error';
export class NotFoundError extends AppError {
  constructor(message = 'Recurso não encontrado') {
    super(message, 404);
  }
}

// src/shared/errors/conflict.error.ts
import { AppError } from './app.error';
export class ConflictError extends AppError {
  constructor(message = 'Conflito de dados') {
    super(message, 409);
  }
}

// src/shared/errors/unauthorized.error.ts
import { AppError } from './app.error';
export class UnauthorizedError extends AppError {
  constructor(message = 'Não autorizado') {
    super(message, 401);
  }
}

// src/shared/errors/forbidden.error.ts
import { AppError } from './app.error';
export class ForbiddenError extends AppError {
  constructor(message = 'Acesso negado') {
    super(message, 403);
  }
}

// src/shared/errors/validation.error.ts
import { AppError } from './app.error';
export class ValidationError extends AppError {
  constructor(message = 'Dados inválidos', details?: unknown) {
    super(message, 422, details);
  }
}
```

---

## Uso no Service

```ts
import { NotFoundError } from '../../shared/errors/not-found.error';
import { ConflictError }  from '../../shared/errors/conflict.error';

async create(dto: CreateUserDto) {
  const existing = await this.repo.findByEmail(dto.email);
  if (existing) throw new ConflictError('E-mail já está em uso');
  return this.repo.create(dto);
}

async findById(id: string) {
  const user = await this.repo.findById(id);
  if (!user) throw new NotFoundError('Usuário não encontrado');
  return user;
}
```

---

## Resposta JSON padronizada

```json
// 404
{ "status": "error", "message": "Usuário não encontrado" }

// 422
{
  "status": "error",
  "message": "Dados inválidos",
  "details": [
    { "field": "email", "message": "Invalid email" },
    { "field": "password", "message": "String must contain at least 8 character(s)" }
  ]
}

// 500
{ "status": "error", "message": "Internal server error" }
```
