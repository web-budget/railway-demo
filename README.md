# railway-demo

Infraestrutura da demonstração do webBudget no Railway (https://demo.webbudget.com.br). Não tem versões: a `main` é o que roda.

## Reset da base

O serviço `reset-db-job` é construído deste repositório pelo `Dockerfile` da raiz (imagem `postgres:18-alpine` com `curl`). A cada execução, o `reset-demo.sh`:

1. descobre a release mais recente do [monorepo](https://github.com/web-budget/monorepo) pelo redirecionamento de `releases/latest` (prereleases não contam), ou usa a ref de `SAMPLE_DATA_REF` quando ela existe;
2. baixa dessa ref os `sample-data/reset-demo-data.sql`, `registrations.sql` e `demo-data.sql`;
3. roda `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f reset-demo-data.sql`.

Como os scripts vêm da mesma release que a demo roda, o reset acompanha cada release sem rebuild deste serviço. O reset é uma transação só: qualquer falha (download, ref inexistente, schema diferente) termina sem apagar nada.

### Configuração no Railway

| Item | Valor |
|---|---|
| Origem | GitHub `web-budget/railway-demo`, branch `main` |
| Build | `Dockerfile` da raiz (detectado sozinho) |
| Cron Schedule | `0 6 */2 * *` (06:00 UTC, 03:00 em São Paulo, a cada 2 dias) |
| Restart Policy | `Never` |
| Domínio | nenhum |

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
