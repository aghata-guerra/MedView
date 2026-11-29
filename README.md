# MedView

Plataforma web de **apoio à triagem clínica** de pacientes dos grupos de risco de **diabetes e hipertensão**.
O sistema é usado pelo médico durante a consulta (o paciente não acessa). O diferencial é a **classificação
automática de risco**, que sugere o encaminhamento mais adequado e ajuda a evitar encaminhamentos desnecessários.

Projeto acadêmico (UNIT), com foco no contexto de **Gravatá-PE**: a rede municipal tem 21 unidades básicas,
1 Pronto Atendimento, 1 Hospital Geral e 1 Central de Regulação (Relatório de Gestão Municipal da Saúde 2024,
preliminar), e o próprio relatório aponta que o protocolo de encaminhamento e classificação de risco estava em 20%
de execução. Não é um produto clínico: as regras são didáticas.

## Fluxo

```
Médico faz login -> cadastra ou procura o paciente -> preenche a triagem
-> o sistema classifica o risco (Low, Moderate, High, Critical) -> sugere o encaminhamento
```

## Estrutura

```
MedView
├── backend    API REST em Java 21 + Spring Boot (arquitetura MVC em camadas), H2, JWT, Swagger
└── frontend   Angular + SCSS, tema escuro
```

## Como rodar

**Backend** (porta 8080):

```
cd backend
./mvnw spring-boot:run
```

- Swagger (documentação interativa): http://localhost:8080/swagger-ui.html
- Contrato em JSON (OpenAPI): http://localhost:8080/v3/api-docs
- Testes: `./mvnw test`

**Frontend** (porta 4200):

```
cd frontend
npm install
npm start
```

A API aceita chamadas do navegador vindas de `http://localhost:4200` (variável `CORS_ORIGINS` para outras origens).

Mais detalhes da API em [backend/README.md](backend/README.md).

## Motor de classificação de risco

Soma pontos e converte a pontuação em nível. Código em `backend/.../service/risk/RiskClassifier.java`, com testes
unitários para cada faixa.

| Fator | Pontos |
|---|---|
| Pressão pré-hipertensão (120-139 / 80-89) | 1 |
| Hipertensão estágio 1 (140-159 / 90-99) | 2 |
| Hipertensão estágio 2 (160-179 / 100-109) | 3 |
| Hipertensão estágio 3 (>=180 ou >=110) | 4 |
| Glicemia em jejum 100-125 / 126-199 / >=200 | 1 / 2 / 3 |
| Glicemia casual 140-199 / >=200 | 1 / 3 |
| Hipoglicemia (<70) | 3 |
| Idade >=45 / >=60 | 1 / 2 |
| Doença cardiovascular, doença renal | 2 cada |
| Diabetes, hipertensão, obesidade conhecidas | 1 cada |

| Pontuação | Nível | Encaminhamento sugerido |
|---|---|---|
| 0 a 2 | Low | Acompanhamento de rotina na UBS |
| 3 a 5 | Moderate | Consulta prioritária na UBS |
| 6 a 8 | High | Especialista via Central de Regulação |
| 9 ou mais | Critical | Pronto Atendimento / Hospital Geral |

Alguns achados forçam um nível mínimo: crise hipertensiva (sistólica >=180 e/ou diastólica >=120) e glicemia
abaixo de 54 ou a partir de 300 viram **Critical**; hipoglicemia e hipertensão estágio 3 viram pelo menos **High**.

## Fontes

- Sociedade Brasileira de Cardiologia. Diretrizes Brasileiras de Hipertensão Arterial 2020 (classificação da pressão arterial e crise hipertensiva).
- Sociedade Brasileira de Diabetes. Diretrizes (critérios de glicemia: jejum 100-125 pré-diabetes, >=126 faixa de diabetes; rastreamento a partir dos 45 anos).
- Prefeitura de Gravatá, Secretaria de Saúde. Relatório de Gestão Municipal da Saúde 2024 (preliminar), portal da transparência.
- Os limites de glicemia casual (140-199) e os extremos (<54 e >=300) são critérios do projeto.
