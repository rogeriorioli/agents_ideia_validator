import { GoogleGenAI } from '@google/genai';
import { RunBrainstormDto } from './dto/run-brainstorm.dto';

export interface BrainstormResult {
  productManagerOutput: string;
  developerOutput: string;
  marketingOutput: string;
}

export class BrainstormService {
  private readonly MODEL_NAME = 'gemini-2.5-flash';

  constructor(private readonly ai: GoogleGenAI) {}

  async *runBrainstorm(dto: RunBrainstormDto): AsyncGenerator<{ agent: string, text: string }> {
    const { ideiaDoUsuario } = dto;

    // ==========================================
    // AGENTE 1: O Product Manager (PM)
    // ==========================================
    const pmResponse = await this.ai.models.generateContent({
      model: this.MODEL_NAME,
      config: {
        systemInstruction: `Você é um Product Manager (PM) sênior e pragmático. 
        Seu papel é receber uma ideia de produto, refiná-la e transformá-la em um escopo de MVP (Produto Mínimo Viável). 
        Liste as 3 funcionalidades principais que trazem mais valor e descreva brevemente o escopo técnico geral de forma direta.`,
      },
      contents: `Aqui está a ideia do usuário: "${ideiaDoUsuario}". Monte o MVP e o escopo técnico.`,
    });

    const escopoDoPM = pmResponse.text || '';
    console.log('\n--- [AGENTE 1: Product Manager] Resposta Gerada ---');
    console.log(escopoDoPM);
    yield { agent: 'pm', text: escopoDoPM };

    // ==========================================
    // AGENTE 2: O Desenvolvedor Cético
    // ==========================================
    const devResponse = await this.ai.models.generateContent({
      model: this.MODEL_NAME,
      config: {
        systemInstruction: `Você é um Engenheiro de Software Sênior extremamente cético e focado em performance e viabilidade. 
        Seu papel é analisar o escopo técnico sugerido pelo Product Manager. 
        Seja crítico: aponte potenciais gargalos de API, dificuldades de arquitetura, riscos de latência e o que pode dar errado na implementação.`,
      },
      contents: `Ideia Original: "${ideiaDoUsuario}"\n\nEscopo proposto pelo PM:\n${escopoDoPM}\n\nAnalise criticamente e aponte os problemas técnicos.`,
    });

    const analiseDoDev = devResponse.text || '';
    console.log('\n--- [AGENTE 2: Desenvolvedor] Resposta Gerada ---');
    console.log(analiseDoDev);
    yield { agent: 'dev', text: analiseDoDev };

    // ==========================================
    // AGENTE 3: O Especialista em Marketing/UX
    // ==========================================
    const marketingResponse = await this.ai.models.generateContent({
      model: this.MODEL_NAME,
      config: {
        systemInstruction: `Você é um Diretor de Marketing e Especialista em UX/UI. 
        Seu papel é olhar para o produto proposto pelo PM e para as críticas do Desenvolvedor, garantindo que o produto continue amigável para o usuário. 
        Sugira 2 melhorias de experiência (UX) e uma estratégia rápida de lançamento no mercado (Go-To-Market).`,
      },
      contents: `Ideia: "${ideiaDoUsuario}"\n\nProposta do PM:\n${escopoDoPM}\n\nCríticas do Dev:\n${analiseDoDev}\n\nCom base nisso, monte a estratégia de UX e Marketing.`,
    });

    const analiseDoMarketing = marketingResponse.text || '';
    console.log('\n--- [AGENTE 3: Marketing/UX] Resposta Gerada ---');
    console.log(analiseDoMarketing);
    yield { agent: 'mkt', text: analiseDoMarketing };
  }
}
