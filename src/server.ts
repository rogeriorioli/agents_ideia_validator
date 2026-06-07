import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import { createApp } from './app';

async function bootstrap() {
  const PORT = process.env.PORT || 3000;
  
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('ERRO: A variável GEMINI_API_KEY não foi encontrada.');
    process.exit(1);
  }

  const aiClient = new GoogleGenAI({ apiKey });
  
  const app = createApp(aiClient);

  const server = app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando na porta ${PORT}`);
  });

  const shutdown = async () => {
    console.log('Encerrando servidor de forma segura...');
    server.close(() => {
      console.log('Servidor encerrado.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

bootstrap();
