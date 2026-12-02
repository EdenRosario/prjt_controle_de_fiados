import { error } from "node:console";
import sql from "../conect.js";

export class codigosRecuperacao {

    async salvarCodigoRecuperacao(HashCodigoRecuperacao, usuarioId) {

        if (!HashCodigoRecuperacao || !usuarioId) {
            throw new Error("Parametros não informados")
        }

        const [registro] = await sql`
        INSERT INTO codigos_recuperacao (
        codigo_hash,
        expiracao,
        criado_em,
        usuario_id
        )
        VALUES (
        ${HashCodigoRecuperacao},
        NOW() + INTERVAL '15 minutes',
        NOW(),
        ${usuarioId}
        )
        RETURNING
        id,
        usuario_id,
        token_id,
        expiracao,
        validado,
        utilizado,
        tentativas,
        criado_em
        `;
        return registro;
    };

    async buscarCodigoRecuperacaoNaoUtilizado(usuarioId) {

        if (!usuarioId) {
            throw new Error("Parametro não informado")
        }

        const [codigo] = await sql`
        SELECT *
        FROM codigos_recuperacao
        WHERE usuario_id = ${usuarioId}
          AND utilizado = FALSE
        ORDER BY criado_em DESC
        LIMIT 1
    `;

        return codigo;
    };

    async atualizarCodigoRecuperacaoNaoUtilizado(codigoHash, codigoId) {

        if (!codigoHash || !codigoId) {
            throw new Error("Parametros não informados")
        }

        const [codigoAtualizado] = await sql`

            UPDATE codigos_recuperacao
            SET
            codigo_hash = ${codigoHash},
            expiracao = NOW() + INTERVAL '15 minutes',
            criado_em = NOW(),
            validado = FALSE,
            utilizado = FALSE,
            tentativas = 0
            WHERE id = ${codigoId}
            AND utilizado = FALSE
            RETURNING 
            id,
            token_id,
            expiracao,
            validado,
            utilizado,
            tentativas,
            criado_em
        `;
        return codigoAtualizado
    };

    async buscarCodigoNaoExipiradoNaoValidado(email) {

        const resultado = await sql`
        SELECT
            cr.codigo_hash
        FROM codigos_recuperacao cr
        INNER JOIN usuarios u ON u.id = cr.usuario_id
        WHERE u.email = ${email}
        AND cr.validado = FALSE
        AND cr.expiracao > NOW()
        AND cr.utilizado = FALSE;
    `;

        return resultado[0] || null;

    };

    async bloquearCodigoRecuperacao(email) {

        const resultado = await sql`
        UPDATE codigos_recuperacao cr
        SET expiracao = NOW()
        FROM usuarios u
        WHERE u.id = cr.usuario_id
        AND u.email = ${email}
        AND cr.tentativas >= 5
        AND cr.utilizado = FALSE
        RETURNING cr.id;
    `;

        return resultado.length > 0;

    };

    async validarCodigoRecuperacao(hashCodigoRecuperacao) {

        const resultado = await sql`
        UPDATE codigos_recuperacao
        SET validado = TRUE
        WHERE codigo_hash = ${hashCodigoRecuperacao}
        AND validado = FALSE
        AND expiracao > NOW()
        AND utilizado = FALSE
        RETURNING id, usuario_id;
    `;

        return resultado[0] || null;

    }

    async incrementTentativas(email) {

        const resultado = await sql`
        UPDATE codigos_recuperacao cr
        SET tentativas = cr.tentativas + 1
        FROM usuarios u
        WHERE u.id = cr.usuario_id
        AND u.email = ${email}
        AND cr.utilizado = FALSE
        AND cr.validado = FALSE
        AND cr.expiracao > NOW()
        RETURNING cr.tentativas;
    `;

        return resultado[0] || null;

    }

    //criacao de tokens para recuperar senha

