// Correos con rol de administrador.
//
// 1. Crea (o registra desde la app) esa cuenta en Firebase → Authentication.
// 2. Escribe el correo aquí, en minúsculas.
// 3. Pon EL MISMO correo en storage.rules (función isAdmin) y despliega las reglas.
//
// La lista de aquí sólo muestra el panel admin; la seguridad real la ponen las reglas.
export const ADMIN_EMAILS = [
  'osmarandresvera2001@gmail.com',
];

export const isAdminEmail = (email) =>
  Boolean(email) && ADMIN_EMAILS.includes(String(email).trim().toLowerCase());
