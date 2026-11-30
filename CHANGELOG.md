# 📋 Changelog — Natticetin Clientes
> Documento gerado em 30/11/2026 — Resumo completo de todas as funcionalidades adicionadas nesta sessão.

---

## Repositório GitHub
🔗 `https://github.com/matheusfsaraiva2009-sketch/natticetin-clientes` (branch: `main`)

---

## 1. 🐛 Correções de Bugs Mobile

**Commit:** `c151bc2`

### Problemas corrigidos
- **Caixa do produto crescia ao selecionar quantidade no mobile** — a modal de seleção de quantidade foi movida para fora do `<div>` do card usando `createPortal`, evitando que o layout do card fosse afetado.
- **Overflow desproporcionado** — adicionado `overflow: visible` nos cards de produto para a modal não ficar cortada.
- **Hover transform indesejado no touch** — o efeito de elevação (`transform: translateY`) foi desativado em dispositivos touch usando `@media (hover: none)`.

### Arquivos modificados
- `src/components/ProductCard/ProductCard.tsx`
- `src/components/ProductCard/ProductCard.css`

---

## 2. 💰 Atacado Global por Soma de Itens

**Commit:** `bfc00b9`

### O que foi adicionado
Antes, o desconto de atacado só era aplicado se o cliente comprasse uma quantidade mínima **de um mesmo produto**. Agora o admin pode configurar um **mínimo global** — se a soma de todos os itens do carrinho atingir esse valor, o desconto de atacado é aplicado em todos os produtos.

### Como funciona
1. Admin define o campo **"Mínimo para atacado global (qtd. total)"** nas Configurações do painel.
2. No carrinho, se a quantidade total (soma de todos os itens) ≥ ao mínimo configurado, todos os produtos com preço de atacado recebem o desconto.
3. Um banner azul aparece no carrinho informando o desconto ativo ou quantas unidades faltam para atingir o atacado.

### Arquivos modificados
- `src/types/index.ts` — adicionado `globalWholesaleMinQty` em `StoreSettings`
- `src/contexts/CartContext.tsx` — nova função `calcEffectivePrice()`
- `src/components/CartDrawer/CartDrawer.tsx` — banner de atacado global
- `src/pages/Admin/SettingsForm.tsx` — campo de configuração

---

## 3. 📊 Aba "Finanças" no Painel Admin

**Commit:** `cddfd29`

### O que foi adicionado
Uma nova aba **"Finanças"** foi adicionada ao painel administrativo, posicionada logo abaixo de "Configurações" na sidebar. Ela embute o app de gestão financeira completo sem precisar abrir outro sistema.

### Como funciona
- O app de finanças (`finanças-da-val`) foi copiado para `public/financas/` e é servido como arquivo estático pelo Vite.
- Um componente React `FinanceTab.tsx` exibe o app dentro de um `<iframe>` que preenche toda a área disponível.
- O app de finanças usa seu próprio Firebase Realtime Database (`natticetin-default-rtdb`), **separado** do Firestore do site principal — sem conflitos.

### Funcionalidades do app de finanças
O app embutido contém as seguintes seções:

| Seção | Descrição |
|---|---|
| **Resumo** | Dashboard com totais e últimas movimentações |
| **Gastos** | Registro de despesas por categoria |
| **Produção** | Controle do que foi fabricado |
| **Vendas** | Registro e acompanhamento de vendas |
| **Brindes** | Produtos entregues gratuitamente |
| **Perdas** | Produtos perdidos ou danificados |
| **Estoque** | Calculado automaticamente (Produção − Vendas − Brindes − Perdas) |
| **Adesivos** | Calculadoras (ver item 4) |
| **Configurações** | Produtos, sincronização Firebase, backup |

### Arquivos criados/modificados
- `public/financas/index.html`
- `public/financas/script.js`
- `public/financas/style.css`
- `public/financas/firebase-config.js`
- `src/pages/Admin/FinanceTab.tsx` ← novo
- `src/pages/Admin/AdminPage.tsx`
- `src/pages/Admin/AdminPage.css`

---

## 4. 🏷️ Seção "Adesivos" com Calculadoras

**Commit:** `f42d80f`

### O que foi adicionado
Uma nova seção chamada **"Adesivos"** foi adicionada ao app de finanças, acessível pela sidebar do app.

### Calculadora 1 — Regra de Três
> Preencha 3 valores para descobrir o quarto (X).

**Exemplo:** Se 100 adesivos custam R$ 25,00, quanto custam 340 adesivos?

