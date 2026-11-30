import sql from "./conect.js";

const retorno = await sql`
SELECT id, usuario_id, validado, utilizado, expiracao
FROM codigos_recuperacao
WHERE usuario_id = 34;
`;

console.log("alterações feitas com sucesso!", retorno);

await sql.end();