# Product Creator (Gerador de MVP & Estratégia)

Um aplicativo web interativo que utiliza Inteligência Artificial (Google Gemini) para simular uma equipe multidisciplinar fazendo brainstorming sobre a sua ideia de produto.

## 🚀 Como Funciona

Ao enviar uma ideia de produto, a aplicação orquestra 3 "Agentes" de IA diferentes que analisam a sua ideia sob diferentes perspectivas, com respostas transmitidas em tempo real (streaming) para a interface do usuário:

1. **🎯 Product Manager (PM):** Recebe a ideia e a transforma em um escopo de Produto Mínimo Viável (MVP), listando as 3 principais funcionalidades.
2. **💻 Desenvolvedor Cético:** Analisa o escopo técnico sugerido pelo PM, focando em performance, viabilidade, potenciais gargalos e riscos arquiteturais.
3. **✨ Especialista em Marketing/UX:** Analisa as propostas anteriores e sugere melhorias na experiência do usuário (UX) e uma estratégia rápida de Go-To-Market.

## 🛠️ Tecnologias Utilizadas

- **Backend:** Node.js, Express, TypeScript
- **Inteligência Artificial:** Google GenAI SDK (`gemini-2.5-flash`)
- **Template Engine (Frontend):** LiquidJS
- **Validação:** Zod
- **Desenvolvimento:** `ts-node-dev` para hot-reload

## 📦 Instalação e Execução local

### 1. Pré-requisitos

- [Node.js](https://nodejs.org/) instalado na máquina
- Conta no [Google AI Studio](https://aistudio.google.com/) para gerar uma chave de API do Gemini.

### 2. Clonar ou Acessar o Repositório

Navegue até a pasta do projeto:

```bash
cd product_creator
```

### 3. Instalar as dependências

Se você utiliza `yarn`:
```bash
yarn install
```

Ou com `npm`:
```bash
npm install
```

### 4. Configurar as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto (se já não existir) e adicione a sua chave de API do Gemini:

```env
GEMINI_API_KEY=sua_chave_api_aqui
PORT=3000
```

### 5. Executar o projeto em modo de desenvolvimento

```bash
yarn dev
# ou
npm run dev
```

O servidor será iniciado. Abra o seu navegador e acesse: [http://localhost:3000](http://localhost:3000)

## 📂 Estrutura do Projeto

```text
product_creator/
├── src/
│   ├── modules/
│   │   └── brainstorm/          # Lógica principal, rotas, controllers e serviço com os Agentes de IA
│   ├── shared/
│   │   └── middlewares/         # Middlewares globais (tratamento de erros, rotas não encontradas)
│   ├── views/                   # Templates Liquid (Frontend da aplicação)
│   ├── app.ts                   # Configuração principal do Express
│   └── server.ts                # Ponto de entrada (Entrypoint)
├── package.json
└── tsconfig.json
```
