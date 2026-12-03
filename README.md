# railway-demo

Infraestrutura da demonstração do webBudget no Railway (https://demo.webbudget.com.br). Não tem versões: a `main` é o que roda.

## Infraestrutura como código

O `.railway/railway.ts` descreve o projeto `webbudget-demo` inteiro: o Postgres e o volume dele, o `webbudget-server`, o `webbudget-client` com o domínio `demo.webbudget.com.br` e o `reset-db-job`. O Railway não lê esse arquivo nos deploys: ele só vale quando alguém roda o `plan` e o `apply` pela CLI. Como o arquivo descreve o projeto inteiro, **um recurso que sai dele é apagado no próximo `apply`**.

As variáveis ficam de fora (`variables: { managed: false }`): elas são configuradas no painel do Railway, e o `apply` nunca as lê nem as altera. Nenhum valor de variável entra neste repositório.

Requer o Railway CLI 5.42.1 ou mais novo, logado e com esta pasta vinculada ao projeto (`railway link`), e o Node 24:

```bash
npm install
railway config plan    # mostra o que mudaria, sem aplicar
railway config apply   # aplica, depois de confirmar
```

Uma mudança feita no painel deixa o arquivo desatualizado: rode `railway config pull --variables=unmanaged --force` e revise o diff antes do commit. O `pull` não traz o `restartPolicyMaxRetries` e o `sleepApplication` do Postgres, que estão escritos à mão no arquivo.

No Windows, o SDK confere a versão do CLI chamando `railway --version` sem shell e não acha o `railway.cmd` do npm. Aponte a variável `_` para o executável antes do `plan`, no PowerShell:

```powershell
$env:_ = Join-Path (npm root -g) '@railway\cli\bin\railway.exe'
```

Depois que a `v4.0.0` sair, as imagens do server e do client passam de `v4.0.0-rc5` para `latest`, aqui e no painel.

## Reset da base

O serviço `reset-db-job` é construído deste repositório pelo `Dockerfile` da raiz (imagem `postgres:18-alpine` com `curl`). A cada execução, o `reset-demo.sh`:

1. descobre a release mais recente do [monorepo](https://github.com/web-budget/monorepo) pelo redirecionamento de `releases/latest` (prereleases não contam), ou usa a ref de `SAMPLE_DATA_REF` quando ela existe;
2. baixa dessa ref os `sample-data/reset-demo-data.sql`, `registrations.sql` e `demo-data.sql`;
3. roda `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f reset-demo-data.sql`.

Como os scripts vêm da mesma release que a demo roda, o reset acompanha cada release sem rebuild deste serviço. O reset é uma transação só: qualquer falha (download, ref inexistente, schema diferente) termina sem apagar nada.

O cron é `0 6 */3 * *`: 06:00 UTC (03:00 em São Paulo) nos dias 1, 4, 7… de cada mês, ou seja, a cada 3 dias, com um intervalo menor na virada do mês.

| Variável | Valor |
|---|---|
| `DATABASE_URL` | `postgresql://${{Postgres.PGUSER}}:${{Postgres.PGPASSWORD}}@${{Postgres.PGHOST}}:${{Postgres.PGPORT}}/webbudget` |
| `SAMPLE_DATA_REF` | opcional: branch ou tag do monorepo; sem ela, a release mais recente |

Enquanto o monorepo não tiver uma release normal publicada, `releases/latest` não existe e o reset falha com `no published release found`: defina `SAMPLE_DATA_REF=main` até lá.

### Testar localmente

```bash
docker build -t railway-demo-reset .
docker run --rm -e SAMPLE_DATA_REF=main -e DATABASE_URL=postgresql://usuario:senha@host:5432/webbudget railway-demo-reset
```

**Atenção:** o reset apaga todo dado financeiro e de cadastro e todo usuário que não seja `admin@webbudget.com.br`. Nunca aponte o `DATABASE_URL` para uma base com dados que você quer manter.
