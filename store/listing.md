# Chrome Web Store listing copy

Everything the store dashboard asks for, in the order it asks for it. Character counts are
verified against the limits.

## Item name (from `_locales/`, not the dashboard)

The dashboard shows this name read-only. Edit `_locales/<lang>/messages.json` instead.

| Locale  | Name                              |
| ------- | --------------------------------- |
| `en`    | Gazpacho — Pomodoro Timer         |
| `zh_CN` | Gazpacho — 番茄钟计时器             |
| `zh_TW` | Gazpacho — 番茄鐘計時器             |
| `ja`    | Gazpacho — ポモドーロタイマー        |
| `ko`    | Gazpacho — 뽀모도로 타이머           |
| `es`    | Gazpacho — temporizador Pomodoro  |
| `pt_BR` | Gazpacho — timer Pomodoro         |
| `fr`    | Gazpacho — minuteur Pomodoro      |
| `de`    | Gazpacho — Pomodoro-Timer         |
| `ru`    | Gazpacho — таймер Помодоро        |

"Pomodoro" must stay in the English name: it is the query people actually type.
`npm run check` enforces that, along with the 75-character limit.

## Short description (from `_locales/`, 122 / 132)

Also read from `_locales/<lang>/messages.json`, key `appDescription`. The English value:

```
Free Pomodoro timer, a gentler Marinara alternative. No account, no ads. Countdown in the toolbar, history on your device.
```

The word "Marinara" earns its place: it is what people type when they want this kind of
timer. "Gentler" does more than set a tone. The long description spends more words on what
the extension refuses to build than on features, and the short line should not promise
something louder than that.

## Detailed description

```
Marinara is a tomato sauce. Gazpacho is a cold tomato soup. Same tomato, served cold.

Gazpacho is a free Pomodoro timer for Chrome. No account, no ads, no tracking, and no paywall: history and statistics are free, forever.

• 25/5/15 cycles by default, and you can change any of them. Focus, short break and long break go from 1 to 1440 minutes, and you decide how many focus sessions come before a long break.
• The countdown sits in the toolbar badge. You can see where you are without opening anything.
• Each focus session in the current cycle is a little tomato in the popup: finished ones fill in red, the ones still ahead stay a flat silhouette, and the session in progress gets a halo.
• Pause and resume work the way you expect. A paused timer never jumps to zero, and it never counts a session you did not finish.
• Tick sound and chimes are generated in the browser, so there are no audio files to download.
• History and statistics stay on your device. Export them to CSV or JSON whenever you like.
• Twelve interface languages, and you pick one yourself: English, 简体中文, 繁體中文, 日本語, 한국어, Español, Português (Brasil), Français, Deutsch, Русский, Italiano, Tiếng Việt.
• Dark mode follows your system theme.
• Keyboard shortcuts for start/pause, reset and skip.
• Settings sync across your Chrome installs through your own Google account. No server of ours is involved, and your history never syncs.

Permissions, and what each one is for:
• alarms, so a phase still ends on time after Chrome suspends the extension
• storage, for your settings and history on your own device
• notifications, to tell you when a session has ended
• offscreen, to play the tick and the chime, which Manifest V3 needs a hidden document for

That is the whole list. Gazpacho does not read your tabs or your browsing history, and nothing is uploaded.

Some things it does not do: streaks, badges, leaderboards. Those tend to make people watch the numbers instead of finishing the work. This is a timer, not a report card.

If it helps you lose focus a few times fewer, there is a tip jar on the About page. It is optional. The app works the same either way.

Open source (MIT): https://github.com/tan-yang/gazpacho
```

The description is 2203 characters against the 16000 limit, so there is room to grow later.
The section on what it refuses to build is deliberate: it is the one paragraph a competing
timer could not copy, and it is the same promise the options page makes.

## Category

`Productivity` — fall back to `Workflow & Planning` if that is not offered.

## Language

`English (United States)` in the dashboard's primary language field.

The extension localizes its item name and short description through `_locales/`, which is
what makes the store's language dropdown offer the other eleven locales. The in-app interface
language is a separate system; the two deliberately share no strings.

- **Item name** comes from `_locales/<lang>/messages.json` (`appName`) via
  `"name": "__MSG_appName__"`. Brand first, then the local word for the timer, so the name
  stays recognisable while still reading naturally in each language.
- **Short description** comes from `appDescription` in the same file. It is the field the
  store shows under the name, and it is capped at 132 characters in every locale.
- **Detailed description** is not in `_locales/`. It is entered per locale in the dashboard,
  using the blocks below.

Adding a locale means adding `_locales/<lang>/messages.json` and rebuilding. `npm run check`
fails if a locale folder is missing a message, if a description exceeds 132 characters, or if
the default-locale name loses the word "Pomodoro".

## Localized listings

Each block gives a short description and a detailed description, both under the store
limits (132 and 16000). The names here duplicate `_locales/<lang>/messages.json` and are
shown for reference only; edit the JSON files, not this list, when a name changes.

