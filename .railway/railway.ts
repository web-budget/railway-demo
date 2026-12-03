import { defineRailway, github, image, postgres, project, service, volume } from "railway/iac";

export default defineRailway(() => {
  const Postgres = postgres("Postgres", { region: "sfo" });
  Postgres.deploy = { limitOverride: { containers: { cpu: 2, memoryBytes: 2000000000 } }, multiRegionConfig: { sfo: { numReplicas: 1 } }, restartPolicyMaxRetries: 3, sleepApplication: true };
  Postgres.networking = { privateNetworkEndpoint: "postgres" };
  const postgresVolume = volume("postgres-volume", { alerts: { usage: { "100": {}, "80": {}, "95": {} } }, allowOnlineResize: true, region: "sfo", sizeMB: 5000 });
  const resetDbJob = service("reset-db-job", {
    source: github("web-budget/railway-demo", { branch: "main" }),
    build: { buildEnvironment: "V3", builder: "RAILPACK" },
    replicas: { "sfo": 1 },
    deploy: { cronSchedule: "0 6 */3 * *", limitOverride: { containers: { cpu: 1, memoryBytes: 1000000000 } }, restartPolicyType: "NEVER" },
  });
  const webbudgetServer = service("webbudget-server", {
    source: image("ghcr.io/web-budget/server:v4.0.0-rc5"),
    build: { buildEnvironment: "V3", builder: "RAILPACK" },
    healthcheck: "/actuator/health",
    healthcheckTimeout: 240,
    replicas: { "sfo": 1 },
    deploy: { drainingSeconds: 30, limitOverride: { containers: { cpu: 2, memoryBytes: 4000000000 } }, overlapSeconds: 30, restartPolicyMaxRetries: 3 },
  });
  const webbudgetClient = service("webbudget-client", {
    source: image("ghcr.io/web-budget/client:v4.0.0-rc5"),
    build: { buildEnvironment: "V3", builder: "RAILPACK" },
    replicas: { "sfo": 1 },
    deploy: { drainingSeconds: 30, limitOverride: { containers: { cpu: 2, memoryBytes: 1000000000 } }, overlapSeconds: 30, restartPolicyMaxRetries: 3 },
    domains: [{ domain: "demo.webbudget.com.br", port: 80 }],
  });

  return project("webbudget-demo", {
    variables: { managed: false },
    resources: [resetDbJob, Postgres, webbudgetServer, webbudgetClient, postgresVolume],
  });
});
