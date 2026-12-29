import { DatabasePostgres } from "../database/users-repository.js";
import { tokensRopository } from "../database/tokens-recuperacao-repository.js";
import { codigosRecuperacao } from "../database/codigos_recueperacao-repository.js";
import dotenv from "dotenv";
dotenv.config();
import bcrypt from 'bcrypt'
import crypto from 'node:crypto';
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Resend } from "resend";



const resend = new Resend(process.env.RESEND_API_KEY);

const userRepository = new DatabasePostgres();
const tokensrepository = new tokensRopository();
const codigoRecuperacaoRepository = new codigosRecuperacao();

const enviarEmail = async (endereco, assunto, mensagem) => {

    const { data, error } = await resend.emails.send({
        from: process.env.EMAIL_CADASTRADO,
        to: endereco,
        subject: assunto,
        html: mensagem
    })
    if (error) {
        throw new Error(error.message);
    }

    return data;
};

const montarEmailRecuperarUsuario = async (nome, linkVerificacao) => {

    const caminhoArquivo = path.join(
        process.cwd(),
        "templates",
        "email",
        "recuperarUsuario.html"
    );

    let html = await readFile(caminhoArquivo, "utf-8");

    html = html
        .replaceAll("{{nome}}", escaparHtml(nome))
        .replaceAll("{{linkVerificacao}}", escaparHtml(linkVerificacao));

    return html;
};

const montarEmailRecuperarSenha = async (nome, codigoRecuperacao) => {

    const caminhoArquivo = path.join(
        process.cwd(),
        "templates",
        "email",
        "recuperarSenha.html"
    );

    let html = await readFile(caminhoArquivo, "utf-8");

    html = html
        .replaceAll("{{nome}}", escaparHtml(nome))
        .replaceAll("{{codigoRecuperacao}}", escaparHtml(codigoRecuperacao));

    return html;
};

const escaparHtml = (valor) => {

    return String(valor ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caractere]);

};


const gerarCodigoRecuperacao = () => {

    return crypto.randomInt(0, 1000000)
        .toString()
        .padStart(6, "0");
};

const gerarHashCodigo = (codigo) => {
    return crypto
        .createHash("sha256")
        .update(codigo)
        .digest("hex");
};

const gerarToken = () => {

    return crypto.randomBytes(32).toString('hex');

};

const gerarHashToken = (token) => {

    return crypto
        .createHash('sha256')
        .update(token)
        .digest('hex');
};

const atualizarToken = async ({ token, tokenNovoHash, tokenPendenteId, finalidade }) => {


    if (!token || !tokenNovoHash || !tokenPendenteId || !finalidade) {
        console.log("[TOKEN] Parâmetros inválidos para atualização");
        return false;
    }

    const finalidadesPermitidas = [
        "recuperar_usuario",
        "recuperar_senha",
        "editar_dados"
    ];

    if (!finalidadesPermitidas.includes(finalidade)) {
        return false;
    };



    try {
        const tokenAtualizado = await tokensrepository.atualizarToken({
            tokenNovoHash,
            tokenPendenteId,
            finalidade
        });

        if (!tokenAtualizado) {
            return false;
        }

        return {
            token,
            registro: tokenAtualizado
        }

    } catch (error) {
        console.error("[TOKEN] Falha ao atualizar token", error)
        return false;
    }
}

const reaproveitarToken = async (userId, finalidade) => {

    if (!userId) {

        return false;
    }

    if (!finalidade) {

        return false;
    }

    try {
        const tokenPendente = await tokensrepository.buscarTokenPendentePorUsuario({
            userId,
            finalidade
        });

        if (!tokenPendente) {
            return false;
        }

        return tokenPendente;

    } catch (error) {
        console.error("[TOKEN] Falha ao verificar token pendente:", error);
        return false;
    }

}

