import {
    criarUsuario,
    autentincarDados,
    mudarSenha,
    atualizarInformacoes,
    recuperarUsuario,
    solicitarCodigoRecuperarSenha,
    validarCodigoRecuperarSenha,
    redefinirSenha,
    adminListarUsuarios,
    adminMudarSenha,
    adminMudarStatusConta,
    adminExcluirContaUsuario
} from "./usuarios.js";

let tokenRecuperarSenhaRapido = null;
let emailSolicitanteRecuperarSenha = null;
let tokenRecuperarSenha = null;
let userIdModalAttInformacoes = null;
let userIdModalMudarSenha = null;

const modalCriarAcesso = document.getElementById("modal-criar-acesso");
const formCriarAcesso = document.getElementById("form-criar-acesso");

const restaurarVisibilidadeDasSenhas = (form) => {
    form.querySelectorAll(".senha").forEach((campo) => {
        campo.type = "password";
    });

    form.querySelectorAll(".toggle-senha").forEach((icone) => {
        icone.classList.remove("fa-eye-slash");
        icone.classList.add("fa-eye");
    });
}

const limparFormularioCriarAcesso = () => {
    if (!formCriarAcesso) return;

    formCriarAcesso.reset();
    restaurarVisibilidadeDasSenhas(formCriarAcesso);
}

//MODAL e FUNCOES : essas funcoes para este modal servem para mostrar as instruções tanto para recuperar usuario quanto para recuperar a senha

let tituloModalAtual = null;

const modal = document.getElementById("modal-check-email");
const botaoFecharModalEmail = document.getElementById("btn-fechar-modal-email");
const botaoEntendiModalEmail = document.getElementById("btn-entendi-modal-email");

const fecharModalCheckEmail = () => {

    modal?.classList.remove("ativo");

    if (tituloModalAtual === "msgRecuperarSenha") {
        modalRecuperarSenha?.classList.add("show");
    }
};

botaoFecharModalEmail?.addEventListener("click", () => {
    fecharModalCheckEmail()

});
botaoEntendiModalEmail?.addEventListener("click", fecharModalCheckEmail);

modal?.addEventListener("click", (event) => {
    if (event.target === modal) fecharModalCheckEmail();
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal?.classList.contains("ativo")) {
        fecharModalCheckEmail();
    }
});

const mensagemModalEmail = {

    msgRecuperarUsuario: {

        titulo: "Verifique seu e-mail!",
        mensagem: "Enviamos um link para recuperar seu usuário."

    },
    msgRecuperarSenha: {
        titulo: "Verifique seu e-mail!",
        mensagem: "Enviamos as instruções para redefinir sua senha."
    }

};

const preecherModalCheckEmail = (finalidade) => {

    const tituloModal = document.getElementById("tituloModal");
    const mensagemModal = document.getElementById("mensagemModal");
    const msgRecuperacao = document.getElementById("msgRecuperecao");
    const configuracao = mensagemModalEmail[finalidade];

    if (!configuracao) {
        return;
    }

    tituloModal.textContent = configuracao.titulo;
    mensagemModal.textContent = configuracao.mensagem;

    if (finalidade === "msgRecuperarSenha") {

        msgRecuperacao.textContent = "Copie o código recebido por e-mail. Ao fechar este aviso, você poderá inseri-lo no campo de recuperação.";
    } else {
        msgRecuperacao.textContent = "Clique no link de recuperação recebido."
    }

    tituloModalAtual = finalidade;

    modal.classList.add("ativo");

}

// Ação para criar o usuário

