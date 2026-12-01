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
    dashboard.service.ts   resumo do dia (/dashboard/summary) e pacientes com a última triagem
    api-error.ts           lê os erros por campo (400) da API
    i18n/                  idiomas: en.ts (textos em inglês), pt.ts (português), i18n.service.ts
  layout/shell.*           cabeçalho com navegação e menu do médico
  pages/
    login, register        entrar e criar conta de médico
    home                   painel do dia: triados hoje e contagem por nível (cartões e gráficos) e fila de prioridade
    patient-list           pacientes em ordem de prioridade, com filtro por nome e nível de risco
    assessment             aba "Avaliação de risco": escolher o paciente
    patient-form           cadastro e edição de paciente
    patient-detail         dados do paciente, gráfico de evolução e histórico de triagens
    triage-form            formulário de triagem (a classificação é feita pelo servidor ao salvar)
    triage-result          nível de risco, motivos e encaminhamento sugerido
  shared/                  badge de risco, botão EN | PT, logo, cores dos gráficos e datas
```

## Fluxo

Login → Painel → Avaliação de risco (escolher ou cadastrar o paciente) → formulário de triagem →
Resultado com a classificação, a justificativa e o encaminhamento → Histórico do paciente.

Rotas: `/home`, `/patients`, `/patients/new`, `/patients/:id`, `/patients/:id/edit`,
`/assessment`, `/assessment/:id` (triagem do paciente) e `/triages/:id` (resultado).

## Idiomas (i18n)

O site **abre sempre em inglês**. O botão **EN | PT**, no cabeçalho e nas telas de login e
cadastro, troca para português, e a escolha fica guardada enquanto a aba estiver aberta.

Nenhum texto fica escrito direto nas telas: elas usam chaves, como `{{ t('nav.home') }}`, e os
textos ficam em `src/app/core/i18n/en.ts` e `src/app/core/i18n/pt.ts`. Para mudar um texto,
basta editar esses arquivos. Para criar um texto novo, adicione a chave nos dois: se faltar em
um deles, o TypeScript acusa erro. As datas também seguem o idioma (11/29/2026 em inglês,
29/11/2026 em português).

Os motivos da classificação (`riskReasons`) vêm do backend em inglês e aparecem como chegam,
nos dois idiomas.

## Tema claro / escuro

O botão com o ícone de lua/sol, no cabeçalho e nas telas de login e cadastro, alterna entre o
tema claro (padrão) e o escuro. A escolha fica salva no `localStorage` (`medview.theme`). As cores
são as variáveis CSS do topo de `src/styles.scss`, uma vez para cada tema, e os gráficos usam os
mesmos valores (`src/app/shared/chart-theme.ts`). A impressão sai sempre no tema claro.

## Painel: filtro pela pizza

Clicar numa fatia do gráfico de pizza (ou no nome do nível, logo acima dele) filtra a lista de
baixo: aparecem todos os pacientes cuja **última triagem foi feita hoje** com aquele nível, sem o
limite de 6. Clicar de novo ou em "Show all" remove o filtro. O gráfico conta **triagens**, então
o número dele pode ser maior que o da lista, se um paciente foi triado mais de uma vez no dia.

## Ficha do paciente

Escolher um paciente, na aba Risk assessment ou na lista de pacientes, abre a ficha
(`/patients/:id`): nome, idade, nascimento, endereço, se foi transferido de outro hospital e o
histórico de triagens. O botão **Update record** abre uma nova triagem (`/assessment/:id`), e
**Edit** edita o cadastro. Depois de cadastrar um paciente, o sistema também abre a ficha.

O campo `transferredFromAnotherHospital` é enviado sempre, inclusive na edição: se faltasse, a API
gravaria `false`.

## Classificação de risco

A classificação é calculada **pelo servidor** quando a triagem é criada. O front só exibe os
campos `riskLevel`, `riskScore`, `riskReasons` e `referral` de cada triagem, sem mudar os valores
recebidos. Os rótulos ficam nos arquivos de idioma (chaves `risk.*` e `referral.*`):

| Valor da API | Inglês | Português | Cor |
| --- | --- | --- | --- |
| `LOW` | Low risk | Baixo risco | verde |
| `MODERATE` | Moderate risk | Risco moderado | amarelo |
| `HIGH` | High risk | Alto risco | laranja |
| `CRITICAL` | Critical | Crítico | vermelho |

| Valor da API | Português |
| --- | --- |
| `PRIMARY_CARE_ROUTINE` | Acompanhamento de rotina na UBS |
| `PRIMARY_CARE_PRIORITY` | Consulta prioritária na UBS |
| `SPECIALIST_VIA_REGULATION` | Encaminhar ao especialista pela Central de Regulação |
| `EMERGENCY_CARE` | Atendimento imediato no Pronto Atendimento / Hospital Geral |

Triagens criadas antes do motor de risco vêm com esses campos vazios: elas aparecem como
"Not classified" / "Sem classificação", em cinza, sem quebrar a tela. O painel usa somente `GET /api/v1/dashboard/summary`.
Não há mais dados simulados no front.

## Pedidos ao backend

1. **Pacientes com a última triagem em uma chamada.** A lista de pacientes e a fila de prioridade
   do painel precisam da última triagem de cada paciente. Hoje o front faz uma chamada por paciente
   (`GET /patients/{id}/triages`). Sugestão: um endpoint que devolva cada paciente com a última
   triagem (ou com `riskLevel` e `triagedAt` da última).
2. **Série histórica para o painel (opcional).** Não existe endpoint de série histórica nem de
   totais por semana, então o painel mostra só o dia. Se o grupo quiser gráficos de evolução
   (por exemplo, triagens por nível nos últimos 7 dias ou PA média por mês), é preciso um endpoint
   para isso.
3. **Motivos em português (opcional).** `riskReasons` vem só em inglês. Para que fique em português
   quando o botão PT estiver ativo, o backend poderia devolver também um código por motivo
   (por exemplo `STAGE_1_HYPERTENSION`), que o front traduziria.
4. **CORS no deploy:** quando o front estiver na Vercel, a URL dele precisa entrar na variável
   `CORS_ORIGINS` do backend.

## Deploy na Vercel

- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist/frontend/browser`

O `vercel.json` redireciona todas as rotas para o `index.html`, para que recarregar a página em
`/patients/1`, por exemplo, não dê 404.
