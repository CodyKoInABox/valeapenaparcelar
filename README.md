# Vale a Pena Parcelar?

Calculadora estática (zero backend) para comparar compra **à vista** e **parcelado** no Brasil — juros da loja, cashback do cartão, rendimento (CDI) e IR regressivo.

**Ao vivo:** [https://codykoinabox.github.io/valeapenaparcelar/](https://codykoinabox.github.io/valeapenaparcelar/)

## Recursos

- **4 modos de entrada** — desconto à vista, à vista vs. total, valor da parcela ou juros ao mês
- **Cashback por parcela paga** — com opção de aplicar também no pagamento à vista
- **Presets de investimento + IR regressivo** — CDB, caixinha, Tesouro Selic, LCI/LCA, poupança e personalizado
- **Gráficos interativos** — evolução do saldo e comparativo lado a lado
- **Tabela mês a mês com CSV** — cronograma completo e exportação com `;` e decimais pt-BR
- **Link compartilhável** — copie a simulação na URL (`?m=…&p=…&n=…`) e reabra com os mesmos números; a última simulação também fica em `localStorage` quando não há query na URL

## Stack

- Vite + React + TypeScript (strict)
- Tailwind CSS
- Vitest + Testing Library
- ESLint
- Deploy automático via GitHub Pages

## Desenvolvimento local

```bash
npm install
npm run dev
```

Outros scripts:

```bash
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm test            # Vitest
npm run build       # build de produção em dist/
npm run preview     # preview do build
```

## Deploy (GitHub Pages)

O workflow em `.github/workflows/` faz o build com `base` `/valeapenaparcelar/` e publica em GitHub Pages. O site fica em [https://codykoinabox.github.io/valeapenaparcelar/](https://codykoinabox.github.io/valeapenaparcelar/).

## Licença

[GPL-3.0](./LICENSE)