const criarSalvarToken = async (usuarioId, finalidade) => {

    let token = ""
    let tokenHash = ""

    const finalidadesPermitidas = [
        "recuperar_usuario",
        "recuperar_senha",
        "editar_dados"
    ];

    if (!usuarioId) {
        return false;
    }

    if (!finalidade) {
        return false;
    }

    if (!finalidadesPermitidas.includes(finalidade)) {
        console.log("[TOKEN] Finalidade inválida:", finalidade);
        return false;
    }

    token = gerarToken();

    if (!token) {
        console.log("[TOKEN] Falha ao gerar token");
        return false;
    }

    tokenHash = gerarHashToken(token);

    if (!tokenHash) {
        console.log("[TOKEN] Falha ao gerar hash");
        return false;
    }

    try {

        const tokenSalvo = await tokensrepository.criarNovoToken({
            usuarioId,
            tokenHash,
            finalidade
        })

        if (!tokenSalvo) {

            return false;
        }
        return {
            token,
            registro: tokenSalvo
        }

    } catch (error) {
        console.error("[TOKEN] Falha ao salvar token:", error);
        return false;
    }
}


const criarSalvarHashCodigoRecuperacao = async (codigoOriginal, hashCodigoRecuperacao, usuarioId) => {

    try {

        if (!hashCodigoRecuperacao) {
            return false;
        }

        const codigo = await codigoRecuperacaoRepository.salvarCodigoRecuperacao(
            hashCodigoRecuperacao,
            usuarioId
        )

        if (!codigo) {
            return false;
        }

        return {
            codigoOriginal,
            registro: codigo
        }

    } catch (error) {
        console.error("[CODIGO] Falha ao salvar codigo:", error)
        return false;
    }


}

export async function createUser(req, res) {

    console.log(req.body)

    try {

        const { name, date, user, senha, email } = req.body

        if (!name || !date || !user || !senha || !email) {
            return res.status(400).json({ error: "Body incompleto" })
        }

        const senhaHash = await bcrypt.hash(senha, 10)

        await userRepository.create({
            name,
            date,
            user,
            senha: senhaHash,
            email
        })

        return res.status(201).json({ message: "usuario criado com sucesso!" })

    } catch (error) {
        console.error(error)
        return res.status(500).json({
            error: "Erro interno no servidor"
        })
    }
}

export async function validateRecovery(req, res) {

    try {

        if (!req.body) {
            return res.status(400).json({ error: "Body não enviado" })
        }

        const { user, email, date } = req.body

        if (!user || !email || !date) {
            return res.status(400).json({ error: "campos obrigatorios não preenchidos" })
        }

        const result = await userRepository.validateRecovery({
            user,
            email,
            date
        })

        const userSearch = result[0]

        if (!userSearch) {

            return res.status(404).json({ error: "usuario não encontrado" })

        }

        return res.status(200).json({ msg: "usuario autenticado com sucesso", id: userSearch.id })

    } catch (error) {
        console.error(error)
        return res.status(500).json({
            error: "Erro interno no servidor"
        })
    }
}

export async function searchUser(req, res) {

    try {

        if (!req.body) {
            return res.status(400).json({ error: "Body não enviado" })
        }

        const { user, senha } = req.body

        if (!user || !senha) {
            return res.status(400).json({ msg: "campos obrigatorios não preenchidos" })
        }

        const result = await userRepository.searchUser({ user })

        const usuario = result[0]

        if (!usuario) {
            return res.status(404).json({
                error: "usuario não encontrado"
            })
        }

        if (!usuario.senha_hash) {
            return res.status(400).json({
                error: "senha não encontrada"
            })
        }

        const senhaValida = await bcrypt.compare(
            senha,
            usuario.senha_hash
        )

        if (!senhaValida) {
            return res.status(401).json({
                error: "senha incorreta"
            })
        }

        return res.status(200).send({
            message: "Login realizado com sucesso",
            usuario: {
                id: usuario.id,
                nome: usuario.nome,
                email: usuario.email,
                data: usuario.data_nascimento
            }
        })

    } catch (error) {
        console.error(error)
        return res.status(500).json({
            error: "Erro interno no servidor"
        })
    }
}

