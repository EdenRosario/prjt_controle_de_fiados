import { API_URL } from "../../config.js"

//funciona restringer para somente contas do tipo adm
export const criarUsuario = async (name, date, user, senha, email) => {

    try {

        if (!name || !date || !user || !senha || !email) {
            throw new Error("Preencha todos os campos")
        }

        const response = await fetch(`${API_URL}/auth/register`, {

            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                date,
                user,
                senha,
                email
            })
        })

        const data = await response.json()

        if (!response.ok) {
            throw new Error(
                data.message || data.error || "Erro ao criar novo usuario."
            )
        }

        return data

    } catch (error) {
        console.error("Erro ao tentar criar usuario no sistema", error);
        throw error;
    }

}
//funciona
export const recuperarUsuario = async (email) => {

    try {

        if (!email) {
            throw new Erro("Preencha o campo email")
        }
        console.log("email recebido", email)

        const response = await fetch(`${API_URL}/auth/recuperacao-usuario/solicitar`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email
            })
        })

        const data = await response.json();
        console.log(data)
        if (!response.ok) {
            throw new Error(
                data.message || data.error || "Erro ao validar dados."
            )
        }

        return data

    } catch (error) {
        console.error("Falha na validação de dados do usuario", error)
        throw error
    }
}
//fluxo para recuperar senha solicitarCodigoRecuperarSenha  => validarCodigoRecuperarSenha => redefinirSenha
export const solicitarCodigoRecuperarSenha = async (usarioOuEmail) => {

    try {

        if (!usarioOuEmail) {

            throw new Error("Preencha o campo com o seu email")
        }

        const response = await fetch(`http://localhost:3000/auth/recuperacao-senha/codigo`, {

            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                parametro: usarioOuEmail
            })

        });

        const data = await response.json()

        if (!response.ok) {

            throw new Error(
                data.message || data.error || "Erro ao solicitar codigo de recuperação."
            )
        }

        return data;

    } catch (error) {
        console.error("Não foi possivel prosseguir com a solicitação de recuperação de senha", error);
        throw error;
    }

}

export const validarCodigoRecuperarSenha = async (codigoRecuperacao, email) => {

    try {

        if (!codigoRecuperacao || !email) {
            throw Error("Informe o código de recuperação e seu e-mail ou usuário.")
        }

        const response = await fetch(`${API_URL}/auth/recuperacao-senha/autorizar`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                codigoRecuperacao,
                email
            })
        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.message || data.error || "Erro ao solicitar codigo de recuperação."
            )
        }

        return data;

    } catch (error) {
        console.error("Não foi possivel validar o codigo", error);
        throw error;
    }

}

export const redefinirSenha = async (tokenRecuperacao, novaSenha) => {

    try {

        if (!tokenRecuperacao) {
            throw Error("Você não possui autorização para realizar esta operação, valide seu email e receba o codigo de autenticação antes")
        }
        if (!novaSenha) {
            throw Error("Informe a sua nova senha")
        }

        const response = await fetch(`${API_URL}/auth/recuperacao-senha/redefinir`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${tokenRecuperacao}`
            },
            body: JSON.stringify({
                novaSenha
            })
        })

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || data.error || "Erro ao tentar redefinir senha."
            )
        }

        return data;

    } catch (error) {
        console.error("Falha ao tentar redefinir senha", error);
        throw error;
    }
};
//autenticar dados para a troca de senha e futuramente essa autenticação terá um token de autorização
export const autentincarDados = async (user, senha) => {

    try {

        if (!user || !senha) {
            throw new Error("Preencha todos os campos")
        };
        console.log("AQUI")
        const response = await fetch(`${API_URL}/auth/validar`, {

            method: "POST",
            headers: {
                "Content-type": "application/json"
            },
            body: JSON.stringify({
                username: user,
                senha
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || data.error || "Erro ao autenticar dados do usuario."
            )
        };

        return data;

    } catch (error) {
        console.error("Erro ao tentar autenticar dados", error);
        throw error;
    };
};

//mudar senha pode ser reutilizada no modal de listagem dos usuarios

export const mudarSenha = async (id, novaSenha, token) => {

    try {

        if(!token){
            throw new Error("Voce não esta autenticado para realizar esta operação")
        }

        if (!id || !novaSenha) {
            throw new Error("Preencha todos os campos")
        };

        const response = await fetch(`${API_URL}/auth/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                novaSenha
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.msg || data.error || "Erro ao tentar mudar senha."
            )
        };

        return data;

    } catch (error) {
        console.error("Erro ao tentar mudar senha do usuario", error);
        throw error;
    }

}
//atualizar informações, mas somente depois da autenticação
export const atualizarInformacoes = async (token, userId, nome, email, nascimento) => {

    try {

        if (!token) {
            throw new Error("Voce não esta autenticado para realizar esta operação")
        }

        if (!userId) {
            throw new Error("ID do usuario não informado")
        }

        if (!nome || !email || !nascimento) {
            throw new Error("Preencha todos campos")
        }

        const response = await fetch(`${API_URL}/auth/atualizar/${userId}`, {

            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                email,
                nascimento,
                nome
            })

        })

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.msg || data.error || "Erro ao atualizar informações."
            )
        };

        return data;

    } catch (error) {
        console.error("Falha ao tentar atualizar informações", error)
        throw error;
    };

}
//listar usuarios do sistema para somente admin
export const adminListarUsuarios = async (credencial) => {

    try {

        const response = await fetch(`${API_URL}/auth`, { method: "GET" })

        const usuarios = await response.json();

        if (!response.ok) {
            throw new Error(
                usuarios.message || usuarios.error || "Erro ao tentar listar usuarios."
            )
        }

        return usuarios;

    } catch (error) {
        console.error("Erro ao tentar listar usuarios", error)
        throw error
    }

}

export const adminMudarSenha = async (idUser, novaSenha) => {

    try {

        if (!idUser) {
            throw new Error("ID e nome do usuario não informados")
        }
        if (!novaSenha) {
            throw new Error("Nova senha não informada")
        }

        const response = await fetch(`${API_URL}/auth/admin/redefinir-senha/${idUser}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                novaSenha
            })
        })

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                usuarios.message || usuarios.error || "Erro ao tentar redefinir a senha deste usuario."
            )
        }

        return data;

    } catch (error) {
        console.error("Falha ao redefinir a senha deste usuario", error)
        throw error

    }

}

export const adminMudarStatusConta = async (idUser, status) => {

    try {

        if (!idUser) {
            throw new Error("ID e nome do usuario não informados")
        }
        if (!status) {
            throw new Error("Informe o novo status da conta deste usuario")
        }

        const response = await fetch(`${API_URL}/auth/admin/mudar-status/${idUser}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                status
            })
        })

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || data.error || "Erro ao tentar mudar status da conta deste usuario."
            );
        }

        return data;

    } catch (error) {
        console.error("Erro ao tentar atualizar status da conta deste usuario", error);
        throw error;
    }

};

export const adminExcluirContaUsuario = async (userId) => {

    try {
        if (!userId) {
            throw new Error("Informe o id do usuario que deseja excluir a conta")
        }

        const response = await fetch(`${API_URL}/auth/admin/excluir-conta/${userId}`, {
            method: "DELETE"
        })

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || data.error || "Erro ao tentar deletar a conta deste usuario")
        }

        return data;

    } catch (error) {
        console.error("Erro ao tentar excluir a conta deste usuario", error)
        throw error;
    }

};