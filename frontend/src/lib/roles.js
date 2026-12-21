/**
 * One account = one active role (Driver XOR Passenger), enforced by the API.
 * These helpers keep the UI consistent about what each role is and looks like.
 */
export function getAccountRole(user) {
  if (!user) return null;
  return user.can_drive && !user.can_ride ? "driver" : "passenger";
}

export const ROLE_META = {
  passenger: {
    accent: "#F8C2D6",
    accentSoft: "rgba(248,194,214,0.12)",
    home: "/explore",
    ink: "#0B0B0B",
  },
  driver: {
    accent: "#F5C27A",
    accentSoft: "rgba(245,194,122,0.12)",
    home: "/my-rides",
    ink: "#0B0B0B",
  },
};

export function roleToApi(role) {
  return role === "driver" ? "DRIVER" : "PASSENGER";
}
