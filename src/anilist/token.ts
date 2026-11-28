// Token de AniList de la sesión actual. Vive aquí (y no en la sesión) para que el cliente
// GraphQL pueda leerlo sin importar la capa de biblioteca.
let current: string | null = null;

export function getAniListToken(): string | null {
  return current;
}

export function setAniListToken(token: string | null): void {
  current = token;
}