//responsavel por validar os dados e gerar um token de autorização para mudar a senha ou mudar informações

export const validarDados = async (req, res) => {

    try {
        let tokenParaEnviar = "";
        const finalidade = "editar_dados"

        if (!req.body) {
            return res.status(400).json({
                message: "body vazio"
            })
        }

        const { username, senha } = req.body

        if (!username) {
            return res.status(400).json({
                message: "Usuario não recebido"
            })
        }
        console.log("USUARIO", username)
        if (!senha) {
            return res.status(400).json({
                message: "Senha antiga não recebida"
            })
        }
        console.log("SENHA", senha)

        const usuario = await userRepository.autenticarDados(username)

        if (!usuario) {
            return res.status(404).json({
                message: "Usuario não encontrado na base de dados"
            })
        }
        console.log("USUARIO ENCONTRADO", usuario)

        const senhaValida = await bcrypt.compare(
            senha,
            usuario.senha_hash
        )

        if (!senhaValida) {
            return res.status(401).json({
                message: "Senha invalida"
            })
        }

        console.log("SENHA VALIDA", senhaValida)

        const tokenPendente = await tokensrepository.buscarTokenPendentePorUsuario({
            userId: usuario.id,
            finalidade: finalidade
        });
        console.log("TOKEN PENDENTE")

        if (!tokenPendente) {

            const token = gerarToken();
            const tokenHash = gerarHashToken(token);

            const tokenSalvo = await tokensrepository.criarNovoToken({
                usuarioId: usuario.id,
                tokenHash: tokenHash,
                finalidade: finalidade
            })

            if (!tokenSalvo) {

                return res.status(404).json({
                    message: "Falha ao gerar token de autorização"
                })

            }

            tokenParaEnviar = token;

        } else {
            console.log("TOKENPENDENTE", tokenPendente)

            const token = gerarToken();
            const tokenHash = gerarHashToken(token);
            console.log("TOKEN HASH", tokenHash)

            const tokenSalvo = await atualizarToken({

                token: token,
                tokenNovoHash: tokenHash,
                tokenPendenteId: tokenPendente.id,
                finalidade: finalidade
            });

            if (!tokenSalvo) {

                return res.status(404).json({
                    message: "Falha ao gerar token de autorização"
                })

            }
            console.log("TOKEN SALVO", tokenSalvo)

            tokenParaEnviar = token;
        }


        const { senha_hash, ...dadosUsuario } = usuario;
        console.log("DADOS USUARIO", dadosUsuario)
        console.log("TOKEN PARA ENVIAR", tokenParaEnviar)

        return res.status(200).json({
            dadosUsuario,
            tokenParaEnviar
        })

    } catch (error) {
        console.error(error)
        return res.status(500).json({
            error: "Erro intenrno no servidor..."
        })
    }
};

export const alterarInformacoes = async (req, res) => {

    try {
        const token = req.headers.authorization?.replace("Bearer", "").trim();
        const userId = req.params.userId

        const { email, nascimento, nome } = req.body

        if (!token) {
            return res.status(400).json({
                message: "Token não recebido"
            })
        }

        if (!userId) {
            return res.status(400).json({
                message: "ID do usuario não recebido"
            })
        }

        if (!email || !nascimento || !nome) {
            return res.status(400).json({
                message: "Body incompleto"
            })
        }

        const tokenHash = gerarHashToken(token);
        const tokenValido = await tokensrepository.buscarTokenValido({
            tokenHash,
            finalidade: "editar_dados"
        })

        if (!tokenValido) {
            return res.status(404).json({
                message: "Token invalidado ou já utilizado"
            })
        }

        const operacao = await userRepository.atualizarInformacoes({
            userId,
            nome,
            email,
            nascimento,
            tokenHashValido: tokenHash
        })

        if (!operacao) {
            return res.status(401).json({
                message: "Token inválido, expirado ou já utilizado."
            })
        }

        return res.status(200).json({
            message: "Informações atualizadas com sucesso!"
        })

    } catch (error) {
        console.error(error)
        return res.status(500).json({
            error: "Erro interno no servidor"
        })
    }

}

