import sql from "./conect.js";
const user = "@Carlos"
const retorno = await sql`
  SELECT *
        FROM usuarios
        WHERE usuario = ${user}
`;

console.log("alterações feitas com sucesso!", retorno);

await sql.end();