# MedView – Frontend

Interface web do MedView, plataforma de apoio à triagem clínica de pacientes dos grupos de risco
de diabetes e hipertensão. Quem usa é o médico, durante a consulta.

Angular 22 (componentes standalone e signals), SCSS, Vitest e ApexCharts (`ng-apexcharts`).
O visual e as abas seguem o protótipo estático do grupo (tema claro).

## Como rodar

```bash
npm install
npm start          # http://localhost:4200
```

O backend precisa estar rodando em `http://localhost:8080`. A API só aceita chamadas do navegador
vindas de `http://localhost:4200` (CORS), então use a porta padrão do `ng serve`.

Outros comandos:

```bash
npm test           # testes (Vitest)
npm run build      # build de produção em dist/frontend/browser
```

## URL da API

Fica nos arquivos de ambiente, porque muda entre o computador local e a nuvem:

| Arquivo | Usado por | apiUrl |
| --- | --- | --- |
| `src/environments/environment.development.ts` | `ng serve` | `http://localhost:8080` |
| `src/environments/environment.ts` | `ng build` (Vercel) | trocar pela URL do backend na nuvem |

## Estrutura

```
src/app/
  app.routes.ts            rotas (públicas: login e cadastro; o resto exige login)
  app.config.ts            HttpClient com o interceptor e o router
  core/
    models.ts              tipos com os campos exatamente como na API
    auth.service.ts        login, cadastro e token (JWT guardado no sessionStorage)
    auth.interceptor.ts    envia "Authorization: Bearer <token>"; em 401 volta para o login
    auth.guard.ts          protege as páginas que exigem login
    patient.service.ts     /api/v1/patients
    triage.service.ts      triagens
    risk.service.ts        DADOS SIMULADOS: classificação de risco, painel e lista com risco
    api-error.ts           lê os erros ProblemDetail da API (inclusive erros por campo)
  layout/shell.*           cabeçalho com navegação e menu do médico
  pages/
    login, register        entrar e criar conta de médico
    home                   painel: indicadores, PA e glicemia médias, estratificação e fila de prioridade
    patient-list           pacientes em ordem de prioridade, com filtro por nome e nível de risco
    assessment             aba "Avaliação de risco": escolher o paciente
    patient-form           cadastro e edição de paciente
    patient-detail         dados do paciente, gráfico de evolução e histórico de triagens
    triage-form            formulário de triagem com prévia do risco ao vivo
    triage-result          nível de risco, motivos e encaminhamento sugerido
  shared/                  badge de risco, logo, cores dos gráficos e funções de data
```

## Fluxo

Login → Painel → Avaliação de risco (escolher ou cadastrar o paciente) → formulário de triagem,
com a prévia do risco ao lado → Resultado com a classificação e o encaminhamento → Histórico do
paciente.

Rotas: `/home`, `/patients`, `/patients/new`, `/patients/:id`, `/patients/:id/edit`,
`/assessment`, `/assessment/:id` (triagem do paciente) e `/triages/:id` (resultado).

## Dados simulados

A classificação de risco e o resumo da home ainda não existem no backend. Enquanto isso, ficam em
um único arquivo, `src/app/core/risk.service.ts`:

- `assess(triage)` classifica a triagem no navegador, com regras adaptadas do protótipo
  (`riskEngine.js`): sinais de crise geram Critical; nos outros casos, a soma de pontos decide
  entre Low, Moderate e High. As regras são didáticas e não são um protocolo clínico validado;
- `preview()` dá a prévia ao vivo enquanto o médico preenche a triagem;
- `getPatientRisks()` e `getDashboard()` leem os pacientes e as triagens **reais** da API e
  aplicam a classificação simulada por cima (última triagem de cada paciente). Para isso fazem
  uma chamada por paciente, o que serve para a demonstração, mas o backend deve entregar isso em
  uma chamada só.

Quando o backend entregar esses endpoints, basta trocar o corpo desses dois métodos por chamadas
HTTP. Nenhum componente precisa mudar.

## Pendências com o backend

1. **Classificação de risco por triagem**: nível (Low, Moderate, High, Critical), pontuação,
   motivos e encaminhamento sugerido. O front espera `{ level, score, reasons[], referral }`.
2. **Resumo da home**: total de triados hoje e contagem por nível. O front espera
   `{ triagedToday, counts: { Low, Moderate, High, Critical } }`. Idealmente também a lista de
   pacientes com o risco da última triagem (hoje o front monta isso com uma chamada por paciente).
3. **Push da triagem e do `birthDate`**: na branch `main` do GitHub, o paciente ainda não tem
   `birthDate` e não existem os endpoints de triagem descritos no contrato. O front já usa o
   contrato completo.
4. **CORS no deploy**: quando o front estiver na Vercel, a URL dele precisa entrar na variável
   `CORS_ORIGINS` do backend.

## Deploy na Vercel

- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist/frontend/browser`

O `vercel.json` redireciona todas as rotas para o `index.html`, para que recarregar a página em
`/patients/1`, por exemplo, não dê 404.