export const mudarSenha = async (req, res) => {

    try {

        const token = req.headers.authorization?.replace("Bearer", "").trim();

        if (!token) {
            return res.status(400).json({
                message: "Token não recebido"
            })
        }

        const userId = req.params.userId

        if (!userId) {
            return res.status(400).json({
                message: "ID do usuario não recebido"
            })
        }

        const { novaSenha } = req.body

        console.log("Body recebido:", req.body);
        console.log("Nova senha recebida:", novaSenha);

        if (!novaSenha) {
            return res.status(400).json({
                message: "A nova senha não foi recebida"
            })
        }

        const tokenHash = gerarHashToken(token);

        const tokenValido = await tokensrepository.buscarTokenValido({
            tokenHash,
            finalidade: "editar_dados"
        })

        if (!tokenValido) {
            return res.status(404).json({
                message: "Token invalidado ou já utilizado"
            })
        }

        const senhaHash = await bcrypt.hash(novaSenha, 10)
        console.log(senhaHash)

        
        const operacao = await userRepository.atualizarSenha({
            userId,
            senha : senhaHash,
            tokenHashValido: tokenHash
        })

        if (!operacao) {
            return res.status(401).json({
                message: "Token inválido, expirado ou já utilizado."
            })
        }

        return res.status(200).json({
            message: "Senha alterada com sucesso"
        })

    } catch (error) {

        console.error(error)
        return res.status(500).json({
            error: "Erro interno no servidor"
        })

    }
}

export const recuperarUsuario = async (req, res) => {

    try {

        const { email } = req.body;
        const finalidade = "recuperar_usuario";

        let novoToken = "";
        let tokenHash = "";
        let tokenParaEnviar = "";

        if (!email) {

            return res.status(400).json({
                message: "Email não recebido"
            });
        }

        const usuario = await userRepository.recuperarUsuario(email);

        if (!usuario) {

            return res.status(404).json({
                message: "Houve uma falha ao tentar buscar o usuario"
            });
        }


        const tokenPendente = await reaproveitarToken(
            usuario.id,
            finalidade
        );

        if (!tokenPendente) {

            const resultado = await criarSalvarToken(
                usuario.id,
                finalidade
            );

            if (!resultado?.token) {
                return res.status(500).json({
                    message: "Falha ao gerar token"
                });
            }

            tokenParaEnviar = resultado.token;

        } else {

            novoToken = gerarToken();
            tokenHash = gerarHashToken(novoToken);

            const resultado = await atualizarToken({
                token: novoToken,
                tokenNovoHash: tokenHash,
                tokenPendenteId: tokenPendente.id,
                finalidade

            });

            if (!resultado?.token) {

                return res.status(500).json({
                    message: "Falha ao atualizar token"
                });
            }

            tokenParaEnviar = novoToken;
        }


        if (!process.env.FRONTEND_URL) {
            throw new Error("FRONTEND_URL não definida no ambiente do Render");
        }

        const linkVerificacao = `${process.env.FRONTEND_URL || process.env.FRONTEND_URL_2}?token=${encodeURIComponent(tokenParaEnviar)}`;

        const html = await montarEmailRecuperarUsuario(
            usuario.nome,
            linkVerificacao
        );

        await enviarEmail(
            usuario.email,
            "Recuperação de usuário | CFGestão",
            html
        );

        return res.status(200).json({
            message: "Se o e-mail estiver cadastrado, você receberá as instruções de recuperação.",
            tokenParaEnviar
        });

    } catch (error) {
        console.error("[RECUPERAR] Erro completo:", error);
        return res.status(500).json({
            error: "Erro interno no servidor"
        });
    }
};