The English block is the source. The other languages were written for the language rather
than translated line by line, so they may reorder or merge sentences. Every claim is the
same in every language: same permissions, same defaults, same promises.

### 简体中文

Name:

```
Gazpacho — 番茄钟计时器
```

Short description:

```
免费的番茄钟。没有账号，没有广告，倒计时就在工具栏上，历史只存在你自己的电脑里。
```

Detailed description:

```
Marinara 是一种番茄酱，Gazpacho 是一碗冷番茄汤。同一颗番茄，换个吃法。

Gazpacho 是 Chrome 上的免费番茄钟。不要注册，没有广告，不埋点，也不设付费墙。历史和统计永远免费。

默认 25/5/15 的循环，每一项都能改。专注、短休息、长休息都可以设成 1 到 1440 分钟，几个专注之后进入长休息也由你定。

倒计时直接显示在工具栏的图标上。不用打开任何窗口，就知道还剩多久。

弹窗里当前循环的每个专注时段都是一颗小番茄：做完一颗就填满红色，正在做的那颗带一圈光晕。

暂停和继续是真的能用。暂停中的计时器不会突然归零，也不会把没做完的那一轮算成完成。

滴答声和提示音是浏览器现合成的，所以不必下载任何音频文件。

历史和统计都留在你自己的电脑上，想导出成 CSV 或 JSON，随时可以。

界面支持十二种语言，语言由你自己挑：English、简体中文、繁體中文、日本語、한국어、Español、Português (Brasil)、Français、Deutsch、Русский、Italiano、Tiếng Việt。

深色模式跟随系统。

开始/暂停、重置、跳过都有快捷键。

设置会通过你自己的 Google 账号在几台 Chrome 之间同步。我们不参与，历史也永远不会同步。

用到的权限，以及它们各自的作用：

alarms，让一个阶段在 Chrome 挂起扩展之后仍然准时结束

storage，把设置和历史存在你自己的设备上

notifications，在某个阶段结束时告诉你一声

offscreen，用来播滴答声和提示音，Manifest V3 下需要用一个隐藏页面

就这些。Gazpacho 不读你的标签页，也不读浏览历史，什么都不上传。

有几样东西它不做：连续打卡、成就徽章、排行榜。这些东西容易让人盯着数字，而不是把活干完。它是个计时器，不是成绩单。

如果它帮你少走了几次神，关于页里有一个打赏入口，完全自愿。给不给，用起来都一样。

开源（MIT）：https://github.com/tan-yang/gazpacho
```

### 繁體中文

Name:

```
Gazpacho — 番茄鐘計時器
```

Short description:

```
免費的番茄鐘。沒有帳號，沒有廣告，倒數就在工具列上，歷史只留在你自己的電腦裡。
```

Detailed description:

```
Marinara 是一種番茄醬，Gazpacho 是一碗冷番茄湯。同一顆番茄，換個吃法。

Gazpacho 是 Chrome 上的免費番茄鐘。不用註冊，沒有廣告，不追蹤，也沒有付費牆。歷史和統計永遠免費。

預設 25/5/15 的循環，每一項都能改。專注、短休息、長休息都可以設成 1 到 1440 分鐘，幾個專注之後進入長休息也由你決定。

倒數直接顯示在工具列的圖示上，不必開啟任何視窗，就知道還剩多久。

彈窗裡目前循環的每個專注時段都是一顆小番茄：做完一顆就填滿紅色，正在做的那顆帶一圈光暈。

暫停和繼續真的能用。暫停中的計時器不會突然歸零，也不會把沒做完的那一輪算成完成。

滴答聲和提示音由瀏覽器即時合成，不必下載任何音訊檔。

歷史和統計都留在你自己的電腦上，想匯出成 CSV 或 JSON，隨時可以。

介面支援十二種語言，語言由你自己挑：English、简体中文、繁體中文、日本語、한국어、Español、Português (Brasil)、Français、Deutsch、Русский、Italiano、Tiếng Việt。

深色模式跟隨系統。

開始/暫停、重設、跳過都有快速鍵。

設定會透過你自己的 Google 帳號在幾台 Chrome 之間同步。我們不參與，歷史也永遠不會同步。

用到的權限，以及各自的用途：

alarms，讓一個階段在 Chrome 暫停擴充功能後仍能準時結束

storage，把設定和歷史存在你自己的裝置上

notifications，在某個階段結束時通知你

offscreen，用來播放滴答聲和提示音，Manifest V3 下需要一個隱藏頁面

就這些。Gazpacho 不讀你的分頁，也不讀瀏覽記錄，什麼都不上傳。

有幾件事它不做：連續打卡、成就徽章、排行榜。這些東西容易讓人盯著數字，而不是把事做完。它是計時器，不是成績單。

如果它幫你少走了幾次神，關於頁裡有一個打賞入口，完全自願。給不給，用起來都一樣。

開源（MIT）：https://github.com/tan-yang/gazpacho
```

### 日本語

Name:

```
Gazpacho — ポモドーロタイマー
```

