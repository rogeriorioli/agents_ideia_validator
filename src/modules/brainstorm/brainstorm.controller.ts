import { Request, Response, NextFunction } from 'express';
import { BrainstormService } from './brainstorm.service';

export class BrainstormController {
  constructor(private readonly brainstormService: BrainstormService) {}

  async run(req: Request, res: Response, next: NextFunction) {
    try {
      res.setHeader('Content-Type', 'application/x-ndjson');
      res.setHeader('Transfer-Encoding', 'chunked');

      const generator = this.brainstormService.runBrainstorm(req.body);
      
      for await (const chunk of generator) {
        res.write(JSON.stringify(chunk) + '\n');
      }
      
      res.end();
    } catch (err: any) {
      if (res.headersSent) {
        // Se já começou a enviar o stream, manda o erro em formato JSON e encerra
        res.write(JSON.stringify({ agent: 'error', text: '⚠️ A IA encontrou um problema: ' + err.message }) + '\n');
        res.end();
      } else {
        next(err);
      }
    }
  }
}
