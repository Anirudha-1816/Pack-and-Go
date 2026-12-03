export const queryKeys = {
  trips: {
    all: ["trips"],
    list: ["trips", "list"],
  },
  bookings: {
    all: ["bookings"],
    list: ["bookings", "list"],
  },
  operators: {
    all: ["operators"],
    requests: ["operators", "requests"],
  },
  operatorTrips: {
    all: ["operator-trips"],
    list: (status) => ["operator-trips", "list", status || "all"],
  },
  categories: {
    all: ["event-categories"],
  },
  settings: {
    profile: ["settings", "profile"],
    policies: ["settings", "policies"],
    logs: (filters) => ["settings", "logs", filters],
  },
};