- Fórmula: `X = (B × C) ÷ A`
- Resultado em tempo real (sem botão de calcular)
- Resultado em **verde** quando calculado, **vermelho** se inválido
- Tipos de resultado: **R$ (valor)**, **unidades** ou **% (porcentagem)**
- Exibe a fórmula completa abaixo do resultado
- Botão "Limpar" para resetar

### Calculadora 2 — Custo por Adesivo
> Informe o total pago e a quantidade comprada.

Calcula automaticamente:
- Custo por adesivo
- Custo para 10 unidades
- Custo para 100 unidades

### Arquivos modificados
- `public/financas/index.html`
- `public/financas/script.js`
- `public/financas/style.css`

---

## 5. 🔗 Integração Automática: Pedidos → Finanças

**Commit:** `393d80c`

### O que foi adicionado
Quando o admin **confirma um pedido como pago**, a venda é registrada **automaticamente** na aba Finanças — sem nenhum passo extra.

### Fluxo completo

```
Cliente envia pedido via WhatsApp
         ↓
Admin abre aba "Pedidos" no painel
         ↓
Admin clica "Confirmar e descontar estoque"
         ↓
✅ Pedido confirmado no Firestore
✅ Estoque descontado automaticamente
✅ Venda registrada nas Finanças   ← NOVO
         ↓
Ícone 📊 aparece no card do pedido
         ↓
Aba Finanças → Vendas: venda listada como "Pago"
```

### Como funciona por baixo dos panos
- O app de finanças usa `localStorage` com prefixo `nc2_` **no mesmo domínio** que o painel React.
- O painel escreve diretamente em `nc2_sales` no localStorage — o app lê automaticamente ao ser aberto.
- Simultaneamente, envia os dados ao **Firebase Realtime DB** via REST API (best-effort).
- **Proteção contra duplicatas:** o mesmo pedido nunca é registrado duas vezes.

### Dados registrados automaticamente

| Campo | Valor |
|---|---|
| Data | Data da confirmação do pedido |
| Produto | Nome do produto (ou resumo de múltiplos) |
| Tamanho | Tamanho (ou vazio para múltiplos itens) |
| Quantidade | Soma total de itens do pedido |
| Preço unit. | Preço médio por unidade |
| Total | Valor total do pedido |
| Status | **Pago** |
| Observação | `"Pedido #XXXXXX via site"` |

> [!TIP] O admin pode editar ou excluir a venda manualmente na aba Finanças → Vendas depois, se precisar ajustar valores como custo de materiais.

### Arquivos criados/modificados
- `src/utils/financeSync.ts` ← novo utilitário
- `src/pages/Admin/OrdersTab.tsx`
- `src/pages/Admin/OrdersTab.css`

---

## 📁 Estrutura de arquivos alterados nesta sessão

```
site da val clientes/
├── public/
│   └── financas/                  ← APP DE FINANÇAS (novo)
│       ├── index.html
│       ├── script.js
│       ├── style.css
│       └── firebase-config.js
└── src/
    ├── components/
    │   └── ProductCard/
    │       ├── ProductCard.tsx     ← bug mobile (createPortal)
    │       └── ProductCard.css    ← bug mobile (overflow/hover)
    ├── contexts/
    │   └── CartContext.tsx        ← atacado global
    ├── pages/
    │   └── Admin/
    │       ├── AdminPage.tsx      ← aba Finanças
    │       ├── AdminPage.css      ← CSS iframe + finance tab
    │       ├── FinanceTab.tsx     ← componente iframe (novo)
    │       ├── OrdersTab.tsx      ← integração finanças + badge 📊
    │       ├── OrdersTab.css      ← estilos badge/nota
    │       └── SettingsForm.tsx   ← campo atacado global
    ├── types/
    │   └── index.ts               ← globalWholesaleMinQty
    └── utils/
        └── financeSync.ts         ← sincronização pedidos→finanças (novo)
```

---

## 🔢 Histórico de commits

| Commit | Descrição |
|---|---|
| `c151bc2` | fix: bugs mobile — card produto, hover, overflow |
| `bfc00b9` | feat: atacado global por soma de itens do carrinho |
| `cddfd29` | feat: aba Finanças no painel admin com app de gestão |
| `f42d80f` | feat: seção Adesivos com calculadora de regra de três |
| `3aaf083` | style: ajuste whitespace no ícone WhatsApp |
| `393d80c` | feat: integra confirmação de pedidos com app de finanças |

---

> **Tecnologias envolvidas:** React + TypeScript + Vite · Vanilla JS/HTML/CSS · Firestore (pedidos/produtos) · Firebase Realtime Database (finanças) · localStorage (bridge entre os dois sistemas)