export const confirmarRecuperarUsuario = async (req, res) => {

    try {

        const { token } = req.body
        const finalidade = "recuperar_usuario"

        if (!token) {
            return res.status(400).json({
                message: "Token não recebido"
            })
        }

        const tokenHash = gerarHashToken(token)

        if (!tokenHash) {
            return res.status(400).json({
                message: "Não foi possivel gerar hash para o token"
            })
        }

        const tokenValido = await tokensrepository.buscarTokenValido({
            tokenHash,
            finalidade
        })

        if (!tokenValido) {
            return res.status(404).json({
                message: "Token invalidado ou já utilizado"
            })
        }
        const tokenHashValido = tokenValido.token_hash
        const usuarioId = tokenValido.usuario_id

        const tokenConsumido = await tokensrepository.marcarTokenUtilizado({
            tokenHashValido,
            usuarioId,
            finalidade
        })


        if (!tokenConsumido) {
            return res.status(500).json({
                message: "Não foi possível concluir a recuperação do usuário."
            });

        }

        console.log(`[TOKEN] Token consumido ${tokenConsumido}`)

        return res.status(200).json({
            usuario: tokenValido.usuario
        })

    } catch (error) {
        console.error(error)
        return res.status(500).json({
            error: "Erro interno no servidor"
        })
    }
}

export const solicitarCodigoRecuperacaoSenha = async (req, res) => {

    try {

        let codigoRecuperacaoParaEnviar = "";

        const { parametro } = req.body;

        if (!parametro) {
            return res.status(400).json({
                message: "parametro de busca não recebido"
            });
        };

        const usuario = await userRepository.buscarUsuarioRecuperarSenha(parametro);

        if (!usuario) {
            return res.status(404).json({
                message: "usuario não encontrado"
            });
        };

        const codigoRecuperacaoPendente = await codigoRecuperacaoRepository.buscarCodigoRecuperacaoNaoUtilizado(usuario.id)

        if (!codigoRecuperacaoPendente) {

            const codigoRecuperacao = gerarCodigoRecuperacao();
            const hashCodigoRecuperacao = gerarHashCodigo(codigoRecuperacao);

            const registroCodigoRecuperacaoSalvo = await criarSalvarHashCodigoRecuperacao(
                codigoRecuperacao,
                hashCodigoRecuperacao,
                usuario.id
            )

            if (!registroCodigoRecuperacaoSalvo) {
                return res.status(500).json({
                    message: "Falha ao gerar codigo"
                })
            }
            codigoRecuperacaoParaEnviar = registroCodigoRecuperacaoSalvo.codigoOriginal;

        } else {

            const codigoRecuperacao = gerarCodigoRecuperacao();
            const hashCodigoRecuperacao = gerarHashCodigo(codigoRecuperacao);

            const codigoAtualizado = await codigoRecuperacaoRepository.atualizarCodigoRecuperacaoNaoUtilizado(
                hashCodigoRecuperacao,
                codigoRecuperacaoPendente.id
            )

            if (!codigoAtualizado) {
                return res.status(500).json({
                    message: "não foi possivel atualizar codigo pendente"
                })
            }

            codigoRecuperacaoParaEnviar = codigoRecuperacao;
        }

        const html = await montarEmailRecuperarSenha(usuario.nome, codigoRecuperacaoParaEnviar)

        await enviarEmail(
            usuario.email,
            "Recuperação de senha | CFgestão",
            html
        )

        return res.status(200).json({
            message: "Se os dados corresponderem a uma conta, enviaremos um código de recuperação para o e-mail cadastrado.",
            email : usuario.email
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Erro interno no servidor"
        });
    };

};


