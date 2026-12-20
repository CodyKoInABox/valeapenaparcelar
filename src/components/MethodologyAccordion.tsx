type MethodologyAccordionProps = {
  className?: string
}

const IR_ROWS = [
  { range: 'Até 180 dias', rate: '22,5%' },
  { range: '181 – 360 dias', rate: '20%' },
  { range: '361 – 720 dias', rate: '17,5%' },
  { range: 'Acima de 720 dias', rate: '15%' },
] as const

export function MethodologyAccordion({
  className = '',
}: MethodologyAccordionProps) {
  return (
    <section
      className={`rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5 ${className}`}
      aria-labelledby="methodology-heading"
      data-testid="methodology-accordion"
    >
      <h3
        id="methodology-heading"
        className="m-0 text-base font-semibold tracking-tight text-ink"
      >
        Como calculamos
      </h3>
      <p className="mt-1 mb-4 text-sm text-muted">
        Transparência total: o modelo por trás do veredito, em português claro.
      </p>

      <div className="space-y-2">
        <details
          className="group rounded-xl border border-border/80 bg-canvas/40 open:bg-canvas/70"
          data-testid="method-opportunity"
        >
          <summary className="cursor-pointer list-none px-3 py-3 text-sm font-medium text-ink marker:content-none [&::-webkit-details-marker]:hidden">
            <span className="flex items-center justify-between gap-3">
              Custo de oportunidade
              <span
                aria-hidden
                className="text-muted transition group-open:rotate-180"
              >
                ▾
              </span>
            </span>
          </summary>
          <div className="border-t border-border/70 px-3 pt-3 pb-3 text-sm leading-relaxed text-muted">
            <p className="mt-0 mb-2">
              Em vez de pagar à vista, você deixa o valor do preço à vista
              rendendo num investimento (CDB, caixinha, Tesouro etc.) e{' '}
              <strong className="font-medium text-ink">
                resgata mês a mês
              </strong>{' '}
              o necessário para cobrir a fatura do cartão.
            </p>
            <p className="m-0">
              O “custo” do parcelado não é só a soma das parcelas: é o que sobra
              (ou falta) no investimento no horizonte final, comparado com
              pagar tudo de uma vez.
            </p>
          </div>
        </details>

        <details
          className="group rounded-xl border border-border/80 bg-canvas/40 open:bg-canvas/70"
          data-testid="method-ir"
        >
          <summary className="cursor-pointer list-none px-3 py-3 text-sm font-medium text-ink marker:content-none [&::-webkit-details-marker]:hidden">
            <span className="flex items-center justify-between gap-3">
              IR regressivo sobre o rendimento
              <span
                aria-hidden
                className="text-muted transition group-open:rotate-180"
              >
                ▾
              </span>
            </span>
          </summary>
          <div className="border-t border-border/70 px-3 pt-3 pb-3 text-sm leading-relaxed text-muted">
            <p className="mt-0 mb-2">
              Em renda fixa com tabela regressiva, o Imposto de Renda incide{' '}
              <strong className="font-medium text-ink">
                apenas sobre a parcela de rendimento
              </strong>{' '}
              de cada resgate — não sobre o principal. A alíquota depende dos
              dias corridos desde a aplicação:
            </p>
            <div className="overflow-x-auto rounded-lg border border-border/80">
              <table className="w-full min-w-[16rem] border-collapse text-left text-sm">
                <caption className="sr-only">
                  Alíquotas de IR regressivo por prazo
                </caption>
                <thead>
                  <tr className="bg-surface text-xs tracking-wide text-muted uppercase">
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Prazo
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-semibold">
                      Alíquota
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {IR_ROWS.map((row) => (
                    <tr key={row.range} className="border-t border-border/70">
                      <th
                        scope="row"
                        className="px-3 py-2 font-medium text-ink"
                      >
                        {row.range}
                      </th>
                      <td className="px-3 py-2 text-right text-ink tabular-nums">
                        {row.rate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 mb-0">
              LCI/LCA e Poupança entram como isentos; você também pode simular
              uma alíquota fixa.
            </p>
          </div>
        </details>

        <details
          className="group rounded-xl border border-border/80 bg-canvas/40 open:bg-canvas/70"
          data-testid="method-iof"
        >
          <summary className="cursor-pointer list-none px-3 py-3 text-sm font-medium text-ink marker:content-none [&::-webkit-details-marker]:hidden">
            <span className="flex items-center justify-between gap-3">
              IOF regressivo (&lt; 30 dias)
              <span
                aria-hidden
                className="text-muted transition group-open:rotate-180"
              >
                ▾
              </span>
            </span>
          </summary>
          <div className="border-t border-border/70 px-3 pt-3 pb-3 text-sm leading-relaxed text-muted">
            <p className="mt-0 mb-2">
              Em resgates de renda fixa tributável antes de 30 dias corridos, o{' '}
              <strong className="font-medium text-ink">IOF</strong> incide sobre
              o rendimento com tabela regressiva oficial: de{' '}
              <strong className="font-medium text-ink">96% no dia 1</strong> até{' '}
              <strong className="font-medium text-ink">3% no dia 29</strong>, e{' '}
              <strong className="font-medium text-ink">0% a partir do dia 30</strong>.
            </p>
            <p className="m-0">
              A ordem brasileira é clara:{' '}
              <strong className="font-medium text-ink">
                primeiro o IOF, depois o IR
              </strong>{' '}
              sobre o rendimento que sobrou após o IOF. Investimentos isentos
              (LCI/LCA e Poupança) não pagam IOF nesta simulação. Na prática, o
              IOF só aparece quando a 1ª fatura (ou outro resgate) ocorre antes
              do dia 30.
            </p>
          </div>
        </details>

        <details
          className="group rounded-xl border border-border/80 bg-canvas/40 open:bg-canvas/70"
          data-testid="method-cashback"
        >
          <summary className="cursor-pointer list-none px-3 py-3 text-sm font-medium text-ink marker:content-none [&::-webkit-details-marker]:hidden">
            <span className="flex items-center justify-between gap-3">
              Cashback nas parcelas
              <span
                aria-hidden
                className="text-muted transition group-open:rotate-180"
              >
                ▾
              </span>
            </span>
          </summary>
          <div className="border-t border-border/70 px-3 pt-3 pb-3 text-sm leading-relaxed text-muted">
            <p className="mt-0 mb-2">
              O cashback do cartão é creditado no mês da parcela e{' '}
              <strong className="font-medium text-ink">
                reduz o valor que precisa sair do investimento
              </strong>
              . Se o cashback for maior que a parcela, o excedente volta para o
              saldo.
            </p>
            <p className="m-0">
              No pagamento à vista, o cashback só entra se você marcar a opção
              “também ganho cashback pagando à vista” — o padrão é não, típico
              de Pix/boleto.
            </p>
          </div>
        </details>

        <details
          className="group rounded-xl border border-border/80 bg-canvas/40 open:bg-canvas/70"
          data-testid="method-points"
        >
          <summary className="cursor-pointer list-none px-3 py-3 text-sm font-medium text-ink marker:content-none [&::-webkit-details-marker]:hidden">
            <span className="flex items-center justify-between gap-3">
              Pontos e milhas
              <span
                aria-hidden
                className="text-muted transition group-open:rotate-180"
              >
                ▾
              </span>
            </span>
          </summary>
          <div className="border-t border-border/70 px-3 pt-3 pb-3 text-sm leading-relaxed text-muted">
            <p className="mt-0 mb-2">
              No modo pontos/milhas, convertemos a pontuação em um{' '}
              <strong className="font-medium text-ink">
                cashback equivalente
              </strong>
              . Com base em pts/US$ (dividido pela cotação do dólar) ou pts/R$,
              multiplicamos pelo valor do milheiro:{' '}
              <code className="text-ink">
                pts por R$ × (milheiro ÷ 1.000) × 100
              </code>
              .
            </p>
            <p className="m-0">
              Exemplo: 2,2 pts/US$ com dólar a R$ 5,50 e milheiro de R$ 25
              equivalem a 1,00% de cashback. Esse percentual alimenta as mesmas
              regras de timing das parcelas, do à vista (se marcado) e da
              antecipação.
            </p>
          </div>
        </details>

        <details
          className="group rounded-xl border border-border/80 bg-canvas/40 open:bg-canvas/70"
          data-testid="method-prepayment"
        >
          <summary className="cursor-pointer list-none px-3 py-3 text-sm font-medium text-ink marker:content-none [&::-webkit-details-marker]:hidden">
            <span className="flex items-center justify-between gap-3">
              Antecipação de parcelas no cartão
              <span
                aria-hidden
                className="text-muted transition group-open:rotate-180"
              >
                ▾
              </span>
            </span>
          </summary>
          <div className="border-t border-border/70 px-3 pt-3 pb-3 text-sm leading-relaxed text-muted">
            <p className="mt-0 mb-2">
              Bancos como Nubank, Inter e Itaú oferecem desconto ao{' '}
              <strong className="font-medium text-ink">
                antecipar parcelas
              </strong>{' '}
              na 1ª fatura. Usamos a fórmula composta padrão:{' '}
              <code className="text-ink">
                d<sub>m</sub> = (1 + taxa a.a.)
                <sup>1/12</sup> − 1
              </code>
              , e cada parcela <em>m</em> é trazida a valor presente por{' '}
              <code className="text-ink">
                (1 + d<sub>m</sub>)
                <sup>m−1</sup>
              </code>
              .
            </p>
            <p className="m-0">
              A comparação é no{' '}
              <strong className="font-medium text-ink">
                mesmo horizonte (mês N)
              </strong>
              : você investe o preço à vista no dia 0, na 1ª fatura paga o total
              antecipado (com cashback e IOF/IR no resgate, se couber) e o que
              sobrar rende até o mês N — lado a lado com à vista e com parcelar
              normal.
            </p>
          </div>
        </details>

        <details
          className="group rounded-xl border border-border/80 bg-canvas/40 open:bg-canvas/70"
          data-testid="method-vpl"
        >
          <summary className="cursor-pointer list-none px-3 py-3 text-sm font-medium text-ink marker:content-none [&::-webkit-details-marker]:hidden">
            <span className="flex items-center justify-between gap-3">
              VPL e ponto de equilíbrio
              <span
                aria-hidden
                className="text-muted transition group-open:rotate-180"
              >
                ▾
              </span>
            </span>
          </summary>
          <div className="border-t border-border/70 px-3 pt-3 pb-3 text-sm leading-relaxed text-muted">
            <p className="mt-0 mb-2">
              A <strong className="font-medium text-ink">vantagem líquida</strong>{' '}
              compara o custo efetivo à vista com o custo efetivo do parcelado
              no mesmo horizonte. O{' '}
              <strong className="font-medium text-ink">
                Valor Presente Líquido (VPL)
              </strong>{' '}
              traz essa diferença para “hoje”, descontando à taxa do
              investimento.
            </p>
            <p className="m-0">
              O <strong className="font-medium text-ink">ponto de equilíbrio</strong>{' '}
              responde: qual desconto mínimo à vista empataria com o parcelado?
              E qual rendimento bruto anual mínimo faz o parcelado empatar/vencer?
            </p>
          </div>
        </details>
      </div>
    </section>
  )
}