Short description:

```
無料のポモドーロタイマー。アカウント不要、広告なし。残り時間はツールバーに、履歴はあなたの端末に。
```

Detailed description:

```
Marinara はトマトソース。Gazpacho は冷たいトマトスープ。同じトマトを、冷やして出します。

Gazpacho は Chrome 用の無料ポモドーロタイマーです。登録も、広告も、追跡も、課金の壁もありません。履歴と統計はずっと無料です。

既定は 25/5/15 のサイクルで、どれも変更できます。集中、短い休憩、長い休憩はそれぞれ 1〜1440 分で設定でき、何回集中したら長い休憩にするかも決められます。

残り時間はツールバーのバッジに出ます。何も開かなくても、今どこにいるか分かります。

ポップアップでは、今のサイクルの集中セッションが小さなトマトで並びます。終えた分から赤く塗られ、進行中のものには光の輪が付きます。

一時停止と再開はちゃんと動きます。止めている間にゼロへ飛ぶことも、やり切っていない回を完了として数えることもありません。

秒針音とチャイムはブラウザが合成します。音声ファイルのダウンロードはありません。

履歴と統計はあなたの端末にだけ残ります。CSV や JSON への書き出しはいつでもできます。

UI は 12 言語。選ぶのはあなたです：English、简体中文、繁體中文、日本語、한국어、Español、Português (Brasil)、Français、Deutsch、Русский、Italiano、Tiếng Việt。

ダークモードはシステムの設定に従います。

開始/一時停止、リセット、スキップにはキーボードショートカットがあります。

設定はあなた自身の Google アカウントで Chrome 間を同期します。当方のサーバーは関与せず、履歴は同期されません。

使う権限と、その理由：

alarms は、Chrome が拡張機能を停止してもフェーズが時間どおりに終わるように

storage は、設定と履歴をあなたの端末に保存するため

notifications は、セッションが終わったことを知らせるため

offscreen は、秒針音とチャイムを鳴らすため。Manifest V3 では隠しページが必要です

権限はこれだけです。タブも閲覧履歴も読みません。何もアップロードしません。

やらないと決めていることもあります。連続記録、バッジ、ランキングです。こういうものは、仕事を終わらせるより数字を見させる傾向があります。これはタイマーで、成績表ではありません。

集中を少しでも守れたなら、About ページに投げ銭の窓口があります。もちろん任意です。入れても入れなくても、アプリの動きは同じです。

オープンソース（MIT）：https://github.com/tan-yang/gazpacho
```

### 한국어

Name:

```
Gazpacho — 뽀모도로 타이머
```

Short description:

```
무료 뽀모도로 타이머. 계정도 광고도 없습니다. 남은 시간은 툴바에, 기록은 당신의 기기에.
```

Detailed description:

```
Marinara는 토마토 소스, Gazpacho는 차가운 토마토 수프입니다. 같은 토마토를 차갑게 내놓았습니다.

Gazpacho는 Chrome용 무료 뽀모도로 타이머입니다. 가입도, 광고도, 추적도, 유료 장벽도 없습니다. 기록과 통계는 계속 무료입니다.

기본값은 25/5/15 주기이고, 셋 다 바꿀 수 있습니다. 집중, 짧은 휴식, 긴 휴식은 각각 1~1440분으로 설정할 수 있고, 집중 몇 번 뒤에 긴 휴식을 둘지도 직접 정합니다.

남은 시간은 툴바 배지에 표시됩니다. 아무것도 열지 않아도 지금 어디쯤인지 알 수 있습니다.

팝업에서 지금 사이클의 집중 세션은 작은 토마토로 표시됩니다. 끝낸 만큼 빨갛게 채워지고, 진행 중인 토마토에는 테두리 빛이 생깁니다.

일시정지와 재개는 제대로 동작합니다. 멈춰 둔 타이머가 갑자기 0으로 튀지도, 끝내지 않은 회차를 완료로 세지도 않습니다.

째깍 소리와 알림음은 브라우저에서 합성합니다. 내려받을 오디오 파일이 없습니다.

기록과 통계는 당신의 기기에만 남습니다. CSV나 JSON으로는 언제든 내보낼 수 있습니다.

UI는 12개 언어를 지원하고, 고르는 건 당신입니다: English, 简体中文, 繁體中文, 日本語, 한국어, Español, Português (Brasil), Français, Deutsch, Русский, Italiano, Tiếng Việt.

다크 모드는 시스템 설정을 따릅니다.

시작/일시정지, 초기화, 건너뛰기에 단축키가 있습니다.

설정은 당신의 Google 계정을 통해 Chrome 사이에서 동기화됩니다. 저희 서버는 관여하지 않고, 기록은 동기화되지 않습니다.

사용하는 권한과 그 이유:

alarms: Chrome이 확장 프로그램을 중단해도 단계가 제때 끝나도록

storage: 설정과 기록을 당신의 기기에 저장하려고

notifications: 세션이 끝났을 때 알려 주려고

offscreen: 째깍 소리와 알림음을 재생하려고. Manifest V3에서는 숨은 페이지가 필요합니다

권한은 이게 전부입니다. 탭도 방문 기록도 읽지 않고, 아무것도 업로드하지 않습니다.

일부러 만들지 않는 것도 있습니다. 연속 기록, 배지, 순위표입니다. 이런 것들은 일을 끝내기보다 숫자를 보게 만드는 경향이 있습니다. 이건 타이머지, 성적표가 아닙니다.

집중을 조금이라도 지켰다면 About 페이지에 후원 창구가 있습니다. 물론 선택입니다. 넣든 넣지 않든 앱은 똑같이 동작합니다.

오픈소스(MIT): https://github.com/tan-yang/gazpacho
```

