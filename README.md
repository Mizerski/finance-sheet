# Projeção Financeira

App para Windows que mostra quanto você vai ter na conta em cada dia do ano. Você cadastra o que entra e o que sai, e o app calcula o saldo dia a dia, como uma planilha com as colunas Dia, Entradas, Saídas, Diário, Economia e Saldo. O saldo de um ano continua no seguinte.

Os dados ficam num arquivo no seu computador. O app não pede conta nem precisa de internet.

[Baixar a última versão](https://github.com/Mizerski/finance-sheet/releases/latest)

![Planilha com o saldo projetado dia a dia](site/prints/planilha.jpg)

> Todas as imagens usam dados de exemplo.

## Instalação

1. Abra a [página da última versão](https://github.com/Mizerski/finance-sheet/releases/latest) e, em *Assets*, baixe o arquivo terminado em `_x64-setup.exe` (ou o `.msi`).
2. Execute o instalador. Se o Windows mostrar o aviso do SmartScreen, clique em **Mais informações** e depois em **Executar assim mesmo**. O aviso aparece porque o instalador não tem assinatura digital.
3. Abra o app. Na primeira vez, ele pergunta o saldo de hoje, o que entra todo mês e as contas de todo mês, e já monta a projeção. Quem preferir pode abrir os **dados de exemplo** para conhecer o app antes de cadastrar qualquer coisa.

Quando sai uma versão nova, o app avisa ao abrir. A atualização é instalada com um clique e não apaga os dados. Depois de atualizar, uma janela conta o que mudou.

## Telas

### Planilha

Os meses aparecem lado a lado. Cada linha é um dia, com o que entra, o que sai e o saldo no fim do dia. O dia de hoje fica marcado.

- **Resumo:** no topo, o saldo de hoje, o saldo previsto para o fim do mês e o risco do caixa.
- **Risco do caixa:** o app acha o dia mais apertado dos próximos 12 meses e diz para quantos dias de gastos o dinheiro dá. O nível vai de Tranquilo a Risco muito alto, e a cor da célula de saldo segue o nível do dia.
- **Conferir saldo:** compare a projeção com o saldo que o banco mostra. Se houver diferença, o app cria um ajuste.
- Clique num dia para ver os lançamentos dele, adicionar outro, mudar de dia ou excluir. Segurar e arrastar um dia leva os lançamentos dele para outro.

![Lançamentos de um dia na planilha](docs/screenshots/planilha-dia.jpg)

### Lançamentos

Cada lançamento é uma entrada, uma saída ou uma transferência entre contas. Pode ser único, semanal, mensal ou diário (com a opção de só dias úteis), sem fim, até uma data ou um número certo de vezes (parcelas). Um recorrente pode ter outro valor num dia só, ser pulado ou mudar de dia sem mexer no resto.

- Busca pela descrição e filtros por data, tipo, natureza (fixa ou variável), categoria e tag.
- Ordenação clicando no nome da coluna.
- Com pastas cadastradas, a lista fica agrupada por pasta, com o total projetado de cada uma.
- Seleção de vários lançamentos (Shift + clique marca um intervalo) para mudar categoria, tag, pasta ou caixa de uma vez, ou excluir. Toda alteração em lote pode ser desfeita.
- **Importar extrato:** traga o arquivo do banco (OFX ou CSV), confira linha a linha e lance tudo de uma vez. O que parece já lançado vem desmarcado.
- **Exportar:** salve a lista ou a planilha do ano num arquivo que o Excel abre, ou imprima em PDF.

![Lista de lançamentos agrupada por pasta](site/prints/lancamentos.jpg)

Ao digitar uma descrição que você já usou, o app oferece preencher o resto como da última vez. Antes de salvar, o formulário mostra o efeito do lançamento no risco do caixa.

![Formulário de novo lançamento](docs/screenshots/novo-lancamento.jpg)

### A pagar

Uma lista do que falta pagar no mês, para conferir sem comparar o extrato do banco com a planilha: as atrasadas, as de hoje e as que ainda vêm. Pagou, marcou. As saídas fixas entram na lista sozinhas, e a fatura do cartão também, no dia do vencimento. Abre pelo botão do menu ou pela tecla **P**.

![Lista A pagar ao lado da planilha](site/prints/a-pagar.jpg)

### Caixas: contas, benefícios e cartões

Você pode ter mais de um caixa, cada um com saldo próprio:

- **Conta:** conta corrente, poupança, dinheiro. As contas somam no **Total**.
- **Conta de investimento:** começa fora do Total e não entra no risco. A meta que manda dinheiro para ela conta o saldo dela como guardado.
- **Benefício:** vale-refeição, vale-alimentação. Fica fora do Total, porque o dinheiro só serve para alguns gastos. O app mostra quanto sobra até a próxima recarga e quanto dá para gastar por dia.
- **Cartão de crédito:** as compras são saídas comuns no cartão. A fatura fecha e é paga sozinha na projeção, saindo da conta que você escolher, e o limite livre aparece numa barra.

Os caixas ficam no menu lateral, com o saldo de hoje de cada um; clicar troca o caixa exibido em todas as telas (atalhos Alt+0 para o Total e Alt+1 a Alt+9 para cada caixa). Com um caixa só, a lista não aparece. O cadastro fica em Organização, na aba Caixas.

![Lista de caixas](docs/screenshots/caixas.jpg)

### Economias

- **Metas:** defina quanto juntar, quanto guardar por mês e, se quiser, um prazo. O app desconta os aportes do saldo (coluna Economia da planilha), mostra quanto falta e em que mês a meta fica completa. Se o mês fugiu do plano, registre o valor real. Sem valor alvo, a meta funciona como um cofrinho que guarda todo mês. O dinheiro pode ficar separado na própria conta ou ir para outra (por exemplo, a poupança). "Usar dinheiro" registra uma retirada da meta.
- **Quanto dá para guardar:** o valor a mais por mês que dá para guardar sem piorar o risco do caixa.
- **Sugestões:** resumo do mês que fechou e sugestões de guardar parte de um aumento de salário ou de uma entrada extra.
- **Reserva de emergência:** quanto guardar para 3, 6 ou 12 meses de gastos essenciais.
- **Contas grandes pela frente:** contas únicas dos próximos 12 meses e o saldo no dia de cada uma.
- **Simulador:** "Posso assumir uma conta nova?" mostra o maior valor que cabe sem piorar o risco, à vista, parcelado ou todo mês.
- **Histórico do ano:** entradas menos saídas e economia, mês a mês.

![Tela de economias](site/prints/economias.jpg)

### Dashboard

Entradas, saídas, saldo final, menor saldo e gastos evitáveis do período. Gráficos de saldo no fim de cada mês, entradas e saídas, sobras, gastos por categoria, por tag, por pasta e nos próximos anos. Cada gráfico pode ser visto como tabela. O período pode ser um dia, uma semana, um mês, o ano ou um intervalo qualquer. A meta mais perto de terminar aparece no topo, com o progresso em marcos de 25%.

![Dashboard](site/prints/dashboard.jpg)

### Organização

- **Categorias** agrupam entradas e saídas.
- **Tags** dizem se uma saída era necessária ou evitável. As evitáveis somam no indicador de gastos evitáveis.
- **Pastas** organizam a lista de lançamentos (Casa, Carro, Trabalho...). Não mudam a projeção.
- **Histórico** guarda o que você fez no app (criou, mudou, excluiu), com o dia e a hora.

Categorias, tags e pastas também podem ser criadas direto no formulário de lançamento.

![Categorias de entradas e saídas](docs/screenshots/organizacao.jpg)

### Assistente

Um chat para tirar dúvidas sobre o app e perguntar sobre as suas finanças: como está o mês, quanto você gastou com algo num período, qual o saldo num dia, se uma compra cabe no orçamento. Abre pelo botão do menu ou pela tecla **A**.

O modelo de IA roda no seu computador. Nenhum dado sai da máquina. Na primeira vez, o app pede para baixar um modelo (cerca de 3 GB) e sugere qual combina com o seu computador. O download pode ser pausado e continua de onde parou.

Quando o assistente consulta os seus lançamentos, a resposta mostra o que foi consultado. É um modelo pequeno e pode errar: confira os números nas telas antes de decidir algo importante.

![Assistente respondendo ao lado da planilha](site/prints/assistente.jpg)

> No print, a resposta do assistente é um texto de exemplo.

## Outros recursos

- **Modo simples:** uma pergunta de cada vez para criar lançamentos, metas e caixas. Liga no menu Mais.
- **Lembrete diário:** uma notificação por dia, no horário escolhido, se você ainda não registrou nenhum lançamento ou se há contas vencendo.
- **Bandeja do sistema:** fechar a janela pode deixar o app na bandeja, e ele pode iniciar junto com o Windows.
- **Backup:** exporte e importe um arquivo `.json` pelo menu Mais.
- **Ocultar saldos:** o botão do olho borra os valores até você passar o mouse em cima.
- **Tema escuro:** segue o sistema ou a escolha feita em Mais → Cores da tela.
- **Atalhos de teclado:** `1` a `5` trocam de tela, `N` cria um lançamento, `/` busca, `←` e `→` mudam o mês, `T` volta para hoje e `?` mostra a lista completa.

![Planilha no tema escuro](site/prints/planilha-escuro.jpg)

![Lista de atalhos de teclado](docs/screenshots/atalhos.jpg)

## Onde ficam os dados

Em `%APPDATA%\io.github.mizerski.projecaofinanceira\financas.json`. Os modelos do assistente ficam na pasta `modelos` do mesmo diretório e não entram no backup.

## Desenvolvimento

Requer Node.js, Rust e as Microsoft C++ Build Tools. Os detalhes estão em [Como rodar](docs/como-rodar.md).

```bash
git clone https://github.com/Mizerski/finance-sheet.git
cd finance-sheet
npm install
npm run desktop
```

| Comando | O que faz |
|---|---|
| `npm run desktop` | App em modo de desenvolvimento |
| `npm run desktop:build` | Gera os instaladores em `src-tauri/target/release/bundle/` |
| `npm run build` | Checagem de tipos e build do front |
| `npm run lint` | Lint com oxlint |

Documentação:

| Documento | Conteúdo |
|---|---|
| [Como rodar](docs/como-rodar.md) | Pré-requisitos, comandos e problemas comuns |
| [Tecnologias e arquitetura](docs/tecnologias.md) | Stack, estrutura de pastas e cálculo da projeção |
| [Convenções](docs/convencoes.md) | Organização do código, estado, dinheiro, datas e nomes |
| [Design system](docs/design-system.md) | Cores, formas, tipografia e componentes |
| [Como contribuir](docs/CONTRIBUTING.md) | Branches, commits, pull requests e publicação de versões |

Os prints são gerados com dados de exemplo: `npx vite --config scripts/demo/vite.config.ts` abre o app no navegador com o Tauri simulado, e `node scripts/site-prints.mjs http://localhost:<porta>` tira todos de novo.

Feito com Tauri 2, React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui, Recharts, TanStack Router e llama.cpp.