export const autorizarTrocarSenha = async (req, res) => {

    try {

        let tokenParaEnviar = "";
        const finalidade = "recuperar_senha"
        const LIMIT_TENTATIVAS = 5;
        const { codigoRecuperacao, email } = req.body;

        if (!codigoRecuperacao || !email) {
            return res.status(400).json({
                message: "codigo ou email não recebidos"
            })
        }
        console.log(email)
        const hashCodigoRecuperacao = gerarHashCodigo(codigoRecuperacao);

        const codigoBanco = await codigoRecuperacaoRepository.buscarCodigoNaoExipiradoNaoValidado(email)
        console.log(codigoBanco)
        if (!codigoBanco) {
            return res.status(404).json({
                message: "Código de recuperação não encontrado ou indisponível"
            })
        }

        if (codigoBanco.codigo_hash !== hashCodigoRecuperacao) {

            const resultado = await codigoRecuperacaoRepository.incrementTentativas(email);

            if (!resultado) {
                return res.status(404).json({
                    message: "Código de recuperação indisponível."
                });
            }

            const tentativas = resultado.tentativas;

            if (tentativas >= LIMIT_TENTATIVAS) {

                const codigoBloqueado = await codigoRecuperacaoRepository.bloquearCodigoRecuperacao(email);

                if (!codigoBloqueado) {
                    return res.status(500).json({
                        message: "Não foi possível bloquear o código de recuperação."
                    });
                }

                return res.status(423).json({
                    message: "codigo bloqueado por excesso de tentativas"
                })

            }
            return res.status(400).json({
                message: "codigo invalido, tente novamente",
                tentativasRestantes: LIMIT_TENTATIVAS - tentativas
            })
        }

        const codigoRecuperacaoValidado = await codigoRecuperacaoRepository.validarCodigoRecuperacao(hashCodigoRecuperacao)
        console.log("[CODIGO VALIDADO PRIMEIRO]", codigoRecuperacaoValidado)

        if (!codigoRecuperacaoValidado) {
            return res.status(404).json({
                message: "Não foi possivel validar o codigo"
            })
        }
        console.log("[CODIGO VALIDADO] ", codigoRecuperacaoValidado)

        const usuarioid = codigoRecuperacaoValidado.usuario_id;
        const codigoId = codigoRecuperacaoValidado.id;

        console.log(codigoId)

        const tokenPendente = await codigoRecuperacaoRepository.buscarTokenPendenteRecuperarSenha({
            userId: usuarioid,
            finalidade
        });

        if (!tokenPendente) {

            const token = gerarToken();

            const tokenHash = gerarHashToken(token);

            const idUser = usuarioid

            const resultado = await codigoRecuperacaoRepository.criarTokenRecuperacaoSenha(
                idUser,
                tokenHash,
                finalidade
            );

            console.log("[RESULTADO] resultado geral da criação", resultado)

            if (!resultado) {
                return res.status(500).json({
                    message: "Falha ao gerar token"
                });
            };

            tokenParaEnviar = token;

        } else {
            console.log("[TOKEN PENDENTE] token vindo do database", tokenPendente)

            let novoToken = gerarToken();
            let tokenHash = gerarHashToken(novoToken)
            console.log("[TOKEN] ID do Token que esta pendente", tokenPendente.id)

            const resultado = await codigoRecuperacaoRepository.atualizarTokenRecuperacaoSenha({
                tokenNovoHash: tokenHash,
                tokenPendenteId: tokenPendente.id,
                finalidade,
                codigoId
            });

            if (!resultado) {
                return res.status(500).json({
                    message: "Falha ao atualizar token"
                });
            };
            console.log("[TOKEN ATUALIZADO] Token que foi atualizado", resultado)
            tokenParaEnviar = novoToken;
        };

        return res.status(200).json({
            message: "O token de autorização para a troca de senha foi gerado com sucesso e será enviado",
            tokenRecuperacao: tokenParaEnviar
        })

    } catch (error) {
        console.error("[RECUPERAR SENHA] Erro completo: ", error)
        return res.status(error.statusCode || 500).json({
            message: error.message || "Erro interno no servidor"
        });
    };
}

