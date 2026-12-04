/** The setup flow's texts, by key. `session start` prints the same steps (src/setup/guide.ts). */
export const en = {
  "app.title": "Make your own Slack app",
  "app.intro":
    "Slack lets a program read your messages only through an app installed in your workspace. So you make a small app for slk yourself: it takes about three minutes, it belongs to you, and only you use it. Your messages and the token stay on this computer and go only to Slack. An app of your own also keeps Slack's full speed for reading history: Slack slows an app another company publishes outside its Marketplace to one read of 15 messages a minute.",
  "app.steps":
    "1. Sign in to Slack in your browser, in the workspace slk should read: [slack.com/signin](https://slack.com/signin)\n2. Open the link below. Slack opens **Create New App** with slk's settings already filled in.\n3. Choose your workspace in the list and click **Next** until you see **Create**, then click **Create**. You do not need to change anything on the way.\n4. Slack opens the app's **Basic Information** page. Its Client ID, Client Secret, Signing Secret and Verification Token are not needed: the token you need comes in the next step.",
  "app.link": "Create the app in Slack",
  "app.by-hand":
    "If the link does not open the form: go to [api.slack.com/apps](https://api.slack.com/apps), click **Create New App**, then **From a manifest**, choose your workspace, and replace the text there with [slk's manifest](https://github.com/WireCatLabs/slack-cli/blob/main/docs/slack-app-manifest.json): on that page, click **Copy raw file** (the button with two squares above the text) and paste.",
  "install.title": "Install the app and copy the token",
  "install.steps":
    "1. Open the app's settings page. You are on it right after making the app. Lost it? Open [api.slack.com/apps](https://api.slack.com/apps): it lists your apps. Click your app's name, **WireCat slk**.\n2. In the app's menu on the left, under **Features**, click **OAuth & Permissions**. The page's address looks like api.slack.com/apps/A0123456789/oauth or app.slack.com/app-settings/T0123456789/A0123456789/oauth.\n3. Click **Install to Workspace** (Slack may show your workspace's name in place of \"Workspace\"). Slack lists what slk may do as you: read and send messages, see people and files. Click **Allow**.\n4. You are back on **OAuth & Permissions**. Under **OAuth Tokens**, find **User OAuth Token**: it starts with `xoxp-`. It reads and writes as you, direct messages included. Click **Copy**.",
  "install.link": "Your Slack apps",
  "install.admin":
    "If the button reads **Request to install**, the workspace needs an admin to approve new apps. Send the request and wait: nothing else works around it. Once the admin approves it, open **OAuth & Permissions** again and click **Install to Workspace**.",
  "install.rotation":
    "Only an access token and a refresh token on the page, and the token starts with `xoxe.`? Token rotation is on for this app: Slack gives a token that expires in 12 hours, and slk cannot use it. Slack does not let you turn rotation off once it is on, so make a new app from the link in the previous step: rotation is off there.",
  "token.title": "Paste the token",
  "token.where":
    "Paste the **User OAuth Token** you copied. It works like a password to your Slack, so slk checks it with Slack and keeps it in your system keyring.",
  "token.label": "User OAuth Token",
  "token.hint": "Starts with `xoxp-`. Kept in your system keyring or, without one, in a file only you can read.",
  "token.bot":
    "Copy only the token that starts with `xoxp-`. slk refuses a bot token (`xoxb-`): a bot sees only the channels it was added to and never your direct messages.",
  "other.title": "Other ways to sign in",
  "other.body":
    "- **Bot token (`xoxb-`).** slk refuses it on purpose. A bot sees only the channels it was added to and never your direct messages, so it does not fit a personal inbox.\n- **Browser session token (`xoxc-` with the `d` cookie of a signed-in Slack tab).** It needs no app and no admin approval. slk does not take it: it is not an official Slack way to sign in, it can stop working whenever Slack changes its web app, it signs out with the browser session, and many companies' Slack rules forbid it.\n- **Admin approval.** If the workspace needs approval for new apps, the install step shows **Request to install**. Wait for an admin to approve it: nothing else works around it.",
  "check.title": "Checking the token",
  "check.body": "slk asks Slack whose the token is. It keeps the token only if Slack answers.",
  "failed.title": "The check did not pass",
  "failed.body":
    "Slack did not take the token, so nothing was saved. Copy the **User OAuth Token** again from **OAuth & Permissions** and check your internet connection.",
  "done.title": "Connected",
  "done.body": "The profile is ready. List your chats, then copy one into the local store to search it:",
}

