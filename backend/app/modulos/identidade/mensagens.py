from enum import Enum


class Message(Enum):
    """Textos mostrados ao usuário, em linguagem simples (RNF02)."""

    TELEFONE_INVALIDO = "Digite o número do celular com DDD. Exemplo: 61 99999-8888."
    PIN_INVALIDO = "O PIN deve ter de 4 a 6 números."
    TELEFONE_JA_CADASTRADO = (
        "Este celular já está cadastrado. Tente entrar na sua conta."
    )
    EMAIL_JA_CADASTRADO = "Este e-mail já está cadastrado. Tente entrar na sua conta."
    PIN_ERRADO = "Celular ou PIN errados. Confira e tente de novamente."
    CONTA_BLOQUEADA = (
        "Muitas tentativas erradas. Espere {segundos} segundos e tente de novo."
    )
    SESSAO_INVALIDA = "Sua sessão terminou. Entre de novo na sua conta."
    SO_TITULAR = "Só a dona ou o dono da conta pode fazer isso."
    ACESSO_REVOGADO = "Você não tem mais acesso a esta conta."
    CONVIDAR_A_SI_MESMO = "Você não pode convidar o seu próprio celular."
    CONVIDADO_SEM_CONTA = (
        "Esse celular ainda não tem conta no Vero. "
        "Peça para a pessoa se cadastrar e depois envie o convite."
    )
    CONVITE_JA_EXISTE = "Você já convidou essa pessoa."
    CONVITE_NAO_ENCONTRADO = "Convite não encontrado."
    BIOMETRIA_ATIVADA = "Pronto! Da próxima vez, você pode entrar com sua digital."
    BIOMETRIA_NAO_ATIVADA = (
        "A digital não está ativada para este celular. Entre com o PIN."
    )
    BIOMETRIA_RECUSADA = (
        "Não foi possível confirmar a digital. Tente de novo ou entre com o PIN."
    )
    BIOMETRIA_INDISPONIVEL = "A digital está indisponível agora. Entre com o PIN."
    CODIGO_FORMATO = "O código tem 6 números."
    CODIGO_ENVIADO = (
        "Se houver uma conta com este celular, enviamos um código para o e-mail "
        "cadastrado. Ele vale por {minutos} minutos."
    )
    ESPERE_NOVO_CODIGO = "Espere {segundos} segundos para pedir outro código."
    MUITOS_CODIGOS = "Você pediu muitos códigos. Tente de novo daqui a uma hora."
    CODIGO_ERRADO = "Código errado ou vencido. Confira ou peça um novo código."
    PIN_ATUAL_ERRADO = "O PIN atual está errado. Confira e tente de novo."
    RECUPERACAO_INDISPONIVEL = (
        "Não conseguimos enviar o código agora. Tente de novo em alguns minutos."
    )
    EMAIL_ASSUNTO = "Seu código para criar um novo PIN no Vero"
    EMAIL_CODIGO = (
        "Olá, {nome}!\n\n"
        "Seu código para criar um novo PIN é: {codigo}\n\n"
        "Ele vale por {minutos} minutos.\n\n"
        "Se não foi você que pediu, ignore este e-mail. Seu PIN continua o mesmo."
    )

    def __init__(self, message: str) -> None:
        self.message = message