### Español

Name:

```
Gazpacho — temporizador Pomodoro
```

Short description:

```
Temporizador Pomodoro gratis. Sin cuenta, sin anuncios. La cuenta atrás en la barra y el historial en tu equipo.
```

Detailed description:

```
La marinara es una salsa de tomate. El gazpacho es una sopa de tomate fría. El mismo tomate, servido frío.

Gazpacho es un temporizador Pomodoro gratuito para Chrome. Sin cuenta, sin anuncios, sin rastreo y sin muro de pago: el historial y las estadísticas son gratis para siempre.

Por defecto usa ciclos de 25/5/15, y puedes cambiar cualquiera de ellos. La concentración, el descanso corto y el largo van de 1 a 1440 minutos, y tú decides cuántas sesiones de concentración hay antes de un descanso largo.

La cuenta atrás se queda en el icono de la barra de herramientas. Sabes por dónde vas sin abrir nada.

En el popup, cada sesión de concentración del ciclo es un tomatito: los terminados se rellenan de rojo, los que aún quedan siguen en silueta, y el que está en curso lleva un halo.

La pausa y la reanudación funcionan como esperas. Un temporizador en pausa no salta a cero ni cuenta como terminada una sesión que no acabaste.

El tic tac y la campanilla se generan en el navegador, así que no hay archivos de audio que descargar.

El historial y las estadísticas se quedan en tu equipo. Puedes exportarlos a CSV o JSON cuando quieras.

Doce idiomas de interfaz, y eliges tú: English, 简体中文, 繁體中文, 日本語, 한국어, Español, Português (Brasil), Français, Deutsch, Русский, Italiano, Tiếng Việt.

El modo oscuro sigue el tema del sistema.

Hay atajos de teclado para empezar o pausar, reiniciar y saltar.

Los ajustes se sincronizan entre tus instalaciones de Chrome con tu propia cuenta de Google. Ningún servidor nuestro interviene, y el historial nunca se sincroniza.

Permisos, y para qué sirve cada uno:

alarms, para que una fase termine a tiempo aunque Chrome suspenda la extensión

storage, para tus ajustes y tu historial en tu propio equipo

notifications, para avisarte cuando termina una sesión

offscreen, para reproducir el tic tac y la campanilla, que en Manifest V3 necesitan un documento oculto

Eso es todo. Gazpacho no lee tus pestañas ni tu historial de navegación, y no sube nada.

Hay cosas que no hace: rachas, insignias, clasificaciones. Suelen hacer que la gente mire los números en vez de terminar el trabajo. Esto es un temporizador, no una libreta de notas.

Si te ayuda a distraerte un poco menos, en la página Acerca de hay un bote para propinas. Es opcional. La app funciona igual de las dos maneras.

Código abierto (MIT): https://github.com/tan-yang/gazpacho
```

### Português (Brasil)

Name:

```
Gazpacho — timer Pomodoro
```

Short description:

```
Timer Pomodoro grátis. Sem conta, sem anúncios. A contagem fica na barra e o histórico no seu aparelho.
```

Detailed description:

