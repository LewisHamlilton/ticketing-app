export type HealthPayload = {
  status: "ok";
  service: "cineview-web";
  dependencies: "not-configured";
};

export function getHealthPayload(): HealthPayload {
  return {
    status: "ok",
    service: "cineview-web",
    dependencies: "not-configured",
  };
}