const senhaForte = (senha) => {

    if (!senha) {
        console.log("Não foi possivel validar a senha");
        return false;
    }

    if (senha.length === 0) {
        window.showToast("[ERRO|] a senha deve conter no minimo 6 caracters", "error")
        return false;
    }

    const regex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>_\-+=/\\[\]~`]).+$/;

    if (!regex.test(senha)) {
        window.showToast(
            "[ERRO]A senha deve possuir pelo menos uma letra maiúscula, um número e um caractere especial",
            "error"
        );

        return false;
    }

    return true

}

const usuarioForte = (usuario) => {
    if (!usuario) {
        return false;
    }

    if (usuario.length === 0) {
        window.showToast("[ERRO|] O usuario deve conter no minimo 6 caracters", "error")
        return false;
    }

    const regexUsuario = /^(?=.*\d.*\d)[a-z0-9]{8,}$/;

    if (!regexUsuario.test(usuario)) {
        window.showToast(
            "[ERRO] O usuario deve possuir todos caracters de letra em minusculo e no minimo 2 caracters de numero", "error",
            "error"
        );

        return false;
    }

    return true;

}

const cadastrarUsuario = async () => {

    const form = modalCriarAcesso.querySelector("#form-criar-acesso")

    const nome = form.querySelector("#criar-acesso-nome").value

    const data = form.querySelector("#criar-acesso-nascimento").value

    const email = form.querySelector("#criar-acesso-email").value

    const usuario = form.querySelector("#criar-acesso-usuario").value

    const confirmarUsuario = form.querySelector("#criar-acesso-confirmar-usuario").value

    const senha = form.querySelector("#criar-acesso-senha").value

    const confirmarSenha = form.querySelector("#criar-acesso-confirmar-senha").value

    if (!nome) {
        window.showToast("[ERRO!]preencha o campo nome!", "error")
        return;
    }
    if (!data) {
        window.showToast("[ERRO!]preencha o campo data!", "error")
        return;
    }
    if (!email) {
        window.showToast("[ERRO!]preencha o campo email!", "error")
        return;
    }
    if (!usuario) {
        window.showToast("[ERRO!]preencha o campo usuario!", "error")
        return;
    }
    if (!confirmarUsuario) {
        window.showToast("[ERRO!]preencha o campo confirmar usuario!", "error")
        return;
    }
    if (!senha) {
        window.showToast("[ERRO!]preencha o campo senha!", "error")
        return;
    }
    if (!confirmarSenha) {
        window.showToast("[ERRO!]preencha o campo confirmar senha!", "error")
        return;
    }
    if (senha !== confirmarSenha) {
        window.showToast("[ERRO!]Senhas divergentes!", "error")
        return;
    }
    if (usuario !== confirmarUsuario) {
        window.showToast("[ERRO!]Usuarios divergentes!", "error")
        return;
    }


    if (!senhaForte(senha)) {
        return;
    }
    if (!usuarioForte(usuario)) {
        return;
    }

    try {

        const usuarioCriado = await criarUsuario(
            nome,
            data,
            usuario,
            senha,
            email
        )

        window.showToast(usuarioCriado.message, "success")

        form.querySelector("#criar-acesso-nome").value = "";

        form.querySelector("#criar-acesso-nascimento").value = "";

        form.querySelector("#criar-acesso-email").value = "";

        form.querySelector("#criar-acesso-usuario").value = "";

        form.querySelector("#criar-acesso-confirmar-usuario").value = "";

        form.querySelector("#criar-acesso-senha").value = "";

        form.querySelector("#criar-acesso-confirmar-senha").value = "";
    } catch (error) {
        console.error(error)
        return window.showToast(error.message, "error");
    }

}

if (modalCriarAcesso && formCriarAcesso) {

    formCriarAcesso.addEventListener("keydown", (event) => {
        const icone = event.target.closest(".toggle-senha");
        if (!icone || (event.key !== "Enter" && event.key !== " ")) return;

        event.preventDefault();
        icone.click();
    });



    formCriarAcesso.addEventListener("submit", async (event) => {
        event.preventDefault();

        await cadastrarUsuario()

    });

    const aoFechar = new MutationObserver(() => {
        if (!modalCriarAcesso.classList.contains("show")) {
            limparFormularioCriarAcesso();
        }
    });

    aoFechar.observe(modalCriarAcesso, {
        attributes: true,
        attributeFilter: ["class"]
    });
}

const modalRecuperarAcesso = document.querySelector("#modal-recuperar-acesso")
const emailRecuperarUsuario = document.getElementById("email-recuperar-usuario");
const usuarioRecuperarSenha = document.getElementById("usuario-recuperar-senha");
const mensagemRecuperarUsuario = document.getElementById("mensagem-recuperar-usuario");
const mensagemRecuperarSenha = document.getElementById("mensagem-recuperar-senha");

const exibirMensagemRecuperacao = (area, mensagem) => {
    if (!area) return;

    area.textContent = mensagem;
    area.hidden = false;
};

const limparMensagemRecuperacao = (area) => {
    if (!area) return;

    area.textContent = "";
    area.hidden = true;
};

//area de recuperar usuario

if (modalRecuperarAcesso) {

    const botaoRecuperarUsuario = document.getElementById("btn-recuperar-usuario");
    const botaoSolicitarRecuperacaoSenha = document.getElementById("btn-solicitar-recuperacao-senha");

    botaoRecuperarUsuario?.addEventListener("click", async () => {

        limparMensagemRecuperacao(mensagemRecuperarUsuario);

        if (!emailRecuperarUsuario.checkValidity()) {
            exibirMensagemRecuperacao(mensagemRecuperarUsuario, "Informe um endereço de e-mail válido.");
            emailRecuperarUsuario.focus();
            return;
        }

        try {
            await recuperarUsuario(emailRecuperarUsuario.value)

            window.fecharModal?.("modal-recuperar-acesso");

            window.showToast("[SUCESSO] verifique seu EMAIL", "success")

            preecherModalCheckEmail("msgRecuperarUsuario");

        } catch (error) {
            exibirMensagemRecuperacao(mensagemRecuperarUsuario, error.message);
            console.error("Erro ao tentar recuperar usuario", error)
            window.showToast("Erro ao tentar recuperar usuario", "error")
        }

    });

    botaoSolicitarRecuperacaoSenha?.addEventListener("click", async () => {
        limparMensagemRecuperacao(mensagemRecuperarSenha);

        if (!usuarioRecuperarSenha?.value.trim()) {
            exibirMensagemRecuperacao(mensagemRecuperarSenha, "Informe seu usuário ou e-mail.");
            usuarioRecuperarSenha?.focus();
            return;
        }

        let usuarioOuEmail = usuarioRecuperarSenha.value;

        try {

            const res = await solicitarCodigoRecuperarSenha(usuarioOuEmail)

            if (res) {
                emailSolicitanteRecuperarSenha = res.email
            }

            identificadorRecuperacaoSenha = usuarioOuEmail;

            focoRetornoRecuperacaoSenha = document.activeElement;

            window.fecharModal?.("modal-recuperar-acesso");

            preecherModalCheckEmail("msgRecuperarSenha");

            window.showToast("Codigo de recuperação enviado para seu email", "success")

        } catch (error) {
            console.error(error)
            exibirMensagemRecuperacao(mensagemRecuperarSenha, error.message);
            return window.showToast(error.message, "error");
        }
    });

    emailRecuperarUsuario?.addEventListener("input", () => {
        limparMensagemRecuperacao(mensagemRecuperarUsuario);
    });
    usuarioRecuperarSenha?.addEventListener("input", () => {
        limparMensagemRecuperacao(mensagemRecuperarSenha);
    });

    const aoFecharRecuperar = new MutationObserver(() => {
        if (modalRecuperarAcesso.classList.contains("show")) return;

        if (emailRecuperarUsuario) emailRecuperarUsuario.value = "";
        if (usuarioRecuperarSenha) usuarioRecuperarSenha.value = "";
        limparMensagemRecuperacao(mensagemRecuperarUsuario);
        limparMensagemRecuperacao(mensagemRecuperarSenha);
    });

    aoFecharRecuperar.observe(modalRecuperarAcesso, {
        attributes: true,
        attributeFilter: ["class"]
    });
}

//area de recuperar senha
const modalRecuperarSenha = document.getElementById("modal-recuperar-senha");

const camposCodigoRecuperacao = modalRecuperarSenha
    ? Array.from(modalRecuperarSenha.querySelectorAll(".codigo-digit"))
    : [];

const mensagemModalRecuperarSenha = document.getElementById("mensagem-modal-recuperar-senha");

const campoNovaSenhaRecuperacao = document.getElementById("NovaSenha");

const campoConfirmarSenhaRecuperacao = document.getElementById("ConfirmarNovaSenha");

const contadorExpiracao = document.getElementById("contador-expiracao");

let intervaloExpiracaoCodigo = null;
let expiracaoCodigo = 0;
let focoRetornoRecuperacaoSenha = null;
let identificadorRecuperacaoSenha = "";

const sincronizarIndicadorBloqueio = (campo) => {
    const campoSenha = campo.closest(".input-senha");
    const grupoCodigo = campo.closest(".codigo-inputs");
    const container = campoSenha || grupoCodigo;

    if (!container) return;

    const bloqueado = campoSenha
        ? campo.disabled
        : camposCodigoRecuperacao.every((input) => input.disabled);

    container.classList.toggle("campo-bloqueado", bloqueado);

    if (campoSenha) {
        const icone = campoSenha.querySelector(".toggle-senha");
        if (!icone) return;

        icone.classList.toggle("fa-lock", bloqueado);
        icone.classList.toggle("fa-solid", bloqueado);
        icone.classList.toggle("fa-eye", !bloqueado);
        icone.classList.toggle("fa-regular", !bloqueado);
        if (bloqueado) icone.classList.remove("fa-eye-slash");

        icone.setAttribute("aria-disabled", String(bloqueado));
        icone.tabIndex = bloqueado ? -1 : 0;
        icone.setAttribute("aria-label", bloqueado ? "Campo bloqueado" : "Mostrar senha");
        return;
    }

    let indicador = container.querySelector(".indicador-bloqueio");
    if (!indicador) {
        indicador = document.createElement("i");
        indicador.className = "fa-solid fa-lock indicador-bloqueio";
        indicador.setAttribute("aria-hidden", "true");
        container.append(indicador);
    }
};

const desabilitarCamposCodigo = (desabilitar) => {
    camposCodigoRecuperacao.forEach(campo => {
        campo.disabled = desabilitar;
        sincronizarIndicadorBloqueio(campo);
    });
};

const desabilitarCamposSenha = (desabilitar) => {

    [campoNovaSenhaRecuperacao, campoConfirmarSenhaRecuperacao].forEach((campo) => {
        if (!campo) return;
        campo.disabled = desabilitar;
        sincronizarIndicadorBloqueio(campo);
    });

};

desabilitarCamposCodigo(false);
desabilitarCamposSenha(true);

const notificarErroRecuperacaoSenha = (mensagem) => {
    if (typeof window.showToast === "function") {
        window.showToast(mensagem, "error");
    }

    exibirMensagemRecuperacao(mensagemModalRecuperarSenha, mensagem);
};

const atualizarContadorExpiracao = () => {
    const segundosRestantes = Math.max(0, Math.ceil((expiracaoCodigo - Date.now()) / 1000));
    const minutos = String(Math.floor(segundosRestantes / 60)).padStart(2, "0");
    const segundos = String(segundosRestantes % 60).padStart(2, "0");

    if (contadorExpiracao) {
        contadorExpiracao.querySelector("span").textContent = `${minutos}:${segundos}`;
    }

    if (segundosRestantes === 0) {
        window.clearInterval(intervaloExpiracaoCodigo);
        intervaloExpiracaoCodigo = null;
        window.showToast("O código expirou. Solicite um novo código.", "error");
    }
};

const iniciarContadorExpiracao = () => {

    window.clearInterval(intervaloExpiracaoCodigo);

    expiracaoCodigo = Date.now() + 15 * 60 * 1000;

    atualizarContadorExpiracao();

    intervaloExpiracaoCodigo = window.setInterval(atualizarContadorExpiracao, 1000);
};


const pararContador = () => {

    window.clearInterval(intervaloExpiracaoCodigo);

    intervaloExpiracaoCodigo = null;
    expiracaoCodigo = 0;

    if (contadorExpiracao) {
        contadorExpiracao.querySelector("span").textContent = "00:00";
    }

};

const limparModalRecuperarSenha = () => {
    window.clearInterval(intervaloExpiracaoCodigo);
    intervaloExpiracaoCodigo = null;
    expiracaoCodigo = 0;
    camposCodigoRecuperacao.forEach((campo) => {
        campo.value = "";
    });

    if (campoNovaSenhaRecuperacao) campoNovaSenhaRecuperacao.value = "";
    if (campoConfirmarSenhaRecuperacao) campoConfirmarSenhaRecuperacao.value = "";
    if (contadorExpiracao) {
        contadorExpiracao.querySelector("span").textContent = "02:00";
    }
    if (mensagemModalRecuperarSenha) limparMensagemRecuperacao(mensagemModalRecuperarSenha);
    definirEstadoBotaoReenviarCodigo(false);
    identificadorRecuperacaoSenha = "";
    modalRecuperarSenha?.querySelectorAll(".toggle-senha").forEach((icone) => {
        const campo = icone.parentElement?.querySelector("input");
        if (campo) campo.type = "password";
        icone.classList.remove("fa-eye-slash");
        icone.classList.add("fa-eye");
    });
};

const definirEstadoBotaoReenviarCodigo = (bloqueado) => {
    const botao = document.getElementById("btn-reenviar-codigo");
    if (!botao) return;

    botao.disabled = bloqueado;

    let icone = botao.querySelector(".icone-bloqueio-reenvio");
    if (bloqueado && !icone) {
        icone = document.createElement("i");
        icone.className = "fa-solid fa-lock icone-bloqueio-reenvio";
        icone.setAttribute("aria-hidden", "true");
        botao.prepend(icone);
    } else if (!bloqueado) {
        icone?.remove();
    }
};



const obterCodigoRecuperacao = () => {

    const camposCodigoRecuperacao = modalRecuperarSenha
        ? Array.from(modalRecuperarSenha.querySelectorAll(".codigo-digit"))
        : [];

    const todosPreenchidos = camposCodigoRecuperacao.every(campo => campo.value.trim() !== "");

    if (!todosPreenchidos) {
        return null
    }

    return camposCodigoRecuperacao.map(campo => campo.value).join("");

}

let validandoCodigo = false;

const enviarCodigoParaBackend = async () => {
    const codigo = obterCodigoRecuperacao();

    if (!codigo || validandoCodigo) return;

    validandoCodigo = true;

    try {
        const data = await validarCodigoRecuperarSenha(
            codigo,
            emailSolicitanteRecuperarSenha
        );

        tokenRecuperarSenha = data.tokenRecuperacao;

        desabilitarCamposCodigo(true);
        desabilitarCamposSenha(false);

        definirEstadoBotaoReenviarCodigo(true);
        window.showToast("Código validado com sucesso", "success");
        pararContador();

    } catch (error) {

        console.error(error);

        window.showToast(
            error.message || "Houve uma falha na validação do código",
            "error"
        );

    } finally {
        validandoCodigo = false;
    }
};

const senhaAtendeRequisitosRecuperacao = (senha) => (
    senha.length >= 6
    && /[A-Z]/.test(senha)
    && /\d/.test(senha)
    && /[^A-Za-z0-9\s]/.test(senha)
);

if (modalRecuperarSenha) {

    const grupoCodigo = document.getElementById("codigo-inputs");

    const botaoRedefinirSenha = document.getElementById("btn-recuperar-senha");

    const botaoReenviarCodigo = document.getElementById("btn-reenviar-codigo");

    grupoCodigo?.addEventListener("beforeinput", (event) => {
        if (event.data && /\D/.test(event.data) && event.inputType !== "insertFromPaste") {
            event.preventDefault();
        }
    });
    //enviar codigo para API
    grupoCodigo?.addEventListener("input", async (event) => {



        const campo = event.target.closest(".codigo-digit");
        if (!campo) return;

        const indice = camposCodigoRecuperacao.indexOf(campo);
        const digitos = campo.value.replace(/\D/g, "");
        campo.value = digitos.slice(-1);

        if (digitos.length > 1) {
            digitos.slice(0, camposCodigoRecuperacao.length - indice).split("").forEach((digito, posicao) => {
                camposCodigoRecuperacao[indice + posicao].value = digito;
            });
        }

        const proximoCampo = camposCodigoRecuperacao[Math.min(indice + Math.max(digitos.length, 1), camposCodigoRecuperacao.length - 1)];

        if (campo.value && proximoCampo !== campo) proximoCampo.focus();
        if (obterCodigoRecuperacao()) {
            await enviarCodigoParaBackend();
        }
    });

    grupoCodigo?.addEventListener("keydown", (event) => {
        const campo = event.target.closest(".codigo-digit");
        if (!campo || event.key !== "Backspace" || campo.value) return;

        const indice = camposCodigoRecuperacao.indexOf(campo);
        if (indice > 0) {
            event.preventDefault();
            camposCodigoRecuperacao[indice - 1].focus();
            camposCodigoRecuperacao[indice - 1].value = "";
        }
    });

    //enviar codigo para API
    grupoCodigo?.addEventListener("paste", async (event) => {
        const campo = event.target.closest(".codigo-digit");
        if (!campo) return;

        event.preventDefault();
        const indice = camposCodigoRecuperacao.indexOf(campo);
        const digitos = event.clipboardData.getData("text").replace(/\D/g, "")
            .slice(0, camposCodigoRecuperacao.length);
        const codigoCompleto = digitos.length === camposCodigoRecuperacao.length;
        const indiceInicial = codigoCompleto ? 0 : indice;

        if (codigoCompleto) {
            camposCodigoRecuperacao.forEach((input) => {
                input.value = "";
            });
        }

        digitos.split("").forEach((digito, posicao) => {
            const campoDestino = camposCodigoRecuperacao[indiceInicial + posicao];
            if (campoDestino) campoDestino.value = digito;
        });

        const foco = Math.min(indiceInicial + digitos.length, camposCodigoRecuperacao.length - 1);
        camposCodigoRecuperacao[foco].focus();

        if (obterCodigoRecuperacao()) {
            await enviarCodigoParaBackend();
        }

    });

    modalRecuperarSenha.addEventListener("click", (event) => {

        const iconeVisibilidade = event.target.closest(".toggle-senha");
        if (!iconeVisibilidade) return;

        const campo = iconeVisibilidade.parentElement?.querySelector("input");
        if (!campo || campo.disabled) return;

        campo.type = campo.type === "password" ? "text" : "password";
        iconeVisibilidade.classList.toggle("fa-eye");
        iconeVisibilidade.classList.toggle("fa-eye-slash");
        iconeVisibilidade.setAttribute(
            "aria-label",
            campo.type === "password" ? "Mostrar senha" : "Ocultar senha"
        );
    });

    modalRecuperarSenha.addEventListener("keydown", (event) => {
        const iconeVisibilidade = event.target.closest(".toggle-senha");
        if (!iconeVisibilidade || (event.key !== "Enter" && event.key !== " ")) return;

        event.preventDefault();
        iconeVisibilidade.click();
    });

    //enviar nova senha para a API
    botaoRedefinirSenha?.addEventListener("click", async () => {
        console.log("clicckou")
        if (!tokenRecuperarSenha) {
            window.alert("[ERRO] Voce não possui autorização para realizar esta operação, faça a validação do seu email e receba o codigo de autenticação")
        }

        limparMensagemRecuperacao(mensagemModalRecuperarSenha);

        const codigo = camposCodigoRecuperacao.map((campo) => campo.value).join("");

        const novaSenha = campoNovaSenhaRecuperacao?.value || "";

        const confirmarSenha = campoConfirmarSenhaRecuperacao?.value || "";

        if (codigo.length !== camposCodigoRecuperacao.length || !/^\d{6}$/.test(codigo)) {
            notificarErroRecuperacaoSenha("Informe os seis dígitos do código de verificação.");
            camposCodigoRecuperacao.find((campo) => !campo.value)?.focus();
            return;
        }

        if (!senhaAtendeRequisitosRecuperacao(novaSenha)) {
            notificarErroRecuperacaoSenha(
                "A nova senha deve ter no mínimo 6 caracteres, uma letra maiúscula, um número e um caractere especial."
            );
            campoNovaSenhaRecuperacao?.focus();
            return;
        }

        if (novaSenha !== confirmarSenha) {
            notificarErroRecuperacaoSenha("As senhas não conferem.");
            campoConfirmarSenhaRecuperacao?.focus();
            return;
        }

        try {

            await redefinirSenha(tokenRecuperarSenha, novaSenha);

            window.showToast("Senha alterada com sucesso", "success");

            limparModalRecuperarSenha();

            desabilitarCamposCodigo(false);

            desabilitarCamposSenha(true);

            window.fecharModal?.("modal-recuperar-senha");

        } catch (error) {

            console.error(error)
            notificarErroRecuperacaoSenha(error.message || "Houve uma falha ao redefinir a senha, tente novamente após 5 minutos");
        }

    });
    //solicitar um novo codigo
    botaoReenviarCodigo?.addEventListener("click", async () => {
        try {

            await solicitarCodigoRecuperarSenha(emailSolicitanteRecuperarSenha);
            iniciarContadorExpiracao();
            window.showToast("Codigo reenviado para o seu Email", "success")

        } catch (error) {
            console.error(error)
            notificarErroRecuperacaoSenha(error.message);
            window.showToast(error.message || "Não foi possivel reenviar um novo codigo, por favor valide seu email novamnete", "error")
        }
    });

    const observarEstadoModalRecuperarSenha = new MutationObserver(() => {
        if (modalRecuperarSenha.classList.contains("show")) {
            iniciarContadorExpiracao();
            camposCodigoRecuperacao[0]?.focus();
            return;
        }

        desabilitarCamposCodigo(false);
        desabilitarCamposSenha(true);

        limparModalRecuperarSenha();
        focoRetornoRecuperacaoSenha?.focus();
        focoRetornoRecuperacaoSenha = null;
    });

    observarEstadoModalRecuperarSenha.observe(modalRecuperarSenha, {
        attributes: true,
        attributeFilter: ["class"]
    });
}

// Ações para atualizar as informações cadastrais
const modalAtualizarInformacoes = document.getElementById("modal-atualizar-informacoes");
const formAtualizarInformacoes = document.getElementById("form-atualizar-informacoes");
const etapaAutenticacaoAtualizacao = document.getElementById("atualizar-etapa-autenticacao");

const definirEstadoAtualizacao = async (ativo) => {
    if (!formAtualizarInformacoes) return;

    [
        document.getElementById("AtualizarEmail"),
        document.getElementById("AtualizarNascimento"),
        document.getElementById("AtualizarNomeCompleto"),
        document.getElementById("BtnSalvarAtualizacao")
    ].forEach((campo) => {
        if (campo) campo.disabled = !ativo;
    });

    if (etapaAutenticacaoAtualizacao) {
        etapaAutenticacaoAtualizacao.classList.toggle("atualizar-etapa--validada", ativo);
    }
};

const limparFormularioAtualizacao = () => {
    if (!formAtualizarInformacoes) return;

    formAtualizarInformacoes.reset();
    restaurarVisibilidadeDasSenhas(formAtualizarInformacoes);
    definirEstadoAtualizacao(false);
};



const preencherCamposModalAtualizar = (nome, email, nascimento) => {

    if (!nome || !email || !nascimento) {
        return;
    }

    const form = formAtualizarInformacoes;

    form.querySelector("#AtualizarEmail").value = email;
    form.querySelector("#AtualizarNascimento").value = nascimento;
    form.querySelector("#AtualizarNomeCompleto").value = nome;


    definirEstadoAtualizacao(true);
};

//autenticar com token
const validarDadosAttInfo = async () => {

    const usuario = document.getElementById("AtualizarUsuario").value.trim();
    const senhaAtual = document.getElementById("AtualizarSenhaAtual").value;

    if (!usuario || !senhaAtual.trim()) {
        if (typeof window.showToast === "function") {
            window.showToast("Informe seu usuário e sua senha atual.", "error");
        }
        return;
    }

    try {

        const autenticacao = await autentincarDados(
            usuario,
            senhaAtual
        )

        tokenRecuperarSenhaRapido = autenticacao.tokenParaEnviar

        userIdModalAttInformacoes = autenticacao.dadosUsuario.id

        const nome = autenticacao.dadosUsuario.nome

        const email = autenticacao.dadosUsuario.email

        const dataBanco = autenticacao.dadosUsuario.data_nascimento

        const dataFormatada = dataBanco.split("T")[0]

        if (typeof window.showToast === "function") {
            window.showToast("[SUCESSO!] Usuário autenticado com sucesso", "success");
        }

        preencherCamposModalAtualizar(
            nome,
            email,
            dataFormatada
        )

    } catch (error) {
        console.error(error)
        return window.showToast(error.message, "error");
    }
}


const atualizarInformacoesUsuario = async () => {

    const form = formAtualizarInformacoes;
    const email = form.querySelector("#AtualizarEmail").value;
    const nascimento = form.querySelector("#AtualizarNascimento").value;
    const nome = form.querySelector("#AtualizarNomeCompleto").value;

    if (!userIdModalAttInformacoes) {
        console.log("Id do usario não informado")
        return;
    }

    if (!email || !nascimento || !nome) {
        if (typeof window.showToast === "function") {
            window.showToast("Preencha e-mail, nome completo e data de nascimento.", "error");
        }
        return;
    }

    if (!email.includes("@")) {
        if (typeof window.showToast === "function") {
            window.showToast("Informe um e-mail válido.", "error");
        }
        return;
    }

    try {

        const retorno = await atualizarInformacoes(
            tokenRecuperarSenhaRapido,
            userIdModalAttInformacoes,
            nome,
            email,
            nascimento
        )

        if (typeof window.showToast === "function") {
            window.showToast("Informações atualizadas com sucesso!", "success");
        }

        console.log(retorno.data)
        console.log(retorno)
        limparFormularioAtualizacao();

        if (typeof window.fecharModal === "function") {
            window.fecharModal("modal-atualizar-informacoes");
        }

    } catch (error) {
        console.error(error)
        return window.showToast(error.message, "error");
    }
}

const modalAttnformacoes = document.querySelector("#modal-atualizar-informacoes")
const formAttInformacoes = modalAttnformacoes.querySelector("#form-atualizar-informacoes")

const btnValidarAtualizarInformacoes = formAttInformacoes.querySelector("#BtnValidarAtualizacao")

btnValidarAtualizarInformacoes.addEventListener("click", async () => {
    await validarDadosAttInfo()
})

if (modalAtualizarInformacoes && formAtualizarInformacoes) {

    definirEstadoAtualizacao(false);

    const BtnSalvarAtualizacao = formAttInformacoes.querySelector("#BtnSalvarAtualizacao")

    if (BtnSalvarAtualizacao) {
        BtnSalvarAtualizacao.addEventListener("click", () => {
            console.log("click")
            atualizarInformacoesUsuario()
        })
    }

    formAtualizarInformacoes.addEventListener("keydown", (event) => {
        const icone = event.target.closest(".toggle-senha");
        if (!icone || (event.key !== "Enter" && event.key !== " ")) return;

        event.preventDefault();
        icone.click();
    });

    const aoFecharAtualizacao = new MutationObserver(() => {
        if (!modalAtualizarInformacoes.classList.contains("show")) {
            limparFormularioAtualizacao();
        }
    });

    aoFecharAtualizacao.observe(modalAtualizarInformacoes, {
        attributes: true,
        attributeFilter: ["class"]
    });
}

// Ações para mudar a senha do usuário autenticado
const modalMudarSenha = document.getElementById("modal-mudar-senha");
const formMudarSenha = document.getElementById("form-mudar-senha");
const etapaAutenticacaoMudarSenha = document.getElementById("mudar-senha-etapa-autenticacao");

const definirEstadoMudarSenha = (ativo) => {
    if (!formMudarSenha) return;

    [
        document.getElementById("MudarNovaSenha"),
        document.getElementById("MudarConfirmarSenha"),
        document.getElementById("BtnRedefinirMudarSenha")
    ].forEach((campo) => {
        if (campo) campo.disabled = !ativo;
    });

    if (etapaAutenticacaoMudarSenha) {
        etapaAutenticacaoMudarSenha.classList.toggle("atualizar-etapa--validada", ativo);
    }
};

const limparFormularioMudarSenha = () => {
    if (!formMudarSenha) return;

    formMudarSenha.reset();
    restaurarVisibilidadeDasSenhas(formMudarSenha);
    definirEstadoMudarSenha(false);
};

const validarDadosRedefinirSenha = async (usuario, senha) => {

    console.log(`USUARIO E SENHA RECEBIDOS /${usuario} ${senha}`)

    try {

        if (!usuario || !senha) {
            window.showToast("Preencha todos os campos", "error")
            return;
        }

        const usuarioAutenticado = await autentincarDados(
            usuario,
            senha
        )
        //aqui
        tokenRecuperarSenhaRapido = usuarioAutenticado.tokenParaEnviar
        userIdModalMudarSenha = usuarioAutenticado.dadosUsuario.id

        definirEstadoMudarSenha(true);
        window.showToast("[SUCESSO!] Usuário autenticado com sucesso", "success");

    } catch (error) {
        console.error("Erro ao validar suas informações", error)
        window.showToast(error.message || "Erro ao validar suas informações", "error")
    }

}

if (modalMudarSenha && formMudarSenha) {
    const botaoValidarMudarSenha = document.getElementById("BtnValidarMudarSenha");
    const botaoRedefinirMudarSenha = document.getElementById("BtnRedefinirMudarSenha");

    definirEstadoMudarSenha(false);

    formMudarSenha.addEventListener("keydown", (event) => {
        const icone = event.target.closest(".toggle-senha");
        if (!icone || (event.key !== "Enter" && event.key !== " ")) return;

        event.preventDefault();
        icone.click();
    });

    botaoValidarMudarSenha.addEventListener("click", async () => {
        const usuario = document.getElementById("MudarSenhaUsuario").value.trim();
        const senhaAtual = document.getElementById("MudarSenhaAtual").value;

        if (!usuario || !senhaAtual.trim()) {
            if (typeof window.showToast === "function") {
                window.showToast("Informe seu usuário e sua senha antiga.", "error");
            }
            return;
        }

        await validarDadosRedefinirSenha(usuario, senhaAtual);

    });

    botaoRedefinirMudarSenha.addEventListener("click", async () => {

        const novaSenha = document.getElementById("MudarNovaSenha").value;
        const confirmarSenha = document.getElementById("MudarConfirmarSenha").value;

        if (!novaSenha || !confirmarSenha) {
            if (typeof window.showToast === "function") {
                window.showToast("Informe a nova senha e sua confirmação.", "error");
            }
            return;
        }

        if (novaSenha !== confirmarSenha) {
            if (typeof window.showToast === "function") {
                window.showToast("As senhas não conferem.", "error");
            }
            return;
        }


        if (!senhaForte(novaSenha)) {
            return;
        };

        const retorno = await mudarSenha(
            userIdModalMudarSenha,
            novaSenha,
            tokenRecuperarSenhaRapido
        );

        console.log(retorno)

        if (typeof window.showToast === "function") {
            window.showToast("Senha redefinida com sucesso!", "success");
        }

        limparFormularioMudarSenha();

        if (typeof window.fecharModal === "function") {
            window.fecharModal("modal-mudar-senha");
        }
    });

    const aoFecharMudarSenha = new MutationObserver(() => {
        if (!modalMudarSenha.classList.contains("show")) {
            limparFormularioMudarSenha();
        }
    });

    aoFecharMudarSenha.observe(modalMudarSenha, {
        attributes: true,
        attributeFilter: ["class"]
    });
}

// Listagem usuarios do sistema
let usuariosSistema = []
const modalListaUsuarios = document.getElementById("modal-listar-usuarios");

const tabelaUsuarios = document.getElementById("lista-usuarios-sistema");

const buscaUsuarios = document.getElementById("busca-usuarios-sistema");

const quantidadeUsuarios = document.getElementById("quantidade-usuarios-sistema");

const paginaUsuariosAtual = document.getElementById("usuarios-pagina-atual");

const botaoPaginaUsuariosAnterior = document.getElementById("usuarios-pagina-anterior");

const botaoPaginaUsuariosProxima = document.getElementById("usuarios-pagina-proxima");

const tamanhoPaginaUsuarios = 6;

let paginaUsuarios = 1;
let usuarioSelecionadoParaAcao = null;

const obterUsuariosFiltrados = () => {
    const termo = buscaUsuarios.value.trim().toLocaleLowerCase("pt-BR");
    if (!termo) return usuariosSistema;

    return usuariosSistema.filter((usuario) =>
        [usuario.nome, usuario.usuario, usuario.email]
            .some((valor) => valor.toLocaleLowerCase("pt-BR").includes(termo))
    );
};

const criarBotaoAcao = (rotulo, acao, icone, usuario, classe = "") => {
    const botao = document.createElement("button");
    const elementoIcone = document.createElement("i");

    botao.type = "button";
    botao.className = `gestao-usuarios-acao ${classe}`.trim();
    botao.dataset.acaoUsuario = acao;
    botao.dataset.usuarioId = usuario.id;
    botao.setAttribute("aria-label", `${rotulo} ${usuario.nome}`);
    botao.title = rotulo;

    elementoIcone.className = icone;
    elementoIcone.setAttribute("aria-hidden", "true");
    botao.append(elementoIcone, document.createTextNode(rotulo));
    return botao;
};

const renderizarUsuariosSistema = () => {

    if (!tabelaUsuarios || !buscaUsuarios) return;

    const listaFiltrada = obterUsuariosFiltrados();

    const totalPaginas = Math.max(1, Math.ceil(listaFiltrada.length / tamanhoPaginaUsuarios));

    paginaUsuarios = Math.min(paginaUsuarios, totalPaginas);

    const inicio = (paginaUsuarios - 1) * tamanhoPaginaUsuarios;

    const usuariosExibidos = listaFiltrada.slice(inicio, inicio + tamanhoPaginaUsuarios);

    tabelaUsuarios.replaceChildren();

    if (usuariosExibidos.length === 0) {
        const linha = document.createElement("tr");
        const celula = document.createElement("td");

        celula.colSpan = 5;
        celula.className = "gestao-usuarios-sem-dados";
        celula.textContent = usuariosSistema.length
            ? "Nenhum usuário corresponde à busca."
            : "Nenhum usuário cadastrado.";
        linha.appendChild(celula);
        tabelaUsuarios.appendChild(linha);
    } else {
        usuariosExibidos.forEach((usuario) => {
            const linha = document.createElement("tr");
            const nome = document.createElement("td");
            const login = document.createElement("td");
            const email = document.createElement("td");
            const statusCelula = document.createElement("td");
            const acoes = document.createElement("td");
            const status = document.createElement("span");
            const grupoAcoes = document.createElement("div");

            nome.textContent = usuario.nome;
            login.textContent = usuario.usuario;
            email.textContent = usuario.email;
            status.className = `gestao-usuarios-status ${usuario.ativo ? "gestao-usuarios-status--ativo" : "gestao-usuarios-status--inativo"}`;
            status.textContent = usuario.ativo ? "Ativo" : "Inativo";
            statusCelula.appendChild(status);

            grupoAcoes.className = "gestao-usuarios-acoes-linha";
            grupoAcoes.appendChild(criarBotaoAcao(
                "Redefinir senha",
                "redefinir",
                "fa-solid fa-key",
                usuario
            ));

            grupoAcoes.appendChild(usuario.ativo
                ? criarBotaoAcao("Desativar", "desativar", "fa-solid fa-user-slash", usuario, "gestao-usuarios-acao--desativar")
                : criarBotaoAcao("Reativar", "reativar", "fa-solid fa-user-check", usuario, "gestao-usuarios-acao--reativar"));

            grupoAcoes.appendChild(criarBotaoAcao(
                "Excluir",
                "excluir",
                "fa-solid fa-trash",
                usuario,
                "gestao-usuarios-acao--excluir"
            ));

            acoes.appendChild(grupoAcoes);
            linha.append(nome, login, email, statusCelula, acoes);
            tabelaUsuarios.appendChild(linha);
        });
    }

    quantidadeUsuarios.textContent =
        `Exibindo ${usuariosExibidos.length} de ${listaFiltrada.length} usuários` +
        (listaFiltrada.length !== usuariosSistema.length
            ? ` (total cadastrado: ${usuariosSistema.length})`
            : "");
    paginaUsuariosAtual.textContent = String(paginaUsuarios);
    botaoPaginaUsuariosAnterior.disabled = paginaUsuarios === 1;
    botaoPaginaUsuariosProxima.disabled = paginaUsuarios === totalPaginas;
};

const encontrarUsuarioSistema = (id) => {
    return usuariosSistema.find((usuario) => usuario.id === Number(id));
}

const abrirModalAcaoUsuario = (modal, usuario) => {
    if (!modal || !usuario) return;

    usuarioSelecionadoParaAcao = usuario.id;
    modalListaUsuarios.classList.remove("show");
    modal.classList.add("show");
};

const fecharModalAcaoUsuario = (modal) => {
    if (typeof window.fecharModal === "function") {
        window.fecharModal(modal.id);
    } else {
        modal.classList.remove("show");
    }

    if (usuariosSistema.length) modalListaUsuarios.classList.add("show");
};

const abrirConfirmacaoUsuario = (usuario, acao) => {
    const dadosConfirmacao = {
        desativar: {
            modal: document.getElementById("modal-confirmar-desativacao-usuario"),
            descricao: document.getElementById("descricao-confirmar-desativacao"),
            mensagem: `O usuário ${usuario.nome} será desativado e não poderá utilizar o sistema até ser reativado.`
        },
        reativar: {
            modal: document.getElementById("modal-confirmar-reativacao-usuario"),
            descricao: document.getElementById("descricao-confirmar-reativacao"),
            mensagem: `O acesso de ${usuario.nome} será reativado.`
        },
        excluir: {
            modal: document.getElementById("modal-confirmar-exclusao-usuario"),
            descricao: document.getElementById("descricao-confirmar-exclusao"),
            mensagem: `A conta do usuário ${usuario.nome} será excluída permanentemente, assim como todos os registros vinculados a ela.\n\nEsta ação não poderá ser desfeita.\n\nTem certeza de que deseja continuar?`
        }
    }[acao];

    if (!dadosConfirmacao) return;
    dadosConfirmacao.descricao.textContent = dadosConfirmacao.mensagem;
    abrirModalAcaoUsuario(dadosConfirmacao.modal, usuario);
};

if (modalListaUsuarios && tabelaUsuarios) {
    renderizarUsuariosSistema();

    buscaUsuarios.addEventListener("input", () => {
        paginaUsuarios = 1;
        renderizarUsuariosSistema();
    });

    botaoPaginaUsuariosAnterior.addEventListener("click", () => {
        if (paginaUsuarios > 1) {
            paginaUsuarios -= 1;
            renderizarUsuariosSistema();
        }
    });

    botaoPaginaUsuariosProxima.addEventListener("click", () => {
        const totalPaginas = Math.ceil(obterUsuariosFiltrados().length / tamanhoPaginaUsuarios);
        if (paginaUsuarios < totalPaginas) {
            paginaUsuarios += 1;
            renderizarUsuariosSistema();
        }
    });


    tabelaUsuarios.addEventListener("click", (event) => {

        const botao = event.target.closest("[data-acao-usuario]");
        if (!botao) return;

        const usuario = encontrarUsuarioSistema(botao.dataset.usuarioId);

        if (!usuario) {
            if (typeof window.showToast === "function") {
                window.showToast("Não foi possível localizar o usuário selecionado.", "error");
            }
            return;
        }

        const acao = botao.dataset.acaoUsuario;

        if (acao === "redefinir") {

            const modalRedefinir = document.getElementById("modal-redefinir-senha-usuario");
            const formularioRedefinir = document.getElementById("form-redefinir-senha-usuario");

            formularioRedefinir.reset();

            document.getElementById("redefinir-senha-usuario-id").value = usuario.id;
            document.getElementById("redefinir-senha-usuario-nome").value = `${usuario.nome} (${usuario.usuario})`;

            restaurarVisibilidadeDasSenhas(formularioRedefinir);

            abrirModalAcaoUsuario(modalRedefinir, usuario);

            definirEstadoRedefinicaoUsuario(true);

            return;
        }

        abrirConfirmacaoUsuario(usuario, acao);
    });

    document.getElementById("btn-confirmar-desativacao-usuario").addEventListener("click", async () => {
        //desativar conta do usuario
        try {

            const usuario = encontrarUsuarioSistema(usuarioSelecionadoParaAcao);

            if (!usuario) return;

            usuario.ativo = false;

            await adminMudarStatusConta(
                usuario.id,
                "desativar"
            )

            renderizarUsuariosSistema();

            if (typeof window.showToast === "function") window.showToast("Usuário desativado com sucesso.", "success");

            fecharModalAcaoUsuario(document.getElementById("modal-confirmar-desativacao-usuario"));

        } catch (error) {
            console.log("Houve uma falha ao tentar desativar a conta deste usuario")
            window.showToast(error.message || "Houve uma falha ao tentar desativar a conta deste usuario", "error")
        }


    });

    document.getElementById("btn-confirmar-reativacao-usuario").addEventListener("click", async () => {

        try {

            const usuario = encontrarUsuarioSistema(usuarioSelecionadoParaAcao);

            if (!usuario) return;

            usuario.ativo = true;

            await adminMudarStatusConta(usuario.id, "reativar")

            renderizarUsuariosSistema();

            if (typeof window.showToast === "function") window.showToast("Usuário reativado com sucesso.", "success");

            fecharModalAcaoUsuario(document.getElementById("modal-confirmar-reativacao-usuario"));

        } catch (error) {

            console.error("Houve uma falha ao tentar reativar a conta deste usuario", error);

            if (typeof window.showToast === "function") window.showToast(error.message || "Houve uma falha ao tentar reativar a conta deste usuario", "error");

        }
    });

    document.getElementById("btn-confirmar-exclusao-usuario").addEventListener("click", async () => {

        try {

            const indiceUsuario = usuariosSistema.findIndex(
                (usuario) => usuario.id === usuarioSelecionadoParaAcao
            );

            if (indiceUsuario === -1) return;

            usuariosSistema.splice(indiceUsuario, 1);
            paginaUsuarios = Math.min(
                paginaUsuarios,
                Math.max(1, Math.ceil(obterUsuariosFiltrados().length / tamanhoPaginaUsuarios))
            );

            await adminExcluirContaUsuario(usuarioSelecionadoParaAcao)

            renderizarUsuariosSistema();

            if (typeof window.showToast === "function") window.showToast("Usuário excluído com sucesso.", "success");

            fecharModalAcaoUsuario(document.getElementById("modal-confirmar-exclusao-usuario"));

        } catch (error) {
            console.error(error.message || "Erro ao tentar excluir conta do usuario", error)
            window.showToast(error.message || "Erro ao tentar excluir conta do usuario", "error")
        }

    });


    document.querySelectorAll(
        "#modal-confirmar-desativacao-usuario, #modal-confirmar-reativacao-usuario, #modal-confirmar-exclusao-usuario"
    ).forEach((modalConfirmacao) => {
        const aoFecharConfirmacao = new MutationObserver(() => {
            if (!modalConfirmacao.classList.contains("show") && usuariosSistema.length) {
                modalListaUsuarios.classList.add("show");
            }
        });

        aoFecharConfirmacao.observe(modalConfirmacao, {
            attributes: true,
            attributeFilter: ["class"]
        });
    });

    const observerModalUsuarios = new MutationObserver(async () => {

        if (modalListaUsuarios.classList.contains("show")) {
            try {
                usuariosSistema = await adminListarUsuarios();

                renderizarUsuariosSistema();

            } catch (error) {
                console.error("Erro ao listar usuários:", error);
                window.showToast("Erro ao listar usuários do sistema", "error");
            }
        }

    });

    observerModalUsuarios.observe(modalListaUsuarios, {
        attributes: true,
        attributeFilter: ["class"]
    });

}

// Autenticação visual e redefinição da senha de outro usuário
const formRedefinirSenhaUsuario = document.getElementById("form-redefinir-senha-usuario");
const modalRedefinirSenhaUsuario = document.getElementById("modal-redefinir-senha-usuario");

const definirEstadoRedefinicaoUsuario = (ativo) => {
    if (!formRedefinirSenhaUsuario) return;

    [
        document.getElementById("redefinir-senha-nova"),
        document.getElementById("redefinir-senha-confirmacao"),
        document.getElementById("btn-confirmar-redefinicao-usuario")
    ].forEach((campo) => {
        if (campo) campo.disabled = !ativo;
    });
};



if (formRedefinirSenhaUsuario && modalRedefinirSenhaUsuario) {
    const botaoConfirmarRedefinicao = document.getElementById("btn-confirmar-redefinicao-usuario");

    definirEstadoRedefinicaoUsuario(false);

    formRedefinirSenhaUsuario.addEventListener("keydown", (event) => {
        const icone = event.target.closest(".toggle-senha");
        if (!icone || (event.key !== "Enter" && event.key !== " ")) return;

        event.preventDefault();
        icone.click();
    });

    botaoConfirmarRedefinicao.addEventListener("click", async () => {

        try {
            const senha = document.getElementById("redefinir-senha-nova").value;
            const confirmacao = document.getElementById("redefinir-senha-confirmacao").value;
            const usuarioId = document.getElementById("redefinir-senha-usuario-id").value;


            if (!encontrarUsuarioSistema(usuarioId)) {
                if (typeof window.showToast === "function") {
                    window.showToast("O usuário selecionado não está mais disponível.", "error");
                }
                return;
            }

            if (!senha || !confirmacao) {
                if (typeof window.showToast === "function") {
                    window.showToast("Informe a nova senha e sua confirmação.", "error");
                }
                return;
            }

            if (senha !== confirmacao) {
                if (typeof window.showToast === "function") {
                    window.showToast("As senhas não conferem.", "error");
                }
                return;
            }

            if (!senhaForte(senha)) {
                return;
            }

            formRedefinirSenhaUsuario.reset();

            restaurarVisibilidadeDasSenhas(formRedefinirSenhaUsuario);

            definirEstadoRedefinicaoUsuario(false);

            await adminMudarSenha(
                usuarioId,
                senha
            )

            if (typeof window.showToast === "function") {
                window.showToast("Senha redefinida com sucesso!", "success");
            }
            fecharModalAcaoUsuario(modalRedefinirSenhaUsuario);


        } catch (error) {
            console.error("Erro ao redefinir senha do usuario seleceionado", error);
            window.showToast(error.message || "Houve uma falha ao tentar redefinir a senha deste usuario", "error")
        }
    });

    const aoFecharRedefinicaoUsuario = new MutationObserver(() => {
        if (!modalRedefinirSenhaUsuario.classList.contains("show")) {
            formRedefinirSenhaUsuario.reset();
            restaurarVisibilidadeDasSenhas(formRedefinirSenhaUsuario);
            definirEstadoRedefinicaoUsuario(false);
            if (usuariosSistema.length) modalListaUsuarios.classList.add("show");
        }
    });

    aoFecharRedefinicaoUsuario.observe(modalRedefinirSenhaUsuario, {
        attributes: true,
        attributeFilter: ["class"]
    });
}
