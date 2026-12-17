"use client";

import { createContext, useContext } from "react";

const AuthAvailability = createContext(false);

export function AuthAvailabilityProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: React.ReactNode;
}) {
  return (
    <AuthAvailability.Provider value={enabled}>
      {children}
    </AuthAvailability.Provider>
  );
}

export function useAuthAvailable() {
  return useContext(AuthAvailability);
}