```
Marinara é um molho de tomate. Gazpacho é uma sopa de tomate fria. O mesmo tomate, servido gelado.

O Gazpacho é um timer Pomodoro gratuito para o Chrome. Sem conta, sem anúncios, sem rastreamento e sem paywall: o histórico e as estatísticas são grátis para sempre.

Por padrão são ciclos de 25/5/15, e você pode mudar qualquer um deles. Foco, pausa curta e pausa longa vão de 1 a 1440 minutos, e você decide quantas sessões de foco vêm antes de uma pausa longa.

A contagem fica no ícone da barra de ferramentas. Você vê onde está sem abrir nada.

No popup, cada sessão de foco do ciclo é um tomatinho: as concluídas ficam vermelhas e cheias, as que faltam continuam em silhueta, e a que está em andamento ganha um halo.

Pausar e continuar funcionam como se espera. Um timer pausado não pula para zero nem conta como concluída uma sessão que você não terminou.

O tique-taque e o sino são gerados no navegador, então não há arquivo de áudio para baixar.

O histórico e as estatísticas ficam no seu aparelho. Você exporta para CSV ou JSON quando quiser.

Doze idiomas de interface, e quem escolhe é você: English, 简体中文, 繁體中文, 日本語, 한국어, Español, Português (Brasil), Français, Deutsch, Русский, Italiano, Tiếng Việt.

O modo escuro acompanha o tema do sistema.

Há atalhos de teclado para iniciar ou pausar, reiniciar e pular.

As configurações sincronizam entre as suas instalações do Chrome pela sua própria conta do Google. Nenhum servidor nosso entra nisso, e o histórico nunca sincroniza.

Permissões, e para que serve cada uma:

alarms, para uma fase terminar na hora certa mesmo quando o Chrome suspende a extensão

storage, para as suas configurações e o seu histórico no seu próprio aparelho

notifications, para avisar quando uma sessão termina

offscreen, para tocar o tique-taque e o sino, que no Manifest V3 precisam de um documento oculto

É só isso. O Gazpacho não lê suas abas nem seu histórico de navegação, e não envia nada.

Tem coisas que ele não faz: sequências, medalhas, rankings. Costumam fazer as pessoas olharem para os números em vez de terminar o trabalho. Isto é um timer, não um boletim.

Se ele te ajudar a se distrair um pouco menos, a página Sobre tem um cantinho para gorjeta. É opcional. O app funciona igual dos dois jeitos.

Código aberto (MIT): https://github.com/tan-yang/gazpacho
```

### Français

Name:

```
Gazpacho — minuteur Pomodoro
```

Short description:

```
Minuteur Pomodoro gratuit. Sans compte, sans publicité. Le compte à rebours dans la barre, l’historique chez vous.
```

Detailed description:

```
La marinara est une sauce tomate. Le gazpacho est une soupe de tomate froide. La même tomate, servie fraîche.

Gazpacho est un minuteur Pomodoro gratuit pour Chrome. Sans compte, sans publicité, sans traçage et sans mur payant : l’historique et les statistiques restent gratuits, pour toujours.

Par défaut, les cycles sont de 25/5/15, et vous pouvez changer chacun d’eux. La concentration, la pause courte et la pause longue vont de 1 à 1440 minutes, et vous décidez combien de sessions de concentration précèdent une pause longue.

Le compte à rebours reste dans l’icône de la barre d’outils. Vous savez où vous en êtes sans rien ouvrir.

Dans le popup, chaque session de concentration du cycle est une petite tomate : les terminées se remplissent de rouge, les autres restent en silhouette, et celle en cours porte un halo.

La pause et la reprise fonctionnent comme prévu. Un minuteur en pause ne saute pas à zéro et ne compte pas comme terminée une session que vous n’avez pas finie.

Le tic-tac et le carillon sont générés par le navigateur : aucun fichier audio à télécharger.

L’historique et les statistiques restent sur votre appareil. Vous les exportez en CSV ou en JSON quand vous voulez.

Douze langues d’interface, et c’est vous qui choisissez : English, 简体中文, 繁體中文, 日本語, 한국어, Español, Português (Brasil), Français, Deutsch, Русский, Italiano, Tiếng Việt.

Le mode sombre suit le thème du système.

Des raccourcis clavier permettent de démarrer ou mettre en pause, réinitialiser et passer.

Les réglages se synchronisent entre vos installations de Chrome via votre propre compte Google. Aucun serveur de notre côté, et l’historique ne se synchronise jamais.

Les autorisations, et à quoi sert chacune :

alarms, pour qu’une phase se termine à l’heure même quand Chrome suspend l’extension

storage, pour vos réglages et votre historique sur votre appareil

notifications, pour vous prévenir quand une session se termine

offscreen, pour jouer le tic-tac et le carillon, qui ont besoin d’un document caché avec Manifest V3

C’est tout. Gazpacho ne lit ni vos onglets ni votre historique de navigation, et n’envoie rien.

Certaines choses sont volontairement absentes : séries de jours, badges, classements. Ils poussent souvent à regarder les chiffres plutôt qu’à finir le travail. C’est un minuteur, pas un bulletin de notes.

S’il vous aide à décrocher un peu moins souvent, la page À propos contient un pot à pourboire. C’est facultatif. L’application fonctionne pareil dans les deux cas.

Open source (MIT) : https://github.com/tan-yang/gazpacho
```

### Deutsch

Name:

```
Gazpacho — Pomodoro-Timer
```

Short description:

```
Kostenloser Pomodoro-Timer. Kein Konto, keine Werbung. Countdown in der Leiste, Verlauf auf deinem Gerät.
```

Detailed description:

```
Marinara ist eine Tomatensoße. Gazpacho ist eine kalte Tomatensuppe. Dieselbe Tomate, kalt serviert.

Gazpacho ist ein kostenloser Pomodoro-Timer für Chrome. Kein Konto, keine Werbung, kein Tracking und keine Bezahlschranke: Verlauf und Statistik bleiben für immer kostenlos.

Standardmäßig laufen die Zyklen mit 25/5/15, und du kannst jeden davon ändern. Fokus, kurze und lange Pause gehen von 1 bis 1440 Minuten, und du entscheidest, wie viele Fokussitzungen vor eine lange Pause kommen.

Der Countdown steht im Symbol der Symbolleiste. Du siehst, wo du bist, ohne etwas zu öffnen.

Im Popup ist jede Fokussitzung des aktuellen Zyklus eine kleine Tomate: erledigte werden rot gefüllt, die noch ausstehenden bleiben eine Silhouette, und die laufende bekommt einen Lichthof.

Pause und Fortsetzen funktionieren, wie man es erwartet. Ein pausierter Timer springt nicht auf null und zählt keine Sitzung als fertig, die du nicht beendet hast.

Tickgeräusch und Klang erzeugt der Browser selbst. Es gibt also keine Audiodateien zum Herunterladen.

Verlauf und Statistik bleiben auf deinem Gerät. Du kannst sie jederzeit als CSV oder JSON exportieren.

Zwölf Sprachen für die Oberfläche, und du wählst aus: English, 简体中文, 繁體中文, 日本語, 한국어, Español, Português (Brasil), Français, Deutsch, Русский, Italiano, Tiếng Việt.

Der Dunkelmodus folgt dem Systemdesign.

Für Start oder Pause, Zurücksetzen und Überspringen gibt es Tastenkürzel.

Die Einstellungen werden über dein eigenes Google-Konto zwischen deinen Chrome-Installationen abgeglichen. Kein Server von uns ist beteiligt, und der Verlauf wird nie abgeglichen.

Die Berechtigungen und wofür sie da sind:

alarms, damit eine Phase pünktlich endet, auch wenn Chrome die Erweiterung anhält

storage, für deine Einstellungen und deinen Verlauf auf deinem Gerät

notifications, um dich am Ende einer Sitzung zu benachrichtigen

offscreen, um Tickgeräusch und Klang abzuspielen, was unter Manifest V3 ein verstecktes Dokument braucht

Das ist die ganze Liste. Gazpacho liest weder deine Tabs noch deinen Browserverlauf, und nichts wird hochgeladen.

Manches macht es bewusst nicht: Serien, Abzeichen, Ranglisten. Sie verleiten oft dazu, auf die Zahlen zu schauen statt die Arbeit fertig zu machen. Das hier ist ein Timer, kein Zeugnis.

Wenn es dir hilft, dich ein paarmal weniger ablenken zu lassen, gibt es auf der Seite „Über“ einen Hut für Trinkgeld. Er ist freiwillig. Die App funktioniert in beiden Fällen gleich.

Open Source (MIT): https://github.com/tan-yang/gazpacho
```

### Русский

Name:

```
Gazpacho — таймер Помодоро
```

Short description:

```
Бесплатный таймер Помодоро. Без аккаунта и рекламы. Отсчёт в панели, история на вашем устройстве.
```

Detailed description:

```
Маринара это томатный соус, гаспачо это холодный томатный суп. Тот же помидор, только охлаждённый.

Gazpacho — бесплатный таймер Помодоро для Chrome. Без аккаунта, без рекламы, без слежки и без платного доступа: история и статистика бесплатны навсегда.

По умолчанию циклы 25/5/15, и любой из них можно изменить. Фокус, короткий и длинный перерыв настраиваются от 1 до 1440 минут, а сколько сеансов фокуса будет до длинного перерыва, решаете вы.

Отсчёт виден на значке в панели инструментов. Понятно, где вы находитесь, даже ничего не открывая.

В попапе каждая сессия концентрации текущего цикла — маленький помидор: завершённые заливаются красным, оставшиеся стоят силуэтом, а текущая обведена ореолом.

Пауза и продолжение работают как положено. Таймер на паузе не прыгает в ноль и не засчитывает как завершённый сеанс, который вы не доработали.

Тиканье и звонок синтезирует сам браузер, поэтому аудиофайлов для скачивания нет.

История и статистика остаются на вашем устройстве. Экспорт в CSV или JSON доступен в любой момент.

Двенадцать языков интерфейса, и выбираете вы: English, 简体中文, 繁體中文, 日本語, 한국어, Español, Português (Brasil), Français, Deutsch, Русский, Italiano, Tiếng Việt.

Тёмная тема следует настройке системы.

Для запуска и паузы, сброса и пропуска есть горячие клавиши.

Настройки синхронизируются между вашими установками Chrome через ваш собственный аккаунт Google. Наш сервер в этом не участвует, а история не синхронизируется никогда.

Разрешения и зачем каждое нужно:

alarms, чтобы этап заканчивался вовремя, даже если Chrome приостановил расширение

storage, для ваших настроек и истории на вашем устройстве

notifications, чтобы сообщить об окончании сеанса

offscreen, чтобы воспроизводить тиканье и звонок: в Manifest V3 для этого нужен скрытый документ

Это весь список. Gazpacho не читает ваши вкладки и историю браузера и ничего не отправляет.

Кое-чего он намеренно не делает: серии дней, значки, рейтинги. Из-за них люди чаще смотрят на цифры, чем доводят дело до конца. Это таймер, а не табель успеваемости.

Если он поможет вам отвлекаться чуть реже, на странице «О программе» есть банка для чаевых. Это по желанию. Приложение работает одинаково в любом случае.

Открытый исходный код (MIT): https://github.com/tan-yang/gazpacho
```