export const redefinirSenha = async (req, res) => {

    try {
        const finalidade = "recuperar_senha";
        const token = req.headers.authorization?.replace("Bearer", "").trim();

        const { novaSenha } = req.body;

        if (!token) {
            return res.status(400).json({
                message: "token não recebido"
            })
        }
        if (!novaSenha) {
            return res.status(400).json({
                message: "nova senha não recebida"
            })
        }

        const tokenHash = gerarHashToken(token);

        const senhaHash = await bcrypt.hash(novaSenha, 10)

        await codigoRecuperacaoRepository.redefinirSenhaConsumirTokenCodigo(
            tokenHash,
            senhaHash,
            finalidade
        );

        return res.status(200).json({
            message: "senha alterada com sucesso"
        })

    } catch (error) {
        console.error("[ERRO AO REDEFINIR SENHA]", error)

        return res.status(error.statusCode || 500).json({
            message: error.message || "Erro interno no servidor"
        })
    }

}

// acesso admin listagem de usuarios

export const adminListarTodosUsuarios = async (req, res) => {

    try {

        const usuarios = await userRepository.listarTodosUsuarios();

        return res.status(200).json(usuarios)

    } catch (error) {
        console.error(error)
        return res.status(500).json({
            error: "Erro interno no servidor"
        })
    }

};

export const adminRedefinirSenha = async (req, res) => {

    try {
        //authorizatrion do admin
        const { novaSenha } = req.body
        const userId = req.params.userId

        if (!userId) {
            return res.status(400).json({
                message: "ID do usuario não recebido"
            })
        }
        if (!novaSenha) {
            return res.status(400).json({
                message: "Nova senha não recebida"
            })
        }

        const senhaHash = await bcrypt.hash(novaSenha, 10)

        const result = await userRepository.mudarSenha(
            userId,
            senhaHash
        )

        if (!result) {
            return res.status(404).json({
                message: "Houve uma falha ao tentar atualizar a senha do usuario"
            })
        }

        res.status(200).json({
            message: "Senha alterada com sucesso"
        })

    } catch (error) {
        console.error("Erro ao tentar redefinir senha deste usuario", error)
        return res.status(500).json({
            error: "Erro interno no servidor"
        })
    }

};

export const adminMudarStatusConta = async (req, res) => {

    try {

        const usuarioId = req.params.usuarioId
        const { status } = req.body

        if (!usuarioId) {
            return res.status(400).json({
                message: "Id do usuario não recebido"
            });
        }

        if (!status) {
            return res.status(400).json({
                message: "novo status não recebido"
            });
        }

        let novoStatus;

        if (status === "desativar") {
            novoStatus = false;
        } else if (status === "reativar") {
            novoStatus = true;
        } else {
            return res.status(400).json({
                message: "Ação inválida"
            });
        }

        const usuario = await userRepository.buscarUsuario(usuarioId)

        if (!usuario) {
            return res.status(404).json({
                message: "usuario não encontrado"
            });
        }

        if (usuario.ativo === novoStatus) {
            return res.status(409).json({
                message: `o cliente ja está ${novoStatus ? "ativo" : "desativado"}.`
            })
        }

        const usuarioNovoStatus = await userRepository.mudarStatusConta(usuarioId, novoStatus);

        if (!usuarioNovoStatus) {
            return res.status(400).json({
                message: "Não foi possivel atualizar status do usuario"
            })
        }

        return res.status(200).json({
            message: "Status do usuario atualizado com sucesso"
        });

    } catch (error) {
        console.error("Erro ao tentar mudar status da conta deste usuario", error)
        return res.status(500).json({
            message: "Erro interno no servidor"
        })
    }

}

export const adminExcluirContaUsuario = async (req, res) => {

    try {

        const userId = req.params.userId;

        if (!userId) {
            return res.status(400).json({
                message: "ID do usuario não recebido"
            })
        }

        const usuario = await userRepository.excluirContaUsuario(userId);

        if (!usuario) {
            return res.status(404).json({
                message: "Usuario não encontrado"
            })
        }

        return res.status(200).json({
            message: "Conta e registros vinculados ao usuario excluidos com sucesso"
        })

    } catch (error) {
        console.error("Erro ao tentar excluir a conta deste usuario", error)
        return res.status(500).json({
            error: "Erro inter no servidor"
        })
    }

}