    async criarTokenRecuperacaoSenha( usuarioId, tokenHash, finalidade ) {

        if (!usuarioId || !tokenHash || !finalidade) {
            throw new Error("Parametros não informados");
        }

        const token = await sql.begin(async (tx) => {

            const [novoToken] = await tx`
            INSERT INTO tokens_recuperacao (
                usuario_id,
                token_hash,
                finalidade,
                expiracao
            )
            VALUES (
                ${usuarioId},
                ${tokenHash},
                ${finalidade},
                NOW() + INTERVAL '15 minutes'
            )
            RETURNING
                id,
                usuario_id,
                finalidade,
                expiracao,
                utilizado,
                criado_em;
        `;

            if (finalidade === "recuperar_senha") {

                const [codigoAtualizado] = await tx`
                UPDATE codigos_recuperacao
                SET token_id = ${novoToken.id}
                WHERE usuario_id = ${usuarioId}
                  AND validado = TRUE
                  AND utilizado = FALSE
                  AND expiracao > NOW()
                RETURNING id;
            `;

                if (!codigoAtualizado) {
                    throw new Error("Não foi possível vincular o token ao código de recuperação");
                }
            }

            return novoToken;
        });

        return token;
    }

async atualizarTokenRecuperacaoSenha({
    tokenNovoHash,
    tokenPendenteId,
    finalidade,
    codigoId
}) {

    if (!tokenNovoHash || !tokenPendenteId || !finalidade || !codigoId) {
        throw new Error("Parametros não informados");
    }

    const resultado = await sql.begin(async (tx) => {

        const [token] = await tx`
            UPDATE tokens_recuperacao
            SET token_hash = ${tokenNovoHash},
                expiracao = NOW() + INTERVAL '15 minutes',
                criado_em = NOW()
            WHERE id = ${tokenPendenteId}
              AND finalidade = ${finalidade}
              AND utilizado = FALSE
              AND expiracao > NOW()
            RETURNING
                id,
                usuario_id,
                finalidade,
                expiracao,
                utilizado,
                criado_em;
        `;

        if (!token) {
            const erro = new Error("Token pendente não encontrado ou expirado.");
            erro.statusCode = 400;
            throw erro;
        }

        const [codigoVinculado] = await tx`
            SELECT id
            FROM codigos_recuperacao
            WHERE token_id = ${token.id}
            FOR UPDATE;
        `;

       
        if (codigoVinculado && codigoVinculado.id !== codigoId) {
            const erro = new Error("Token já está associado a outro código de recuperação.");
            erro.statusCode = 409;
            throw erro;
        }

       
        const [codigo] = await tx`
            UPDATE codigos_recuperacao
            SET token_id = ${token.id}
            WHERE id = ${codigoId}
              AND usuario_id = ${token.usuario_id}
              AND validado = TRUE
              AND utilizado = FALSE
              AND expiracao > NOW()
              AND (token_id IS NULL OR token_id = ${token.id})
            RETURNING id;
        `;

        if (!codigo) {
            const erro = new Error("Código inválido ou incompatível com o token.");
            erro.statusCode = 400;
            throw erro;
        }

        return token;
    });

    return resultado;
}

async buscarTokenPendenteRecuperarSenha({ userId, finalidade}) {

    if (!userId || !finalidade) {
        throw new Error("Parametros não informados");
    }

    const [token] = await sql`
        SELECT t.*
        FROM tokens_recuperacao t
        LEFT JOIN codigos_recuperacao cr
            ON cr.token_id = t.id
        WHERE t.usuario_id = ${userId}
          AND t.finalidade = ${finalidade}
          AND t.utilizado = FALSE
          AND t.expiracao > NOW()
          AND (
              cr.id IS NULL
              OR (
                  cr.validado = TRUE
                  AND cr.utilizado = FALSE
                  AND cr.expiracao > NOW()
              )
          )
        LIMIT 1;
    `;

    return token || null;
}

   async redefinirSenhaConsumirTokenCodigo(tokenHash, senhaHash, finalidade) {

    if (!tokenHash || !senhaHash || !finalidade) {
        throw new Error("Parametros não informados");
    }

    const resultado = await sql.begin(async (tx) => {

        
        const [dados] = await tx`
            SELECT
                t.id AS token_id,
                cr.id AS codigo_id,
                u.id AS usuario_id
            FROM tokens_recuperacao t
            INNER JOIN codigos_recuperacao cr
                ON cr.token_id = t.id
               AND cr.usuario_id = t.usuario_id
            INNER JOIN usuarios u
                ON u.id = cr.usuario_id
            WHERE t.token_hash = ${tokenHash}
              AND t.finalidade = ${finalidade}
              AND t.utilizado = FALSE
              AND t.expiracao > NOW()
              AND cr.validado = TRUE
              AND cr.utilizado = FALSE
              AND cr.expiracao > NOW()
            FOR UPDATE OF t, cr, u;
        `;

        if (!dados) {
            const erro = new Error("Token ou código de recuperação inválido, expirado ou já utilizado.");
            
            erro.statusCode = 400;
            throw erro;
        }

      
        const [usuarioAtualizado] = await tx`
            UPDATE usuarios
            SET senha_hash = ${senhaHash},
                atualizado_em = NOW()
            WHERE id = ${dados.usuario_id}
            RETURNING id;
        `;

        if (!usuarioAtualizado) {
            const erro = new Error("Não foi possível atualizar a senha.");

            erro.statusCode = 500;
            throw erro;
        }

       
        const [tokenConsumido] = await tx`
            UPDATE tokens_recuperacao
            SET utilizado = TRUE
            WHERE id = ${dados.token_id}
              AND utilizado = FALSE
            RETURNING id;
        `;

        if (!tokenConsumido) {
            const erro = new Error("Não foi possível consumir o token.");
            
            erro.statusCode = 500;
            throw erro;
        }

       
        const [codigoConsumido] = await tx`
            UPDATE codigos_recuperacao
            SET utilizado = TRUE
            WHERE id = ${dados.codigo_id}
              AND utilizado = FALSE
            RETURNING id;
        `;

        if (!codigoConsumido) {
            const erro = new Error("Não foi possível consumir o código.");

            erro.statusCode = 500;
            throw erro;

        }

        return {
            usuarioId: dados.usuario_id
        };
    });

    return resultado;
}   
}   