### Italiano

Name:

```
Gazpacho — Timer Pomodoro
```

Short description:

```
Timer Pomodoro gratuito, senza account e senza pubblicità. Conto alla rovescia nella barra, cronologia sul tuo dispositivo.
```

Detailed description:

```
Marinara è una salsa di pomodoro. Gazpacho è una zuppa fredda di pomodoro. Lo stesso pomodoro, servito freddo.

Gazpacho è un timer Pomodoro gratuito per Chrome. Niente account, niente pubblicità, niente tracciamento e nessun paywall: cronologia e statistiche sono gratuite, per sempre.

Di serie i cicli sono 25/5/15 e puoi cambiare ciascun valore. Concentrazione, pausa breve e pausa lunga vanno da 1 a 1440 minuti, e decidi tu quante sessioni di concentrazione precedono una pausa lunga.

Il conto alla rovescia sta nel badge della barra degli strumenti. Sai dove sei senza aprire nulla.

Nel popup ogni sessione di concentrazione del ciclo è un piccolo pomodoro: quelli finiti si riempiono di rosso, quelli ancora da fare restano una sagoma piatta, e la sessione in corso ha un alone.

Pausa e ripresa funzionano come ti aspetti. Un timer in pausa non salta a zero e non conta come completata una sessione che non hai finito.

Ticchettio e segnale sono generati dal browser: non c'è nessun file audio da scaricare.

Cronologia e statistiche restano sul tuo dispositivo. Le esporti in CSV o JSON quando vuoi.

Dodici lingue per l'interfaccia, e le scegli tu: English, 简体中文, 繁體中文, 日本語, 한국어, Español, Português (Brasil), Français, Deutsch, Русский, Italiano, Tiếng Việt.

Il tema scuro segue il sistema.

Scorciatoie da tastiera per avviare o mettere in pausa, azzerare e saltare una fase.

Le impostazioni si sincronizzano tra le tue installazioni di Chrome tramite il tuo account Google. Nessun nostro server è coinvolto e la cronologia non si sincronizza mai.

Permessi, e a cosa serve ciascuno:

alarms, perché una fase finisca in orario anche dopo che Chrome ha sospeso l'estensione

storage, per le tue impostazioni e la cronologia sul tuo dispositivo

notifications, per dirti quando una sessione è finita

offscreen, per riprodurre ticchettio e segnale, che in Manifest V3 richiede un documento nascosto

È tutta la lista. Gazpacho non legge le tue schede né la cronologia di navigazione, e non carica nulla online.

Alcune cose non le fa: serie di giorni, badge, classifiche. Tendono a far guardare i numeri invece di finire il lavoro. Questo è un timer, non una pagella.

Se ti aiuta a distrarti qualche volta in meno, nella pagina Informazioni c'è un barattolo per le mance. È facoltativo: senza, l'app funziona uguale.

Open source (MIT): https://github.com/tan-yang/gazpacho
```

### Tiếng Việt

Name:

```
Gazpacho — Đồng hồ Pomodoro
```

Short description:

```
Đồng hồ Pomodoro miễn phí, không tài khoản, không quảng cáo. Đếm ngược trên thanh công cụ, lịch sử trên máy bạn.
```

Detailed description:

```
Marinara là nước sốt cà chua. Gazpacho là món súp cà chua lạnh. Cùng một quả cà chua, ăn lạnh.

Gazpacho là đồng hồ Pomodoro miễn phí cho Chrome. Không tài khoản, không quảng cáo, không theo dõi và không có tường phí: lịch sử và thống kê miễn phí mãi mãi.

Mặc định chu kỳ là 25/5/15 và bạn có thể đổi từng mục. Tập trung, nghỉ ngắn và nghỉ dài từ 1 đến 1440 phút, và bạn quyết định bao nhiêu phiên tập trung trước một lần nghỉ dài.

Đồng hồ đếm ngược nằm ngay trên biểu tượng thanh công cụ. Bạn biết mình đang ở đâu mà không cần mở gì.

Trong popup, mỗi phiên tập trung của chu kỳ là một quả cà chua nhỏ: quả đã xong tô đỏ, quả chưa tới vẫn là bóng phẳng, và phiên đang chạy có một vòng sáng quanh nó.

Tạm dừng và tiếp tục hoạt động đúng như bạn mong đợi. Đồng hồ đang tạm dừng không nhảy về 0 và không tính là hoàn thành một phiên bạn chưa làm xong.

Tiếng tích tắc và chuông báo do trình duyệt tự tạo, nên không có tệp âm thanh nào phải tải về.

Lịch sử và thống kê nằm trên máy của bạn. Xuất ra CSV hoặc JSON bất cứ lúc nào.

Mười hai ngôn ngữ giao diện, và bạn tự chọn: English, 简体中文, 繁體中文, 日本語, 한국어, Español, Português (Brasil), Français, Deutsch, Русский, Italiano, Tiếng Việt.

Chế độ tối theo hệ thống.

Phím tắt để bắt đầu/tạm dừng, đặt lại và bỏ qua giai đoạn.

Cài đặt được đồng bộ giữa các bản Chrome qua tài khoản Google của chính bạn. Không có máy chủ nào của chúng tôi tham gia, và lịch sử không bao giờ được đồng bộ.

Các quyền và công dụng của từng quyền:

alarms, để một giai đoạn vẫn kết thúc đúng giờ sau khi Chrome tạm ngưng tiện ích

storage, cho cài đặt và lịch sử trên máy của bạn

notifications, để báo khi một phiên kết thúc

offscreen, để phát tiếng tích tắc và chuông, việc mà Manifest V3 cần một trang ẩn

Chỉ có vậy. Gazpacho không đọc thẻ hay lịch sử duyệt web của bạn, và không tải gì lên mạng.

Có những thứ nó không làm: chuỗi ngày liên tiếp, huy hiệu, bảng xếp hạng. Những thứ đó khiến người ta nhìn vào con số thay vì hoàn thành công việc. Đây là đồng hồ, không phải bảng điểm.

Nếu nó giúp bạn ít mất tập trung hơn vài lần, trang Giới thiệu có một hũ tip. Hoàn toàn tự nguyện: có hay không, ứng dụng vẫn như nhau.

Mã nguồn mở (MIT): https://github.com/tan-yang/gazpacho
```

## Keywords / search terms

```
pomodoro timer, marinara alternative, focus timer, tomato timer, study timer
```

## Screenshots

`store/screenshots/*.png`, all 1280x800, opaque 8-bit sRGB PNG (the store rejects 16-bit),
regenerated from the real extension with
`node tools/make-store-assets.mjs dist && node tools/compose-store-screenshots.mjs`.
The capture pins the UI language to English, so the screenshots match the listing below.

| File               | Shows                                          |
| ------------------ | ---------------------------------------------- |
| `1-popup.png`      | Running focus session with the dial and tomatoes |
| `2-settings.png`   | Intervals, sound and the language menu         |
| `3-history.png`    | History card with the 14-day chart and export  |
| `4-dark.png`       | The same popup in dark mode                    |

The About card's author notes and recipe are not in these screenshots on purpose. They are
an easter egg, and the listing above does not mention them.

## Promotional tile (440x280)

`store/promo-tile-440x280.png`, opaque 8-bit sRGB. Regenerate with
`node tools/make-promo-tile.mjs`. Optional in the dashboard, but it is the image shown
next to the listing in some store placements, and it was cheaper to make than to skip.

## Privacy policy URL

Required by the dashboard. Use the GitHub URL:

```
https://github.com/tan-yang/gazpacho/blob/main/PRIVACY.md
```

`PRIVACY.md` in the repo root covers storage locations, the four permissions, what is never
collected, and how a user deletes or exports everything.

## Privacy practices (dashboard questionnaire)

| Question                                     | Answer                                                                                                     |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Single purpose                               | A Pomodoro timer with free local history.                                                                  |
| `alarms` justification                       | Ring at the end of a phase even after Chrome suspends the service worker.                                  |
| `storage` justification                      | Store settings (synced) and session history (local only).                                                  |
| `notifications` justification                | Show a desktop notification when a focus session or break ends.                                            |
| `offscreen` justification                    | Play the tick sound and the phase-end chime from a hidden document; MV3 service workers cannot play audio. |
| Remote code                                  | No.                                                                                                        |
| Data collected                               | None. Nothing leaves the device; settings sync uses the user's own Chrome sync.                            |
| Data sold to third parties                   | No.                                                                                                        |
| Data used for purposes unrelated to the item | No.                                                                                                        |
| Data used to determine creditworthiness      | No.                                                                                                        |

## Single-purpose statement for review notes

> Gazpacho does one thing: it runs Pomodoro focus/break cycles and keeps a local record of
> completed focus sessions. Every permission supports that one function.

## Note to reviewers about the About page

The options page has a collapsed "Danger zone" section labelled as the author's notes. It
contains three things, none of which touches the timer:

- a note on why the extension is small, with optional tip links (Buy Me a Coffee, Ko-fi)
- links to two unrelated extensions by the same author, on the Chrome Web Store
- a gazpacho recipe, which is an easter egg that fits the name

Everything here is a plain outbound link. Nothing is gated, nothing asks for payment, and
the extension works the same without ever opening it. There is no remote code and no new
permission; the section only adds markup and image assets that ship inside the package.

## Trademark disclaimer

Included in the detailed description and the options page:

> Pomodoro® is a registered trademark of Francesco Cirillo. Gazpacho is not affiliated with,
> endorsed by, or sponsored by Francesco Cirillo.