export const ru: typeof en = {
  "app.title": "Создайте свое приложение Slack",
  "app.intro":
    "Slack дает программе читать ваши сообщения только через приложение, установленное в вашем рабочем пространстве. Поэтому вы создаете для slk небольшое приложение сами: это займет около трех минут, приложение принадлежит вам, и пользуетесь им только вы. Ваши сообщения и токен остаются на этом компьютере и уходят только в Slack. Свое приложение к тому же читает историю на полной скорости: приложение, которое другая компания публикует вне Slack Marketplace, Slack замедляет до одного чтения 15 сообщений в минуту.",
  "app.steps":
    "1. Войдите в Slack в браузере, в то рабочее пространство, которое slk будет читать: [slack.com/signin](https://slack.com/signin)\n2. Откройте ссылку ниже. Slack откроет **Create New App** с уже заполненными настройками slk.\n3. Выберите рабочее пространство в списке и нажимайте **Next**, пока не появится **Create**, затем нажмите **Create**. По пути ничего менять не нужно.\n4. Slack откроет страницу приложения **Basic Information**. Client ID, Client Secret, Signing Secret и Verification Token на ней не нужны: нужный токен появится на следующем шаге.",
  "app.link": "Создать приложение в Slack",
  "app.by-hand":
    "Если ссылка не открывает форму, перейдите на [api.slack.com/apps](https://api.slack.com/apps), нажмите **Create New App**, затем **From a manifest**, выберите рабочее пространство и замените текст там [манифестом slk](https://github.com/WireCatLabs/slack-cli/blob/main/docs/slack-app-manifest.json): на его странице нажмите **Copy raw file** (кнопка с двумя квадратами над текстом) и вставьте.",
  "install.title": "Установите приложение и скопируйте токен",
  "install.steps":
    "1. Откройте страницу настроек приложения. Сразу после создания вы уже на ней. Если страница потерялась, откройте [api.slack.com/apps](https://api.slack.com/apps): там список ваших приложений. Нажмите на название своего, **WireCat slk**.\n2. В меню приложения слева, в разделе **Features**, нажмите **OAuth & Permissions**. Адрес страницы выглядит так: api.slack.com/apps/A0123456789/oauth или app.slack.com/app-settings/T0123456789/A0123456789/oauth.\n3. Нажмите **Install to Workspace** (вместо «Workspace» Slack может показать название вашего пространства). Slack перечислит, что slk сможет делать от вашего имени: читать и отправлять сообщения, видеть людей и файлы. Нажмите **Allow**.\n4. Вы снова на **OAuth & Permissions**. В разделе **OAuth Tokens** найдите **User OAuth Token**: он начинается с `xoxp-`. Он читает и пишет от вашего имени, включая личные сообщения. Нажмите **Copy**.",
  "install.link": "Ваши приложения Slack",
  "install.admin":
    "Если на кнопке написано **Request to install**, новые приложения в этом пространстве одобряет администратор. Отправьте запрос и дождитесь ответа: обойти это нельзя. Когда администратор одобрит запрос, снова откройте **OAuth & Permissions** и нажмите **Install to Workspace**.",
  "install.rotation":
    "На странице только access token и refresh token, а токен начинается с `xoxe.`? У этого приложения включена ротация токенов: Slack выдает токен на 12 часов, и slk не может им пользоваться. Выключить ротацию после включения Slack не дает, поэтому создайте новое приложение по ссылке из предыдущего шага: там ротация выключена.",
  "token.title": "Вставьте токен",
  "token.where":
    "Вставьте скопированный **User OAuth Token**. Он работает как пароль к вашему Slack, поэтому slk проверяет его в Slack и хранит в системном хранилище ключей.",
  "token.label": "User OAuth Token",
  "token.hint":
    "Начинается с `xoxp-`. Хранится в системном хранилище ключей, а если его нет, в файле, который можете прочитать только вы.",
  "token.bot":
    "Копируйте только токен, который начинается с `xoxp-`. Токен бота (`xoxb-`) slk не принимает: бот видит только каналы, в которые его добавили, и никогда не видит ваши личные сообщения.",
  "other.title": "Другие способы входа",
  "other.body":
    "- **Токен бота (`xoxb-`).** slk не принимает его намеренно. Бот видит только каналы, в которые его добавили, и никогда не видит ваши личные сообщения, поэтому для личной переписки он не подходит.\n- **Токен сессии браузера (`xoxc-` вместе с cookie `d` из открытой вкладки Slack).** Ему не нужны ни приложение, ни одобрение администратора. slk его не принимает: это не официальный способ входа в Slack, он может перестать работать при любом изменении веб-версии Slack, он выходит из системы вместе с сессией браузера, и правила Slack во многих компаниях его запрещают.\n- **Одобрение администратора.** Если новые приложения в пространстве одобряет администратор, на шаге установки будет кнопка **Request to install**. Дождитесь одобрения: обойти его нельзя.",
  "check.title": "Проверка токена",
  "check.body": "slk спрашивает у Slack, чей это токен. Токен сохраняется, только если Slack ответил.",
  "failed.title": "Проверка не прошла",
  "failed.body":
    "Slack не принял токен, поэтому ничего не сохранено. Снова скопируйте **User OAuth Token** на странице **OAuth & Permissions** и проверьте подключение к интернету.",
  "done.title": "Подключено",
  "done.body":
    "Профиль готов. Посмотрите список чатов, затем скопируйте один в локальное хранилище, чтобы искать по нему:",
}

