const fs = require("fs");
const path = require("path");

const jsonPath = path.resolve(__dirname, "../../src/data/instalacao.json");
const data = JSON.parse(fs.readFileSync(jsonPath, "utf8"));

const novosManuais = {
  OneDrive: [
    {
      id: 58,
      nome: "Reset do OneDrive via Linha de Comando (/reset)",
      descricao:
        "Este manual descreve o procedimento oficial da Microsoft para redefinir o aplicativo OneDrive quando a sincronização trava ou o ícone não abre. O processo não apaga seus arquivos locais.",
      passo_passo: [
        {
          passo: 1,
          titulo: "Abrir a caixa Executar",
          descricao:
            "Pressione as teclas 'Win + R' no teclado para abrir a janela Executar.",
        },
        {
          passo: 2,
          titulo: "Executar o comando de reset",
          descricao:
            "Digite '%localappdata%\\Microsoft\\OneDrive\\onedrive.exe /reset' e pressione Enter.",
        },
        {
          passo: 3,
          titulo: "Caminhos alternativos caso não encontre",
          descricao:
            "Se o Windows informar que não encontrou o arquivo, tente 'C:\\Program Files\\Microsoft OneDrive\\onedrive.exe /reset' ou 'C:\\Program Files (x86)\\Microsoft OneDrive\\onedrive.exe /reset'.",
        },
        {
          passo: 4,
          titulo: "Aguardar a reinicialização do OneDrive",
          descricao:
            "O ícone da nuvem na barra de tarefas desaparecerá e voltará em 1 ou 2 minutos. Caso não reapareça, abra o Menu Iniciar, digite 'OneDrive' e inicie manualmente.",
        },
      ],
    },
    {
      id: 59,
      nome: "Desvincular Conta e Limpar Credenciais em Cache do OneDrive",
      descricao:
        "Este manual orienta como desvincular o computador do OneDrive e limpar tokens e credenciais em cache no Windows para corrigir loops de login ou erros de autenticação.",
      passo_passo: [
        {
          passo: 1,
          titulo: "Desvincular o computador no OneDrive",
          descricao:
            "Clique no ícone da nuvem do OneDrive na barra de tarefas, acesse o ícone de engrenagem (Ajuda e Configurações) > 'Configurações' > aba 'Conta' e clique em 'Desvincular este computador'.",
        },
        {
          passo: 2,
          titulo: "Limpar arquivo de pré-configuração de login",
          descricao:
            "Pressione 'Win + R', acesse '%localappdata%\\Microsoft\\OneDrive\\settings' e exclua o arquivo 'PreSignInSettingsConfig.json' se existir.",
        },
        {
          passo: 3,
          titulo: "Remover credenciais em cache do Windows",
          descricao:
            "Abra o Menu Iniciar, digite 'Gerenciador de Credenciais', acesse 'Credenciais do Windows' e, em 'Credenciais Genéricas', remova entradas como 'OneDrive Cached Credential', 'OneAuth' ou 'MicrosoftOffice'.",
        },
        {
          passo: 4,
          titulo: "Entrar novamente na conta",
          descricao:
            "Abra o OneDrive pelo Menu Iniciar, faça login com a conta corporativa e, ao detectar a pasta existente, clique em 'Usar esta pasta' para retomar a sincronização.",
        },
      ],
    },
    {
      id: 60,
      nome: "Habilitar Arquivos Sob Demanda do OneDrive via Regedit",
      descricao:
        "Este manual orienta como habilitar ou corrigir a política Arquivos Sob Demanda (FilesOnDemandEnabled) no Editor do Registro para economizar espaço em disco.",
      passo_passo: [
        {
          passo: 1,
          titulo: "Abrir o Editor do Registro como Administrador",
          descricao:
            "Clique no Menu Iniciar, digite 'regedit', clique com o botão direito em 'Editor do Registro' e selecione 'Executar como administrador'.",
        },
        {
          passo: 2,
          titulo: "Navegar até a chave de políticas do OneDrive",
          descricao:
            "Acesse o caminho 'HKEY_LOCAL_MACHINE\\SOFTWARE\\Policies\\Microsoft\\OneDrive'. Caso a subchave não exista, crie as chaves correspondentes.",
        },
        {
          passo: 3,
          titulo: "Configurar o valor FilesOnDemandEnabled",
          descricao:
            "Crie ou edite o valor DWORD (32 bits) chamado 'FilesOnDemandEnabled' e defina os dados do valor como '1' (habilitado).",
        },
        {
          passo: 4,
          titulo: "Verificar o driver CldFlt e reiniciar",
          descricao:
            "Certifique-se de que o serviço 'CldFlt' (Windows Cloud Files Filter Driver) esteja com inicialização automática e reinicie o computador para aplicar a política.",
        },
      ],
    },
  ],
  Outlook: [
    {
      id: 61,
      nome: "Reparar Arquivo .PST com SCANPST.EXE ou Recriar .OST",
      descricao:
        "Este manual orienta como utilizar a Ferramenta de Reparo da Caixa de Entrada (SCANPST.EXE) para arquivos .pst corrompidos e o procedimento recomendado para arquivos .ost no Microsoft 365.",
      passo_passo: [
        {
          passo: 1,
          titulo: "Fechar o Outlook completamente",
          descricao:
            "Encerre o Outlook e verifique no Gerenciador de Tarefas se não há nenhum processo 'OUTLOOK.EXE' em execução.",
        },
        {
          passo: 2,
          titulo: "Atenção para contas Exchange / Microsoft 365 (.ost)",
          descricao:
            "Para arquivos '.ost' corrompidos, a recomendação oficial da Microsoft é fechar o Outlook, renomear ou excluir o arquivo '.ost' (em '%localappdata%\\Microsoft\\Outlook') e reabrir o Outlook para que ele baixe uma cópia limpa do servidor.",
        },
        {
          passo: 3,
          titulo: "Localizar o SCANPST.EXE para arquivos .pst",
          descricao:
            "Para arquivos '.pst', acesse 'C:\\Program Files\\Microsoft Office\\root\\Office16\\' (Office 64-bit) ou 'C:\\Program Files (x86)\\Microsoft Office\\root\\Office16\\' (Office 32-bit) e execute 'SCANPST.EXE'.",
        },
        {
          passo: 4,
          titulo: "Escanear e reparar com backup",
          descricao:
            "Clique em 'Procurar' para selecionar o arquivo '.pst', clique em 'Iniciar' e, caso encontre erros, mantenha a opção de backup marcada e clique em 'Reparar'.",
        },
      ],
    },
    {
      id: 62,
      nome: "Limpar Cache de Autocompletar (RoamCache) e Modo de Segurança",
      descricao:
        "Este manual orienta como iniciar o Outlook em Modo de Segurança para isolar suplementos com falha e limpar o cache de autocompletar (RoamCache) quando sugestões de e-mail estão corrompidas.",
      passo_passo: [
        {
          passo: 1,
          titulo: "Testar o Outlook em Modo de Segurança",
          descricao:
            "Pressione 'Win + R', digite 'outlook.exe /safe' e pressione Enter. Se o problema desaparecer, um suplemento COM de terceiros está causando a falha.",
        },
        {
          passo: 2,
          titulo: "Fechar o Outlook antes de limpar o cache",
          descricao:
            "Feche o Outlook completamente antes de manipular os arquivos de cache de autocompletar.",
        },
        {
          passo: 3,
          titulo: "Acessar a pasta RoamCache",
          descricao:
            "Pressione 'Win + R', digite '%localappdata%\\Microsoft\\Outlook\\RoamCache' e pressione Enter.",
        },
        {
          passo: 4,
          titulo: "Renomear o arquivo Stream_Autocomplete",
          descricao:
            "Localize os arquivos 'Stream_Autocomplete_*.dat', renomeie-os (adicionando '.old' ao final) e reabra o Outlook para recriar o cache limpo.",
        },
      ],
    },
    {
      id: 63,
      nome: "Corrigir Autodiscover e Autenticação Moderna via Regedit",
      descricao:
        "Este manual descreve as chaves de registro oficiais para corrigir loops de senha, falhas de MFA (EnableADAL) e redirecionamento indevido no Autodiscover (ExcludeExplicitO365Endpoint).",
      passo_passo: [
        {
          passo: 1,
          titulo: "Fechar o Outlook e abrir o Regedit",
          descricao:
            "Feche o Outlook, pressione 'Win + R', digite 'regedit' e pressione Enter.",
        },
        {
          passo: 2,
          titulo: "Habilitar Autenticação Moderna (EnableADAL)",
          descricao:
            "Navegue até 'HKEY_CURRENT_USER\\Software\\Microsoft\\Office\\16.0\\Common\\Identity', crie ou edite o valor DWORD (32 bits) 'EnableADAL' e defina como '1'.",
        },
        {
          passo: 3,
          titulo: "Corrigir redirecionamento de Autodiscover (se aplicável)",
          descricao:
            "Em ambientes híbridos ou Exchange local onde o Outlook tenta conectar indevidamente ao Microsoft 365, acesse 'HKEY_CURRENT_USER\\Software\\Microsoft\\Office\\16.0\\Outlook\\AutoDiscover' e defina o DWORD 'ExcludeExplicitO365Endpoint' como '1'.",
        },
        {
          passo: 4,
          titulo: "Reiniciar o Outlook",
          descricao:
            "Feche o Editor do Registro, reabra o Outlook e conclua a autenticação caso solicitado.",
        },
      ],
    },
  ],
  Vpn: [
    {
      id: 64,
      nome: "Corrigir Erro 809 em VPN L2TP/IPsec via Regedit",
      descricao:
        "Este manual apresenta a solução oficial da Microsoft para o Erro 809 ao conectar em VPN L2TP/IPsec quando o cliente e/ou servidor estão atrás de dispositivos NAT.",
      passo_passo: [
        {
          passo: 1,
          titulo: "Abrir o Prompt de Comando como Administrador",
          descricao:
            "Clique no Menu Iniciar, digite 'cmd', clique com o botão direito em 'Prompt de Comando' e selecione 'Executar como administrador'.",
        },
        {
          passo: 2,
          titulo: "Aplicar a chave AssumeUDPEncapsulationContextOnSendRule",
          descricao:
            "Execute o comando: 'REG ADD HKLM\\SYSTEM\\CurrentControlSet\\Services\\PolicyAgent /v AssumeUDPEncapsulationContextOnSendRule /t REG_DWORD /d 0x2 /f' e pressione Enter.",
        },
        {
          passo: 3,
          titulo: "Alternativa manual pelo Editor do Registro",
          descricao:
            "Caso prefira via interface gráfica, abra o 'regedit', navegue até 'HKEY_LOCAL_MACHINE\\SYSTEM\\CurrentControlSet\\Services\\PolicyAgent', crie o DWORD (32 bits) 'AssumeUDPEncapsulationContextOnSendRule' e defina o valor como '2'.",
        },
        {
          passo: 4,
          titulo: "Reiniciar o computador",
          descricao:
            "Reinicie o Windows obrigatoriamente para que a alteração no serviço PolicyAgent entre em vigor e teste a conexão VPN novamente.",
        },
      ],
    },
    {
      id: 65,
      nome: "Reset Completo da Pilha de Rede e Cache DNS (ipconfig e netsh)",
      descricao:
        "Este manual orienta como limpar o cache DNS, renovar o endereço IP e redefinir a pilha TCP/IP e o catálogo Winsock no Windows quando a VPN ou rede interna apresenta falhas de resolução.",
      passo_passo: [
        {
          passo: 1,
          titulo: "Abrir o Prompt de Comando como Administrador",
          descricao:
            "Pressione a tecla Windows, digite 'cmd', clique com o botão direito em 'Prompt de Comando' e selecione 'Executar como administrador'.",
        },
        {
          passo: 2,
          titulo: "Liberar IP, renovar e limpar cache DNS",
          descricao:
            "Execute os comandos na sequência: 'ipconfig /release', depois 'ipconfig /renew' e em seguida 'ipconfig /flushdns'.",
        },
        {
          passo: 3,
          titulo: "Redefinir pilha TCP/IP e Winsock",
          descricao:
            "Execute 'netsh int ip reset' e depois 'netsh winsock reset' para restaurar as configurações padrão de rede e soquetes do Windows.",
        },
        {
          passo: 4,
          titulo: "Reiniciar o computador",
          descricao:
            "Reinicie o equipamento para efetivar as redefinições de TCP/IP e Winsock e reconecte à rede ou VPN.",
        },
      ],
    },
  ],
  "Configurações": [
    {
      id: 66,
      nome: "Destravar Fila e Reiniciar Spooler de Impressão",
      descricao:
        "Este manual orienta como parar o serviço de Spooler de Impressão, limpar arquivos de impressão travados na fila e reiniciar o serviço no Windows.",
      passo_passo: [
        {
          passo: 1,
          titulo: "Abrir o Prompt de Comando como Administrador",
          descricao:
            "Clique no Menu Iniciar, digite 'cmd', clique com o botão direito em 'Prompt de Comando' e selecione 'Executar como administrador'.",
        },
        {
          passo: 2,
          titulo: "Parar o serviço Spooler",
          descricao: "Digite 'net stop spooler' e pressione Enter.",
        },
        {
          passo: 3,
          titulo: "Limpar os arquivos presos na fila",
          descricao:
            "Execute 'del %windir%\\system32\\spool\\printers\\*.* /q /s' (ou acesse 'C:\\Windows\\System32\\spool\\PRINTERS' e apague o conteúdo manualmente).",
        },
        {
          passo: 4,
          titulo: "Iniciar o serviço Spooler",
          descricao:
            "Digite 'net start spooler' e pressione Enter para normalizar o serviço de impressão.",
        },
      ],
    },
    {
      id: 67,
      nome: "Resetar Componentes do Windows Update Travado",
      descricao:
        "Este manual apresenta o procedimento oficial para reiniciar os serviços do Windows Update e limpar as pastas SoftwareDistribution e catroot2 quando atualizações ficam presas.",
      passo_passo: [
        {
          passo: 1,
          titulo: "Abrir o Prompt de Comando como Administrador",
          descricao:
            "Clique no Menu Iniciar, digite 'cmd', clique com o botão direito em 'Prompt de Comando' e selecione 'Executar como administrador'.",
        },
        {
          passo: 2,
          titulo: "Parar os serviços de atualização",
          descricao:
            "Execute cada comando pressionando Enter: 'net stop bits', 'net stop wuauserv', 'net stop cryptSvc' e 'net stop msiserver'.",
        },
        {
          passo: 3,
          titulo: "Renomear as pastas de cache do Windows Update",
          descricao:
            "Execute 'Ren C:\\Windows\\SoftwareDistribution SoftwareDistribution.old' e 'Ren C:\\Windows\\System32\\catroot2 Catroot2.old'.",
        },
        {
          passo: 4,
          titulo: "Reiniciar os serviços",
          descricao:
            "Inicie novamente os serviços executando: 'net start wuauserv', 'net start cryptSvc', 'net start bits' e 'net start msiserver'.",
        },
      ],
    },
    {
      id: 68,
      nome: "Reparar Imagem e Arquivos de Sistema do Windows (DISM e SFC)",
      descricao:
        "Este manual orienta como executar as ferramentas DISM e SFC na ordem oficial recomendada pela Microsoft para reparar arquivos corrompidos do Windows 10 e 11.",
      passo_passo: [
        {
          passo: 1,
          titulo: "Abrir o Prompt de Comando como Administrador",
          descricao:
            "Pesquise por 'cmd' no Menu Iniciar, clique com o botão direito em 'Prompt de Comando' e selecione 'Executar como administrador'.",
        },
        {
          passo: 2,
          titulo: "Executar o DISM para reparar a imagem",
          descricao:
            "Digite 'DISM.exe /Online /Cleanup-image /Restorehealth' e pressione Enter. Aguarde a conclusão (pode levar alguns minutos e utiliza o Windows Update).",
        },
        {
          passo: 3,
          titulo: "Executar o Verificador de Arquivos do Sistema (SFC)",
          descricao:
            "Após o DISM concluir com sucesso, execute 'sfc /scannow' e não feche a janela até atingir 100%.",
        },
        {
          passo: 4,
          titulo: "Conferir o resultado e reiniciar",
          descricao:
            "Verifique a mensagem final informando se violações de integridade foram reparadas e reinicie o computador.",
        },
      ],
    },
    {
      id: 69,
      nome: "Limpar Cache de Credenciais do Windows (Gerenciador e cmdkey)",
      descricao:
        "Este manual orienta como listar e remover credenciais antigas ou corrompidas salvas no Windows utilizando o Gerenciador de Credenciais ou o utilitário cmdkey.",
      passo_passo: [
        {
          passo: 1,
          titulo: "Via interface: Abrir o Gerenciador de Credenciais",
          descricao:
            "Pressione 'Win + R', digite 'control /name Microsoft.CredentialManager' e pressione Enter (ou pesquise 'Gerenciador de Credenciais' no Menu Iniciar).",
        },
        {
          passo: 2,
          titulo: "Remover credenciais antigas pela interface",
          descricao:
            "Acesse 'Credenciais do Windows', localize a entrada do servidor, pasta de rede ou aplicativo com erro de senha, expanda e clique em 'Remover'.",
        },
        {
          passo: 3,
          titulo: "Alternativa via linha de comando (cmdkey)",
          descricao:
            "No Prompt de Comando, execute 'cmdkey /list' para visualizar todas as credenciais salvas e identificar o nome exato do alvo (Target).",
        },
        {
          passo: 4,
          titulo: "Excluir uma credencial específica via cmdkey",
          descricao:
            "Execute 'cmdkey /delete:NomeDoAlvo' (substituindo pelo Target exibido na listagem) para remover a credencial em cache.",
        },
      ],
    },
  ],
  "Criando-User": [
    {
      id: 70,
      nome: "Forçar Atualização e Diagnosticar Políticas de Grupo (gpupdate e gpresult)",
      descricao:
        "Este manual orienta como forçar a reaplicação de GPOs na estação do usuário e gerar relatórios de diagnóstico para validar políticas aplicadas pelo Active Directory.",
      passo_passo: [
        {
          passo: 1,
          titulo: "Abrir o Prompt de Comando como Administrador",
          descricao:
            "Clique no Menu Iniciar, digite 'cmd', clique com o botão direito em 'Prompt de Comando' e selecione 'Executar como administrador'.",
        },
        {
          passo: 2,
          titulo: "Forçar a atualização das GPOs",
          descricao:
            "Execute 'gpupdate /force' para reaplicar as políticas de usuário e computador (use '/target:user' ou '/target:computer' se quiser restringir o escopo).",
        },
        {
          passo: 3,
          titulo: "Verificar resumo das políticas aplicadas",
          descricao:
            "Execute 'gpresult /r' para exibir no terminal quais GPOs foram aplicadas ao usuário e ao computador.",
        },
        {
          passo: 4,
          titulo: "Gerar relatório detalhado em HTML",
          descricao:
            "Para análise aprofundada de precedência e falhas, execute 'gpresult /h %Temp%\\gpresult.html' e abra o arquivo gerado no navegador.",
        },
      ],
    },
    {
      id: 71,
      nome: "Desbloquear Arquivos Abertos e Sessões SMB (fsmgmt.msc)",
      descricao:
        "Este manual orienta como encerrar arquivos presos ou sessões SMB ativas no servidor de arquivos usando o console Pastas Compartilhadas (fsmgmt.msc).",
      passo_passo: [
        {
          passo: 1,
          titulo: "Abrir o console Pastas Compartilhadas",
          descricao:
            "No servidor de arquivos (ou via Gerenciamento do Computador conectado ao servidor), pressione 'Win + R', digite 'fsmgmt.msc' e pressione Enter.",
        },
        {
          passo: 2,
          titulo: "Localizar e fechar um arquivo específico bloqueado",
          descricao:
            "Expanda 'Pastas Compartilhadas' > clique em 'Arquivos Abertos', localize o arquivo preso, clique com o botão direito e selecione 'Fechar Arquivo Aberto'.",
        },
        {
          passo: 3,
          titulo: "Encerrar uma sessão completa de usuário (se necessário)",
          descricao:
            "Caso seja necessário desconectar todas as conexões de um usuário ou estação, acesse 'Sessões', clique com o botão direito na sessão e selecione 'Fechar Sessão'.",
        },
        {
          passo: 4,
          titulo: "Cuidado antes de confirmar",
          descricao:
            "Confirme a ação apenas após validar com o usuário, pois o fechamento forçado interrompe imediatamente a conexão e pode descartar alterações não salvas.",
        },
      ],
    },
  ],
  "Instalacões": [
    {
      id: 72,
      nome: "Reparo Rápido e Reparo Online do Microsoft 365 / Office",
      descricao:
        "Este manual orienta como executar o Reparo Rápido ou o Reparo Online oficial do Microsoft 365 / Office no Windows 10 e 11 sem perder documentos ou configurações.",
      passo_passo: [
        {
          passo: 1,
          titulo: "Fechar todos os aplicativos do Office",
          descricao:
            "Feche Word, Excel, PowerPoint, Outlook e Teams antes de iniciar o reparo.",
        },
        {
          passo: 2,
          titulo: "Acessar a opção Modificar no Windows",
          descricao:
            "No Windows 11, clique com o botão direito no Iniciar > 'Aplicativos instalados' > três pontos (...) no Microsoft 365 > 'Modificar'. No Windows 10, acesse 'Aplicativos e Recursos' > selecione o Microsoft 365 > 'Modificar'.",
        },
        {
          passo: 3,
          titulo: "Escolher entre Reparo Rápido e Reparo Online",
          descricao:
            "Para falhas simples sem internet, selecione 'Reparo Rápido'. Para falhas persistentes ou aplicativos que não abrem, selecione 'Reparo Online' (recomendado; requer internet e reinstala os componentes mantendo as configurações).",
        },
        {
          passo: 4,
          titulo: "Concluir e reiniciar",
          descricao:
            "Clique em 'Reparar', siga as instruções na tela até o término e reinicie o computador antes de abrir os aplicativos novamente.",
        },
      ],
    },
    {
      id: 73,
      nome: "Instalar Certificado Digital (.pfx / .cer) via certmgr.msc",
      descricao:
        "Este manual orienta como importar corretamente certificados digitais pessoais (.pfx/.p12) e cadeias de Autoridade Certificadora (.cer/.crt) no Windows.",
      passo_passo: [
        {
          passo: 1,
          titulo: "Abrir o Gerenciador de Certificados adequado",
          descricao:
            "Pressione 'Win + R' e digite 'certmgr.msc' (para o usuário atual) ou 'certlm.msc' (para todos os usuários da máquina local).",
        },
        {
          passo: 2,
          titulo: "Escolher o repositório correto conforme o arquivo",
          descricao:
            "Para certificados pessoais com chave privada ('.pfx' ou '.p12'), expanda 'Pessoal' > 'Certificados'. Para cadeias públicas raiz ('.cer' ou '.crt'), expanda 'Autoridades de Certificação Raiz Confiáveis' > 'Certificados'.",
        },
        {
          passo: 3,
          titulo: "Iniciar o Assistente para Importação de Certificados",
          descricao:
            "Clique com o botão direito em 'Certificados' > 'Todas as Tarefas' > 'Importar...', clique em 'Avançar' e selecione o arquivo (altere o filtro de extensão caso procure '.pfx').",
        },
        {
          passo: 4,
          titulo: "Inserir senha (se .pfx) e concluir",
          descricao:
            "Se for um arquivo '.pfx', digite a senha do certificado, confirme o repositório de destino e clique em 'Concluir'.",
        },
      ],
    },
    {
      id: 74,
      nome: "Adicionar Sites na Lista de Exceções de Segurança do Java",
      descricao:
        "Este manual orienta como liberar URLs de sistemas internos ou governamentais bloqueados pelas políticas de segurança do Java através do Painel de Controle do Java.",
      passo_passo: [
        {
          passo: 1,
          titulo: "Abrir o Painel de Controle do Java",
          descricao:
            "Abra o Menu Iniciar, digite 'Configure Java' e pressione Enter (ou acesse pelo Painel de Controle clássico > 'Java').",
        },
        {
          passo: 2,
          titulo: "Acessar a aba Segurança",
          descricao:
            "Clique na aba 'Segurança', confirme que a opção 'Ativar conteúdo Java no browser' está marcada e clique em 'Editar Lista de Sites...'.",
        },
        {
          passo: 3,
          titulo: "Adicionar a URL do sistema",
          descricao:
            "Clique em 'Adicionar', informe a URL completa com protocolo ('https://' ou 'http://', sem usar curingas como '*') e clique em 'OK'.",
        },
        {
          passo: 4,
          titulo: "Salvar e reiniciar o navegador",
          descricao:
            "Confirme eventuais avisos clicando em 'Continuar', clique em 'OK' para fechar o painel do Java e reinicie o navegador antes de testar o acesso.",
        },
      ],
    },
  ],
};

let adicionados = 0;
for (const [categoria, lista] of Object.entries(novosManuais)) {
  if (!Array.isArray(data[categoria])) {
    throw new Error(`Categoria ausente em instalacao.json: ${categoria}`);
  }
  const existingIds = new Set(data[categoria].map((m) => m.id));
  for (const manual of lista) {
    if (!existingIds.has(manual.id)) {
      data[categoria].push(manual);
      adicionados++;
    }
  }
}

fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2) + "\n", "utf8");
console.log(`Inseridos ${adicionados} novos manuais em src/data/instalacao.json.`);
