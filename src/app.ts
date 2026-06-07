import express from 'express';
import { GoogleGenAI } from '@google/genai';
import { brainstormRouter } from './modules/brainstorm/brainstorm.routes';
import { errorHandler } from './shared/middlewares/error-handler';
import { notFoundHandler } from './shared/middlewares/not-found-handler';

export function createApp(aiClient: GoogleGenAI) {
  const app = express();
  const { Liquid } = require('liquidjs');
  const engine = new Liquid({
    root: ['./src/views'], // pasta onde ficam as views
    extname: '.liquid'
  });
  
  // Registra a template engine
  app.engine('liquid', engine.express());
  app.set('views', './src/views');
  app.set('view engine', 'liquid');

  // Rota para renderizar a interface de usuário
  app.get('/', (req, res) => {
    res.render('brainstorm');
  });

  // Parsing JSON
  app.use(express.json());

  // Rotas da aplicação
  app.use('/api/brainstorm', brainstormRouter(aiClient));

  // Middleware 404 (Sempre após as rotas, antes do errorHandler)
  app.use(notFoundHandler);

  // Tratamento de erro (Sempre o último middleware)
  app.use(errorHandler);

  return app;
}
