# Atlas PCP — Granito, Mármore e Pisos

Aplicação web interativa de **Planejamento e Controle da Produção (PCP)** voltada para fábricas e beneficiadoras de granito, mármore e pisos. O sistema reúne indicadores diários, planejamento de pedidos, acompanhamento de ordens no chão de fábrica, controle de chapas e insumos, simulação de gargalos e relatórios de perdas em uma interface clara e direta.

## Funcionalidades

- **Resumo Geral**: painel com indicadores de pedidos sem ordem, entregas no prazo, ordens em andamento e alertas de estoque, além do gráfico de produção dos últimos 7 dias (m²), eficiência da fábrica (OEE), prioridades do dia e uso das máquinas por setor.
- **Pedidos e Plano**: cálculo automático entre pedido de clientes, piso pronto em estoque e volume em produção para gerar novas ordens diretamente com reserva de chapas e insumos.
- **Ordens na Fábrica**: visão em lista e **Quadro Kanban** interativo (com arrastar e soltar entre etapas), rastreamento de bloco/tonalidade e registro rápido de produção boa e refugo.
- **Estoque e Chapas**: controle de chapas brutas, insumos e pisos prontos com cálculo de saldo livre, cobertura em dias, ajuste manual e criação de pedidos de compra para itens críticos.
- **Gargalos e Eficiência**: simulador interativo de cenários (troca mais rápida de cabeçotes e chapas / SMED, redução de paradas e aumento de ritmo) e plano de melhorias da fábrica.
- **Prazos e Compras**: linha do tempo de entregas, acompanhamento de pedidos de compra de materiais e mural de avisos entre setores.
- **Relatórios e Perdas**: visão consolidada de eficiência, análise de Pareto dos principais motivos de perda (m²) e exportação em CSV (compatível com Excel) e impressão/PDF.
- **Tour Guiado**: roteiro interativo em 6 passos que apresenta os principais fluxos da fábrica em tempo real, com botão para restaurar o cenário inicial a qualquer momento.

## Tecnologias

- **React 19** + **TypeScript**
- **Vite 8**
- **Tailwind CSS v4**
- **Lucide React** (ícones)
- **Node Test Runner (`node:test`)** + `tsx` para testes unitários da regra de negócio

## Como rodar localmente

### Pré-requisitos

- Node.js 20 ou superior
- npm

### Instalação e execução

```bash
# 1. Clone o repositório
git clone https://github.com/SEU-USUARIO/atlas-pcp-pedras.git
cd atlas-pcp-pedras

# 2. Instale as dependências
npm install

# 3. Inicie o servidor de desenvolvimento
npm run dev
```

A aplicação ficará disponível em `http://localhost:3000`.

## Scripts disponíveis

```bash
npm run dev       # Inicia o servidor de desenvolvimento na porta 3000
npm run build     # Gera o build de produção em /dist
npm run preview   # Visualiza o build de produção localmente
npm run lint      # Verifica tipos TypeScript (tsc --noEmit)
npx tsx --test src/pcp/engine.test.ts  # Executa os testes unitários do motor de PCP
```

## Estrutura do projeto

```text
├── index.html
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx                # Layout principal, estado e persistência local
    ├── index.css              # Tokens visuais e estilos globais
    ├── components/            # Telas, modais, gráficos e barra do Tour Guiado
    └── pcp/
        ├── types.ts           # Modelos de dados de pedidos, ordens, chapas e setores
        ├── engine.ts          # Cálculos de MPS, reserva de materiais, OEE, perdas e simulação
        ├── demoTour.ts        # Roteiro interativo em 6 etapas
        └── engine.test.ts     # Testes unitários das regras de produção
```

## Dados e persistência

Os dados da demonstração (ordens, ajustes de estoque, compras, ações de melhoria e avisos) são salvos automaticamente no `localStorage` do navegador. É possível restaurar o cenário inicial de demonstração a qualquer momento pelo botão de restauração na barra superior.