export const es: typeof en = {
  "app.title": "Crea tu propia app de Slack",
  "app.intro":
    "Slack solo deja que un programa lea tus mensajes a través de una app instalada en tu espacio de trabajo. Por eso creas tú mismo una pequeña app para slk: lleva unos tres minutos, es tuya y solo la usas tú. Tus mensajes y el token se quedan en este ordenador y solo van a Slack. Una app propia además lee el historial a toda velocidad: Slack limita una app que otra empresa publica fuera de su Marketplace a una lectura de 15 mensajes por minuto.",
  "app.steps":
    "1. Inicia sesión en Slack en el navegador, en el espacio de trabajo que slk debe leer: [slack.com/signin](https://slack.com/signin)\n2. Abre el enlace de abajo. Slack abre **Create New App** con los ajustes de slk ya rellenados.\n3. Elige tu espacio de trabajo en la lista y pulsa **Next** hasta que veas **Create**, luego pulsa **Create**. No hace falta cambiar nada por el camino.\n4. Slack abre la página **Basic Information** de la app. Su Client ID, Client Secret, Signing Secret y Verification Token no hacen falta: el token que necesitas llega en el siguiente paso.",
  "app.link": "Crear la app en Slack",
  "app.by-hand":
    "Si el enlace no abre el formulario, ve a [api.slack.com/apps](https://api.slack.com/apps), pulsa **Create New App**, luego **From a manifest**, elige tu espacio de trabajo y sustituye el texto por el [manifiesto de slk](https://github.com/WireCatLabs/slack-cli/blob/main/docs/slack-app-manifest.json): en esa página, pulsa **Copy raw file** (el botón con dos cuadrados encima del texto) y pégalo.",
  "install.title": "Instala la app y copia el token",
  "install.steps":
    "1. Abre la página de ajustes de la app. Justo después de crearla ya estás en ella. ¿La perdiste? Abre [api.slack.com/apps](https://api.slack.com/apps): ahí está la lista de tus apps. Pulsa el nombre de la tuya, **WireCat slk**.\n2. En el menú de la app a la izquierda, en **Features**, pulsa **OAuth & Permissions**. La dirección de la página se parece a api.slack.com/apps/A0123456789/oauth o app.slack.com/app-settings/T0123456789/A0123456789/oauth.\n3. Pulsa **Install to Workspace** (Slack puede mostrar el nombre de tu espacio en lugar de «Workspace»). Slack enumera lo que slk puede hacer como tú: leer y enviar mensajes, ver personas y archivos. Pulsa **Allow**.\n4. Vuelves a **OAuth & Permissions**. En **OAuth Tokens**, busca **User OAuth Token**: empieza por `xoxp-`. Lee y escribe como tú, también los mensajes directos. Pulsa **Copy**.",
  "install.link": "Tus apps de Slack",
  "install.admin":
    "Si el botón dice **Request to install**, en este espacio un administrador aprueba las apps nuevas. Envía la solicitud y espera: no hay otra forma de evitarlo. Cuando el administrador la apruebe, vuelve a abrir **OAuth & Permissions** y pulsa **Install to Workspace**.",
  "install.rotation":
    "¿Solo ves un access token y un refresh token, y el token empieza por `xoxe.`? Esta app tiene activada la rotación de tokens: Slack da un token que caduca en 12 horas, y slk no puede usarlo. Slack no deja desactivar la rotación una vez activada, así que crea una app nueva con el enlace del paso anterior: ahí la rotación está desactivada.",
  "token.title": "Pega el token",
  "token.where":
    "Pega el **User OAuth Token** que copiaste. Funciona como una contraseña de tu Slack, así que slk lo comprueba con Slack y lo guarda en el llavero del sistema.",
  "token.label": "User OAuth Token",
  "token.hint":
    "Empieza por `xoxp-`. Se guarda en el llavero del sistema o, si no hay, en un archivo que solo tú puedes leer.",
  "token.bot":
    "Copia solo el token que empieza por `xoxp-`. slk rechaza un token de bot (`xoxb-`): un bot solo ve los canales a los que lo añadieron y nunca tus mensajes directos.",
  "other.title": "Otras formas de iniciar sesión",
  "other.body":
    "- **Token de bot (`xoxb-`).** slk lo rechaza a propósito. Un bot solo ve los canales a los que lo añadieron y nunca tus mensajes directos, así que no sirve para una bandeja de entrada personal.\n- **Token de sesión del navegador (`xoxc-` con la cookie `d` de una pestaña de Slack con sesión iniciada).** No necesita app ni aprobación de un administrador. slk no lo acepta: no es una forma oficial de iniciar sesión en Slack, puede dejar de funcionar cada vez que Slack cambia su app web, se cierra con la sesión del navegador y las normas de Slack de muchas empresas lo prohíben.\n- **Aprobación de un administrador.** Si el espacio de trabajo exige aprobar las apps nuevas, el paso de instalación muestra **Request to install**. Espera a que un administrador la apruebe: no hay otra forma de evitarlo.",
  "check.title": "Comprobando el token",
  "check.body": "slk pregunta a Slack de quién es el token. Solo lo guarda si Slack responde.",
  "failed.title": "La comprobación no pasó",
  "failed.body":
    "Slack no aceptó el token, así que no se guardó nada. Vuelve a copiar el **User OAuth Token** en **OAuth & Permissions** y comprueba tu conexión a internet.",
  "done.title": "Conectado",
  "done.body": "El perfil está listo. Lista tus chats y luego copia uno al almacén local para buscar en él:",
}
