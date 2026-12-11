import { Router } from "express";
import * as userController from '../controllers/user.controller.js'

const router = Router()

router.post('/register', userController.createUser)

router.post('/login', userController.searchUser)

router.post('/recover', userController.validateRecovery)

router.post('/recuperacao-usuario/solicitar', userController.recuperarUsuario)

router.post('/recuperar-usuario/confirmar', userController.confirmarRecuperarUsuario)

router.post('/recuperacao-senha/codigo', userController.solicitarCodigoRecuperacaoSenha)

router.post('/recuperacao-senha/autorizar', userController.autorizarTrocarSenha)    

router.post('/recuperacao-senha/redefinir', userController.redefinirSenha)

router.post('/validar', userController.validarDados)

router.put('/:userId', userController.mudarSenha)

router.put('/atualizar/:userId', userController.atualizarInformacoes)
//admin
router.patch('/admin/mudar-status/:usuarioId', userController.adminMudarStatusConta)

router.get('/', userController.adminListarTodosUsuarios)

router.patch('/admin/redefinir-senha/:userId', userController.adminRedefinirSenha)

router.delete('/admin/excluir-conta/:userId', userController.adminExcluirContaUsuario)

export default router 

