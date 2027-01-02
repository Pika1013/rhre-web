// 更新内容（新しい版を先頭に）。版を上げるたびに、ここの先頭に日本語（ja）と英語（en）で足す。
// v1.13.0 からは、ほかの画面の言語（'zh-Hant'・ko・es・fr・de）でも書く（書いていない版は英語で出る）。
// アップデートのあとに開くと「アップデートしました！」のお知らせが出て、前に見た版より新しい分を見せる。
// 使う人に向けた短い言葉で書く。隠し機能は書かない
export const CHANGELOG = [
  {
    v: '1.57.2', date: '2027-01-02',
    ja: [
      "みんなで編集の「チャットの音」で、チャットが続けて届いたときも、1 つずつ音が鳴るようにしました。",
    ],
    en: [
      "With \"Chat sound\" in co-editing rooms, a sound now plays for every message, even when several arrive in a row.",
    ],
    "zh-Hant": [
      "共同編輯的「聊天的聲音」，現在即使聊天訊息接連傳來，也會每則都響一次。",
    ],
    ko: [
      "함께 편집하기의 \"채팅 소리\"가, 채팅이 연달아 도착해도 하나씩 울리게 했어요.",
    ],
    es: [
      "Con \"Sonido del chat\" en las salas de edición conjunta, ahora suena con cada mensaje, aunque lleguen varios seguidos.",
    ],
    fr: [
      "Avec « Son du chat » dans les salons d'édition à plusieurs, un son retentit maintenant pour chaque message, même quand plusieurs arrivent à la suite.",
    ],
    de: [
      "Mit „Chat-Ton“ in Räumen zum gemeinsamen Bearbeiten ertönt jetzt bei jeder Nachricht ein Ton, auch wenn mehrere direkt hintereinander ankommen.",
    ],
  },
  {
    v: '1.57.1', date: '2027-01-02',
    ja: [
      "みんなで編集の「チャットの音」で、ゲームを選ぶ画面の「その他」と同じ音（カウントイン・Extra Sound Effects）も選べるようにしました。言葉ちがいで同じ名前のゲームは、名前のあとに言葉（English など）を出して見分けられるようにしました。",
    ],
    en: [
      "In \"Chat sound\", you can now also pick the sounds from the \"Other\" tab of the game picker (Count-Ins and Extra Sound Effects). Games that share a name in different languages now show the language after the name (English and so on).",
    ],
    "zh-Hant": [
      "在「聊天的聲音」裡，現在也能選選遊戲畫面「其他」裡的聲音（Count-Ins、Extra Sound Effects）了。不同語言但同名的遊戲，會在名字後面標出語言（English 等），方便分辨。",
    ],
    ko: [
      "\"채팅 소리\"에서 게임 고르는 화면의 \"기타\"에 있는 소리(Count-Ins, Extra Sound Effects)도 고를 수 있게 했어요. 언어만 다르고 이름이 같은 게임은 이름 뒤에 언어(English 등)를 붙여 구별할 수 있게 했어요.",
    ],
    es: [
      "En \"Sonido del chat\" ahora también puedes elegir los sonidos de la pestaña \"Otros\" del selector de juegos (Count-Ins y Extra Sound Effects). Los juegos con el mismo nombre en distintos idiomas muestran ahora el idioma tras el nombre (English, etc.).",
    ],
    fr: [
      "Dans « Son du chat », vous pouvez maintenant choisir aussi les sons de l'onglet « Autres » du choix des jeux (Count-Ins et Extra Sound Effects). Les jeux qui portent le même nom dans plusieurs langues affichent maintenant la langue après le nom (English, etc.).",
    ],
    de: [
      "Unter „Chat-Ton“ kannst du jetzt auch die Sounds aus dem Tab „Sonstige“ der Spielauswahl wählen (Count-Ins und Extra Sound Effects). Spiele mit gleichem Namen in verschiedenen Sprachen zeigen jetzt die Sprache hinter dem Namen (English usw.).",
    ],
  },
  {
    v: '1.57.0', date: '2027-01-02',
    ja: [
      "裏拍で鳴るメトロノームを足しました。メトロノームのボタンを長押しすると、フリック入力のように左右に四角が出ます。左へ滑らせて離すと表拍、右へ滑らせて離すと裏拍になります（メトロノームも入ります）。裏拍のときは、ボタンが紫になります。",
      "いくつかのブロックを選んでいるときも、編集バーの「…」の「分解」で、まとめて分けられるようになりました（分けられないブロックはそのまま残ります）。",
      "みんなで編集で、ほかの人のチャットが届いたときに音を鳴らせるようにしました。設定の「編集画面」の「チャットの音」で、短い機械音か、リズム天国の効果音を選べます（ミニゲームを選んでから、そのゲームの効果音を選びます。選ぶとその場で鳴ります）。はじめは鳴りません。",
    ],
    en: [
      "Added an off-beat metronome. Press and hold the metronome button to show squares on its left and right, like flick typing on a phone keyboard. Slide left and let go for on-beat, or right for off-beat (this also turns the metronome on). The button turns purple while it is on the off-beat.",
      "You can now split several selected blocks at once with \"Split\" in the edit bar's \"…\" (blocks that can't be split stay as they are).",
      "In co-editing rooms, you can now have a sound play when someone else's chat message arrives. Under \"Chat sound\" in Settings → Editor, choose a short beep or a Rhythm Heaven sound (choose a minigame, then one of its sounds; it plays as you choose). It's off at first.",
    ],
    "zh-Hant": [
      "新增了在反拍響的節拍器。長按節拍器按鈕，左右會像注音的滑動輸入一樣出現方塊。往左滑再放開是正拍，往右滑再放開是反拍（節拍器也會打開）。反拍時按鈕會變成紫色。",
      "選了好幾個方塊時，也能用編輯列「…」裡的「拆分」一次分開了（不能分開的方塊會保持原樣）。",
      "在共同編輯的房間裡，現在可以讓別人的聊天訊息傳來時發出聲音了。在設定的「編輯畫面」的「聊天的聲音」裡，可以選短短的嗶聲，或節奏天國的音效（先選迷你遊戲，再選那個遊戲的音效。選了就會馬上響）。一開始不會響。",
    ],
    ko: [
      "엇박에 울리는 메트로놈을 추가했어요. 메트로놈 버튼을 길게 누르면 플릭 입력처럼 좌우에 네모가 나와요. 왼쪽으로 밀고 떼면 정박, 오른쪽으로 밀고 떼면 엇박이 돼요(메트로놈도 켜져요). 엇박일 때는 버튼이 보라색이 돼요.",
      "블록을 여러 개 골랐을 때도 편집 바의 \"…\"에 있는 \"나누기\"로 한꺼번에 나눌 수 있게 했어요(나눌 수 없는 블록은 그대로 남아요).",
      "함께 편집하는 방에서 다른 사람의 채팅이 도착했을 때 소리가 나게 할 수 있어요. 설정의 \"편집 화면\"에 있는 \"채팅 소리\"에서 짧은 삐 소리나 리듬 세상 효과음을 고를 수 있어요(미니게임을 고른 다음 그 게임의 효과음을 골라요. 고르면 바로 울려요). 처음에는 나지 않아요.",
    ],
    es: [
      "Se añadió un metrónomo a contratiempo. Mantén pulsado el botón del metrónomo y aparecerán cuadros a su izquierda y derecha, como al escribir deslizando en un teclado de móvil. Desliza a la izquierda y suelta para tiempo, o a la derecha para contratiempo (también enciende el metrónomo). Mientras está a contratiempo, el botón se pone morado.",
      "Ahora puedes dividir varios bloques seleccionados a la vez con \"Dividir\" en el \"…\" de la barra de edición (los que no se pueden dividir se quedan igual).",
      "En las salas de edición conjunta, ahora puedes hacer que suene algo cuando llega un mensaje de chat de otra persona. En \"Sonido del chat\" de Configuración → Editor, elige un pitido corto o un sonido de Rhythm Heaven (elige un minijuego y luego uno de sus sonidos; suena al elegirlo). Al principio no suena.",
    ],
    fr: [
      "Ajout d'un métronome sur le contretemps. Restez appuyé sur le bouton du métronome : des carrés apparaissent à sa gauche et à sa droite, comme pour la saisie par glissement d'un clavier de téléphone. Glissez à gauche et relâchez pour le temps, ou à droite pour le contretemps (cela allume aussi le métronome). Sur le contretemps, le bouton devient violet.",
      "Vous pouvez maintenant diviser plusieurs blocs sélectionnés d'un coup avec « Diviser » dans le « … » de la barre d'édition (les blocs qu'on ne peut pas diviser restent tels quels).",
      "Dans les salons d'édition à plusieurs, vous pouvez maintenant faire retentir un son quand un message de chat d'une autre personne arrive. Dans « Son du chat » des Paramètres → Éditeur, choisissez un bip court ou un son de Rhythm Heaven (choisissez un mini-jeu, puis l'un de ses sons ; il est joué quand vous le choisissez). Il est coupé au départ.",
    ],
    de: [
      "Ein Metronom auf dem Offbeat ist dazugekommen. Halte den Metronom-Knopf gedrückt: Links und rechts erscheinen Felder, wie bei der Wischeingabe einer Handy-Tastatur. Nach links wischen und loslassen für den Schlag, nach rechts für den Offbeat (das Metronom geht dabei auch an). Auf dem Offbeat wird der Knopf lila.",
      "Mehrere ausgewählte Blöcke lassen sich jetzt auf einmal mit „Aufteilen“ im „…“ der Bearbeitungsleiste aufteilen (Blöcke, die sich nicht aufteilen lassen, bleiben, wie sie sind).",
      "In Räumen zum gemeinsamen Bearbeiten kann jetzt ein Ton ertönen, wenn eine Chat-Nachricht von jemand anderem ankommt. Unter „Chat-Ton“ in Einstellungen → Editor wählst du einen kurzen Piepton oder einen Rhythm-Heaven-Sound (zuerst ein Minispiel, dann einen seiner Sounds wählen; er wird beim Auswählen abgespielt). Anfangs ist er aus.",
    ],
  },
  {
    v: '1.56.0', date: '2027-01-02',
    ja: [
      "「カスタム」のタブの効果音の一覧で、効果音を 1 つずつ消せるようになりました（名前の右の ×）。1 つずつ入れた音と、data.json の無いフォルダの音で使えます。置いてある音を消すときだけ、先に確かめます。みんなで編集の部屋の中では、この端末の一覧から隠すだけなので、部屋のリミックスでは今までどおり鳴ります。",
      "みんなで編集で、部屋でリミックスのファイルを開いたとき、入っているカスタム効果音が部屋の人に届かなかったのを直しました。",
      "みんなで編集で、カスタム効果音が全部届いているかを 2 分ごとに確かめ、足りない音があれば受け取り直すようにしました。",
    ],
    en: [
      "In the Custom tab, you can now remove sounds from the list one at a time (the × to the right of the name). This works for sounds added one by one and for folders without data.json. You're only asked first when the sound is placed in the remix. Inside a co-editing room, it only hides the sound from the list on your device, so it still plays in the room's remix.",
      "Fixed: in co-editing rooms, when a remix file was opened in the room, its custom sounds didn't reach the others.",
      "In co-editing rooms, the app now checks every 2 minutes that all custom sounds have arrived, and gets any missing ones again.",
    ],
    "zh-Hant": [
      "在「自訂」分頁的音效清單中，現在可以一個一個刪除音效（名稱右邊的 ×）。一個一個加入的聲音，以及沒有 data.json 的資料夾的聲音都能用。只有要刪除已放置的聲音時，才會先確認。在共同編輯的房間裡，只會從這台裝置的清單中隱藏，所以房間的混音裡照樣會響。",
      "修正了在共同編輯的房間裡打開混音檔案時，檔案裡的自訂音效沒有傳給房間裡的人的問題。",
      "在共同編輯的房間裡，現在每 2 分鐘會確認自訂音效是否全部收到，缺少的聲音會重新接收。",
    ],
    ko: [
      "\"커스텀\" 탭의 효과음 목록에서 효과음을 하나씩 지울 수 있게 했어요(이름 오른쪽의 ×). 하나씩 넣은 소리와 data.json이 없는 폴더의 소리에서 쓸 수 있어요. 놓여 있는 소리를 지울 때만 먼저 확인해요. 함께 편집하는 방 안에서는 이 기기의 목록에서 숨기기만 하니까, 방의 리믹스에서는 지금처럼 소리가 나요.",
      "함께 편집하는 방에서 리믹스 파일을 열었을 때, 그 안의 커스텀 효과음이 방 사람들에게 전해지지 않던 문제를 고쳤어요.",
      "함께 편집하는 방에서 2분마다 커스텀 효과음이 전부 도착했는지 확인하고, 빠진 소리가 있으면 다시 받게 했어요.",
    ],
    es: [
      "En la pestaña Personalizado, ahora puedes quitar sonidos de la lista uno por uno (la × a la derecha del nombre). Funciona con los sonidos añadidos uno a uno y con las carpetas sin data.json. Solo se pregunta antes cuando el sonido está puesto en el remix. Dentro de una sala de edición conjunta, solo se oculta de la lista en tu dispositivo, así que sigue sonando en el remix de la sala.",
      "Corregido: en las salas de edición conjunta, al abrir un archivo de remix en la sala, sus sonidos personalizados no llegaban a los demás.",
      "En las salas de edición conjunta, ahora se comprueba cada 2 minutos que hayan llegado todos los sonidos personalizados, y los que falten se vuelven a recibir.",
    ],
    fr: [
      "Dans l'onglet Perso, vous pouvez maintenant retirer les sons de la liste un par un (le × à droite du nom). Cela marche pour les sons ajoutés un par un et pour les dossiers sans data.json. On vous demande d'abord seulement quand le son est placé dans le remix. Dans un salon d'édition à plusieurs, le son est seulement masqué de la liste sur votre appareil ; il continue donc de jouer dans le remix du salon.",
      "Corrigé : dans les salons d'édition à plusieurs, quand un fichier de remix était ouvert dans le salon, ses sons personnalisés n'arrivaient pas aux autres.",
      "Dans les salons d'édition à plusieurs, l'appli vérifie maintenant toutes les 2 minutes que tous les sons personnalisés sont arrivés, et récupère à nouveau ceux qui manquent.",
    ],
    de: [
      "Im Tab „Eigene“ kannst du Sounds jetzt einzeln aus der Liste entfernen (das × rechts neben dem Namen). Das geht bei einzeln hinzugefügten Sounds und bei Ordnern ohne data.json. Nachgefragt wird nur, wenn der Sound im Remix platziert ist. In einem Raum zum gemeinsamen Bearbeiten wird der Sound nur in der Liste auf deinem Gerät ausgeblendet; im Remix des Raums spielt er also weiter.",
      "Behoben: Wenn in einem Raum zum gemeinsamen Bearbeiten eine Remix-Datei geöffnet wurde, kamen ihre eigenen Sounds nicht bei den anderen an.",
      "In Räumen zum gemeinsamen Bearbeiten wird jetzt alle 2 Minuten geprüft, ob alle eigenen Sounds angekommen sind; fehlende werden noch einmal geholt.",
    ],
  },
  {
    v: '1.55.0', date: '2027-01-01',
    ja: [
      "みんなで編集で、フォルダごと入れたカスタム効果音は、ブロックを 1 つ置くと、そのフォルダの音が全部、部屋の人に届くようになりました（置いたパターンの分だけでなく、data.json の定義も全部）。重くならないように少しずつ順に届き、もう持っている音は受け取りません。",
      "公開の部屋の「画像・効果音の確認」では、フォルダを 1 つの行にまとめて出します。全部届いてから「聞く」「許可」を押せます。",
    ],
    en: [
      "In co-editing rooms, when you add custom sounds as a whole folder, placing one block now sends every sound in that folder to the others (not just the placed pattern; all of data.json too). It arrives a little at a time so it doesn't get heavy, and sounds people already have are skipped.",
      "In a public room, \"Check images and sounds\" shows each folder as one row. You can press \"Listen\" and \"Allow\" once all of it has arrived.",
    ],
    "zh-Hant": [
      "在共同編輯的房間裡，整個資料夾加入的自訂音效，現在只要放一個方塊，那個資料夾的所有聲音都會傳給房間裡的人（不只放的那個模式，data.json 的定義也全部傳）。為了不變重，會一點一點依序傳送，已經有的聲音不會再收。",
      "在公開房間的「確認圖片與音效」中，每個資料夾會合成一行顯示。全部傳到後就能按「試聽」和「允許」。",
    ],
    ko: [
      "함께 편집하는 방에서 폴더째로 넣은 커스텀 효과음은, 블록을 하나 놓으면 그 폴더의 소리가 전부 방 사람들에게 전해지게 했어요(놓은 패턴만이 아니라 data.json의 정의도 전부). 무거워지지 않도록 조금씩 차례로 전해지고, 이미 가진 소리는 받지 않아요.",
      "공개 방의 \"이미지·효과음 확인\"에서는 폴더를 한 줄로 묶어서 보여 줘요. 전부 도착한 뒤에 \"듣기\"와 \"허락하기\"를 누를 수 있어요.",
    ],
    es: [
      "En las salas de edición conjunta, si añadiste sonidos personalizados como una carpeta completa, al poner un bloque ahora se envían a los demás todos los sonidos de esa carpeta (no solo el patrón puesto; también todo el data.json). Llegan poco a poco para que no pese, y los sonidos que ya se tienen no se vuelven a recibir.",
      "En una sala pública, \"Revisar imágenes y sonidos\" muestra cada carpeta en una sola fila. Puedes pulsar \"Escuchar\" y \"Permitir\" cuando haya llegado entera.",
    ],
    fr: [
      "Dans les salons d'édition à plusieurs, si vous avez ajouté des sons personnalisés sous forme de dossier entier, placer un bloc envoie maintenant tous les sons de ce dossier aux autres (pas seulement le motif placé ; tout le data.json aussi). Ils arrivent petit à petit pour ne pas alourdir, et les sons déjà présents ne sont pas reçus à nouveau.",
      "Dans un salon public, « Vérifier les images et les sons » affiche chaque dossier sur une seule ligne. Vous pouvez appuyer sur « Écouter » et « Autoriser » une fois qu'il est arrivé en entier.",
    ],
    de: [
      "In Räumen zum gemeinsamen Bearbeiten werden eigene Sounds, die du als ganzen Ordner hinzugefügt hast, jetzt komplett an die anderen gesendet, sobald du einen Block platzierst (nicht nur das platzierte Pattern, sondern auch die ganze data.json). Sie kommen nach und nach an, damit es nicht schwer wird, und Sounds, die jemand schon hat, werden übersprungen.",
      "In einem öffentlichen Raum zeigt „Bilder und Sounds prüfen“ jeden Ordner in einer Zeile. „Anhören“ und „Erlauben“ gehen, sobald alles angekommen ist.",
    ],
  },
  {
    v: '1.54.0', date: '2027-01-01',
    ja: [
      "みんなで編集で、置いたカスタム効果音のブロックの音も、部屋の人に届くようになりました（画像と同じく、端末どうしで直接送ります）。届いた効果音は、受け取った人の「カスタム」のタブにも入るので、部屋を抜けても使えます。",
      "公開の部屋で管理者でない人が置いたカスタム効果音は、管理者が「画像・効果音を確認」で聞いて「許可」するまで、ほかの人には届きません。友だちだけの部屋では、すぐ届きます。",
    ],
    en: [
      "In co-editing rooms, the sounds of custom sound blocks you place now reach the others too (sent directly between devices, like images). Sounds you receive are also added to your \"Custom\" tab, so you can still use them after you leave the room.",
      "In a public room, custom sounds placed by someone other than the host reach others only after the host listens to them in \"Check images and sounds\" and presses \"Allow\". In friends-only rooms, they arrive right away.",
    ],
    "zh-Hant": [
      "在共同編輯的房間裡，你放的自訂音效方塊的聲音，現在也會傳給房間裡的人（和圖片一樣，在裝置之間直接傳送）。收到的音效也會加到對方的「自訂」分頁，離開房間後也能使用。",
      "在公開房間裡，不是房主的人放的自訂音效，要等房主在「確認圖片與音效」試聽並按下「允許」後，才會傳給其他人。只有朋友的房間會馬上傳到。",
    ],
    ko: [
      "함께 편집하는 방에서 놓은 커스텀 효과음 블록의 소리도 방 사람들에게 전해지게 했어요(이미지처럼 기기끼리 직접 보내요). 받은 효과음은 받은 사람의 \"커스텀\" 탭에도 들어가서 방을 나가도 쓸 수 있어요.",
      "공개 방에서 방장이 아닌 사람이 놓은 커스텀 효과음은 방장이 \"이미지·효과음 확인\"에서 듣고 \"허락\"할 때까지 다른 사람에게 전해지지 않아요. 친구끼리만 쓰는 방에서는 바로 전해져요.",
    ],
    es: [
      "En las salas de edición conjunta, los sonidos de los bloques de sonidos personalizados que pongas ahora también llegan a los demás (se envían directamente entre dispositivos, como las imágenes). Los sonidos que recibas también se añaden a tu pestaña \"Personalizado\", así que puedes seguir usándolos al salir de la sala.",
      "En una sala pública, los sonidos personalizados que pone alguien que no es el anfitrión solo llegan a los demás cuando el anfitrión los escucha en \"Revisar imágenes y sonidos\" y pulsa \"Permitir\". En las salas solo para amigos llegan enseguida.",
    ],
    fr: [
      "Dans les salons d'édition à plusieurs, les sons des blocs de sons personnalisés que vous placez arrivent maintenant aussi chez les autres (envoyés directement entre appareils, comme les images). Les sons reçus sont aussi ajoutés à votre onglet « Perso », vous pouvez donc les utiliser après avoir quitté le salon.",
      "Dans un salon public, les sons personnalisés placés par quelqu'un d'autre que l'hôte n'arrivent chez les autres qu'une fois que l'hôte les a écoutés dans « Vérifier les images et les sons » et a appuyé sur « Autoriser ». Dans les salons entre amis, ils arrivent tout de suite.",
    ],
    de: [
      "In Räumen zum gemeinsamen Bearbeiten kommen jetzt auch die Klänge der eigenen Sound-Blöcke, die du platzierst, bei den anderen an (direkt zwischen den Geräten, wie Bilder). Empfangene Sounds werden auch im Tab „Eigene“ hinzugefügt, du kannst sie also nach dem Verlassen des Raums weiter nutzen.",
      "In einem öffentlichen Raum kommen eigene Sounds, die jemand anderes als der Gastgeber platziert, erst bei den anderen an, wenn der Gastgeber sie unter „Bilder und Sounds prüfen“ angehört und auf „Erlauben“ gedrückt hat. In Räumen nur für Freunde kommen sie sofort an.",
    ],
  },
  {
    v: '1.53.0', date: '2026-12-31',
    ja: [
      "音程を数字で入れられるようにしました。編集バーの音程の数字を押すと、その下に数字のキーボードが出て、0.5 や -2.25 のような小数（微分音）も打てます（0.01 きざみ。パソコンはキーボードの数字でも打てます）。− ＋・W S・ホイールは、今までどおり 1 つずつ変わります（小数はそのまま）。",
      "微分音のブロックは、.rhref に保存すると RHRE fresh ではいちばん近い整数の音程になります（RHRE Web で開けば小数のまま）。",
    ],
    en: [
      "You can now type the pitch as a number. Tap the pitch number in the edit bar to open a number pad below it, and enter decimals like 0.5 or -2.25 (microtones, in steps of 0.01; on a computer, the number keys work too). − / +, W / S and the wheel still change it by 1 (the decimal part stays).",
      "When you save microtonal blocks to a .rhref, RHRE fresh uses the nearest whole-number pitch (RHRE Web keeps the decimal).",
    ],
    "zh-Hant": [
      "現在可以用數字輸入音高。點一下編輯列的音高數字，下方會出現數字鍵盤，也能輸入 0.5 或 -2.25 這樣的小數（微分音，以 0.01 為單位。電腦也可以用鍵盤的數字鍵）。− ＋・W S・滾輪和以前一樣一次改變 1（小數部分不變）。",
      "微分音的方塊存成 .rhref 後，在 RHRE fresh 會變成最接近的整數音高（用 RHRE Web 開啟則保持小數）。",
    ],
    ko: [
      "음정을 숫자로 입력할 수 있게 했어요. 편집 바의 음정 숫자를 누르면 그 아래에 숫자 키패드가 나와서, 0.5나 -2.25 같은 소수(미분음)도 입력할 수 있어요(0.01 단위. 컴퓨터는 키보드의 숫자로도 입력할 수 있어요). − ＋·W S·휠은 지금처럼 1씩 바뀌어요(소수 부분은 그대로).",
      "미분음 블록을 .rhref로 저장하면 RHRE fresh에서는 가장 가까운 정수 음정이 돼요(RHRE Web에서 열면 소수 그대로).",
    ],
    es: [
      "Ahora puedes escribir el tono como número. Toca el número del tono en la barra de edición para abrir un teclado numérico debajo y poner decimales como 0.5 o -2.25 (microtonos, en pasos de 0.01; en la computadora también sirven las teclas numéricas). − / +, W / S y la rueda siguen cambiándolo de 1 en 1 (la parte decimal se mantiene).",
      "Al guardar bloques microtonales en un .rhref, RHRE fresh usa el tono entero más cercano (RHRE Web mantiene el decimal).",
    ],
    fr: [
      "Vous pouvez maintenant saisir la hauteur en chiffres. Touchez le nombre de la hauteur dans la barre d'édition pour ouvrir un pavé numérique juste en dessous et entrer des décimales comme 0.5 ou -2.25 (micro-intervalles, par pas de 0.01 ; sur ordinateur, les touches numériques marchent aussi). − / +, W / S et la molette changent toujours de 1 (la partie décimale reste).",
      "Quand vous enregistrez des blocs en micro-intervalles dans un .rhref, RHRE fresh utilise la hauteur entière la plus proche (RHRE Web garde la décimale).",
    ],
    de: [
      "Die Tonhöhe lässt sich jetzt als Zahl eingeben. Tippe auf die Tonhöhenzahl in der Bearbeitungsleiste, um darunter ein Ziffernfeld zu öffnen, und gib Dezimalzahlen wie 0.5 oder -2.25 ein (Mikrotöne, in Schritten von 0.01; am Computer gehen auch die Zifferntasten). − / +, W / S und das Mausrad ändern sie weiterhin um 1 (der Dezimalteil bleibt).",
      "Speicherst du mikrotonale Blöcke in eine .rhref, nutzt RHRE fresh die nächste ganzzahlige Tonhöhe (RHRE Web behält die Dezimalzahl).",
    ],
  },
  {
    v: '1.52.2', date: '2026-12-31',
    ja: [
      "スマホ・タブレットで、範囲選択の枠をなぞっている間に、もう 1 本の指で画面を動かすと、トラック全体が上下・左右に動くようにしました（前は拡大・縮小になっていました）。枠の始まりは始めたトラックに残ります。",
      "トラックが多いとき、上に小さく出る拍の数字を押すと、再生位置がそこに動くようにしました。",
      "パソコンで、トラックパッドを 2 本の指で上下に滑らせると、トラックが上下に動くようにしました（トラックが画面に入りきらないとき。前は左右に動いていました）。",
      "スマホ・タブレットで、指で上下に動かして離したときも、左右と同じように少し滑ってから止まるようにしました。",
    ],
    en: [
      "On phones and tablets, while you drag a range selection, moving the screen with another finger now moves the whole view up, down and sideways (it used to zoom). The start of the box stays on the track where you began.",
      "With many tracks, tapping the small beat numbers at the top now moves the playback position there.",
      "On a computer, sliding two fingers up or down on a trackpad now moves the tracks up or down (when the tracks don't fit on the screen; it used to move sideways).",
      "On phones and tablets, when you flick up or down and let go, the view now glides a little before stopping, just like left and right.",
    ],
    "zh-Hant": [
      "在手機・平板上，拖曳範圍選取框時，用另一根手指移動畫面，就會讓整個音軌往上下・左右移動（以前會放大・縮小）。框的起點會留在開始的音軌上。",
      "音軌很多時，點一下上方的小拍子數字，播放位置就會移到那裡。",
      "在電腦上，用觸控板兩指上下滑動，音軌就會上下移動（音軌放不進畫面時。以前會左右移動）。",
      "在手機・平板上，用手指上下移動後放開時，也會和左右一樣稍微滑一下再停下。",
    ],
    ko: [
      "스마트폰·태블릿에서 범위 선택 틀을 그리는 동안 다른 손가락으로 화면을 움직이면, 트랙 전체가 위아래·좌우로 움직이게 했어요(전에는 확대·축소가 됐어요). 틀의 시작은 처음 누른 트랙에 남아요.",
      "트랙이 많을 때 위에 작게 나오는 박자 숫자를 누르면 재생 위치가 그곳으로 움직이게 했어요.",
      "컴퓨터에서 트랙패드를 두 손가락으로 위아래로 밀면 트랙이 위아래로 움직이게 했어요(트랙이 화면에 다 들어가지 않을 때. 전에는 좌우로 움직였어요).",
      "스마트폰·태블릿에서 손가락으로 위아래로 움직이고 놓았을 때도, 좌우처럼 조금 미끄러진 뒤 멈추게 했어요.",
    ],
    es: [
      "En teléfonos y tabletas, mientras arrastras una selección de rango, mover la pantalla con otro dedo ahora desplaza toda la vista arriba, abajo y a los lados (antes hacía zoom). El inicio del recuadro se queda en la pista donde empezaste.",
      "Con muchas pistas, tocar los pequeños números de tiempo de arriba ahora mueve la posición de reproducción ahí.",
      "En la computadora, deslizar dos dedos arriba o abajo en el trackpad ahora mueve las pistas arriba o abajo (cuando las pistas no caben en la pantalla; antes se movía a los lados).",
      "En teléfonos y tabletas, al deslizar arriba o abajo y soltar, la vista ahora se desliza un poco antes de parar, igual que a los lados.",
    ],
    fr: [
      "Sur téléphone et tablette, pendant que vous tracez une sélection, déplacer l'écran avec un autre doigt déplace maintenant toute la vue vers le haut, le bas et les côtés (avant, cela zoomait). Le début du cadre reste sur la piste où vous avez commencé.",
      "Avec beaucoup de pistes, toucher les petits numéros de temps en haut déplace maintenant la position de lecture à cet endroit.",
      "Sur ordinateur, faire glisser deux doigts vers le haut ou le bas sur le pavé tactile déplace maintenant les pistes vers le haut ou le bas (quand les pistes ne tiennent pas à l'écran ; avant, cela déplaçait sur les côtés).",
      "Sur téléphone et tablette, quand vous lancez la vue vers le haut ou le bas et relâchez, elle glisse maintenant un peu avant de s'arrêter, comme sur les côtés.",
    ],
    de: [
      "Auf Handys und Tablets bewegt ein zweiter Finger beim Ziehen einer Bereichsauswahl jetzt die ganze Ansicht nach oben, unten und zur Seite (vorher wurde gezoomt). Der Anfang des Rahmens bleibt auf der Spur, wo du begonnen hast.",
      "Bei vielen Spuren setzt ein Tippen auf die kleinen Schlagzahlen oben jetzt die Wiedergabeposition dorthin.",
      "Am Computer bewegt ein Wischen mit zwei Fingern auf dem Trackpad nach oben oder unten jetzt die Spuren nach oben oder unten (wenn die Spuren nicht auf den Bildschirm passen; vorher ging es zur Seite).",
      "Auf Handys und Tablets gleitet die Ansicht nach einem Wischen nach oben oder unten jetzt kurz weiter, bevor sie stoppt – wie nach links und rechts.",
    ],
  },
  {
    v: '1.52.1', date: '2026-12-31',
    ja: [
      "範囲選択の枠を出したまま上・下に動いたとき、枠が画面に止まったままだったのを直しました。枠の始まりは、始めたトラックの位置に残り、動いたぶん枠が広がります。",
    ],
    en: [
      "Fixed the selection box staying put on the screen when you move up or down while dragging it. The start of the box now stays on the track where you began, and the box grows as you move.",
    ],
    "zh-Hant": [
      "修正了拉出範圍選取框時往上・往下移動，框會停在畫面上不動的問題。現在框的起點會留在開始的音軌位置，移動多少框就跟著擴大。",
    ],
    ko: [
      "범위 선택 틀을 끄는 동안 위·아래로 움직이면 틀이 화면에 멈춰 있던 문제를 고쳤어요. 이제 틀의 시작은 처음 누른 트랙 위치에 남고, 움직인 만큼 틀이 넓어져요.",
    ],
    es: [
      "Se corrigió que el recuadro de selección se quedara fijo en la pantalla al moverse arriba o abajo mientras se arrastra. Ahora el inicio del recuadro se queda en la pista donde empezaste y el recuadro crece al moverte.",
    ],
    fr: [
      "Correction du cadre de sélection qui restait figé à l'écran quand on se déplaçait vers le haut ou le bas en le traçant. Le début du cadre reste maintenant sur la piste où vous avez commencé, et le cadre s'agrandit quand vous vous déplacez.",
    ],
    de: [
      "Behoben: Der Auswahlrahmen blieb beim Ziehen am Bildschirm stehen, wenn man nach oben oder unten bewegt hat. Der Anfang des Rahmens bleibt jetzt auf der Spur, wo du begonnen hast, und der Rahmen wächst mit der Bewegung.",
    ],
  },
  {
    v: '1.52.0', date: '2026-12-31',
    ja: [
      "パソコンで、何も選んでいないときは、W・S キーを押している間、上・下に動くようにしました（トラックが画面に入りきらないとき）。ブロックを選んでいるときは、今までどおり音程を変えます。",
    ],
    en: [
      "On a computer, with nothing selected, holding W or S now moves up or down (when the tracks don't fit on the screen). With blocks selected, W and S still change the pitch.",
    ],
    "zh-Hant": [
      "在電腦上，沒有選取時，按住 W・S 鍵就會往上・往下移動（音軌放不進畫面時）。選取方塊時，和以前一樣改變音高。",
    ],
    ko: [
      "컴퓨터에서 아무것도 선택하지 않았을 때 W·S 키를 누르고 있으면 위·아래로 움직이게 했어요(트랙이 화면에 다 들어가지 않을 때). 블록을 선택했을 때는 지금처럼 음높이를 바꿔요.",
    ],
    es: [
      "En la computadora, sin nada seleccionado, mantener pulsada W o S ahora mueve arriba o abajo (cuando las pistas no caben en la pantalla). Con bloques seleccionados, W y S siguen cambiando el tono.",
    ],
    fr: [
      "Sur ordinateur, sans sélection, maintenir W ou S enfoncée déplace maintenant vers le haut ou le bas (quand les pistes ne tiennent pas à l'écran). Avec des blocs sélectionnés, W et S changent toujours la hauteur.",
    ],
    de: [
      "Am Computer bewegt Gedrückthalten von W oder S ohne Auswahl jetzt nach oben oder unten (wenn die Spuren nicht auf den Bildschirm passen). Mit ausgewählten Blöcken ändern W und S weiterhin die Tonhöhe.",
    ],
  },
  {
    v: '1.51.0', date: '2026-12-31',
    ja: [
      "トラックの数を 5〜100 にしました（前は 5〜10）。メニューの「トラックの数」で変えられます。トラックが画面に入りきらないときは、上下に動かして見られます。",
      "パソコンでは、トラックが画面に入りきらないとき、右の端につまみが出ます。つまみをドラッグするか、Shift を押しながらホイールを回すと、上下に動きます（入りきるときの Shift＋ホイールは、今までどおり左右に動きます）。",
      "トラックが 11 以上のときは、左に何段目かの数字を小さく出します。上下に動かして上の拍の数字が隠れたときは、トラックの上に拍の数字を小さく出します。",
      "トラックが多くて上下に動かしているときも、拍子の大きな数字とプレイモードのボタンは、見えているトラックの真ん中に出るようにしました。",
      "動画の書き出しでは、トラックが多くても全部が動画に入るように、段を細くします。",
      "みんなで編集の部屋で、管理者の操作に「トラックの数のお願いを受けない」を足しました。オンにすると、ほかの人はトラックの数を変えるお願いもできなくなります。メニューの「トラックの数」を押すと「トラックの数は変えられません」と出ます。",
    ],
    en: [
      "You can now set the number of tracks from 5 to 100 (before, 5 to 10). Change it with \"Number of tracks\" in the menu. When the tracks don't fit on the screen, drag up or down to see them.",
      "On a computer, when the tracks don't fit on the screen, a bar appears at the right edge. Drag it, or turn the wheel while holding Shift, to move up and down (when the tracks fit, Shift + wheel still moves left and right).",
      "With 11 or more tracks, small track numbers show on the left. When you move down and the beat numbers at the top are hidden, small beat numbers show above the tracks.",
      "When there are many tracks and you have moved up or down, the big time signature numbers and the play mode buttons now appear in the middle of the tracks you can see.",
      "In exported videos, the rows get thinner when there are many tracks, so all of them fit in the video.",
      "In Edit together rooms, the host's options now include \"Don't take requests for the number of tracks\". When it's on, others can't even ask to change the number of tracks. Pressing \"Number of tracks\" in the menu tells them it can't be changed.",
    ],
    "zh-Hant": [
      "音軌數現在可以設為 5 到 100（以前是 5 到 10）。可在選單的「音軌數」更改。音軌放不進畫面時，可以上下拖動來看。",
      "在電腦上，音軌放不進畫面時，右邊會出現捲軸。拖動捲軸，或按住 Shift 轉動滾輪，就能上下移動（音軌放得進畫面時，Shift＋滾輪和以前一樣左右移動）。",
      "音軌有 11 個以上時，左邊會以小字顯示第幾列。上下移動而上面的拍數被擋住時，會在音軌上方以小字顯示拍數。",
      "音軌很多而上下移動時，拍號的大數字和遊玩模式的按鈕，也會顯示在看得到的音軌的正中間。",
      "匯出影片時，音軌很多也會把每一列變細，讓全部音軌都放進影片。",
      "在「一起編輯」的房間，房主的操作新增了「不接受音軌數的請求」。開啟後，其他人連變更音軌數的請求都無法提出。按選單的「音軌數」時，會顯示無法變更音軌數。",
    ],
    ko: [
      "트랙 수를 5~100으로 했어요(전에는 5~10). 메뉴의 「트랙 수」에서 바꿀 수 있어요. 트랙이 화면에 다 들어가지 않을 때는 위아래로 움직여서 볼 수 있어요.",
      "컴퓨터에서는 트랙이 화면에 다 들어가지 않을 때 오른쪽 끝에 막대가 나와요. 막대를 드래그하거나 Shift를 누른 채 휠을 돌리면 위아래로 움직여요(다 들어갈 때의 Shift+휠은 지금처럼 좌우로 움직여요).",
      "트랙이 11개 이상일 때는 왼쪽에 몇 번째 줄인지 작게 표시해요. 위아래로 움직여서 위쪽의 박자 숫자가 가려지면, 트랙 위에 박자 숫자를 작게 표시해요.",
      "트랙이 많아서 위아래로 움직였을 때도, 박자표의 큰 숫자와 플레이 모드의 버튼이 보이는 트랙의 한가운데에 나오게 했어요.",
      "동영상 내보내기에서는 트랙이 많아도 모두 동영상에 들어가도록 줄을 가늘게 해요.",
      "함께 편집 방에서 방장의 조작에 「트랙 수 요청 받지 않기」를 추가했어요. 켜면 다른 사람은 트랙 수 변경을 요청할 수도 없어요. 메뉴의 「트랙 수」를 누르면 트랙 수를 바꿀 수 없다고 나와요.",
    ],
    es: [
      "Ahora puedes poner de 5 a 100 pistas (antes, de 5 a 10). Cámbialo con «Número de pistas» en el menú. Si las pistas no caben en la pantalla, arrastra hacia arriba o abajo para verlas.",
      "En la computadora, cuando las pistas no caben en la pantalla, aparece una barra en el borde derecho. Arrástrala, o gira la rueda con Shift pulsado, para moverte arriba y abajo (si las pistas caben, Shift + rueda sigue moviendo a izquierda y derecha).",
      "Con 11 pistas o más, se muestran números pequeños de pista a la izquierda. Si bajas y los números de los tiempos de arriba quedan ocultos, se muestran números de tiempos pequeños encima de las pistas.",
      "Cuando hay muchas pistas y te has movido hacia arriba o abajo, los números grandes del compás y los botones del modo de juego ahora aparecen en el centro de las pistas que se ven.",
      "Al exportar vídeo, las filas se hacen más finas cuando hay muchas pistas, para que todas quepan en el vídeo.",
      "En las salas de Editar juntos, las opciones del anfitrión ahora incluyen «No aceptar peticiones del número de pistas». Si está activado, los demás ni siquiera pueden pedir que se cambie el número de pistas. Al pulsar «Número de pistas» en el menú, se les dice que no se puede cambiar.",
    ],
    fr: [
      "Vous pouvez maintenant choisir de 5 à 100 pistes (avant, de 5 à 10). Changez-le avec « Nombre de pistes » dans le menu. Quand les pistes ne tiennent pas à l'écran, faites glisser vers le haut ou le bas pour les voir.",
      "Sur ordinateur, quand les pistes ne tiennent pas à l'écran, une barre apparaît au bord droit. Faites-la glisser, ou tournez la molette en maintenant Shift, pour vous déplacer vers le haut et le bas (quand les pistes tiennent, Shift + molette déplace toujours à gauche et à droite).",
      "Avec 11 pistes ou plus, de petits numéros de piste s'affichent à gauche. Quand vous descendez et que les numéros des temps en haut sont cachés, de petits numéros de temps s'affichent au-dessus des pistes.",
      "Quand il y a beaucoup de pistes et que vous vous êtes déplacé vers le haut ou le bas, les grands chiffres de la mesure et les boutons du mode jeu apparaissent maintenant au milieu des pistes visibles.",
      "Dans les vidéos exportées, les rangées deviennent plus fines quand il y a beaucoup de pistes, pour qu'elles tiennent toutes dans la vidéo.",
      "Dans les salles Éditer ensemble, les options de l'hôte comprennent maintenant « Refuser les demandes pour le nombre de pistes ». Si c'est activé, les autres ne peuvent même pas demander à changer le nombre de pistes. En appuyant sur « Nombre de pistes » dans le menu, on leur indique que ce n'est pas possible.",
    ],
    de: [
      "Die Anzahl der Spuren kann jetzt 5 bis 100 sein (vorher 5 bis 10). Ändere sie im Menü unter „Anzahl der Spuren“. Wenn die Spuren nicht auf den Bildschirm passen, zieh nach oben oder unten, um sie zu sehen.",
      "Am Computer erscheint am rechten Rand eine Leiste, wenn die Spuren nicht auf den Bildschirm passen. Zieh sie oder dreh das Mausrad mit gedrückter Shift-Taste, um nach oben und unten zu gehen (wenn die Spuren passen, bewegt Shift + Mausrad weiterhin nach links und rechts).",
      "Bei 11 oder mehr Spuren stehen links kleine Spurnummern. Wenn du nach unten gehst und die Schlagzahlen oben verdeckt sind, stehen kleine Schlagzahlen über den Spuren.",
      "Wenn es viele Spuren gibt und du nach oben oder unten gegangen bist, erscheinen die großen Taktart-Zahlen und die Tasten im Spielmodus jetzt in der Mitte der sichtbaren Spuren.",
      "Beim Exportieren von Videos werden die Reihen bei vielen Spuren schmaler, damit alle ins Video passen.",
      "In Räumen zum gemeinsamen Bearbeiten gibt es für den Gastgeber jetzt „Keine Anfragen zur Anzahl der Spuren annehmen“. Wenn das an ist, können andere nicht einmal darum bitten, die Anzahl der Spuren zu ändern. „Anzahl der Spuren“ im Menü zeigt ihnen dann, dass sie nicht geändert werden kann.",
    ],
  },
  {
    v: '1.50.0', date: '2026-12-31',
    ja: [
      "同じブラウザで RHRE Web を 2 つ以上のタブで開いているとき、タブどうしで自動保存を上書きしないようにしました（前は、あとから保存したタブのリミックスで上書きされていました）。閉じたタブのリミックスは、次に開いたときに続きから開きます。ほかにも閉じたタブがあれば、その分はメニューの「前のリミックス」に入ります。",
      ".rhref に保存していない変更があるときは、タブを閉じる・読み込み直す前に、ブラウザが確かめるようにしました（パソコンのブラウザなど。iPhone の Safari では出ません）。",
    ],
    en: [
      "When RHRE Web is open in two or more tabs of the same browser, the tabs no longer overwrite each other's autosave (before, the tab that saved last replaced the other's remix). A closed tab's remix opens where you left off the next time you open RHRE Web. If more tabs were closed, their remixes go to \"Previous remixes\" in the menu.",
      "If you have changes not saved to a .rhref file, the browser now asks before you close or reload the tab (in computer browsers and so on; Safari on iPhone doesn't show it).",
    ],
    "zh-Hant": [
      "在同一個瀏覽器以 2 個以上的分頁開啟 RHRE Web 時，分頁之間不會再互相覆寫自動儲存（以前會被較晚儲存的分頁的混音覆寫）。關閉的分頁的混音，會在下次開啟時從中斷處繼續。如果還有其他關閉的分頁，它們的混音會放進選單的「之前的混音」。",
      "有尚未存成 .rhref 的變更時，關閉或重新載入分頁前，瀏覽器會先確認（電腦的瀏覽器等。iPhone 的 Safari 不會顯示）。",
    ],
    ko: [
      "같은 브라우저에서 RHRE Web을 탭 2개 이상으로 열었을 때, 탭끼리 자동 저장을 덮어쓰지 않게 했어요(전에는 나중에 저장한 탭의 리믹스로 덮어써졌어요). 닫은 탭의 리믹스는 다음에 열 때 이어서 열려요. 닫은 탭이 더 있으면, 그 리믹스는 메뉴의 「이전 리믹스」에 들어가요.",
      ".rhref로 저장하지 않은 변경이 있으면, 탭을 닫거나 새로고침하기 전에 브라우저가 확인하게 했어요(컴퓨터 브라우저 등. iPhone의 Safari에서는 나오지 않아요).",
    ],
    es: [
      "Cuando RHRE Web está abierto en dos o más pestañas del mismo navegador, las pestañas ya no sobrescriben el guardado automático de las otras (antes, la pestaña que guardaba al último reemplazaba el remix de la otra). El remix de una pestaña cerrada se abre donde lo dejaste la próxima vez que abras RHRE Web. Si se cerraron más pestañas, sus remixes van a «Remixes anteriores» en el menú.",
      "Si tienes cambios sin guardar en un archivo .rhref, el navegador ahora pregunta antes de cerrar o recargar la pestaña (en navegadores de computadora, etc.; Safari en iPhone no lo muestra).",
    ],
    fr: [
      "Quand RHRE Web est ouvert dans deux onglets ou plus du même navigateur, les onglets n'écrasent plus la sauvegarde automatique des autres (avant, l'onglet qui sauvegardait en dernier remplaçait le remix de l'autre). Le remix d'un onglet fermé s'ouvre là où vous l'aviez laissé la prochaine fois que vous ouvrez RHRE Web. Si d'autres onglets ont été fermés, leurs remix vont dans « Remix précédents » du menu.",
      "Si vous avez des changements non enregistrés dans un fichier .rhref, le navigateur demande maintenant avant de fermer ou de recharger l'onglet (dans les navigateurs d'ordinateur, etc. ; Safari sur iPhone ne l'affiche pas).",
    ],
    de: [
      "Wenn RHRE Web in zwei oder mehr Tabs desselben Browsers geöffnet ist, überschreiben sich die Tabs nicht mehr gegenseitig die automatische Speicherung (vorher ersetzte der zuletzt speichernde Tab den Remix des anderen). Der Remix eines geschlossenen Tabs öffnet sich beim nächsten Öffnen von RHRE Web dort, wo du aufgehört hast. Wurden weitere Tabs geschlossen, landen ihre Remixe im Menü unter „Frühere Remixe“.",
      "Wenn es Änderungen gibt, die nicht in einer .rhref-Datei gespeichert sind, fragt der Browser jetzt, bevor du den Tab schließt oder neu lädst (in Computer-Browsern usw.; Safari auf dem iPhone zeigt das nicht).",
    ],
  },
  {
    v: '1.49.0', date: '2026-12-31',
    ja: [
      "サンプルを 2 つにしました。サンプルを開くたびに、どちらかがランダムに開きます。",
    ],
    en: [
      "There are now two samples. Each time you open the sample, one of them opens at random.",
    ],
    "zh-Hant": [
      "範例增加為 2 個。每次開啟範例時，會隨機開啟其中一個。",
    ],
    ko: [
      "샘플을 2개로 늘렸어요. 샘플을 열 때마다 둘 중 하나가 무작위로 열려요.",
    ],
    es: [
      "Ahora hay dos ejemplos. Cada vez que abres el ejemplo, se abre uno de ellos al azar.",
    ],
    fr: [
      "Il y a maintenant deux exemples. À chaque ouverture de l'exemple, l'un des deux s'ouvre au hasard.",
    ],
    de: [
      "Es gibt jetzt zwei Beispiele. Jedes Mal, wenn du das Beispiel öffnest, wird eines davon zufällig geöffnet.",
    ],
  },
  {
    v: '1.48.0', date: '2026-12-30',
    ja: [
      "長いリミックスを速く開けるようにしました。開くときは再生開始の旗から 100 拍ぶんの効果音だけを読み込み、残りは裏で読み込みます。再生した所から先の音をいちばん先に読み込み、再生がまだ読み込めていない所に追いついたときは、そこで少し止まって、読み込めたら続きから再生します。",
    ],
    en: [
      "Long remixes now open faster. When opening, only the sound effects for 100 beats from the green start flag are loaded, and the rest load in the background. Sounds ahead of where you play load first, and if playback reaches sounds that aren't loaded yet, it pauses briefly there and continues once they're loaded.",
    ],
    "zh-Hant": [
      "長的混音現在能更快開啟。開啟時只先載入從播放起點旗子起 100 拍的音效，其餘在背景載入。會優先載入播放位置之後的音效；如果播放追上還沒載入的地方，會在那裡稍微停一下，載入後再繼續播放。",
    ],
    ko: [
      "긴 리믹스를 더 빨리 열 수 있게 했어요. 열 때는 재생 시작 깃발부터 100박만큼의 효과음만 불러오고, 나머지는 뒤에서 불러와요. 재생한 곳부터 앞쪽 소리를 가장 먼저 불러오고, 재생이 아직 못 불러온 곳에 따라잡으면 거기서 잠깐 멈췄다가 다 불러오면 이어서 재생해요.",
    ],
    es: [
      "Los remixes largos ahora se abren más rápido. Al abrir, solo se cargan los efectos de sonido de 100 tiempos desde la bandera de inicio, y el resto se carga en segundo plano. Primero se cargan los sonidos que vienen después de donde reproduces; si la reproducción llega a sonidos que aún no se han cargado, se detiene un momento y sigue cuando estén listos.",
    ],
    fr: [
      "Les longs remixes s'ouvrent maintenant plus vite. À l'ouverture, seuls les effets sonores des 100 temps à partir du drapeau de départ sont chargés, le reste se charge en arrière-plan. Les sons qui suivent l'endroit où vous lisez sont chargés en premier ; si la lecture rattrape des sons pas encore chargés, elle s'arrête un instant et reprend dès qu'ils le sont.",
    ],
    de: [
      "Lange Remixe öffnen sich jetzt schneller. Beim Öffnen werden nur die Soundeffekte für 100 Schläge ab der Startflagge geladen, der Rest lädt im Hintergrund. Klänge nach der Stelle, an der du abspielst, werden zuerst geladen; erreicht die Wiedergabe noch nicht geladene Klänge, hält sie dort kurz an und spielt weiter, sobald sie geladen sind.",
    ],
  },
  {
    v: '1.47.0', date: '2026-12-30',
    ja: [
      "ロッカー（Rockers）の「Pitch Bend」を置けるようにしました。音程を決めて置くと、その範囲の間だけ、ギターの bend の音（bend - A など）の音程がその分だけ上がったり下がったりします（RHRE fresh と同じく、0.05 秒かけてなめらかに変わります）。",
    ],
    en: [
      "You can now place Rockers' \"Pitch Bend\". Set its pitch, and while playback is inside it, the guitar's bend sounds (bend - A and so on) go up or down by that much (smoothly over 0.05 seconds, like RHRE fresh).",
    ],
    "zh-Hant": [
      "現在可以放置 Rockers 的「Pitch Bend」了。設定音高後，在它的範圍內，吉他的 bend 音（bend - A 等）的音高會升高或降低那麼多（和 RHRE fresh 一樣，在 0.05 秒內平順地變化）。",
    ],
    ko: [
      "Rockers의 'Pitch Bend'를 놓을 수 있게 되었어요. 음정을 정해 놓으면, 그 범위 안에서는 기타의 bend 소리(bend - A 등)의 음정이 그만큼 올라가거나 내려가요 (RHRE fresh처럼 0.05초에 걸쳐 부드럽게 바뀌어요).",
    ],
    es: [
      "Ahora puedes poner el \"Pitch Bend\" de Rockers. Elige su tono y, mientras la reproducción esté dentro de él, los sonidos bend de la guitarra (bend - A, etc.) suben o bajan esa cantidad (suavemente en 0,05 segundos, como en RHRE fresh).",
    ],
    fr: [
      "Vous pouvez maintenant placer le « Pitch Bend » de Rockers. Réglez sa hauteur : tant que la lecture est dans sa durée, les sons bend de la guitare (bend - A, etc.) montent ou descendent d'autant (en douceur sur 0,05 seconde, comme dans RHRE fresh).",
    ],
    de: [
      "Du kannst jetzt das \"Pitch Bend\" von Rockers platzieren. Stell seine Tonhöhe ein: Solange die Wiedergabe darin ist, gehen die Bend-Klänge der Gitarre (bend - A usw.) um so viel hoch oder runter (sanft über 0,05 Sekunden, wie in RHRE fresh).",
    ],
  },
  {
    v: '1.46.0', date: '2026-12-30',
    ja: [
      "まほうつかい（Wizard Waltz）とクイズ（Quiz Show の GBA と 3DS）にも「合図から自動で作る」を足しました。合図（まほうつかいは sprout、クイズは host の A・+ を交互に）をタップして置き、「完成」を押すと、次の小節の 1 拍目からプレイヤーの動きを自動で置きます（わたり鳥の「リーダーの動きから作る」も、この名前になりました）。",
      "ポリリズム（Polyrhythm）にも「合図から自動で作る」を足しました。A と + には決まった順番がないので、編集バーの「A」「+」で選んだほうをタップで置きます。「完成」を押すと、次の小節の 1 拍目から response の A・+ を同じ並びで置きます。",
      "ゲームのデータを RHRE fresh の最新（v154）にしました。コロコロ行進（Hop, Stop N Roll）の「rolling!」が跳ねながら転がるようになり、跳ねない「(no hops)」も選べます。ほかにも Dog Ninja (3DS)・Bunny Hop・Crab Snacks などが新しくなりました。前に作ったリミックスも、開くと新しいデータになります。",
    ],
    en: [
      "Added \"Auto-make from cues\" to Wizard Waltz and Quiz Show (GBA and 3DS) too. Tap to place the cues (sprouts in Wizard Waltz; the host's A and + in turn in Quiz Show), then press \"Done\" to add the player's moves from beat 1 of the next measure (Synchro Wings' \"Make from the leader's moves\" now has this name too).",
      "Added \"Auto-make from cues\" to Polyrhythm too. A and + have no set order, so choose \"A\" or \"+\" in the edit bar and tap to place it. Press \"Done\" to add the matching responses from beat 1 of the next measure.",
      "Updated the game data to the latest RHRE fresh version (v154). In Hop, Stop N Roll, \"rolling!\" now hops while rolling, and you can also pick \"(no hops)\". Dog Ninja (3DS), Bunny Hop, Crab Snacks and more were updated too. Remixes you made before also use the new data when you open them.",
    ],
    "zh-Hant": [
      "Wizard Waltz 和 Quiz Show（GBA 與 3DS）也新增了「從提示自動建立」。點一下放上提示（Wizard Waltz 是 sprout，Quiz Show 是主持人的 A 和 + 輪流），按「完成」後會從下一小節的第 1 拍起自動放上玩家的動作（Synchro Wings 的「從領頭鳥的動作建立」也改成這個名稱）。",
      "Polyrhythm 也新增了「從提示自動建立」。A 和 + 沒有固定順序，所以在編輯列選「A」或「+」再點一下放上。按「完成」後，會從下一小節的第 1 拍起以相同的排列放上 response 的 A 和 +。",
      "遊戲資料已更新為 RHRE fresh 的最新版本（v154）。Hop, Stop N Roll 的「rolling!」現在會邊跳邊滾，也可以選不跳的「(no hops)」。Dog Ninja (3DS)、Bunny Hop、Crab Snacks 等也更新了。以前做的混音開啟時也會使用新的資料。",
    ],
    ko: [
      "Wizard Waltz와 Quiz Show(GBA・3DS)에도 '신호로 자동 만들기'를 추가했어요. 신호(Wizard Waltz는 sprout, Quiz Show는 진행자의 A와 +를 번갈아)를 탭해서 놓고 '완료'를 누르면 다음 마디의 1박부터 플레이어의 동작을 자동으로 놓아요 (Synchro Wings의 '리더의 동작으로 만들기'도 이 이름으로 바뀌었어요).",
      "Polyrhythm에도 '신호로 자동 만들기'를 추가했어요. A와 +는 정해진 순서가 없어서, 편집 바에서 'A'나 '+'를 골라 탭해서 놓아요. '완료'를 누르면 다음 마디의 1박부터 같은 배열로 response의 A・+를 놓아요.",
      "게임 데이터를 RHRE fresh의 최신 버전(v154)으로 바꿨어요. Hop, Stop N Roll의 'rolling!'이 뛰면서 구르게 되었고, 뛰지 않는 '(no hops)'도 고를 수 있어요. Dog Ninja (3DS), Bunny Hop, Crab Snacks 등도 새로워졌어요. 전에 만든 리믹스도 열면 새 데이터를 써요.",
    ],
    es: [
      "Se añadió \"Crear desde las señales\" también a Wizard Waltz y Quiz Show (GBA y 3DS). Toca para poner las señales (sprout en Wizard Waltz; A y + del presentador por turnos en Quiz Show) y pulsa \"Listo\" para añadir los movimientos del jugador desde el tiempo 1 del compás siguiente (\"Crear a partir del líder\" de Synchro Wings ahora también se llama así).",
      "Se añadió \"Crear desde las señales\" también a Polyrhythm. A y + no tienen un orden fijo, así que elige \"A\" o \"+\" en la barra de edición y toca para ponerla. Pulsa \"Listo\" para añadir las respuestas iguales desde el tiempo 1 del compás siguiente.",
      "Los datos de los juegos se actualizaron a la última versión de RHRE fresh (v154). En Hop, Stop N Roll, \"rolling!\" ahora salta mientras rueda, y también puedes elegir \"(no hops)\". Dog Ninja (3DS), Bunny Hop, Crab Snacks y otros también se actualizaron. Los remixes que hiciste antes también usan los datos nuevos al abrirlos.",
    ],
    fr: [
      "Ajout de « Créer à partir des signaux » à Wizard Waltz et Quiz Show (GBA et 3DS) aussi. Touchez pour placer les signaux (sprout dans Wizard Waltz ; A et + de l'animateur tour à tour dans Quiz Show), puis appuyez sur « Terminé » pour ajouter les mouvements du joueur à partir du temps 1 de la mesure suivante (« Créer à partir du chef » de Synchro Wings porte maintenant ce nom aussi).",
      "Ajout de « Créer à partir des signaux » à Polyrhythm aussi. A et + n'ont pas d'ordre fixe : choisissez « A » ou « + » dans la barre d'édition et touchez pour le placer. Appuyez sur « Terminé » pour ajouter les réponses correspondantes à partir du temps 1 de la mesure suivante.",
      "Les données des jeux passent à la dernière version de RHRE fresh (v154). Dans Hop, Stop N Roll, « rolling! » saute maintenant en roulant, et vous pouvez aussi choisir « (no hops) ». Dog Ninja (3DS), Bunny Hop, Crab Snacks et d'autres ont aussi été mis à jour. Les remixes faits avant utilisent aussi les nouvelles données à l'ouverture.",
    ],
    de: [
      "„Aus Signalen erstellen“ jetzt auch bei Wizard Waltz und Quiz Show (GBA und 3DS). Tippe, um die Signale zu setzen (bei Wizard Waltz Sprouts, bei Quiz Show abwechselnd A und + des Moderators), und dann auf „Fertig“, um die Bewegungen des Spielers ab Schlag 1 des nächsten Takts hinzuzufügen („Aus den Bewegungen des Anführers erstellen“ bei Synchro Wings heißt jetzt auch so).",
      "„Aus Signalen erstellen“ jetzt auch bei Polyrhythm. A und + haben keine feste Reihenfolge, also wähle in der Bearbeitungsleiste „A“ oder „+“ und tippe, um es zu setzen. Tippe auf „Fertig“, um die passenden Antworten ab Schlag 1 des nächsten Takts hinzuzufügen.",
      "Die Spieldaten wurden auf die neueste RHRE-fresh-Version (v154) aktualisiert. In Hop, Stop N Roll hüpft \"rolling!\" jetzt beim Rollen, und du kannst auch \"(no hops)\" wählen. Dog Ninja (3DS), Bunny Hop, Crab Snacks und mehr wurden ebenfalls aktualisiert. Früher erstellte Remixe nutzen beim Öffnen auch die neuen Daten.",
    ],
  },
  {
    v: '1.45.0', date: '2026-12-29',
    ja: [
      "わたり鳥（Synchro Wings）の一覧のいちばん上に「リーダーの動きから作る」を足しました。トラックをタップするたびにリーダーの down と up を交互に置き、「完成」を押すと、最後の up と同じ拍に turn pass、次の小節の 1 拍目から群れの同じ動きを自動で置きます。",
    ],
    en: [
      "Added \"Make from the leader's moves\" to the top of the Synchro Wings list. Each tap on the tracks places the leader's down and up in turn; press \"Done\" to add the turn pass on the last up and the flock's matching moves from beat 1 of the next measure.",
    ],
    "zh-Hant": [
      "在 Synchro Wings 清單最上方新增「從領頭鳥的動作建立」。每點一下軌道，就會輪流放上領頭鳥的 down 和 up；按「完成」後，會在最後一個 up 的同一拍放上 turn pass，並從下一小節的第 1 拍起自動放上鳥群相同的動作。",
    ],
    ko: [
      "Synchro Wings 목록 맨 위에 '리더의 동작으로 만들기'를 추가했어요. 트랙을 탭할 때마다 리더의 down과 up을 번갈아 놓고, '완료'를 누르면 마지막 up과 같은 박에 turn pass를, 다음 마디의 1박부터 무리의 같은 동작을 자동으로 놓아요.",
    ],
    es: [
      "Se añadió \"Crear a partir del líder\" al principio de la lista de Synchro Wings. Cada toque en las pistas pone el down y el up del líder por turnos; pulsa \"Listo\" para añadir el turn pass en el último up y los mismos movimientos de la bandada desde el tiempo 1 del compás siguiente.",
    ],
    fr: [
      "Ajout de « Créer à partir du chef » en haut de la liste de Synchro Wings. Chaque toucher sur les pistes place tour à tour le down et le up du chef ; appuyez sur « Terminé » pour ajouter le turn pass sur le dernier up et les mêmes mouvements de la nuée à partir du temps 1 de la mesure suivante.",
    ],
    de: [
      "„Aus den Bewegungen des Anführers erstellen“ oben in der Liste von Synchro Wings hinzugefügt. Jedes Tippen auf die Spuren setzt abwechselnd down und up des Anführers; tippe auf „Fertig“, um den Turn Pass auf das letzte up und die gleichen Bewegungen des Schwarms ab Schlag 1 des nächsten Takts hinzuzufügen.",
    ],
  },
  {
    v: '1.44.0', date: '2026-12-24',
    ja: [
      "設定の「編集画面」に「キューを光らせる」を足しました。オフにすると、再生中に音が鳴ったブロックが光らなくなります。動画の書き出しも同じになります（はじめはオンです）。",
    ],
    en: [
      "Added \"Light up cues\" to the Editor section of Settings. Turn it off and blocks no longer light up when they sound during playback; exported videos follow this too (on by default).",
    ],
    "zh-Hant": [
      "在設定的「編輯畫面」新增「讓提示音發光」。關閉後，播放時發出聲音的方塊就不會發光，匯出的影片也一樣（預設為開啟）。",
    ],
    ko: [
      "설정의 '편집 화면'에 '큐 빛나게 하기'를 추가했어요. 끄면 재생 중 소리가 나는 블록이 빛나지 않아요. 동영상 내보내기도 같아요(처음에는 켜져 있어요).",
    ],
    es: [
      "Se añadió \"Iluminar los cues\" en Editor de Configuración. Si lo desactivas, los bloques ya no se iluminan al sonar durante la reproducción; los videos exportados también lo siguen (activado por defecto).",
    ],
    fr: [
      "Ajout de « Faire briller les cues » dans Éditeur des paramètres. Désactivé, les blocs ne s'illuminent plus quand ils sonnent pendant la lecture ; les vidéos exportées suivent aussi ce réglage (activé par défaut).",
    ],
    de: [
      "„Cues aufleuchten lassen“ unter „Editor“ in den Einstellungen hinzugefügt. Ist es aus, leuchten Blöcke beim Abspielen nicht mehr auf, wenn sie erklingen; exportierte Videos richten sich ebenfalls danach (standardmäßig an).",
    ],
  },
  {
    v: '1.43.2', date: '2026-12-24',
    ja: [
      "パターンを分解したら、選んでいるものがすべて外れるようにしました（「複数選択」もオフになります）。",
      "「音楽を選ぶ」で追加した曲が、一覧のいちばん上に入るようにしました。",
    ],
    en: [
      "Splitting a pattern now deselects everything (Multi-select turns off too).",
      "Songs added in Choose music now go to the top of the list.",
    ],
    "zh-Hant": [
      "拆分樣式後，現在會取消所有選取（「多選」也會關閉）。",
      "在「選擇音樂」新增的歌曲，現在會加到清單的最上面。",
    ],
    ko: [
      "패턴을 나누면 선택한 것이 모두 해제되게 했어요('여러 개 선택'도 꺼져요).",
      "'음악 선택'에서 추가한 곡이 목록 맨 위에 들어가게 했어요.",
    ],
    es: [
      "Al dividir un patrón ahora se quita toda la selección (la Selección múltiple también se desactiva).",
      "Las canciones añadidas en Elegir música ahora aparecen al principio de la lista.",
    ],
    fr: [
      "Diviser un motif désélectionne maintenant tout (la Sélection multiple se désactive aussi).",
      "Les morceaux ajoutés dans Choisir la musique apparaissent maintenant en haut de la liste.",
    ],
    de: [
      "Beim Aufteilen eines Musters wird jetzt die gesamte Auswahl aufgehoben (auch die Mehrfachauswahl wird ausgeschaltet).",
      "In „Musik wählen“ hinzugefügte Songs landen jetzt ganz oben in der Liste.",
    ],
  },
  {
    v: '1.43.1', date: '2026-12-24',
    ja: [
      "みんなで編集のチャットの翻訳で、ゲーム名を正しい名前で訳すようにしました（例：Karate Man → カラテ家）。日本語へは日本語の名前、ほかの言語へは英語の名前になります。",

      "チャットの翻訳で、訳せなかったメッセージや返事が来なかったメッセージは、少し待って自動でやり直すようにしました。",    ],
    en: [
      "Chat translation in Edit together now uses the proper game names (e.g. カラテ家 → Karate Man). Translations into Japanese use the Japanese names, and other languages use the English names.",

      "Chat translation now automatically retries messages that couldn't be translated or got no reply.",    ],
    "zh-Hant": [
      "「一起編輯」的聊天翻譯現在會使用正確的遊戲名稱（例：カラテ家 → Karate Man）。翻譯成日文時使用日文名稱，其他語言則使用英文名稱。",

      "聊天翻譯中，無法翻譯或沒有回應的訊息，現在會稍等一下後自動重試。",    ],
    ko: [
      "함께 편집 채팅 번역에서 게임 이름을 정확한 이름으로 번역하게 했어요(예: カラテ家 → Karate Man). 일본어로는 일본어 이름, 다른 언어로는 영어 이름이 돼요.",

      "채팅 번역에서 번역하지 못했거나 응답이 없던 메시지는 잠시 후 자동으로 다시 시도하게 했어요.",    ],
    es: [
      "La traducción del chat de Editar juntos ahora usa los nombres correctos de los juegos (p. ej., カラテ家 → Karate Man). Al japonés se usan los nombres japoneses y a los demás idiomas, los nombres en inglés.",

      "La traducción del chat ahora vuelve a intentar automáticamente los mensajes que no se pudieron traducir o que no recibieron respuesta.",    ],
    fr: [
      "La traduction du chat d'Éditer ensemble utilise maintenant les bons noms de jeux (ex. : カラテ家 → Karate Man). Vers le japonais, ce sont les noms japonais ; vers les autres langues, les noms anglais.",

      "La traduction du chat réessaie maintenant automatiquement les messages qui n'ont pas pu être traduits ou qui sont restés sans réponse.",    ],
    de: [
      "Die Chat-Übersetzung von Gemeinsam bearbeiten verwendet jetzt die richtigen Spielnamen (z. B. カラテ家 → Karate Man). Ins Japanische werden die japanischen Namen verwendet, in andere Sprachen die englischen.",

      "Die Chat-Übersetzung versucht Nachrichten, die nicht übersetzt werden konnten oder keine Antwort bekamen, jetzt automatisch erneut.",    ],
  },
  {
    v: '1.43.0', date: '2026-12-24',
    ja: [
      "みんなで編集のチャットを訳せるようにしました。ほかの言語の人が部屋にいると、チャットの「チャット」の横に「日本語に翻訳」が出ます。押すと、ほかの言語のメッセージが斜めの文字で日本語になります（「原文を表示」で元に戻ります）。ほかの言語の人ばかりの部屋に入ったときは、はじめから訳します。訳すのは部屋のサーバー（Cloudflare）の AI です。",
      "部屋に入っている間に画面の言語を変えると、下の部屋の帯が前の言語のままだったのを直しました。",
    ],
    en: [
      "You can now translate the Edit together chat. When someone in the room uses another language, \"Translate to English\" appears next to \"Chat\". Press it and messages in other languages are shown in English in italics (\"Show original\" switches back). If you join a room where everyone uses another language, it translates from the start. Translation is done by AI on the room server (Cloudflare).",
      "Fixed the room bar at the bottom staying in the old language when you changed the display language while in a room.",
    ],
    "zh-Hant": [
      "「一起編輯」的聊天現在可以翻譯了。房間裡有使用其他語言的人時，聊天的「聊天」旁邊會出現「翻譯成中文」。按下後，其他語言的訊息會以斜體文字顯示為中文（按「顯示原文」可以回到原文）。進入全是其他語言的人的房間時，會從一開始就翻譯。翻譯由房間伺服器（Cloudflare）的 AI 進行。",
      "修正了在房間裡變更畫面語言時，下方的房間列仍是原本語言的問題。",
    ],
    ko: [
      "함께 편집 채팅을 번역할 수 있게 됐어요. 방에 다른 언어를 쓰는 사람이 있으면 채팅의 ‘채팅’ 옆에 ‘한국어로 번역’이 나와요. 누르면 다른 언어 메시지가 한국어로 기울여서 보여요(‘원문 보기’로 되돌릴 수 있어요). 다른 언어를 쓰는 사람만 있는 방에 들어가면 처음부터 번역해요. 번역은 방 서버(Cloudflare)의 AI가 해요.",
      "방에 있는 동안 화면 언어를 바꾸면 아래의 방 표시줄이 이전 언어로 남아 있던 문제를 고쳤어요.",
    ],
    es: [
      "Ahora se puede traducir el chat de Editar juntos. Cuando alguien de la sala usa otro idioma, aparece «Traducir al español» junto a «Chat». Al pulsarlo, los mensajes en otros idiomas se muestran en español en cursiva («Ver original» vuelve al texto original). Si entras en una sala donde todos usan otro idioma, se traduce desde el principio. La traducción la hace la IA del servidor de la sala (Cloudflare).",
      "Se corrigió que la barra de la sala, abajo, se quedara en el idioma anterior al cambiar el idioma de la pantalla dentro de una sala.",
    ],
    fr: [
      "Le chat d'Éditer ensemble peut maintenant être traduit. Quand quelqu'un dans le salon utilise une autre langue, « Traduire en français » apparaît à côté de « Chat ». Appuyez dessus et les messages dans d'autres langues s'affichent en français en italique (« Voir l'original » revient au texte d'origine). Si vous rejoignez un salon où tout le monde utilise une autre langue, la traduction est active dès le début. C'est l'IA du serveur du salon (Cloudflare) qui traduit.",
      "Correction : la barre du salon, en bas, restait dans l'ancienne langue quand on changeait la langue de l'écran dans un salon.",
    ],
    de: [
      "Der Chat von Gemeinsam bearbeiten lässt sich jetzt übersetzen. Wenn jemand im Raum eine andere Sprache nutzt, erscheint neben „Chat“ „Auf Deutsch übersetzen“. Tippst du darauf, werden Nachrichten in anderen Sprachen kursiv auf Deutsch angezeigt („Original anzeigen“ schaltet zurück). Betrittst du einen Raum, in dem alle eine andere Sprache nutzen, wird von Anfang an übersetzt. Übersetzt wird von der KI des Raumservers (Cloudflare).",
      "Behoben: Die Raumleiste unten blieb in der alten Sprache, wenn du die Anzeigesprache in einem Raum geändert hast.",
    ],
  },
  {
    v: '1.42.1', date: '2026-12-23',
    ja: [
      "みんなで編集で、電池が切れた・急に閉じたなどで切れた人が、部屋に入ったまま残ることがあったのを直しました。返事のない人は 1〜2 分で部屋から外れます。その人が管理者だったときは、いちばん前から部屋にいる人が管理者になります。",
    ],
    en: [
      "In Edit together, people whose connection ended suddenly (battery died, device closed, etc.) sometimes stayed in the room. They now leave the room within 1–2 minutes. If they were the host, the person who has been in the room the longest becomes the host.",
    ],
    'zh-Hant': [
      "在「一起編輯」中，因為沒電或突然關閉等原因斷線的人，有時會一直留在房間裡。現在沒有回應的人會在 1～2 分鐘內離開房間。如果那個人是房主，會由在房間裡最久的人成為房主。",
    ],
    ko: [
      "함께 편집에서 배터리가 나가거나 갑자기 닫는 등으로 연결이 끊긴 사람이 방에 계속 남아 있는 경우가 있었어요. 이제 응답이 없는 사람은 1~2분 안에 방에서 나가요. 그 사람이 방장이었다면 방에 가장 오래 있던 사람이 방장이 돼요.",
    ],
    es: [
      "En Editar juntos, a veces se quedaba en la sala alguien cuya conexión se cortó de golpe (se quedó sin batería, cerró el dispositivo, etc.). Ahora sale de la sala en 1 o 2 minutos. Si era el anfitrión, pasa a serlo la persona que lleva más tiempo en la sala.",
    ],
    fr: [
      "Dans Éditer ensemble, une personne dont la connexion s'était coupée d'un coup (batterie vide, appareil fermé, etc.) restait parfois dans le salon. Elle quitte maintenant le salon en 1 à 2 minutes. Si c'était l'hôte, la personne présente depuis le plus longtemps devient l'hôte.",
    ],
    de: [
      "In Gemeinsam bearbeiten blieben Leute, deren Verbindung plötzlich abbrach (Akku leer, Gerät zugeklappt usw.), manchmal im Raum. Jetzt verlassen sie den Raum nach 1–2 Minuten. Waren sie Gastgeber, wird die Person Gastgeber, die am längsten im Raum ist.",
    ],
  },
  {
    v: '1.42.0', date: '2026-12-20',
    ja: [
      "iPad でチャットを打つとき、画面全体を上げないようにしました。チャットの箱だけが、キーボードのすぐ上に来ます。",
      "日本語のほかの言語で、一部の確認のウィンドウの題名が日本語のままだったのを直しました。",
    ],
    en: [
      "On iPad, the whole screen no longer moves up when you type in the chat. Only the chat box moves, right above the keyboard.",
      "Fixed some confirmation window titles that stayed in Japanese in other languages.",
    ],
    'zh-Hant': [
      "在 iPad 上輸入聊天訊息時，整個畫面不會再往上移。只有聊天框會移到鍵盤正上方。",
      "修正了在其他語言中，部分確認視窗的標題仍顯示日文的問題。",
    ],
    ko: [
      "iPad에서 채팅을 입력할 때 화면 전체가 올라가지 않게 했어요. 채팅 상자만 키보드 바로 위로 와요.",
      "다른 언어에서 일부 확인 창의 제목이 일본어로 남아 있던 문제를 고쳤어요.",
    ],
    es: [
      "En iPad, la pantalla ya no sube entera al escribir en el chat. Solo se mueve el cuadro del chat, justo encima del teclado.",
      "Se han corregido algunos títulos de ventanas de confirmación que seguían en japonés en otros idiomas.",
    ],
    fr: [
      "Sur iPad, l'écran entier ne remonte plus quand vous écrivez dans le chat. Seule la boîte de chat se place juste au-dessus du clavier.",
      "Correction de titres de fenêtres de confirmation qui restaient en japonais dans les autres langues.",
    ],
    de: [
      "Auf dem iPad rutscht beim Tippen im Chat nicht mehr der ganze Bildschirm nach oben. Nur das Chatfeld wandert direkt über die Tastatur.",
      "Einige Titel von Bestätigungsfenstern, die in anderen Sprachen japanisch blieben, sind jetzt übersetzt.",
    ],
  },
  {
    v: '1.41.2', date: '2026-12-19',
    ja: [
      "みんなで編集で部屋の曲が届かないとき、iPhone・iPad・Mac の Safari では、iCloud の「プライベートリレー」を切る方法を部屋の画面に出すようにしました。使い方にも書きました。",
    ],
    en: [
      "When the room's song doesn't arrive in Edit together, Safari on iPhone, iPad and Mac now shows how to turn off iCloud \"Private Relay\" in the room window. It's in the help too.",
    ],
    'zh-Hant': [
      "在「一起編輯」中收不到房間的歌曲時，iPhone、iPad 和 Mac 的 Safari 會在房間畫面顯示如何關閉 iCloud 的「私密轉送」。使用說明中也有寫。",
    ],
    ko: [
      "함께 편집에서 방의 곡이 도착하지 않을 때, iPhone·iPad·Mac의 Safari에서는 iCloud \"비공개 릴레이\"를 끄는 방법이 방 화면에 나와요. 사용법에도 적어 두었어요.",
    ],
    es: [
      "Cuando la canción de la sala no llega en Editar juntos, Safari en iPhone, iPad y Mac ahora muestra en la ventana de la sala cómo desactivar el «Relay privado» de iCloud. También está en la ayuda.",
    ],
    fr: [
      "Quand la chanson du salon n'arrive pas dans Éditer ensemble, Safari sur iPhone, iPad et Mac indique maintenant dans la fenêtre du salon comment désactiver le « Relais privé » iCloud. C'est aussi dans l'aide.",
    ],
    de: [
      "Wenn das Lied des Raums in Gemeinsam bearbeiten nicht ankommt, zeigt Safari auf iPhone, iPad und Mac jetzt im Raumfenster, wie man iCloud „Privat-Relay“ ausschaltet. Es steht auch in der Hilfe.",
    ],
  },
  {
    v: '1.41.1', date: '2026-12-19',
    ja: [
      "iPhone の横向きでチャットを打つとき、入力欄がまだキーボードに隠れることがあったのを直しました。",
    ],
    en: [
      "Fixed the chat input still sometimes being hidden behind the keyboard on iPhone in landscape.",
    ],
    'zh-Hant': [
      "修正了在 iPhone 橫向輸入聊天訊息時，輸入欄有時仍會被鍵盤遮住的問題。",
    ],
    ko: [
      "iPhone 가로 화면에서 채팅을 입력할 때 입력란이 여전히 키보드에 가려지는 일이 있던 문제를 고쳤어요.",
    ],
    es: [
      "Se corrigió que, en iPhone en horizontal, el teclado todavía tapara a veces el campo de texto del chat.",
    ],
    fr: [
      "Correction : sur iPhone en mode paysage, le champ du chat était encore parfois caché par le clavier.",
    ],
    de: [
      "Behoben: Auf dem iPhone wurde das Chat-Eingabefeld im Querformat manchmal noch von der Tastatur verdeckt.",
    ],
  },
  {
    v: '1.41.0', date: '2026-12-19',
    ja: [
      "みんなで編集のチャットの高さを変えられるようにしました。上の端のつまみを上下にドラッグします（ダブルタップで元に戻ります）。",
      "横向きでチャットを打つとき、入力欄がキーボードに隠れることがあったのを直しました。打っている途中でスマホを縦にしたときに隠れるのも直しました。",
      "部屋に入ったとき、チャットが古いメッセージの所から出ていたのを、新しいメッセージが見えるようにしました。",
      "スマホを横にしたままホーム画面のアプリを開くと、画面の一部しか出ないことがあったのを直しました。",
    ],
    en: [
      "You can now change the height of the chat in Edit together. Drag the grip on its top edge up or down (double-tap to reset).",
      "Fixed the chat input sometimes being hidden behind the keyboard in landscape. It also no longer gets hidden when you turn the phone upright while typing.",
      "When you join a room, the chat now starts at the newest messages instead of the oldest ones.",
      "Fixed only part of the screen sometimes showing when opening the Home Screen app while holding the phone sideways.",
    ],
    'zh-Hant': [
      "現在可以調整「一起編輯」聊天的高度。上下拖曳上緣的把手即可（點兩下恢復原狀）。",
      "修正了橫向輸入聊天訊息時，輸入欄有時會被鍵盤遮住的問題。輸入途中把手機轉成直向時也不會再被遮住。",
      "進入房間時，聊天會顯示最新的訊息，而不是從最舊的訊息開始。",
      "修正了手機橫拿時開啟主畫面上的 App，有時只會顯示部分畫面的問題。",
    ],
    ko: [
      "함께 편집의 채팅 높이를 바꿀 수 있어요. 위쪽 끝의 손잡이를 위아래로 드래그하세요(두 번 탭하면 원래대로).",
      "가로 화면에서 채팅을 입력할 때 입력란이 키보드에 가려지는 일이 있던 문제를 고쳤어요. 입력 중에 휴대폰을 세로로 돌렸을 때 가려지는 것도 고쳤어요.",
      "방에 들어갔을 때 채팅이 오래된 메시지부터 보이던 것을, 새 메시지가 보이도록 했어요.",
      "휴대폰을 가로로 든 채 홈 화면의 앱을 열면 화면의 일부만 나오는 일이 있던 문제를 고쳤어요.",
    ],
    es: [
      "Ahora puedes cambiar la altura del chat de Editar juntos. Arrastra hacia arriba o abajo el tirador del borde superior (doble toque para restablecer).",
      "Se corrigió que, en horizontal, el teclado a veces tapara el campo de texto del chat. Tampoco queda tapado ya si giras el teléfono a vertical mientras escribes.",
      "Al entrar en una sala, el chat ahora muestra los mensajes más recientes en lugar de empezar por los más antiguos.",
      "Se corrigió que a veces solo se viera parte de la pantalla al abrir la app de la pantalla de inicio con el teléfono en horizontal.",
    ],
    fr: [
      "Vous pouvez maintenant changer la hauteur du chat dans Éditer ensemble. Faites glisser la poignée du bord supérieur vers le haut ou le bas (double toucher pour réinitialiser).",
      "Correction : en mode paysage, le champ du chat était parfois caché par le clavier. Il n'est plus caché non plus si vous redressez le téléphone pendant la saisie.",
      "Quand vous entrez dans un salon, le chat affiche maintenant les messages les plus récents au lieu de commencer par les plus anciens.",
      "Correction : une partie seulement de l'écran s'affichait parfois quand on ouvrait l'app de l'écran d'accueil avec le téléphone à l'horizontale.",
    ],
    de: [
      "Die Höhe des Chats in Gemeinsam bearbeiten lässt sich jetzt ändern. Ziehe den Griff am oberen Rand nach oben oder unten (doppelt tippen zum Zurücksetzen).",
      "Behoben: Im Querformat wurde das Chat-Eingabefeld manchmal von der Tastatur verdeckt. Auch wenn du das Handy beim Tippen hochkant drehst, bleibt es jetzt sichtbar.",
      "Beim Betreten eines Raums zeigt der Chat jetzt die neuesten Nachrichten statt der ältesten.",
      "Behoben: Wurde die Home-Bildschirm-App mit quer gehaltenem Handy geöffnet, war manchmal nur ein Teil des Bildschirms zu sehen.",
    ],
  },
  {
    v: '1.40.1', date: '2026-12-18',
    ja: [
      "みんなで編集で、曲を受け取っている途中にほかのアプリに切り替えて戻ったときなどに、「曲を持っている人につないでいます…」のまま進まなくなることがあったのを直しました。",
      "それでも「つないでいます」のまま 45 秒たったときは、自動で頼み直すようにしました。",
    ],
    en: [
      "Fixed songs in Edit together sometimes getting stuck at \"Connecting to someone who has the song…\", for example after switching to another app and back while the song was arriving.",
      "If it still stays at \"Connecting…\" for 45 seconds, it now asks again automatically.",
    ],
    'zh-Hant': [
      "修正了在「一起編輯」中，接收歌曲途中切換到其他 App 再回來時等情況下，有時會一直停在「正在連線到有這首歌的人…」的問題。",
      "如果仍然停在「正在連線」超過 45 秒，現在會自動重新請求。",
    ],
    ko: [
      "함께 편집에서 곡을 받는 도중 다른 앱으로 전환했다가 돌아왔을 때 등, \"곡을 가진 사람과 연결하는 중…\"에서 멈추는 일이 있던 문제를 고쳤어요.",
      "그래도 \"연결하는 중\"인 채로 45초가 지나면 자동으로 다시 요청해요.",
    ],
    es: [
      "Se corrigió que, en Editar juntos, la canción a veces se quedaba en \"Conectando con alguien que tiene la canción…\", por ejemplo al cambiar a otra app y volver mientras llegaba.",
      "Si aun así se queda en \"Conectando…\" durante 45 segundos, ahora lo vuelve a pedir automáticamente.",
    ],
    fr: [
      "Correction : dans Éditer ensemble, la chanson restait parfois bloquée sur « Connexion à quelqu'un qui a la chanson… », par exemple après être passé à une autre app et revenu pendant la réception.",
      "Si elle reste malgré tout sur « Connexion… » pendant 45 secondes, la demande est maintenant relancée automatiquement.",
    ],
    de: [
      "Behoben: In Gemeinsam bearbeiten blieb das Lied manchmal bei „Verbindung zu jemandem mit dem Lied …“ hängen, zum Beispiel nach dem Wechsel in eine andere App und zurück, während das Lied ankam.",
      "Bleibt es trotzdem 45 Sekunden bei „Verbindung …“, wird jetzt automatisch neu angefragt.",
    ],
  },
  {
    v: '1.40.0', date: '2026-12-18',
    ja: [
      "みんなで編集で、曲がたまに届かない（0% のまま進まず、「曲が届きませんでした」になる）のを直しました。iPhone が曲を送る側になると、途中で止まることがよくありました。",
      "曲を持っている人が混んでいるときは順番を待ち、返事がない人（アプリを裏にしている人など）は早めに飛ばして、ほかの人に頼むようにしました。",
      "届かなかったときは、部屋の画面の「もう一度受け取る」で頼み直せます。アプリに戻ってきたときも、自動で頼み直します。",
      "スマホを縦にして横向きの画面で使っているとき、ブロックを選ぶと出るバーの再生ボタンが、左の端に重なって出ていたのを直しました。",
    ],
    en: [
      "Fixed songs sometimes not arriving in Edit together (stuck at 0% and ending with a message that the song didn't arrive). When an iPhone was the one sending the song, it often stopped partway.",
      "If the people with the song are busy, you now wait for your turn, and people who don't respond (for example, with the app in the background) are skipped sooner so someone else is asked.",
      "If the song doesn't arrive, you can ask again with \"Receive again\" in the room window. It also asks again automatically when you come back to the app.",
      "Fixed the play buttons of the edit bar (shown when you select blocks) appearing over its left end when the phone is held upright with the screen in landscape.",
    ],
    'zh-Hant': [
      "修正了「一起編輯」中歌曲有時送不到的問題（停在 0% 不動，最後顯示歌曲沒有送達）。由 iPhone 傳送歌曲時，常會在中途停住。",
      "有這首歌的人在忙時，現在會排隊等候；沒有回應的人（例如把 App 切到背景）會更快跳過，改向其他人索取。",
      "沒有送達時，可以按房間畫面的「重新接收」再試一次。回到 App 時也會自動重新索取。",
      "修正了手機直拿、畫面保持橫向時，選取方塊後出現的編輯列中，播放按鈕重疊顯示在左端的問題。",
    ],
    ko: [
      "함께 편집에서 곡이 가끔 도착하지 않던 문제(0%에서 멈추고 결국 곡이 도착하지 않았다고 나옴)를 고쳤어요. iPhone이 곡을 보내는 쪽일 때 중간에 멈추는 일이 많았어요.",
      "곡을 가진 사람이 바쁠 때는 차례를 기다리고, 응답이 없는 사람(앱을 백그라운드로 보낸 사람 등)은 더 빨리 건너뛰고 다른 사람에게 부탁하도록 했어요.",
      "도착하지 않았을 때는 방 화면의 \"다시 받기\"로 다시 요청할 수 있어요. 앱으로 돌아왔을 때도 자동으로 다시 요청해요.",
      "스마트폰을 세로로 들고 가로 화면으로 쓸 때, 블록을 선택하면 나오는 편집 바의 재생 버튼이 왼쪽 끝에 겹쳐 나오던 문제를 고쳤어요.",
    ],
    es: [
      "Se corrigió que a veces la canción no llegara en Editar juntos (se quedaba en 0 % y acababa diciendo que no había llegado). Cuando un iPhone era quien enviaba la canción, a menudo se detenía a mitad.",
      "Si quienes tienen la canción están ocupados, ahora esperas tu turno, y a quien no responde (por ejemplo, con la app en segundo plano) se le salta antes para pedírsela a otra persona.",
      "Si la canción no llega, puedes volver a pedirla con «Volver a recibir» en la ventana de la sala. También se vuelve a pedir sola al volver a la app.",
      "Se corrigió que los botones de reproducción de la barra de edición (la que sale al seleccionar bloques) aparecieran encima de su extremo izquierdo con el móvil en vertical y la pantalla en horizontal.",
    ],
    fr: [
      "Correction : dans Éditer ensemble, la chanson n'arrivait parfois pas (bloquée à 0 %, puis un message indiquant qu'elle n'était pas arrivée). Quand c'était un iPhone qui envoyait la chanson, l'envoi s'arrêtait souvent en cours de route.",
      "Si les personnes qui ont la chanson sont occupées, vous attendez maintenant votre tour, et celles qui ne répondent pas (par exemple avec l'app en arrière-plan) sont passées plus vite pour demander à quelqu'un d'autre.",
      "Si la chanson n'arrive pas, vous pouvez la redemander avec « Recevoir à nouveau » dans la fenêtre du salon. Elle est aussi redemandée automatiquement quand vous revenez dans l'app.",
      "Correction : téléphone tenu à la verticale avec l'écran à l'horizontale, les boutons de lecture de la barre d'édition (affichée quand des blocs sont sélectionnés) apparaissaient par-dessus son extrémité gauche.",
    ],
    de: [
      "Behoben: Beim gemeinsamen Bearbeiten kam das Lied manchmal nicht an (blieb bei 0 % stehen und endete mit der Meldung, dass es nicht angekommen ist). Wenn ein iPhone das Lied gesendet hat, blieb die Übertragung oft mittendrin stehen.",
      "Wenn alle mit dem Lied beschäftigt sind, wartest du jetzt, bis du dran bist, und wer nicht antwortet (zum Beispiel mit der App im Hintergrund), wird schneller übersprungen, damit jemand anderes gefragt wird.",
      "Wenn das Lied nicht ankommt, kannst du es im Raumfenster mit „Erneut empfangen“ noch einmal anfordern. Beim Zurückkehren in die App wird es auch automatisch erneut angefordert.",
      "Behoben: Wenn das Handy hochkant gehalten wird und der Bildschirm im Querformat bleibt, lagen die Wiedergabeknöpfe der Bearbeitungsleiste (erscheint beim Auswählen von Blöcken) über ihrem linken Ende.",
    ],
  },
  {
    v: '1.39.0', date: '2026-12-18',
    ja: [
      "スマホでは、縦にしても（寝転んで使うときなど）画面が横向きのままになるようにしました。ホーム画面に追加した iPhone のアプリで上下が逆になったときは、出てくる「上下を入れ替える」を押してください（次からはその向きになります）。文字を入れるときはキーボードが縦向きで出るので、入力欄も画面の上に縦向きで出します（「完了」で戻ります）。チャットは、入力欄がキーボードのすぐ上に出て、その上に今までの会話が出ます。",
    ],
    en: [
      "On phones, the screen now stays in landscape even when you turn the phone upright (for example, when lying down). If it is upside down in the iPhone Home Screen app, tap \"Flip it\" when it appears (it remembers the direction). When you type, the keyboard appears upright, so the text box also appears upright at the top of the screen (tap \"Done\" to go back). In the chat, the text box appears just above the keyboard, with the conversation above it.",
    ],
    'zh-Hant': [
      "在手機上，即使把手機轉成直向（例如躺著使用時），畫面現在也會保持橫向。在加到主畫面的 iPhone App 裡上下顛倒時，請按出現的「上下翻轉」（之後會記住這個方向）。輸入文字時鍵盤會以直向出現，所以輸入欄也會以直向顯示在畫面上方（按「完成」即可返回）。聊天時，輸入欄會出現在鍵盤正上方，上面會顯示之前的對話。",
    ],
    ko: [
      "스마트폰을 세로로 돌려도(누워서 쓸 때 등) 화면이 가로 그대로 있게 했어요. 홈 화면에 추가한 iPhone 앱에서 위아래가 거꾸로 되면, 나타나는 \"위아래 뒤집기\"를 눌러 주세요(다음부터는 그 방향이 돼요). 글자를 입력할 때는 키보드가 세로로 나오기 때문에, 입력칸도 화면 위쪽에 세로로 보여 줘요(\"완료\"를 누르면 돌아가요). 채팅에서는 입력칸이 키보드 바로 위에 나오고, 그 위에 지금까지의 대화가 보여요.",
    ],
    es: [
      "En el móvil, la pantalla ahora sigue en horizontal aunque pongas el móvil en vertical (por ejemplo, tumbado). Si en la app de la pantalla de inicio del iPhone se ve al revés, toca \"Darle la vuelta\" cuando aparezca (recuerda la dirección). Al escribir, el teclado sale en vertical, así que el cuadro de texto también aparece en vertical arriba de la pantalla (toca \"Listo\" para volver). En el chat, el cuadro de texto aparece justo encima del teclado, con la conversación encima.",
    ],
    fr: [
      "Sur téléphone, l'écran reste maintenant à l'horizontale même si vous tenez le téléphone à la verticale (par exemple allongé). Si l'app de l'écran d'accueil de l'iPhone s'affiche à l'envers, touchez « Retourner » quand il apparaît (le sens est mémorisé). Pour écrire, le clavier s'affiche à la verticale ; la zone de texte apparaît donc aussi à la verticale en haut de l'écran (touchez « Terminé » pour revenir). Dans le chat, la zone de texte apparaît juste au-dessus du clavier, avec la conversation au-dessus.",
    ],
    de: [
      "Auf dem Handy bleibt der Bildschirm jetzt im Querformat, auch wenn du das Handy hochkant hältst (zum Beispiel im Liegen). Steht es in der iPhone-App vom Home-Bildschirm auf dem Kopf, tippe auf „Umdrehen“, wenn es erscheint (die Richtung wird gemerkt). Beim Tippen erscheint die Tastatur hochkant, deshalb erscheint auch das Eingabefeld hochkant oben auf dem Bildschirm (mit „Fertig“ geht es zurück). Im Chat erscheint das Eingabefeld direkt über der Tastatur, darüber der bisherige Verlauf.",
    ],
  },
  {
    v: '1.38.0', date: '2026-12-17',
    ja: [
      "テンポの変更を選んだまま、編集バーの削除・複製や、「…」のコピー・貼り付け、Delete キーが使えるようにしました（ブロックといっしょに選んでいれば、いっしょに）。選んだテンポの印や選んだブロックをドラッグすると、選んだテンポの変更もいっしょに動きます。",
      "編集バーの「テンポ N 個」で、テンポをまとめて 2 倍・半分・入れた数にできるようにしました。",
    ],
    en: [
      "Selected tempo changes now work with Delete and Duplicate in the edit bar, Copy and Paste in \"…\", and the Delete key (together with any selected blocks). Dragging a selected tempo marker or the selected blocks moves the selected tempo changes along.",
      "\"Tempo (N)\" in the edit bar can now double, halve or set the tempo of all selected tempo changes at once.",
    ],
    'zh-Hant': [
      "選取速度變化後，現在可以用編輯列的刪除・複製、「…」的拷貝・貼上，以及 Delete 鍵（和方塊一起選取時會一起處理）。拖曳選取的速度標記或選取的方塊，選取的速度變化也會一起移動。",
      "編輯列的「速度 N 個」現在可以把速度一次改成 2 倍、一半或輸入的數字。",
    ],
    ko: [
      "템포 변경을 선택한 채로 편집 바의 삭제·복제, \"…\"의 복사·붙여넣기, Delete 키를 쓸 수 있게 했어요(블록과 함께 선택했다면 함께). 선택한 템포 표시나 선택한 블록을 드래그하면 선택한 템포 변경도 함께 움직여요.",
      "편집 바의 \"템포 N개\"에서 템포를 한꺼번에 2배·절반·입력한 숫자로 바꿀 수 있게 했어요.",
    ],
    es: [
      "Los cambios de tempo seleccionados ahora funcionan con Borrar y Duplicar de la barra de edición, Copiar y Pegar de \"…\" y la tecla Supr (junto con los bloques seleccionados). Al arrastrar un marcador de tempo seleccionado o los bloques seleccionados, los cambios de tempo seleccionados se mueven con ellos.",
      "\"Tempo (N)\" de la barra de edición ahora puede poner el doble, la mitad o un número para todos los cambios de tempo seleccionados a la vez.",
    ],
    fr: [
      "Les changements de tempo sélectionnés marchent maintenant avec Supprimer et Dupliquer de la barre d'édition, Copier et Coller de « … » et la touche Suppr (avec les blocs sélectionnés, le cas échéant). Faire glisser un marqueur de tempo sélectionné ou les blocs sélectionnés déplace aussi les changements de tempo sélectionnés.",
      "« Tempo (N) » dans la barre d'édition peut maintenant doubler, diviser par deux ou fixer le tempo de tous les changements sélectionnés d'un coup.",
    ],
    de: [
      "Ausgewählte Tempowechsel funktionieren jetzt mit Löschen und Duplizieren in der Bearbeitungsleiste, Kopieren und Einfügen unter „…“ und der Entf-Taste (zusammen mit ausgewählten Blöcken). Ziehst du eine ausgewählte Tempomarkierung oder die ausgewählten Blöcke, bewegen sich die ausgewählten Tempowechsel mit.",
      "„Tempo (N)“ in der Bearbeitungsleiste kann das Tempo aller ausgewählten Tempowechsel jetzt auf einmal verdoppeln, halbieren oder auf eine Zahl setzen.",
    ],
  },
  {
    v: '1.37.0', date: '2026-12-17',
    ja: [
      "テンポの自動検出を作り直しました。テンポを 0.01 BPM の細かさまで合わせるので、拍の線が曲の最後までずれにくくなりました（Heaven Studio のレベルなど 138 曲で試して、最後まで拍が合う曲が約 5 割から約 7 割半に増えました）。",
      "自動検出で決定すると、音楽の開始位置も、曲の拍がリミックスの拍にぴったり乗るように合わせます（アウフタクトの曲は、小節の頭が 2 小節目の頭に来るように）。曲を選んだあとにメニューの「テンポの自動検出」で調べ直したときも同じです。",
    ],
    en: [
      "Rebuilt tempo auto-detect. It now matches the tempo down to 0.01 BPM, so the beat lines stay on the song to the end much more often (tested on 138 songs such as Heaven Studio levels: songs that stay on the beat to the end went from about 50% to about 75%).",
      "When you confirm an auto-detected tempo, the music start is now set so the song's beats land exactly on the remix's beats (for songs with a pickup, so the first downbeat lands at the start of bar 2). The same goes for \"Auto-detect tempo\" in the menu after you have chosen a song.",
    ],
    'zh-Hant': [
      "重新製作了速度的自動偵測。現在會把速度對到 0.01 BPM 的精細度，拍線更不容易到曲子後段就偏掉（用 Heaven Studio 的關卡等 138 首歌測試，到最後都對拍的歌從約 5 成增加到約 7 成半）。",
      "用自動偵測決定後，音樂的開始位置也會調整成讓歌曲的拍剛好落在混音的拍上（有弱起的歌曲，讓小節開頭落在第 2 小節開頭）。選歌之後用選單的「自動偵測速度」重新偵測時也一樣。",
    ],
    ko: [
      "템포 자동 감지를 새로 만들었어요. 템포를 0.01 BPM 단위까지 맞추기 때문에, 박자 선이 곡 끝까지 잘 어긋나지 않게 되었어요 (Heaven Studio 레벨 등 138곡으로 시험해서, 끝까지 박자가 맞는 곡이 약 5할에서 약 7할 반으로 늘었어요).",
      "자동 감지로 결정하면, 음악 시작 위치도 곡의 박자가 리믹스의 박자에 딱 맞게 맞춰요 (못갖춘마디로 시작하는 곡은 마디의 첫 박이 2마디 첫머리에 오도록). 곡을 고른 뒤 메뉴의 \"템포 자동 감지\"로 다시 찾을 때도 같아요.",
    ],
    es: [
      "Se rehízo la detección automática del tempo. Ahora ajusta el tempo hasta 0,01 BPM, así que las líneas de pulso se mantienen sobre la canción hasta el final mucho más a menudo (probado con 138 canciones, como niveles de Heaven Studio: las que siguen en el pulso hasta el final pasaron de cerca del 50 % a cerca del 75 %).",
      "Al confirmar un tempo detectado, el inicio de la música ahora se ajusta para que los pulsos de la canción caigan justo sobre los del remix (en canciones con anacrusa, para que el primer tiempo fuerte caiga al inicio del compás 2). Lo mismo con \"Detectar el tempo\" del menú después de elegir la canción.",
    ],
    fr: [
      "La détection automatique du tempo a été refaite. Elle ajuste maintenant le tempo au 0,01 BPM près, donc les lignes de temps restent bien plus souvent sur le morceau jusqu'à la fin (testé sur 138 morceaux, dont des niveaux Heaven Studio : ceux qui restent sur le temps jusqu'au bout sont passés d'environ 50 % à environ 75 %).",
      "Quand vous validez un tempo détecté, le début de la musique est maintenant réglé pour que les temps du morceau tombent pile sur ceux du remix (pour les morceaux avec anacrouse, pour que le premier temps fort tombe au début de la mesure 2). Pareil avec « Détecter le tempo » du menu après avoir choisi le morceau.",
    ],
    de: [
      "Die automatische Tempoerkennung wurde neu gebaut. Sie trifft das Tempo jetzt auf 0,01 BPM genau, so dass die Schlaglinien viel öfter bis zum Ende auf dem Lied bleiben (getestet mit 138 Liedern, z. B. Heaven-Studio-Levels: Lieder, die bis zum Ende im Takt bleiben, stiegen von etwa 50 % auf etwa 75 %).",
      "Wenn du ein erkanntes Tempo bestätigst, wird der Musikstart jetzt so gesetzt, dass die Schläge des Lieds genau auf die Schläge des Remixes fallen (bei Liedern mit Auftakt so, dass die erste Eins am Anfang von Takt 2 liegt). Das gilt auch für „Tempo automatisch erkennen“ im Menü, nachdem du ein Lied gewählt hast.",
    ],
  },
  {
    v: '1.36.0', date: '2026-12-16',
    ja: [
      "みんなで編集：パソコンでチャットを別のウィンドウに出しているとき、管理者には、そのウィンドウの上にも許可を待っているもの（入りたい人・お願い・画像）を出すようにしました。届くと「ピンポン」と鳴ります。入りたい人とお願いは、そのウィンドウで許可できます。",
    ],
    en: [
      "Edit together: when the chat is in a separate window on a computer, the host now also sees things waiting for their OK (people who want to join, requests, images) at the top of that window, with a chime when one arrives. Join requests and other requests can be answered right there.",
    ],
    'zh-Hant': [
      "一起編輯：在電腦上把聊天開在另一個視窗時，房主在那個視窗上方也會看到等待許可的項目（想加入的人、請求、圖片）。收到時會響起「叮咚」聲。想加入的人和請求可以直接在那個視窗許可。",
    ],
    ko: [
      "함께 편집: 컴퓨터에서 채팅을 다른 창에 열어 두었을 때, 방장에게는 그 창 위쪽에도 허락을 기다리는 것(들어오고 싶은 사람·부탁·이미지)이 나오게 했어요. 도착하면 \"딩동\" 소리가 나요. 들어오고 싶은 사람과 부탁은 그 창에서 바로 허락할 수 있어요.",
    ],
    es: [
      "Editar juntos: cuando el chat está en una ventana aparte en el ordenador, el anfitrión ahora también ve arriba de esa ventana lo que espera su permiso (quien quiere entrar, peticiones, imágenes), con un sonido cuando llega. Las solicitudes para entrar y las peticiones se pueden responder ahí mismo.",
    ],
    fr: [
      "Éditer ensemble : quand le chat est dans une fenêtre à part sur ordinateur, l'hôte voit aussi en haut de cette fenêtre ce qui attend son accord (personnes qui veulent entrer, demandes, images), avec un son à chaque arrivée. Les demandes d'entrée et les autres demandes peuvent être traitées directement là.",
    ],
    de: [
      "Gemeinsam bearbeiten: Wenn der Chat am Computer in einem eigenen Fenster ist, sieht der Gastgeber jetzt auch oben in diesem Fenster, was auf seine Erlaubnis wartet (Leute, die rein wollen, Anfragen, Bilder), mit einem Ton, wenn etwas ankommt. Beitrittswünsche und Anfragen lassen sich direkt dort beantworten.",
    ],
  },
  {
    v: '1.35.0', date: '2026-12-16',
    ja: [
      "スナップに 3 連符の 1/24 を足しました（1/12 の右）。",
    ],
    en: [
      "Added the triplet step 1/24 to Snap (right of 1/12).",
    ],
    'zh-Hant': [
      "Snap 新增了三連音的 1/24（在 1/12 的右邊）。",
    ],
    ko: [
      "Snap에 셋잇단음표의 1/24를 추가했어요(1/12 오른쪽).",
    ],
    es: [
      "Se añadió el tresillo 1/24 a Snap (a la derecha de 1/12).",
    ],
    fr: [
      "Ajout du triolet 1/24 dans Snap (à droite de 1/12).",
    ],
    de: [
      "Snap hat jetzt die Triole 1/24 (rechts neben 1/12).",
    ],
  },
  {
    v: '1.34.0', date: '2026-12-15',
    ja: [
      "「使用中」タブに、置いてある End Remix とプレイアロングも並ぶようにしました（ミニゲームの後ろ）。押すとその一覧が開き、そのブロックの所へ動きます。",
    ],
    en: [
      "The \"In use\" tab now also shows End Remix and Playalong when you have placed them (after the minigames). Tap one to open its list and jump to that block.",
    ],
    'zh-Hant': [
      "「使用中」分頁現在也會顯示已放置的 End Remix 和 Playalong（在小遊戲後面）。按下後會開啟它的清單，並移動到那個方塊的位置。",
    ],
    ko: [
      "\"사용 중\" 탭에 놓아 둔 End Remix와 플레이얼롱도 나오게 했어요(미니게임 뒤). 누르면 그 목록이 열리고 그 블록 위치로 이동해요.",
    ],
    es: [
      "La pestaña \"En uso\" ahora también muestra End Remix y Playalong cuando los has colocado (después de los minijuegos). Tócalos para abrir su lista e ir a ese bloque.",
    ],
    fr: [
      "L'onglet « Utilisés » affiche maintenant aussi End Remix et Playalong quand vous les avez placés (après les mini-jeux). Touchez-les pour ouvrir leur liste et aller à ce bloc.",
    ],
    de: [
      "Der Tab „Verwendet“ zeigt jetzt auch End Remix und Playalong, wenn du sie platziert hast (hinter den Minispielen). Tippe darauf, um ihre Liste zu öffnen und zu diesem Block zu springen.",
    ],
  },
  {
    v: '1.33.0', date: '2026-12-15',
    ja: [
      "スナップ（置く・動かす間隔）に、3 連符の 1/6 と 1/12 を足しました。スナップの表の横線の下にあります。",
    ],
    en: [
      "Added the triplet steps 1/6 and 1/12 to Snap (the step for placing and moving). You can find them below the line in the Snap menu.",
    ],
    'zh-Hant': [
      "Snap（放置、移動的間隔）新增了三連音的 1/6 和 1/12，在 Snap 選單的橫線下方。",
    ],
    ko: [
      "Snap(놓기·움직이기 간격)에 셋잇단음표의 1/6과 1/12를 추가했어요. Snap 메뉴의 가로선 아래에 있어요.",
    ],
    es: [
      "Se añadieron los tresillos 1/6 y 1/12 a Snap (el paso para colocar y mover). Están debajo de la línea en el menú de Snap.",
    ],
    fr: [
      "Ajout des triolets 1/6 et 1/12 dans Snap (le pas de placement et de déplacement). Ils se trouvent sous la ligne du menu Snap.",
    ],
    de: [
      "Snap (der Abstand zum Platzieren und Verschieben) hat jetzt auch die Triolen 1/6 und 1/12. Sie stehen im Snap-Menü unter der Linie.",
    ],
  },
  {
    v: '1.32.0', date: '2026-12-14',
    ja: [
      "パソコンの Chrome・Edge・Brave など（Chromium を使ったブラウザ）で、みんなで編集のチャットを別の小さなウィンドウに出せるようにしました。チャットの「常識の範囲内で！」の右のボタンを押してください。ほかのウィンドウより上に出るので、編集しながら読めます。閉じると元の場所に戻ります。",
    ],
    en: [
      "In Chrome, Edge, Brave and other Chromium-based browsers on a computer, you can now open the Edit together chat in a small separate window. Press the button to the right of \"Use common sense!\" in the chat. It stays on top of other windows, so you can read it while you edit. Close it to put the chat back.",
    ],
    'zh-Hant': [
      "在電腦的 Chrome、Edge、Brave 等（以 Chromium 為基礎的瀏覽器）上，現在可以把「一起編輯」的聊天開在另一個小視窗。請按聊天「請遵守常識！」右邊的按鈕。它會顯示在其他視窗上面，可以一邊編輯一邊看。關閉後會回到原來的位置。",
    ],
    ko: [
      "컴퓨터의 Chrome·Edge·Brave 등(Chromium 기반 브라우저)에서 함께 편집의 채팅을 다른 작은 창에 열 수 있게 했어요. 채팅의 \"상식적인 선에서!\" 오른쪽 버튼을 누르세요. 다른 창보다 위에 떠서 편집하면서 읽을 수 있어요. 닫으면 원래 자리로 돌아가요.",
    ],
    es: [
      "En Chrome, Edge, Brave y otros navegadores basados en Chromium en el ordenador, ahora puedes abrir el chat de Editar juntos en una pequeña ventana aparte. Pulsa el botón a la derecha de «¡Con sentido común!» en el chat. Queda encima de las demás ventanas, así que puedes leerlo mientras editas. Ciérrala para devolver el chat a su sitio.",
    ],
    fr: [
      "Dans Chrome, Edge, Brave et les autres navigateurs basés sur Chromium sur ordinateur, vous pouvez maintenant ouvrir le chat d'Éditer ensemble dans une petite fenêtre à part. Appuyez sur le bouton à droite de « Avec bon sens ! » dans le chat. Elle reste au-dessus des autres fenêtres, pour lire pendant que vous éditez. Fermez-la pour remettre le chat à sa place.",
    ],
    de: [
      "In Chrome, Edge, Brave und anderen Chromium-Browsern am Computer kannst du den Chat von „Gemeinsam bearbeiten“ jetzt in einem kleinen eigenen Fenster öffnen. Drücke im Chat den Knopf rechts neben „Bitte mit Vernunft!“. Es bleibt über anderen Fenstern, so kannst du beim Bearbeiten mitlesen. Schließe es, um den Chat zurückzuholen.",
    ],
  },
  {
    v: '1.31.0', date: '2026-12-13',
    ja: [
      "データが消えにくくなるようにしました。新規作成・開く・サンプルを開くなどでリミックスが入れ替わる前のものを、新しい 3 つまで端末に取っておき、メニューの「前のリミックス」から戻せます。アプリを開いたときに前回のリミックスを開けなかった場合も、サンプルで上書きせずにここへ取っておきます。部屋を抜けて「部屋のリミックスを続ける」を選んだときの、入る前のリミックスも同じです。ブラウザに、このサイトのデータを消さないようにお願いもします。",
      "画像のブロックの絵が、トラックを拡大・縮小しても同じ大きさのままになるようにしました。絵はブロックの長さの所で切れます（1 小節のブロックなら、その 1 小節の所だけに出ます）。画像のブロックを選ぶと出る「絵の大きさ」の − ＋ で、大きさを 10% から 100% まで変えられます（100% はトラックの段ぜんぶの高さ）。絵の下の端は、ブロックの下にそろえます。",
    ],
    en: [
      "Your work is now harder to lose. When the remix is replaced by New, Open, Open sample and so on, the one from before is kept on this device (the newest 3), and you can get it back from \"Previous remixes\" in the menu. If your last remix can't be opened when the app starts, it is kept there instead of being overwritten by the sample. The same goes for your remix from before joining a room when you choose \"Keep the room's remix\". The app also asks the browser not to delete this site's data.",
      "Image block pictures now stay the same size when you zoom the tracks in or out, and are cut off where the block ends (a 1-measure block only shows the picture within that measure). Select an image block and use − / + next to \"Picture size\" to change the size from 10% to 100% (100% is the height of all the tracks). The bottom of the picture lines up with the bottom of the block.",
    ],
    'zh-Hant': [
      "讓資料更不容易消失。用新建、開啟、開啟範例等替換混音時，之前的混音會在這台裝置上保留最新的 3 個，可以從選單的「之前的混音」找回。App 開啟時如果無法開啟上次的混音，也不會被範例覆蓋，而是保留在這裡。離開房間時選「繼續使用房間的混音」，加入前的混音也一樣。另外也會請瀏覽器不要刪除這個網站的資料。",
      "圖片方塊的圖，現在放大或縮小音軌時也會保持一樣的大小，並在方塊結束的地方切掉（1 小節的方塊只會在那 1 小節顯示）。選取圖片方塊後，可以用「圖的大小」的 − ＋ 把大小調成 10% 到 100%（100% 是全部音軌的高度）。圖的下緣會對齊方塊的下緣。",
    ],
    ko: [
      "데이터가 잘 사라지지 않게 했어요. 새로 만들기·열기·샘플 열기 등으로 리믹스가 바뀌기 전의 것을 이 기기에 최근 3개까지 보관하고, 메뉴의 \"이전 리믹스\"에서 되돌릴 수 있어요. 앱을 열 때 지난번 리믹스를 열 수 없으면, 샘플로 덮어쓰지 않고 여기에 보관해요. 방에서 나갈 때 \"방의 리믹스 계속하기\"를 고른 경우의 들어가기 전 리믹스도 마찬가지예요. 브라우저에 이 사이트의 데이터를 지우지 않도록 요청도 해요.",
      "이미지 블록의 그림이 트랙을 확대·축소해도 같은 크기로 유지되고, 블록이 끝나는 곳에서 잘려요(1마디 블록이면 그 1마디에만 나와요). 이미지 블록을 선택하면 나오는 \"그림 크기\"의 − ＋로 크기를 10%부터 100%까지 바꿀 수 있어요(100%는 트랙 전체의 높이). 그림의 아래쪽 끝은 블록의 아래쪽에 맞춰요.",
    ],
    es: [
      "Ahora es más difícil perder tu trabajo. Cuando el remix se cambia con Nuevo, Abrir, Abrir ejemplo, etc., el anterior se guarda en este dispositivo (los 3 más recientes) y puedes recuperarlo desde «Remixes anteriores» en el menú. Si al abrir la app no se puede abrir tu último remix, se guarda ahí en lugar de sobrescribirse con el ejemplo. Lo mismo pasa con tu remix de antes de entrar en una sala cuando eliges «Seguir con el remix de la sala». La app también pide al navegador que no borre los datos de este sitio.",
      "Las imágenes de los bloques de imagen ahora mantienen el mismo tamaño al acercar o alejar las pistas, y se cortan donde termina el bloque (un bloque de 1 compás solo muestra la imagen en ese compás). Selecciona un bloque de imagen y usa − / + de «Tamaño de la imagen» para cambiar el tamaño del 10% al 100% (100% es la altura de todas las pistas). La parte de abajo de la imagen se alinea con la parte de abajo del bloque.",
    ],
    fr: [
      "Votre travail est maintenant plus difficile à perdre. Quand le remix est remplacé par Nouveau, Ouvrir, Ouvrir l'exemple, etc., le précédent est gardé sur cet appareil (les 3 plus récents) et vous pouvez le récupérer depuis « Remix précédents » dans le menu. Si votre dernier remix ne peut pas s'ouvrir au lancement de l'app, il est gardé là au lieu d'être écrasé par l'exemple. C'est pareil pour votre remix d'avant un salon quand vous choisissez « Garder le remix du salon ». L'app demande aussi au navigateur de ne pas effacer les données de ce site.",
      "Les images des blocs d'image gardent maintenant la même taille quand vous zoomez sur les pistes, et sont coupées là où le bloc se termine (un bloc d'une mesure n'affiche l'image que sur cette mesure). Sélectionnez un bloc d'image et utilisez − / + de « Taille de l'image » pour régler la taille de 10 % à 100 % (100 % correspond à la hauteur de toutes les pistes). Le bas de l'image s'aligne sur le bas du bloc.",
    ],
    de: [
      "Deine Arbeit geht jetzt schwerer verloren. Wenn der Remix durch Neu, Öffnen, Beispiel öffnen usw. ersetzt wird, wird der vorherige auf diesem Gerät aufbewahrt (die neuesten 3), und du bekommst ihn im Menü unter „Frühere Remixe“ zurück. Lässt sich dein letzter Remix beim Start der App nicht öffnen, wird er dort aufbewahrt, statt vom Beispiel überschrieben zu werden. Dasselbe gilt für deinen Remix von vor dem Raumbeitritt, wenn du „Remix des Raums behalten“ wählst. Außerdem bittet die App den Browser, die Daten dieser Seite nicht zu löschen.",
      "Bilder von Bildblöcken behalten jetzt ihre Größe, wenn du die Spuren vergrößerst oder verkleinerst, und werden dort abgeschnitten, wo der Block endet (ein Block von 1 Takt zeigt das Bild nur in diesem Takt). Wähle einen Bildblock und ändere mit − / + bei „Bildgröße“ die Größe von 10 % bis 100 % (100 % ist die Höhe aller Spuren). Die Unterkante des Bildes liegt an der Unterkante des Blocks.",
    ],
  },
  {
    v: '1.30.0', date: '2026-12-13',
    ja: [
      "みんなで編集の部屋で、画像のブロックの絵と、ゲームの表示の画像が、部屋の人にも見えるようにしました。画像は部屋の人の端末どうしで直接届きます。公開の部屋では、管理者でない人が置いた画像は、管理者が「管理者の操作」の「画像を確認」で見て「許可」するまで、ほかの人には見えません。一覧で 1 枚ずつ、またはまとめて許可・拒否できます。確認を待っている画像があると、画面の上に知らせます（オフにもできます）。友だちだけの部屋では、すぐ届きます。",
    ],
    en: [
      "In Edit together, image block pictures and images in game display blocks now show for everyone in the room. Images go directly between the devices in the room. In public rooms, images placed by someone other than the host stay hidden from others until the host looks at them with \"Check images\" in \"Host controls\" and presses \"Allow\". You can allow or deny them one by one or all at once from the list. When images are waiting, a bar at the top of the screen tells the host (this can be turned off). In friends-only rooms, they arrive right away.",
    ],
    'zh-Hant': [
      "在「一起編輯」的房間裡，圖片方塊的圖和「遊戲顯示」的圖片，現在房間裡的人也看得到了。圖片會在房間裡的裝置之間直接傳送。在公開房間中，不是房主的人放的圖片，要等房主在「房主的操作」的「確認圖片」看過並按「允許」後，其他人才看得到。可以在清單中一張一張或一次全部允許、拒絕。有圖片在等待時，畫面上方會通知房主（也可以關掉）。在好友限定房間中，會馬上傳到。",
    ],
    ko: [
      "\"함께 편집\"의 방에서 이미지 블록의 그림과 \"게임 표시\"의 이미지가 방의 사람에게도 보이게 했어요. 이미지는 방의 기기끼리 직접 전달돼요. 공개 방에서는 방장이 아닌 사람이 놓은 이미지는, 방장이 \"방장 기능\"의 \"이미지 확인\"에서 보고 \"허락하기\"를 누를 때까지 다른 사람에게 보이지 않아요. 목록에서 한 장씩 또는 한꺼번에 허락·거부할 수 있어요. 기다리는 이미지가 있으면 화면 위에 알려 줘요(끌 수도 있어요). 친구 전용 방에서는 바로 전달돼요.",
    ],
    es: [
      "En «Editar juntos», las imágenes de los bloques de imagen y de «Indicador de juego» ahora las ven todos en la sala. Las imágenes van directamente entre los dispositivos de la sala. En las salas públicas, las imágenes que pone alguien que no es el anfitrión no las ven los demás hasta que el anfitrión las mira con «Revisar imágenes» en «Controles del anfitrión» y pulsa «Permitir». Puedes permitirlas o rechazarlas una por una o todas a la vez desde la lista. Cuando hay imágenes esperando, una barra arriba de la pantalla avisa al anfitrión (se puede desactivar). En las salas solo para amigos, llegan enseguida.",
    ],
    fr: [
      "Dans « Éditer ensemble », les images des blocs d'image et de « Affichage du jeu » sont maintenant visibles par tout le salon. Les images passent directement entre les appareils du salon. Dans les salons publics, les images placées par quelqu'un d'autre que l'hôte restent cachées aux autres jusqu'à ce que l'hôte les voie avec « Vérifier les images » dans « Commandes de l'hôte » et appuie sur « Autoriser ». Vous pouvez les autoriser ou les refuser une par une ou toutes à la fois dans la liste. Quand des images attendent, une barre en haut de l'écran prévient l'hôte (désactivable). Dans les salons entre amis, elles arrivent tout de suite.",
    ],
    de: [
      "Bei „Gemeinsam bearbeiten“ sehen jetzt alle im Raum die Bilder von Bildblöcken und von „Spielanzeige“. Die Bilder gehen direkt zwischen den Geräten im Raum. In öffentlichen Räumen sehen die anderen Bilder, die nicht vom Gastgeber platziert wurden, erst, wenn der Gastgeber sie mit „Bilder prüfen“ unter „Gastgeber-Steuerung“ angesehen und „Erlauben“ gedrückt hat. In der Liste kannst du sie einzeln oder alle auf einmal erlauben oder ablehnen. Wenn Bilder warten, zeigt eine Leiste oben auf dem Bildschirm das dem Gastgeber an (abschaltbar). In Räumen nur für Freunde kommen sie sofort an.",
    ],
  },
  {
    v: '1.29.1', date: '2026-12-13',
    ja: [
      "「音を聞いて合わせる」（プレイアロングのタイミング調整）の音を入れ替えました。1・2・3 が低い音、4 が高い音になります。",
    ],
    en: [
      "Swapped the sounds in \"Calibrate by listening\" (Playalong timing offsets): 1, 2 and 3 are now the low sound, and 4 is the high sound.",
    ],
    'zh-Hant': [
      "對調了「聽聲音來調整」（Playalong 的時機調整）的聲音。現在 1、2、3 是低音，4 是高音。",
    ],
    ko: [
      "\"소리를 듣고 맞추기\"(플레이얼롱 타이밍 조정)의 소리를 바꿨어요. 1, 2, 3이 낮은 소리, 4가 높은 소리가 돼요.",
    ],
    es: [
      "Se intercambiaron los sonidos de «Ajustar escuchando» (ajustes de tiempo de Playalong): ahora 1, 2 y 3 suenan graves y 4 suena agudo.",
    ],
    fr: [
      "Les sons de « Régler à l'oreille » (décalages de Playalong) ont été inversés : 1, 2 et 3 sont maintenant le son grave, et 4 le son aigu.",
    ],
    de: [
      "Die Töne bei „Nach Gehör einstellen“ (Timing-Ausgleich von Playalong) wurden getauscht: 1, 2 und 3 sind jetzt der tiefe Ton, 4 der hohe.",
    ],
  },
  {
    v: '1.29.0', date: '2026-12-13',
    ja: [
      "メニューに「タップで拍を合わせる」を足しました。自動検出でもテンポが合わないときに、曲を流しながら拍に合わせて「タップ」を押すと、1 拍ごとにテンポの変更を置けます。曲の波形と拍の線を見ながら、途中だけタップし直したり、1 つの拍を 0.01 秒ずつ動かしたり、消したりできます。スマホでも使いやすい大きさです。",
    ],
    en: [
      "Added \"Tap to set beats\" to the menu. When the tempo still doesn't match after auto-detecting, play the song and press \"Tap\" on each beat to place a tempo change on every beat. While watching the song's waveform and the beat lines, you can re-tap just part of the song, move a single beat 0.01 s at a time, or delete it. It's sized to be easy to use on phones too.",
    ],
    'zh-Hant': [
      "在選單加上了「點擊對齊拍子」。自動偵測後速度還是對不上時，一邊播放歌曲一邊跟著拍子按「點擊」，就能在每一拍放上速度變化。可以一邊看歌曲的波形和拍子的線，一邊只重新點擊中間一段，或把某一拍每次移動 0.01 秒、刪除。在手機上也很好用。",
    ],
    ko: [
      "메뉴에 \"탭으로 박 맞추기\"를 추가했어요. 자동 감지로도 템포가 맞지 않을 때, 곡을 틀면서 박자에 맞춰 \"탭\"을 누르면 박마다 템포 변경을 놓을 수 있어요. 곡의 파형과 박의 선을 보면서 중간만 다시 탭하거나, 한 박을 0.01초씩 움직이거나 지울 수 있어요. 스마트폰에서도 쓰기 좋은 크기예요.",
    ],
    es: [
      "Se añadió «Marcar pulsos tocando» al menú. Si el tempo sigue sin cuadrar tras la detección automática, pon la canción y pulsa «Toca» en cada pulso para poner un cambio de tempo en cada pulso. Mirando la forma de onda y las líneas de pulso, puedes volver a tocar solo una parte, mover un pulso de 0,01 s en 0,01 s o borrarlo. También es cómodo en el móvil.",
    ],
    fr: [
      "Ajout de « Placer les temps en tapant » au menu. Si le tempo ne colle toujours pas après la détection auto, lancez le morceau et appuyez sur « Tapez » à chaque temps pour placer un changement de tempo sur chaque temps. En regardant la forme d'onde et les lignes de temps, vous pouvez retaper une partie seulement, déplacer un temps de 0,01 s à la fois ou le supprimer. Pensé aussi pour les téléphones.",
    ],
    de: [
      "„Schläge per Tippen setzen“ im Menü hinzugefügt. Wenn das Tempo auch nach der automatischen Erkennung nicht passt, spiel das Lied ab und drück bei jedem Schlag auf „Tippen“, um auf jeden Schlag einen Tempowechsel zu setzen. Mit Blick auf die Wellenform und die Schlaglinien kannst du nur einen Teil neu tippen, einen Schlag um je 0,01 s verschieben oder löschen. Auch auf dem Handy gut bedienbar.",
    ],
  },
  {
    v: '1.28.1', date: '2026-12-13',
    ja: [
      "みんなで編集の部屋にいるときに「音楽を選ぶ」で曲を選ぶと、部屋の曲にして送るか聞くようにしました。「送る」を押すと、そのまま部屋の曲になります（管理者でない人は、管理者に許可をお願いします）。",
    ],
    en: [
      "In Edit together, choosing a song with \"Choose music\" while in a room now asks whether to send it as the room's song. Press \"Send\" and it becomes the room's song right away (if you're not the host, this asks the host for permission).",
    ],
    'zh-Hant': [
      "在「一起編輯」的房間裡用「選擇音樂」選歌時，現在會問要不要把它設為房間的歌曲並傳送。按「傳送」就會直接成為房間的歌曲（不是房主的人會向房主請求許可）。",
    ],
    ko: [
      "\"함께 편집\"의 방에서 \"음악 선택\"으로 곡을 고르면, 방의 곡으로 보낼지 물어보도록 했어요. \"보내기\"를 누르면 바로 방의 곡이 돼요(방장이 아닌 사람은 방장에게 허락을 요청해요).",
    ],
    es: [
      "En «Editar juntos», al elegir una canción con «Elegir música» estando en una sala, ahora se pregunta si quieres enviarla como canción de la sala. Pulsa «Enviar» y pasa a ser la canción de la sala (si no eres el anfitrión, se le pide permiso).",
    ],
    fr: [
      "Dans « Éditer ensemble », choisir une chanson avec « Choisir la musique » dans un salon demande maintenant si vous voulez l'envoyer comme chanson du salon. Appuyez sur « Envoyer » et elle devient tout de suite la chanson du salon (si vous n'êtes pas l'hôte, l'autorisation lui est demandée).",
    ],
    de: [
      "Wenn du bei „Gemeinsam bearbeiten“ im Raum mit „Musik wählen“ ein Lied wählst, wirst du jetzt gefragt, ob du es als Lied des Raums senden willst. Mit „Senden“ wird es sofort das Lied des Raums (wenn du nicht der Gastgeber bist, wird er um Erlaubnis gebeten).",
    ],
  },
  {
    v: '1.28.0', date: '2026-12-13',
    ja: [
      "プレイアロングのタイミング調整に「音を聞いて合わせる」を足しました（設定の「プレイアロング」）。画面いっぱいのウィンドウで「1・2・3・4」がくり返し鳴るので、4 の音に合わせて押すだけで、ずれを測ってタイミング調整に入れます。ボタンとタッチで別々に合わせられます。",
      "「音声のみ書き出す」で、書き出す前に「始める所」を選べるようにしました（0 拍目から・再生開始位置から）。選んだ方は次も使われます。",
      "テンポの変更を複数選べるようにしました。範囲選択の枠を ♩=… の段までなぞるか、「複数選択」中に印をタップします。編集バーの「テンポ N 個」で、スウィングをまとめて変えたり、まとめて削除したりできます（強さ 5 で自動検出したあとにスウィングを付けるときなどに）。",
    ],
    en: [
      "Added \"Calibrate by listening\" to the Playalong timing offsets (Settings > Playalong). A full-screen window plays a repeating \"1, 2, 3, 4\" count; just press along with the 4, and the offset is measured and set for you. Buttons and touch can be calibrated separately.",
      "\"Export audio only\" now lets you choose where to start before exporting (\"Start from\": beat 0 or the playback start). Your choice is remembered.",
      "You can now select multiple tempo changes: drag a range selection down into the ♩=… row, or tap markers while \"Multi-select\" is on. The \"Tempo (N)\" button in the edit bar changes their swing or deletes them together (handy for adding swing after auto-detecting at strength 5).",
    ],
    'zh-Hant': [
      "在 Playalong 的時機調整加上了「聽聲音來調整」（設定的「Playalong」）。全螢幕的視窗會反覆響起「1、2、3、4」，只要配合第 4 個聲音按下去，就會測量落差並設定到時機調整。按鍵和觸控可以分別調整。",
      "「僅匯出音訊」現在可以在匯出前選擇「開始位置」（從第 0 拍・從播放開始位置）。會記住上次的選擇。",
      "現在可以選擇多個速度變化。把範圍選擇的框拉到 ♩=… 那一欄，或在「多選」開啟時點擊標記。用編輯列的「速度 N 個」，可以一次修改搖擺或一次刪除（例如用強度 5 自動偵測後要加上搖擺時）。",
    ],
    ko: [
      "플레이얼롱의 타이밍 조정에 \"소리를 듣고 맞추기\"를 추가했어요(설정의 \"플레이얼롱\"). 화면 가득한 창에서 \"1, 2, 3, 4\"가 반복해서 울리니, 4번째 소리에 맞춰 누르기만 하면 어긋남을 재서 타이밍 조정에 넣어 줘요. 버튼과 터치를 따로 맞출 수 있어요.",
      "\"오디오만 내보내기\"에서 내보내기 전에 \"시작 위치\"를 고를 수 있게 했어요(0박부터・재생 시작 위치부터). 고른 쪽은 다음에도 그대로예요.",
      "템포 변경을 여러 개 선택할 수 있게 했어요. 범위 선택 틀을 ♩=… 줄까지 끌거나, \"여러 개 선택\" 중에 표시를 탭하세요. 편집 바의 \"템포 N개\"로 스윙을 한꺼번에 바꾸거나 한꺼번에 삭제할 수 있어요(강도 5로 자동 검출한 뒤 스윙을 줄 때 등).",
    ],
    es: [
      "Se añadió «Ajustar escuchando» a los ajustes de tiempo de Playalong (Configuración > Playalong). Una ventana a pantalla completa repite «1, 2, 3, 4»; solo tienes que pulsar con el 4.º sonido, y el desajuste se mide y se pone en el ajuste de tiempo. Los botones y el tacto se ajustan por separado.",
      "«Exportar solo audio» ahora te deja elegir dónde empezar antes de exportar («Empezar desde»: pulso 0 o inicio de reproducción). Se recuerda tu elección.",
      "Ahora puedes seleccionar varios cambios de tempo: arrastra una selección de rango hasta la fila ♩=…, o toca marcadores con \"Selección múltiple\" activada. El botón \"Tempo (N)\" de la barra de edición cambia su swing o los borra a la vez (útil para añadir swing tras la detección automática con fuerza 5).",
    ],
    fr: [
      "Ajout de « Régler à l'oreille » aux décalages de Playalong (Paramètres > Playalong). Une fenêtre plein écran répète « 1, 2, 3, 4 » : appuyez simplement sur le 4e son, et le décalage est mesuré puis réglé pour vous. Les boutons et le tactile se règlent séparément.",
      "« Exporter l'audio seul » permet maintenant de choisir où commencer avant d'exporter (« Commencer à » : temps 0 ou début de lecture). Votre choix est mémorisé.",
      "Vous pouvez maintenant sélectionner plusieurs changements de tempo : étirez une sélection jusqu'à la rangée ♩=…, ou touchez des marqueurs avec « Sélection multiple ». Le bouton « Tempo (N) » de la barre d'édition change leur swing ou les supprime d'un coup (pratique pour ajouter du swing après une détection automatique en force 5).",
    ],
    de: [
      "„Nach Gehör einstellen“ für den Timing-Ausgleich von Playalong hinzugefügt (Einstellungen > Playalong). Ein Vollbildfenster spielt immer wieder „1, 2, 3, 4“; drück einfach beim 4. Ton, und der Ausgleich wird gemessen und eingestellt. Knöpfe und Touch lassen sich getrennt einstellen.",
      "„Nur Audio exportieren“ lässt dich jetzt vor dem Export wählen, wo es beginnt („Beginnen bei“: Schlag 0 oder Wiedergabestart). Deine Wahl wird gemerkt.",
      "Du kannst jetzt mehrere Tempowechsel auswählen: Zieh eine Bereichsauswahl bis in die Zeile ♩=…, oder tippe bei „Mehrfachauswahl“ auf Markierungen. Mit „Tempo (N)“ in der Bearbeitungsleiste änderst du ihren Swing oder löschst sie gemeinsam (praktisch, um nach der automatischen Erkennung mit Stärke 5 Swing hinzuzufügen).",
    ],
  },
  {
    v: '1.27.4', date: '2026-12-13',
    ja: [
      "パターンの中にもう 1 つパターンがあるブロック（組み立て (Wii/3DS) の「8 bounces」、カラテ家の「combo」、漫才のランダムのフレーズなど）で、中の音がブロックの外にはみ出して見えていたのを直しました。ブロックの高さを、中の段も数えた高さにします。前に置いたブロックも、開いたときに高くなります（トラックが足りないときは、トラックも増えます）。",
    ],
    en: [
      "Fixed blocks that contain another pattern (such as \"8 bounces\" in Built to Scale (Wii/3DS), \"combo\" in Karate Man, and the random phrases in Manzai) showing their inner sounds sticking out of the block. Blocks are now tall enough to include the rows inside them. Blocks you placed before also get taller when you open the remix (and tracks are added if there aren't enough).",
    ],
    'zh-Hant': [
      "修正了內含另一個模式的方塊（例如 Built to Scale (Wii/3DS) 的「8 bounces」、Karate Man 的「combo」、Manzai 的隨機句子等），裡面的音效看起來超出方塊外的問題。方塊的高度現在會包含裡面的行數。以前放置的方塊在開啟時也會變高（軌道不夠時會增加軌道）。",
    ],
    ko: [
      "다른 패턴이 안에 들어 있는 블록(Built to Scale (Wii/3DS)의 \"8 bounces\", Karate Man의 \"combo\", Manzai의 랜덤 문구 등)에서 안의 소리가 블록 밖으로 튀어나와 보이던 문제를 고쳤어요. 블록의 높이가 안의 줄까지 포함한 높이가 돼요. 전에 놓은 블록도 열 때 높아져요(트랙이 부족하면 트랙도 늘어나요).",
    ],
    es: [
      "Se corrigió que en los bloques que contienen otro patrón (como \"8 bounces\" de Built to Scale (Wii/3DS), \"combo\" de Karate Man y las frases aleatorias de Manzai) los sonidos de dentro se vieran saliendo del bloque. Ahora los bloques tienen la altura suficiente para incluir sus filas internas. Los bloques que colocaste antes también se hacen más altos al abrir el remix (y se añaden pistas si no hay suficientes).",
    ],
    fr: [
      "Correction des blocs contenant un autre motif (comme « 8 bounces » dans Built to Scale (Wii/3DS), « combo » dans Karate Man et les phrases aléatoires de Manzai) dont les sons intérieurs dépassaient du bloc. Les blocs sont maintenant assez hauts pour inclure leurs lignes intérieures. Les blocs placés avant deviennent aussi plus hauts à l'ouverture du remix (et des pistes sont ajoutées s'il n'y en a pas assez).",
    ],
    de: [
      "Bei Blöcken, die ein weiteres Muster enthalten (etwa „8 bounces“ in Built to Scale (Wii/3DS), „combo“ in Karate Man und die zufälligen Sätze in Manzai), ragten die Sounds im Inneren aus dem Block heraus. Das ist behoben: Die Blöcke sind jetzt hoch genug für ihre inneren Zeilen. Früher gesetzte Blöcke werden beim Öffnen des Remix ebenfalls höher (und fehlende Spuren werden ergänzt).",
    ],
  },
  {
    v: '1.27.3', date: '2026-12-12',
    ja: [
      "「みんなで編集」の部屋のサーバーが止まりにくくなるように、部屋の中身の保存の仕方を変えました。「部屋を巻き戻す」で戻せるのは、新しい 5 個までになりました。",
    ],
    en: [
      "Changed how rooms are saved in \"Edit together\" so the room server is less likely to go down. \"Rewind the room\" now keeps the newest 5 saved points.",
    ],
    'zh-Hant': [
      "改變了「一起編輯」保存房間內容的方式，讓房間的伺服器比較不容易停止。「倒回房間」現在保留最新的 5 個。",
    ],
    ko: [
      "\"함께 편집\"의 방 서버가 잘 멈추지 않도록, 방의 내용을 저장하는 방법을 바꿨어요. \"방 되감기\"로 되돌릴 수 있는 건 새로운 5개까지가 됐어요.",
    ],
    es: [
      "Se cambió la forma de guardar las salas de «Editar juntos» para que el servidor de salas se caiga menos. «Rebobinar la sala» ahora guarda los 5 momentos más nuevos.",
    ],
    fr: [
      "Changement de la façon d'enregistrer les salons d'« Éditer ensemble », pour que le serveur des salons tombe moins souvent en panne. « Revenir en arrière » garde maintenant les 5 états les plus récents.",
    ],
    de: [
      "Die Art, wie Räume bei „Gemeinsam bearbeiten“ gespeichert werden, wurde geändert, damit der Raumserver seltener ausfällt. „Raum zurücksetzen“ behält jetzt die neuesten 5 Stände.",
    ],
  },
  {
    v: '1.27.2', date: '2026-12-12',
    ja: [
      "テンポの自動検出で、違うテンポが出たり、曲にないテンポの変化が置かれたりしていたのを直しました。前奏や曲の終わり、音の少ない所で、拍を数え間違えていたのが原因です。テンポが一定の曲は、強さ 1 ではテンポの変化を置かず、強さ 2〜5 でも最初のテンポがずれにくくなりました。",
    ],
    en: [
      "Fixed tempo auto-detect sometimes giving the wrong tempo or placing tempo changes that aren't in the song. It was miscounting beats in intros, endings and quiet parts. For songs with a steady tempo, strength 1 no longer places tempo changes, and strengths 2–5 now start with the right tempo more often.",
    ],
    'zh-Hant': [
      "修正了速度的自動偵測有時得出錯誤的速度，或放置歌曲中沒有的速度變化的問題。原因是在前奏、歌曲結尾和聲音較少的地方數錯了節拍。速度固定的歌曲，強度 1 不再放置速度變化，強度 2〜5 的第一個速度也更不容易錯開。",
    ],
    ko: [
      "템포 자동 감지에서 다른 템포가 나오거나, 곡에 없는 템포 변경이 놓이던 문제를 고쳤어요. 전주나 곡의 끝, 소리가 적은 곳에서 박자를 잘못 세던 것이 원인이었어요. 템포가 일정한 곡은 강도 1에서 템포 변경을 놓지 않고, 강도 2〜5에서도 첫 템포가 잘 어긋나지 않게 되었어요.",
    ],
    es: [
      "Se corrigió que la detección automática del tempo a veces diera un tempo equivocado o colocara cambios de tempo que la canción no tiene. Contaba mal los pulsos en las intros, los finales y las partes con poco sonido. En canciones de tempo constante, la intensidad 1 ya no coloca cambios de tempo, y con las intensidades 2–5 el primer tempo se desvía menos.",
    ],
    fr: [
      "Correction de la détection automatique du tempo, qui donnait parfois un mauvais tempo ou plaçait des changements de tempo absents du morceau. Elle comptait mal les temps dans les intros, les fins et les passages calmes. Pour les morceaux à tempo constant, la force 1 ne place plus de changements de tempo, et avec les forces 2 à 5 le premier tempo est plus souvent juste.",
    ],
    de: [
      "Die automatische Tempoerkennung hat manchmal ein falsches Tempo gefunden oder Tempowechsel gesetzt, die es im Song nicht gibt. Das ist behoben. Sie hatte in Intros, am Ende und in leisen Stellen die Schläge falsch gezählt. Bei Songs mit gleichmäßigem Tempo setzt Stärke 1 keine Tempowechsel mehr, und bei Stärke 2–5 stimmt das erste Tempo öfter.",
    ],
  },
  {
    v: '1.27.1', date: '2026-12-11',
    ja: [
      "みんなで編集の「どうしますか？」の画面と使い方に、チャットなどのやりとりは使う人どうしの自己責任でお願いすることと、自分のことが分かる情報は書かないことを書きました。",
    ],
    en: [
      "Added a note to the \"What would you like to do?\" screen of \"Edit together\" and to the help: chat and other exchanges are at your own risk between users, and don't write anything that identifies you.",
    ],
    'zh-Hant': [
      "在「一起編輯」的「要做什麼呢？」畫面和使用說明中寫上：聊天等往來請使用者自行負責，也請不要寫下能認出自己的資訊。",
    ],
    ko: [
      "\"함께 편집\"의 \"무엇을 할까요?\" 화면과 사용법에, 채팅 등의 주고받음은 사용하는 사람들 각자의 책임으로 부탁한다는 것과 자신을 알 수 있는 정보는 쓰지 말라는 것을 적었어요.",
    ],
    es: [
      "Se añadió una nota en la pantalla \"¿Qué quieres hacer?\" de \"Editar juntos\" y en la ayuda: el chat y demás intercambios son responsabilidad de cada usuario, y no escribas nada que te identifique.",
    ],
    fr: [
      "Ajout d'une note dans l'écran « Que voulez-vous faire ? » d'« Éditer ensemble » et dans l'aide : le chat et les autres échanges se font sous la responsabilité de chaque utilisateur, et n'écrivez rien qui permette de vous identifier.",
    ],
    de: [
      "Im Bildschirm „Was möchtest du tun?“ von „Gemeinsam bearbeiten“ und in der Hilfe steht jetzt: Chat und andere Austausche geschehen auf eigene Verantwortung der Nutzer, und schreib nichts, woran man dich erkennen kann.",
    ],
  },
  {
    v: '1.27.0', date: '2026-12-11',
    ja: [
      "みんなで編集の部屋の「部屋を作った人」を「管理者」にしました。「部屋にいる人」の「管理者にする」で、ほかの人に管理者を渡せます。",
      "部屋を作った人（管理者を渡したときは渡された人）が部屋を抜けて戻ってくると、管理者に戻るようにしました。",
      "外した人の一覧を足しました。「戻す」を押すと、その人はまた部屋に入れるようになります。",
      "管理者の操作に「部屋を巻き戻す」を足しました。部屋の中身は 3 分ごとに取っておかれ、選んだときの中身に全員の分戻せます（戻す前の中身も取っておくので、またあとで戻せます）。",
      "管理者の操作に「音楽の開始位置は管理者だけ」を足しました。オンにすると、ほかの人は音楽の開始位置（赤い旗）を動かせません。テンポの自動検出でも動きません。",
      "部屋の曲と別のファイル（同じ曲を自分で選んだときなど）を使うと、曲の始まりが少しずれることがありました。曲の始まりを部屋の曲に自動で合わせるようにしました（このバージョンで部屋の曲にした曲から）。",
      "部屋の設定（許可なしで入れる・締める・部屋の名前など）を変えても、たまに元に戻ってしまうことがあったのを直しました。",
    ],
    en: [
      "In \"Edit together\" rooms, the person who made the room is now called the \"host\". \"Make host\" in \"People in the room\" hands the host role to someone else.",
      "When the person who made the room (or the person the host role was handed to) leaves and comes back, they become the host again.",
      "Added a list of removed people. Press \"Restore\" to let them join the room again.",
      "Added \"Rewind the room\" to the host controls. The room is saved every 3 minutes, and you can take it back to a saved point for everyone (what it was before is saved too, so you can go back again later).",
      "Added \"Only the host moves the music start\" to the host controls. When it is on, other people can't move the music start (red flag), and tempo auto-detect won't move it either.",
      "When someone used a different file from the room's song (for example, the same song they chose themselves), its start could be slightly off. Its start is now lined up with the room's song automatically (for songs made the room's song in this version or later).",
      "Fixed room settings (letting people in without permission, closing the room, the room name and so on) sometimes going back to what they were.",
    ],
    'zh-Hant': [
      "「一起編輯」房間的「建立房間的人」改稱為「房主」。在「房間裡的人」按「設為房主」，可以把房主交給別人。",
      "建立房間的人（交出房主時則是接手的人）離開後再回來時，會再成為房主。",
      "加入了已移出的人的清單。按「恢復」後，那個人就能再次進入房間。",
      "房主的操作加入了「倒回房間」。房間的內容每 3 分鐘保存一次，可以為所有人倒回到選擇的時間點（倒回前的內容也會保存，之後還能再倒回）。",
      "房主的操作加入了「音樂開始位置只限房主」。開啟後，其他人無法移動音樂開始位置（紅旗），自動偵測速度也不會移動它。",
      "使用和房間的歌曲不同的檔案（例如自己選了同一首歌）時，歌曲的開頭有時會稍微偏移。現在會自動把歌曲的開頭對齊房間的歌曲（從這個版本起設為房間歌曲的歌曲）。",
      "修正了房間的設定（不需許可就能進入、關閉、房間名稱等）有時會變回原來的問題。",
    ],
    ko: [
      "\"함께 편집\" 방의 \"방을 만든 사람\"을 \"방장\"으로 바꿨어요. \"방에 있는 사람\"의 \"방장으로\"로 다른 사람에게 방장을 넘길 수 있어요.",
      "방을 만든 사람(방장을 넘겼을 때는 넘겨받은 사람)이 방을 나갔다가 돌아오면 다시 방장이 되도록 했어요.",
      "내보낸 사람 목록을 추가했어요. \"되돌리기\"를 누르면 그 사람이 다시 방에 들어올 수 있게 돼요.",
      "방장의 조작에 \"방 되감기\"를 추가했어요. 방의 내용은 3분마다 저장되고, 고른 시점의 내용으로 모두의 방을 되돌릴 수 있어요(되돌리기 전의 내용도 저장하니까 나중에 다시 되돌릴 수 있어요).",
      "방장의 조작에 \"음악 시작은 방장만\"을 추가했어요. 켜면 다른 사람은 음악 시작(빨간 깃발)을 움직일 수 없고, 템포 자동 감지로도 움직이지 않아요.",
      "방의 곡과 다른 파일(같은 곡을 직접 고른 경우 등)을 쓰면 곡의 시작이 조금 어긋날 때가 있었어요. 곡의 시작을 방의 곡에 자동으로 맞추도록 했어요(이 버전부터 방의 곡으로 한 곡).",
      "방의 설정(허락 없이 들어오기・닫기・방 이름 등)을 바꿔도 가끔 원래대로 돌아가던 문제를 고쳤어요.",
    ],
    es: [
      "En las salas de \"Editar juntos\", quien crea la sala ahora se llama \"anfitrión\". Con \"Hacer anfitrión\" en la lista de personas de la sala, puedes pasar el papel de anfitrión a otra persona.",
      "Cuando quien creó la sala (o a quien se le pasó el papel de anfitrión) sale y vuelve, vuelve a ser el anfitrión.",
      "Se añadió una lista de personas expulsadas. Pulsa \"Restaurar\" para que puedan volver a entrar en la sala.",
      "Se añadió \"Rebobinar la sala\" a los controles del anfitrión. La sala se guarda cada 3 minutos y se puede volver a un momento guardado para todos (lo que había antes también se guarda, así que se puede volver otra vez más tarde).",
      "Se añadió \"Solo el anfitrión mueve el inicio de la música\" a los controles del anfitrión. Si está activado, los demás no pueden mover el inicio de la música (bandera roja), y la detección automática del tempo tampoco lo mueve.",
      "Cuando alguien usaba un archivo distinto de la canción de la sala (por ejemplo, la misma canción elegida por su cuenta), el inicio podía quedar un poco desfasado. Ahora su inicio se alinea automáticamente con la canción de la sala (para canciones puestas como canción de la sala desde esta versión).",
      "Se corrigió que los ajustes de la sala (dejar entrar sin permiso, cerrar la sala, el nombre de la sala, etc.) a veces volvieran a como estaban.",
    ],
    fr: [
      "Dans les salons « Éditer ensemble », la personne qui a créé le salon s'appelle maintenant l'« hôte ». « Nommer hôte » dans la liste des personnes du salon confie ce rôle à quelqu'un d'autre.",
      "Quand la personne qui a créé le salon (ou à qui le rôle d'hôte a été confié) part et revient, elle redevient hôte.",
      "Ajout d'une liste des personnes retirées. Appuyez sur « Restaurer » pour qu'elles puissent rejoindre le salon à nouveau.",
      "Ajout de « Revenir en arrière » dans les commandes de l'hôte. Le salon est enregistré toutes les 3 minutes, et vous pouvez le remettre dans un état enregistré pour tout le monde (l'état précédent est aussi enregistré, vous pourrez donc y revenir plus tard).",
      "Ajout de « Seul l'hôte déplace le début de la musique » dans les commandes de l'hôte. Si activé, les autres ne peuvent pas déplacer le début de la musique (drapeau rouge), et la détection auto du tempo ne le déplace pas non plus.",
      "Quand quelqu'un utilisait un fichier différent du morceau du salon (par exemple le même morceau choisi lui-même), le début pouvait être légèrement décalé. Son début est maintenant aligné automatiquement sur le morceau du salon (pour les morceaux définis comme morceau du salon à partir de cette version).",
      "Correction des réglages du salon (laisser entrer sans autorisation, fermer le salon, le nom du salon, etc.) qui revenaient parfois à leur état précédent.",
    ],
    de: [
      "In Räumen von „Gemeinsam bearbeiten“ heißt die Person, die den Raum erstellt hat, jetzt „Gastgeber“. Mit „Zum Gastgeber machen“ unter „Personen im Raum“ gibst du die Rolle an jemand anderen weiter.",
      "Wenn die Person, die den Raum erstellt hat (oder der die Gastgeber-Rolle übergeben wurde), geht und zurückkommt, wird sie wieder Gastgeber.",
      "Eine Liste der entfernten Personen wurde hinzugefügt. Mit „Wiederherstellen“ können sie dem Raum wieder beitreten.",
      "„Raum zurücksetzen“ wurde zur Gastgeber-Steuerung hinzugefügt. Der Raum wird alle 3 Minuten gespeichert, und du kannst ihn für alle auf einen gespeicherten Stand zurücksetzen (der vorherige Stand wird auch gespeichert, du kannst also später wieder zurück).",
      "„Nur der Gastgeber verschiebt den Musikstart“ wurde zur Gastgeber-Steuerung hinzugefügt. Wenn an, können andere den Musikstart (rote Flagge) nicht verschieben, und auch die automatische Tempoerkennung verschiebt ihn nicht.",
      "Wenn jemand eine andere Datei als das Lied des Raums nutzte (etwa dasselbe Lied selbst gewählt), konnte der Anfang leicht verschoben sein. Der Anfang wird jetzt automatisch an das Lied des Raums angepasst (für Lieder, die ab dieser Version zum Lied des Raums gemacht werden).",
      "Behoben, dass Raumeinstellungen (ohne Erlaubnis hereinlassen, Raum schließen, Raumname usw.) manchmal auf den vorherigen Stand zurücksprangen.",
    ],
  },
  {
    v: '1.26.4', date: '2026-12-11',
    ja: [
      "メニューの「テンポの自動検出」に「合わせ始める所」を足しました。「再生位置から」にすると、再生位置（緑の旗）から先だけを曲の拍に合わせてテンポを置きます。それより前のテンポと音楽の開始位置はそのままです（途中まで作ったリミックスに）",
    ],
    en: [
      "Added \"Align from\" to \"Auto-detect tempo\" in the menu. With \"Playback start\", tempos are placed to follow the song's beats only from the playback start (green flag) on. Tempos before it and the music start stay as they are (handy for a half-made remix).",
    ],
    'zh-Hant': [
      "在選單的「自動偵測速度」加入了「對齊起點」。選「從播放位置」時，只會從播放位置（綠旗）之後依照歌曲的節拍放置速度。之前的速度和音樂開始位置維持不變（適合做到一半的混音）。",
    ],
    ko: [
      "메뉴의 \"템포 자동 감지\"에 \"맞추기 시작점\"을 추가했어요. \"재생 위치\"로 하면 재생 위치(초록 깃발)부터만 곡의 박자에 맞춰 템포를 놓아요. 그 앞의 템포와 음악 시작 위치는 그대로예요 (중간까지 만든 리믹스에).",
    ],
    es: [
      "Se añadió \"Alinear desde\" a \"Detectar el tempo\" del menú. Con el inicio de reproducción, los tempos siguen los pulsos de la canción solo desde el inicio de reproducción (bandera verde). Los tempos anteriores y el inicio de la música no cambian (útil para un remix a medio hacer).",
    ],
    fr: [
      "Ajout de « Aligner depuis » dans « Détecter le tempo » du menu. Avec le début de lecture, les tempos suivent les temps du morceau seulement à partir du début de lecture (drapeau vert). Les tempos d'avant et le début de la musique ne changent pas (pratique pour un remix à moitié fait).",
    ],
    de: [
      "„Tempo automatisch erkennen“ im Menü hat jetzt „Ausrichten ab“. Mit Wiedergabestart folgen die Tempi den Schlägen des Lieds erst ab dem Wiedergabestart (grüne Flagge). Tempi davor und der Musikstart bleiben, wie sie sind (praktisch für einen halb fertigen Remix).",
    ],
  },
  {
    v: '1.26.3', date: '2026-12-10',
    ja: [
      "メニューの「テンポの自動検出」でも、曲を選んだときと同じように音楽の開始位置を自動で合わせるようにしました（曲の始まりが 0 拍目に来るように。アウフタクトの曲は 2 小節目の頭から本編が始まるように）",
    ],
    en: [
      "\"Auto-detect tempo\" in the menu now also sets the music start automatically, the same way as when you choose a song (so the song begins at beat 0, or for songs with a pickup, so the main part begins at the start of bar 2).",
    ],
    'zh-Hant': [
      "選單的「自動偵測速度」現在也會像選歌時一樣，自動調整音樂的開始位置（讓歌曲從第 0 拍開始；有弱起的歌曲，讓正式部分從第 2 小節開頭開始）。",
    ],
    ko: [
      "메뉴의 \"템포 자동 감지\"에서도 곡을 고를 때처럼 음악 시작 위치를 자동으로 맞추도록 했어요 (곡의 시작이 0박에 오도록. 못갖춘마디로 시작하는 곡은 2마디 첫머리부터 본편이 시작되도록).",
    ],
    es: [
      "\"Detectar el tempo\" del menú ahora también ajusta el inicio de la música automáticamente, igual que al elegir la canción (para que la canción empiece en el pulso 0, o en canciones con anacrusa, para que la parte principal empiece al inicio del compás 2).",
    ],
    fr: [
      "« Détecter le tempo » dans le menu règle maintenant aussi automatiquement le début de la musique, comme au choix du morceau (pour que le morceau commence au temps 0, ou pour les morceaux avec anacrouse, pour que la partie principale commence au début de la mesure 2).",
    ],
    de: [
      "„Tempo automatisch erkennen“ im Menü setzt jetzt auch den Musikstart automatisch, genau wie bei der Liedwahl (so dass das Lied auf Schlag 0 beginnt, bei Liedern mit Auftakt so, dass der Hauptteil am Anfang von Takt 2 beginnt).",
    ],
  },
  {
    v: '1.26.2', date: '2026-12-10',
    ja: [
      "みんなで編集で、「トラックの数」を変えても部屋のほかの人に届かなかったのを直しました",
      "部屋に入ったときと、そのあと 2 分ごとに、トラックの数・テンポ・拍子・音楽の開始位置などの設定を部屋と比べ直して、ちがっていたら合わせるようにしました",
    ],
    en: [
      "Fixed changes to \"Number of tracks\" not reaching the other people in an Edit together room.",
      "When you join a room, and every 2 minutes after that, settings such as the number of tracks, tempo, time signature and music start are checked against the room and fixed if they differ.",
    ],
    'zh-Hant': [
      "修正了在「一起編輯」中變更「音軌數」時，房間裡的其他人收不到的問題。",
      "進入房間時以及之後每 2 分鐘，會把音軌數、速度、拍號、音樂開始位置等設定和房間比對，不一樣就會對齊。",
    ],
    ko: [
      "함께 편집에서 \"트랙 수\"를 바꿔도 방의 다른 사람에게 전달되지 않던 문제를 고쳤어요.",
      "방에 들어갈 때와 그 뒤 2분마다 트랙 수·템포·박자·음악 시작 위치 같은 설정을 방과 다시 비교해서, 다르면 맞추도록 했어요.",
    ],
    es: [
      "Se corrigió que los cambios en el \"Número de pistas\" no llegaran a las demás personas de una sala de Editar juntos.",
      "Al entrar en una sala, y cada 2 minutos después, ajustes como el número de pistas, el tempo, el compás y el inicio de la música se comparan con los de la sala y se corrigen si son distintos.",
    ],
    fr: [
      "Correction : les changements du « Nombre de pistes » n'arrivaient pas aux autres personnes d'un salon Éditer ensemble.",
      "En entrant dans un salon, puis toutes les 2 minutes, les réglages comme le nombre de pistes, le tempo, la mesure et le début de la musique sont comparés à ceux du salon et corrigés s'ils diffèrent.",
    ],
    de: [
      "Behoben: Änderungen an der „Anzahl der Spuren“ kamen bei den anderen im Raum von „Gemeinsam bearbeiten“ nicht an.",
      "Beim Betreten eines Raums und danach alle 2 Minuten werden Einstellungen wie Spuranzahl, Tempo, Taktart und Musikstart mit dem Raum verglichen und angeglichen, falls sie abweichen.",
    ],
  },
  {
    v: '1.26.1', date: '2026-12-10',
    ja: [
      "メニューに「テンポの自動検出」を足しました。曲を選んだあとでも（みんなで編集の部屋の曲でも）、テンポを自動で調べ直せます。このときは、音楽の開始位置は動かしません",
    ],
    en: [
      "Added \"Auto-detect tempo\" to the menu. You can detect the tempo again after choosing a song (also with a room's song in Edit together). This doesn't move the music start.",
    ],
    'zh-Hant': [
      "在選單加入了「自動偵測速度」。選歌之後（「一起編輯」房間的歌曲也可以），也能重新自動偵測速度。這時不會移動音樂的開始位置。",
    ],
    ko: [
      "메뉴에 \"템포 자동 감지\"를 추가했어요. 곡을 고른 뒤에도 (함께 편집 방의 곡도) 템포를 다시 자동으로 찾을 수 있어요. 이때는 음악 시작 위치를 움직이지 않아요.",
    ],
    es: [
      "Se añadió \"Detectar el tempo\" al menú. Puedes volver a detectar el tempo después de elegir la canción (también con la canción de una sala de Editar juntos). No mueve el inicio de la música.",
    ],
    fr: [
      "Ajout de « Détecter le tempo » dans le menu. Vous pouvez relancer la détection du tempo après avoir choisi le morceau (aussi avec le morceau d'un salon Éditer ensemble). Le début de la musique ne bouge pas.",
    ],
    de: [
      "Im Menü gibt es jetzt „Tempo automatisch erkennen“. Damit lässt sich das Tempo auch nach der Liedwahl erneut erkennen (auch mit dem Lied eines Raums in „Gemeinsam bearbeiten“). Der Musikstart bleibt dabei, wo er ist.",
    ],
  },
  {
    v: '1.26.0', date: '2026-12-10',
    ja: [
      "テンポの自動検出に「強さ」（1〜5）を足しました。1 は今までどおり、テンポがはっきり変わる所だけ置きます。数を上げるほど、曲の拍とのずれが小さくてもテンポを直し、5 は 1 拍ごとにテンポを置きます（生演奏など、テンポが揺れる曲に）。曲のテンポの画面の「自動検出」の下で選べます",
      "強さ 2 以上では、テンポを小数まで見つけます（例：117 ではなく 117.1）。テンポが一定の曲でも、最後まで拍がずれにくくなります",
    ],
    en: [
      "Added \"Strength\" (1–5) to tempo auto-detect. 1 works as before and only places tempo changes where the tempo clearly changes. Higher numbers fix the tempo even for smaller drifts from the song's beats, and 5 places a tempo change on every beat (for songs whose tempo wobbles, such as live recordings). Choose it under \"Auto-detect\" on the song tempo screen.",
      "From strength 2 up, the tempo is found with decimals (for example 117.1 instead of 117), so even songs with a steady tempo stay on the beat to the end.",
    ],
    'zh-Hant': [
      "為速度的自動偵測加入了「強度」（1〜5）。1 和以前一樣，只在速度明顯改變的地方放置。數字越大，即使和歌曲節拍只錯開一點也會修正速度，5 則每一拍都放置速度變化（適合現場演奏等速度會晃動的歌曲）。可以在歌曲速度畫面的「自動偵測」下方選擇。",
      "強度 2 以上會把速度找到小數（例如 117.1 而不是 117）。即使是速度固定的歌曲，直到最後節拍也不容易錯開。",
    ],
    ko: [
      "템포 자동 감지에 \"강도\"(1〜5)를 추가했어요. 1은 지금까지처럼 템포가 확실히 바뀌는 곳에만 놓아요. 숫자가 클수록 곡의 박자와 조금만 어긋나도 템포를 고치고, 5는 1박마다 템포 변경을 놓아요 (라이브 연주처럼 템포가 흔들리는 곡에). 곡 템포 화면의 \"자동 감지\" 아래에서 고를 수 있어요.",
      "강도 2 이상에서는 템포를 소수점까지 찾아요 (예: 117이 아니라 117.1). 템포가 일정한 곡도 끝까지 박자가 잘 어긋나지 않아요.",
    ],
    es: [
      "Se añadió la \"Intensidad\" (1–5) a la detección automática del tempo. 1 funciona como antes y solo coloca cambios donde el tempo cambia claramente. Los números más altos corrigen el tempo incluso con desfases pequeños respecto a los pulsos de la canción, y 5 coloca un cambio de tempo en cada pulso (para canciones cuyo tempo oscila, como grabaciones en directo). Se elige bajo \"Detección automática\" en la pantalla del tempo de la canción.",
      "Desde la intensidad 2, el tempo se encuentra con decimales (por ejemplo 117.1 en lugar de 117), así que incluso las canciones de tempo constante se mantienen a tiempo hasta el final.",
    ],
    fr: [
      "Ajout d'une « Force » (1 à 5) à la détection automatique du tempo. 1 fonctionne comme avant et ne place des changements que là où le tempo change nettement. Plus le nombre est élevé, plus les petits décalages avec les temps du morceau sont corrigés, et 5 place un changement de tempo à chaque temps (pour les morceaux dont le tempo varie, comme les enregistrements live). Elle se choisit sous « Détection auto » dans l'écran du tempo du morceau.",
      "À partir de la force 2, le tempo est trouvé avec des décimales (par exemple 117.1 au lieu de 117) : même les morceaux à tempo constant restent calés jusqu'à la fin.",
    ],
    de: [
      "Die automatische Tempoerkennung hat jetzt eine „Stärke“ (1–5). 1 funktioniert wie bisher und setzt Tempowechsel nur dort, wo sich das Tempo deutlich ändert. Höhere Zahlen korrigieren das Tempo schon bei kleineren Abweichungen von den Schlägen des Songs, und 5 setzt auf jeden Schlag einen Tempowechsel (für Songs mit schwankendem Tempo, etwa Live-Aufnahmen). Auswählbar unter „Automatisch erkennen“ im Fenster für das Songtempo.",
      "Ab Stärke 2 wird das Tempo mit Nachkommastellen gefunden (zum Beispiel 117.1 statt 117), sodass auch Songs mit gleichmäßigem Tempo bis zum Ende im Takt bleiben.",
    ],
  },
  {
    v: '1.25.1', date: '2026-12-09',
    ja: [
      "みんなで編集のチャットで、「チャット」の横に「常識の範囲内で！」と小さく出すようにしました",
      'iPhone・iPad・Mac の Safari で、一部の効果音がおかしく鳴っていたのを直しました（リズム脱毛の「hair - pluck」がときどき小さくなる、下ごしらえの「catch」がちがう音になる など）。Apple の読み込みでくずれる音を、Chrome と同じ読み方で読むようにしました',
    ],
    en: [
      "Edit together: the chat now shows a small \"Use common sense!\" next to \"Chat\".",
      'Fixed some sound effects playing wrong in Safari on iPhone, iPad and Mac (for example, "hair - pluck" in Rhythm Tweezers sometimes sounded quieter, and "catch" in Slice N Dice Kitchen sounded different). Sounds that Apple\'s built-in reader gets wrong are now read the same way as in Chrome.',
    ],
    'zh-Hant': [
      "一起編輯：聊天的「聊天」旁邊現在會小小地顯示「請遵守常識！」。",
      '修正了在 iPhone、iPad、Mac 的 Safari 上，部分音效播放不正常的問題（例如 Rhythm Tweezers 的「hair - pluck」有時會變小聲、Slice N Dice Kitchen 的「catch」聽起來不一樣等）。Apple 內建的讀取方式會讀錯的聲音，現在改用和 Chrome 相同的方式讀取。',
    ],
    ko: [
      "함께 편집: 채팅의 \"채팅\" 옆에 \"상식적인 선에서!\"가 작게 나오도록 했어요.",
      'iPhone·iPad·Mac의 Safari에서 일부 효과음이 이상하게 나던 문제를 고쳤어요 (예: Rhythm Tweezers의 "hair - pluck"이 가끔 작게 들리고, Slice N Dice Kitchen의 "catch"가 다른 소리로 들렸어요). Apple 내장 방식으로는 잘못 읽히는 소리를 Chrome과 같은 방식으로 읽도록 했어요.',
    ],
    es: [
      "Editar juntos: el chat ahora muestra un pequeño «¡Con sentido común!» junto a «Chat».",
      'Se corrigió que algunos efectos de sonido sonaran mal en Safari de iPhone, iPad y Mac (por ejemplo, «hair - pluck» de Rhythm Tweezers a veces sonaba más bajo y «catch» de Slice N Dice Kitchen sonaba distinto). Los sonidos que el lector integrado de Apple lee mal ahora se leen igual que en Chrome.',
    ],
    fr: [
      "Éditer ensemble : le chat affiche maintenant un petit « Avec bon sens ! » à côté de « Chat ».",
      "Correction de certains effets sonores mal joués dans Safari sur iPhone, iPad et Mac (par exemple, « hair - pluck » de Rhythm Tweezers était parfois moins fort, et « catch » de Slice N Dice Kitchen sonnait différemment). Les sons que le lecteur intégré d'Apple lit mal sont maintenant lus de la même façon que dans Chrome.",
    ],
    de: [
      "Gemeinsam bearbeiten: Im Chat steht jetzt neben „Chat“ klein „Bitte mit Vernunft!“.",
      'Behoben, dass manche Soundeffekte in Safari auf iPhone, iPad und Mac falsch klangen (zum Beispiel war „hair - pluck“ in Rhythm Tweezers manchmal leiser, und „catch“ in Slice N Dice Kitchen klang anders). Sounds, die Apples eingebauter Leser falsch liest, werden jetzt so gelesen wie in Chrome.',
    ],
  },
  {
    v: '1.25.0', date: '2026-12-09',
    ja: [
      "みんなで編集で、ほかの人が再生している間、その人の色の再生バーが名前と一緒に動くようにしました。だれがどこを聞いているかが分かります。止めると消えます",
      "みんなで編集で、再生中にほかの人がブロックを置いた・動かした・消したとき、その音も再生に入るようにしました（今までは ▶ を押したときのブロックのまま鳴っていました）",
      "公開の部屋に「許可なしで入れる」を足しました。部屋を作った人が部屋の画面でオンにすると、入りたい人はだれでもすぐ入れます",
    ],
    en: [
      "Edit together: while someone else is playing, a playback bar in their color now moves along with their name, so you can see where they are listening. It disappears when they stop.",
      "Edit together: when someone places, moves or deletes a block during playback, the sound now follows the change (before, it kept playing the blocks as they were when you pressed ▶).",
      "Added \"Let people in without permission\" to public rooms. When the host turns it on in the room screen, anyone who wants to join gets in right away.",
    ],
    'zh-Hant': [
      "一起編輯：其他人播放時，現在會有那個人顏色的播放列帶著名字移動，可以知道誰正在聽哪裡。停止後就會消失。",
      "一起編輯：播放中其他人放置、移動或刪除方塊時，聲音現在也會跟著改變（以前會照按下 ▶ 時的方塊播放）。",
      "公開房間新增了「不需許可就能加入」。房主在房間畫面開啟後，想加入的人都能馬上加入。",
    ],
    ko: [
      "함께 편집: 다른 사람이 재생하는 동안 그 사람 색의 재생 바가 이름과 함께 움직이도록 했어요. 누가 어디를 듣고 있는지 알 수 있어요. 멈추면 사라져요.",
      "함께 편집: 재생 중에 다른 사람이 블록을 놓거나 옮기거나 지우면, 그 소리도 재생에 반영되도록 했어요(전에는 ▶를 눌렀을 때의 블록대로 소리가 났어요).",
      "공개 방에 \"허락 없이 들어오기\"를 추가했어요. 방장이 방 화면에서 켜면, 들어오고 싶은 사람은 누구나 바로 들어올 수 있어요.",
    ],
    es: [
      "Editar juntos: mientras otra persona reproduce, ahora se mueve una barra de reproducción de su color con su nombre, para ver qué parte está escuchando. Desaparece cuando se detiene.",
      "Editar juntos: cuando alguien coloca, mueve o borra un bloque durante la reproducción, el sonido ahora sigue el cambio (antes seguía sonando como estaban los bloques al pulsar ▶).",
      "Se añadió «Dejar entrar sin permiso» a las salas públicas. Si el anfitrión lo activa en la pantalla de la sala, quien quiera entrar lo hace enseguida.",
    ],
    fr: [
      "Éditer ensemble : pendant qu'une autre personne lit le remix, une barre de lecture de sa couleur se déplace maintenant avec son nom, pour voir quel passage elle écoute. Elle disparaît quand elle s'arrête.",
      "Éditer ensemble : quand quelqu'un place, déplace ou supprime un bloc pendant la lecture, le son suit maintenant le changement (avant, il restait tel qu'au moment où vous aviez appuyé sur ▶).",
      "Ajout de « Laisser entrer sans autorisation » aux salons publics. Si l'hôte l'active sur l'écran du salon, toute personne qui veut entrer le peut tout de suite.",
    ],
    de: [
      "Gemeinsam bearbeiten: Während jemand anderes abspielt, bewegt sich jetzt eine Wiedergabeleiste in seiner Farbe mit seinem Namen, damit du siehst, welche Stelle gerade gehört wird. Sie verschwindet, wenn gestoppt wird.",
      "Gemeinsam bearbeiten: Wenn jemand während der Wiedergabe einen Block setzt, verschiebt oder löscht, folgt der Ton jetzt der Änderung (vorher klang es so, wie die Blöcke beim Drücken von ▶ waren).",
      "„Ohne Erlaubnis hereinlassen“ für öffentliche Räume hinzugefügt. Wenn der Gastgeber es im Raumbildschirm einschaltet, kann jeder, der beitreten möchte, sofort beitreten.",
    ],
  },
  {
    v: '1.24.0', date: '2026-12-06',
    ja: [
      'みんなで編集に、部屋の人どうしのチャットを足しました。部屋に入っている間、編集画面の右下に小さく出て、短いメッセージ（120 文字まで）を送り合えます。「チャット」を押すと畳めます（畳んでいる間に届いた数が出ます）。パソコンでは Enter で書き始められます。部屋にいる人にだけ見え、部屋がなくなると消えます',
      "「ゲームの表示」ブロックを足しました（「特殊」タブの一番下）。ブロックがある間だけ、プレゼンテーションと動画の左上の今のゲームを、選んだゲームや自分で決めた名前・画像に変えたり、すぐに・フェードで隠したりできます。RHRE fresh で開いたときは、このブロックは無いものとして扱われます",
      "トラックの後ろに、ゲームのアイコンを薄く並べられるようにしました（RHRE fresh の「ゲームの境界」と同じ）。設定の「編集画面」にある「トラックの後ろにゲームのアイコン」でオンにできます。動画の書き出しにも出ます",
    ],
    en: [
      'Added chat to Edit together. While you are in a room, a small chat appears at the bottom right of the editor, where you can send each other short messages (up to 120 characters). Tap "Chat" to fold it (it shows how many messages arrived while folded). On a computer, press Enter to start typing. Only people in the room see them, and they disappear with the room.',
      "Added the \"Game display\" block (at the bottom of the \"Special\" tab). While the block lasts, it can change the current game shown at the top left in presentation mode and videos to a game you choose or your own name and image, or hide it instantly or with a fade. RHRE fresh ignores this block when it opens the remix.",
      "Game icons can now be shown faintly behind the tracks (same as \"Game boundaries\" in RHRE fresh). Turn on \"Game icons behind the tracks\" in the Editor section of Settings. They also appear in exported videos.",
    ],
    'zh-Hant': [
      '「一起編輯」新增了房間聊天。在房間裡時，編輯畫面的右下角會出現小小的聊天框，可以互傳簡短訊息（最多 120 字）。按「聊天」可以收合（收合時會顯示收到的訊息數）。在電腦上按 Enter 就能開始輸入。只有房間裡的人看得到，房間消失時也會一起消失。',
      "新增了「遊戲顯示」方塊（在「特殊」分頁的最下面）。在方塊的期間，可以把展示模式和影片左上角的目前遊戲，換成選擇的遊戲或自己決定的名稱與圖片，或是立刻或淡出地隱藏。用 RHRE fresh 開啟時，這個方塊會被當成不存在。",
      "現在可以在音軌後面淡淡地排列遊戲圖示（和 RHRE fresh 的「Game boundaries」一樣）。在設定的「編輯畫面」中開啟「音軌後面的遊戲圖示」即可。匯出的影片裡也會出現。",
    ],
    ko: [
      '함께 편집에 방 사람들끼리의 채팅을 추가했어요. 방에 있는 동안 편집 화면 오른쪽 아래에 작게 나와서, 짧은 메시지(120자까지)를 주고받을 수 있어요. "채팅"을 누르면 접을 수 있어요(접은 동안 온 메시지 수가 나와요). 컴퓨터에서는 Enter로 바로 쓸 수 있어요. 방에 있는 사람에게만 보이고, 방이 없어지면 사라져요.',
      "\"게임 표시\" 블록을 추가했어요(\"특수\" 탭 맨 아래). 블록이 있는 동안만 프레젠테이션 모드와 동영상 왼쪽 위의 지금 게임을 고른 게임이나 직접 정한 이름·이미지로 바꾸거나, 바로 또는 페이드로 숨길 수 있어요. RHRE fresh에서 열면 이 블록은 없는 것으로 취급돼요.",
      "트랙 뒤에 게임 아이콘을 옅게 늘어놓을 수 있게 했어요(RHRE fresh의 \"Game boundaries\"와 같아요). 설정의 \"편집 화면\"에 있는 \"트랙 뒤에 게임 아이콘\"으로 켤 수 있어요. 동영상 내보내기에도 나와요.",
    ],
    es: [
      'Se añadió un chat a Editar juntos. Mientras estás en una sala, aparece un pequeño chat abajo a la derecha del editor para enviarse mensajes cortos (hasta 120 caracteres). Toca «Chat» para plegarlo (muestra cuántos mensajes llegaron mientras estaba plegado). En el ordenador, pulsa Enter para empezar a escribir. Solo los ven las personas de la sala y desaparecen con la sala.',
      "Se añadió el bloque «Indicador de juego» (al final de la pestaña «Especial»). Mientras dura el bloque, puede cambiar el juego actual que aparece arriba a la izquierda en el modo presentación y en los vídeos por un juego que elijas o por tu propio nombre e imagen, u ocultarlo al instante o con fundido. RHRE fresh ignora este bloque al abrir el remix.",
      "Ahora se pueden mostrar los iconos de los juegos, tenues, detrás de las pistas (igual que «Game boundaries» en RHRE fresh). Actívalo con «Iconos de juego detrás de las pistas» en la sección Editor de Configuración. También aparecen en los vídeos exportados.",
    ],
    fr: [
      "Ajout d'un chat dans Éditer ensemble. Quand vous êtes dans un salon, un petit chat apparaît en bas à droite de l'éditeur pour s'envoyer de courts messages (120 caractères maximum). Touchez « Chat » pour le replier (il affiche le nombre de messages reçus pendant ce temps). Sur ordinateur, appuyez sur Entrée pour commencer à écrire. Seules les personnes du salon les voient, et ils disparaissent avec le salon.",
      "Ajout du bloc « Affichage du jeu » (en bas de l'onglet « Spécial »). Tant que le bloc dure, il peut remplacer le jeu en cours affiché en haut à gauche en mode présentation et dans les vidéos par un jeu de votre choix ou par votre propre nom et image, ou le masquer immédiatement ou en fondu. RHRE fresh ignore ce bloc quand il ouvre le remix.",
      "Les icônes des jeux peuvent maintenant apparaître en transparence derrière les pistes (comme « Game boundaries » dans RHRE fresh). Activez « Icônes de jeu derrière les pistes » dans la section Éditeur des Paramètres. Elles apparaissent aussi dans les vidéos exportées.",
    ],
    de: [
      'Chat zu „Gemeinsam bearbeiten“ hinzugefügt. Solange du in einem Raum bist, erscheint unten rechts im Editor ein kleiner Chat für kurze Nachrichten (bis zu 120 Zeichen). Tippe auf „Chat“, um ihn einzuklappen (dann wird angezeigt, wie viele Nachrichten angekommen sind). Am Computer kannst du mit Enter sofort losschreiben. Nur Leute im Raum sehen sie, und sie verschwinden mit dem Raum.',
      "Block „Spielanzeige“ hinzugefügt (ganz unten im Tab „Spezial“). Solange der Block dauert, kann er das aktuelle Spiel oben links im Präsentationsmodus und in Videos durch ein Spiel deiner Wahl oder einen eigenen Namen und ein Bild ersetzen oder es sofort bzw. mit Ausblenden verbergen. RHRE fresh ignoriert diesen Block beim Öffnen des Remixes.",
      "Spiel-Icons können jetzt blass hinter den Spuren angezeigt werden (wie „Game boundaries“ in RHRE fresh). Schalte dazu „Spiel-Icons hinter den Spuren“ im Bereich Editor der Einstellungen ein. Sie erscheinen auch in exportierten Videos.",
    ],
  },
  {
    v: '1.23.1', date: '2026-12-05',
    ja: [
      'みんなで編集で、部屋の曲が動画のファイル（.mp4・.mov など）のときは、音声だけを取り出して送るようにしました。音もタイミングも同じまま、ずっと早く届きます',
    ],
    en: [
      "Edit together: when the room's song is a video file (such as .mp4 or .mov), only its audio is now sent. It sounds and lines up exactly the same, and arrives much faster.",
    ],
    'zh-Hant': [
      '一起編輯：房間的歌曲是影片檔（.mp4、.mov 等）時，現在只取出音訊來傳送。聲音和時機完全一樣，而且會快很多送達。',
    ],
    ko: [
      '함께 편집: 방의 곡이 동영상 파일(.mp4·.mov 등)일 때는 소리만 꺼내서 보내도록 했어요. 소리도 타이밍도 그대로이고, 훨씬 빨리 도착해요.',
    ],
    es: [
      'Editar juntos: cuando la canción de la sala es un archivo de video (como .mp4 o .mov), ahora solo se envía el audio. Suena y se sincroniza exactamente igual, y llega mucho más rápido.',
    ],
    fr: [
      "Éditer ensemble : quand la chanson du salon est un fichier vidéo (comme .mp4 ou .mov), seul l'audio est maintenant envoyé. Le son et la synchronisation restent identiques, et elle arrive beaucoup plus vite.",
    ],
    de: [
      'Gemeinsam bearbeiten: Ist der Song des Raums eine Videodatei (etwa .mp4 oder .mov), wird jetzt nur der Ton gesendet. Er klingt und sitzt genau gleich und kommt viel schneller an.',
    ],
  },
  {
    v: '1.23.0', date: '2026-12-02',
    ja: [
      'ワイヤレスイヤホンなどで音が遅れて聞こえるときのために、設定の「編集画面」に「画面の遅れ」を足しました。再生バーやブロックが光る時刻を遅らせて、音に合わせられます（パソコンの Chrome などでは「自動で合わせる」も使えます）',
    ],
    en: [
      'Added "Screen delay" under Editor in Settings for when sound arrives late, such as with wireless earphones. It delays the playback bar and block flashes to match the sound ("Set automatically" also works in some browsers, such as Chrome on computers).',
    ],
    'zh-Hant': [
      '在設定的「編輯畫面」新增了「畫面延遲」，給用無線耳機等聲音較晚聽到時使用。可以把播放列和方塊發光的時間延後，讓畫面配合聲音（電腦的 Chrome 等瀏覽器也可以用「自動調整」）。',
    ],
    ko: [
      '무선 이어폰 등으로 소리가 늦게 들릴 때를 위해, 설정의 "편집 화면"에 "화면 지연"을 추가했어요. 재생 바와 블록이 빛나는 시간을 늦춰 소리에 맞출 수 있어요 (컴퓨터의 Chrome 등에서는 "자동으로 맞추기"도 쓸 수 있어요).',
    ],
    es: [
      'Se añadió "Retraso de pantalla" en Editor de Configuración para cuando el sonido llega tarde, por ejemplo con auriculares inalámbricos. Retrasa la barra de reproducción y los destellos de los bloques para que coincidan con el sonido ("Ajustar automáticamente" también funciona en algunos navegadores, como Chrome en ordenador).',
    ],
    fr: [
      "Ajout de « Retard de l'écran » dans Éditeur des Paramètres, pour quand le son arrive en retard, par exemple avec des écouteurs sans fil. Il retarde la barre de lecture et les clignotements des blocs pour correspondre au son (« Régler automatiquement » fonctionne aussi dans certains navigateurs, comme Chrome sur ordinateur).",
    ],
    de: [
      '„Bildschirmverzögerung“ unter „Editor“ in den Einstellungen hinzugefügt, für den Fall, dass der Ton verspätet ankommt, etwa mit kabellosen Kopfhörern. Sie verzögert die Wiedergabeleiste und das Aufleuchten der Blöcke passend zum Ton („Automatisch einstellen“ funktioniert in manchen Browsern, etwa Chrome am Computer).',
    ],
  },
  {
    v: '1.22.4', date: '2026-11-30',
    ja: [
      'Mac で ⌘＋← を押すと、前のページに戻ってしまっていたのを直しました。⌘（Ctrl）＋←→ で速く動けます',
    ],
    en: [
      'Fixed ⌘+← going back to the previous page on Mac. ⌘ (Ctrl)+←→ now moves quickly.',
    ],
    'zh-Hant': [
      '修正了在 Mac 上按 ⌘＋← 會回到上一頁的問題。現在按 ⌘（Ctrl）＋←→ 可以快速移動。',
    ],
    ko: [
      'Mac에서 ⌘+←를 누르면 이전 페이지로 돌아가던 문제를 고쳤어요. ⌘(Ctrl)+←→로 빠르게 움직일 수 있어요.',
    ],
    es: [
      'Se corrigió que ⌘+← volviera a la página anterior en Mac. Ahora ⌘ (Ctrl)+←→ se mueve rápido.',
    ],
    fr: [
      "Correction de ⌘+← qui revenait à la page précédente sur Mac. ⌘ (Ctrl)+←→ permet maintenant de se déplacer rapidement.",
    ],
    de: [
      '⌘+← führte auf dem Mac zur vorherigen Seite zurück; das wurde behoben. Mit ⌘ (Strg)+←→ bewegst du dich jetzt schnell.',
    ],
  },
  {
    v: '1.22.3', date: '2026-11-30',
    ja: [
      'パソコンのマウスの操作を、PC 版と同じにしました。右クリックで再生開始の旗、中クリック（または Ctrl＋右クリック）で音楽開始の旗を動かせます。ブロックを選んでいるときはホイールで音程が変わり（Tab で音量に切り替え）、Alt を押しながらドラッグするとコピーを動かせます',
      'ほかにも、選んでいないブロックからのドラッグで範囲選択、Ctrl＋ドラッグで選び方の反転、ブロックを下のゲームの一覧までドラッグして削除、Insert・P キーでパターンとして保存ができます。くわしくはメニューの「キーボードの操作」にあります',
    ],
    en: [
      'Mouse controls on computers now work like the PC version. Right-click moves the playback start flag, and middle-click (or Ctrl+right-click) moves the music start flag. With blocks selected, the wheel changes their pitch (Tab switches to volume), and Alt+drag moves a copy.',
      'You can also drag from an unselected block to select an area, Ctrl+drag to invert the selection, drag blocks onto the game list below to delete them, and press Insert or P to store them as a pattern. See "Keyboard shortcuts" in the menu for details.',
    ],
    'zh-Hant': [
      '電腦上的滑鼠操作改成和 PC 版一樣了。右鍵可以移動開始播放的旗子，中鍵（或 Ctrl＋右鍵）可以移動音樂開始的旗子。選取方塊時，滾輪會改變音高（按 Tab 切換成音量），按住 Alt 拖曳可以移動拷貝。',
      '另外，也可以從未選取的方塊拖曳來框選、Ctrl＋拖曳反轉選取、把方塊拖到下方的遊戲清單來刪除，以及按 Insert 或 P 儲存為片段。詳細請看選單的「鍵盤操作」。',
    ],
    ko: [
      '컴퓨터에서의 마우스 조작을 PC판과 같게 했어요. 오른쪽 클릭으로 재생 시작 깃발을, 가운데 클릭(또는 Ctrl+오른쪽 클릭)으로 음악 시작 깃발을 옮길 수 있어요. 블록을 선택했을 때는 휠로 음높이가 바뀌고(Tab으로 음량으로 전환), Alt를 누른 채 드래그하면 복사본을 옮길 수 있어요.',
      '그 밖에도 선택하지 않은 블록에서 드래그해 범위 선택, Ctrl+드래그로 선택 반전, 블록을 아래 게임 목록까지 드래그해 삭제, Insert·P 키로 패턴으로 저장할 수 있어요. 자세한 내용은 메뉴의 "키보드 조작"에 있어요.',
    ],
    es: [
      'Los controles del ratón en el ordenador ahora funcionan como en la versión de PC. Clic derecho mueve la bandera de inicio de reproducción, y clic central (o Ctrl+clic derecho) mueve la bandera de inicio de la música. Con bloques seleccionados, la rueda cambia su tono (Tab cambia a volumen), y Alt+arrastrar mueve una copia.',
      'También puedes arrastrar desde un bloque no seleccionado para seleccionar un área, Ctrl+arrastrar para invertir la selección, arrastrar bloques a la lista de juegos de abajo para borrarlos y pulsar Insert o P para guardarlos como patrón. Más detalles en "Atajos de teclado" del menú.',
    ],
    fr: [
      "Les commandes à la souris sur ordinateur fonctionnent maintenant comme dans la version PC. Le clic droit déplace le drapeau de début de lecture, et le clic du milieu (ou Ctrl+clic droit) déplace le drapeau de début de la musique. Avec des blocs sélectionnés, la molette change leur hauteur (Tab pour passer au volume), et Alt+glisser déplace une copie.",
      "Vous pouvez aussi glisser depuis un bloc non sélectionné pour sélectionner une zone, Ctrl+glisser pour inverser la sélection, glisser des blocs sur la liste des jeux en bas pour les supprimer, et appuyer sur Insert ou P pour les enregistrer comme motif. Détails dans « Raccourcis clavier » du menu.",
    ],
    de: [
      'Die Maussteuerung am Computer funktioniert jetzt wie in der PC-Version. Rechtsklick verschiebt die Flagge für den Wiedergabestart, Mittelklick (oder Strg+Rechtsklick) die Flagge für den Musikstart. Bei ausgewählten Blöcken ändert das Mausrad ihre Tonhöhe (Tab wechselt zur Lautstärke), und Alt+Ziehen verschiebt eine Kopie.',
      'Außerdem kannst du von einem nicht ausgewählten Block aus ziehen, um einen Bereich auszuwählen, mit Strg+Ziehen die Auswahl umkehren, Blöcke auf die Spieleliste unten ziehen, um sie zu löschen, und mit Einfg oder P als Muster speichern. Details unter „Tastenkürzel“ im Menü.',
    ],
  },
  {
    v: '1.22.2', date: '2026-11-30',
    ja: [
      '保存したパターンの一覧の並べ方を選べるようにしました。一覧の上の「名前順」「新しい順」「古い順」で切り替えます（このバージョンより前に保存したパターンは、作った日時が分からないので、いちばん古い扱いになります）',
    ],
    en: [
      'You can now choose how stored patterns are sorted: "By name", "Newest" or "Oldest" above the list. Patterns stored before this version have no creation date, so they count as the oldest.',
    ],
    'zh-Hant': [
      '儲存的片段清單現在可以選擇排序方式：在清單上方切換「依名稱」「最新」「最舊」（這個版本以前儲存的片段沒有建立時間，會當作最舊的）。',
    ],
    ko: [
      '저장한 패턴 목록의 정렬 방법을 고를 수 있게 했어요. 목록 위의 "이름순" "최신순" "오래된 순"으로 바꿔요 (이 버전 전에 저장한 패턴은 만든 날짜를 알 수 없어서 가장 오래된 것으로 쳐요).',
    ],
    es: [
      'Ahora puedes elegir cómo se ordenan los patrones guardados: "Por nombre", "Más recientes" o "Más antiguos", encima de la lista. Los guardados antes de esta versión no tienen fecha de creación y cuentan como los más antiguos.',
    ],
    fr: [
      "Vous pouvez maintenant choisir le tri des motifs enregistrés : « Par nom », « Plus récents » ou « Plus anciens », au-dessus de la liste. Les motifs enregistrés avant cette version n'ont pas de date de création et comptent comme les plus anciens.",
    ],
    de: [
      'Du kannst jetzt wählen, wie gespeicherte Muster sortiert werden: „Nach Name“, „Neueste“ oder „Älteste“ über der Liste. Vor dieser Version gespeicherte Muster haben kein Erstellungsdatum und gelten als die ältesten.',
    ],
  },
  {
    v: '1.22.1', date: '2026-11-30',
    ja: [
      '基準のテンポがある音（組み立て (Wii/3DS) の「prepare」など、64 のゲーム）を、曲のテンポに合わせて、音の高さは変えずに長さだけ変えて鳴らすようにしました（今までは高さまで変わったり、テンポに合っていなかったりしました）',
      '重役会議のいすが回る音など、一部のくり返す音で、くり返すたびに小さく途切れていたのを直しました（v1.20.2 から起きていました）',
    ],
    en: [
      'Sounds with a base tempo (such as "prepare" in Built to Scale (Wii/3DS), in 64 games) now follow the remix tempo by changing only their length, without changing their pitch. Before, their pitch changed too, or they did not follow the tempo.',
      'Fixed a tiny dropout every time some looping sounds repeated, such as the spinning chairs in Board Meeting. This happened since v1.20.2.',
    ],
    'zh-Hant': [
      '有基準節奏的音效（例如 Built to Scale (Wii/3DS) 的「prepare」等，共 64 個遊戲），現在會配合混音的節奏，只改變長度而不改變音高（以前音高也會跟著改變，或是沒有配合節奏）。',
      '修正了 Board Meeting 的椅子旋轉聲等部分循環音效，每次循環時都會短暫中斷的問題（從 v1.20.2 開始發生）。',
    ],
    ko: [
      '기준 템포가 있는 소리(Built to Scale (Wii/3DS)의 "prepare" 등 64개 게임)를, 리믹스의 템포에 맞춰 음높이는 그대로 두고 길이만 바꿔서 내도록 했어요 (전에는 음높이까지 바뀌거나 템포에 맞지 않았어요).',
      'Board Meeting의 의자가 도는 소리 등 일부 반복되는 소리가, 반복될 때마다 아주 잠깐 끊기던 문제를 고쳤어요 (v1.20.2부터 생긴 문제예요).',
    ],
    es: [
      'Los sonidos con tempo base (como "prepare" de Built to Scale (Wii/3DS), en 64 juegos) ahora siguen el tempo del remix cambiando solo su duración, sin cambiar el tono. Antes también cambiaba el tono o no seguían el tempo.',
      'Se corrigió un pequeño corte cada vez que se repetían algunos sonidos en bucle, como las sillas giratorias de Board Meeting. Ocurría desde la v1.20.2.',
    ],
    fr: [
      "Les sons ayant un tempo de base (comme « prepare » dans Built to Scale (Wii/3DS), dans 64 jeux) suivent désormais le tempo du remix en changeant seulement leur durée, sans changer leur hauteur. Avant, leur hauteur changeait aussi, ou ils ne suivaient pas le tempo.",
      "Correction d'une petite coupure à chaque répétition de certains sons en boucle, comme les chaises qui tournent dans Board Meeting. Le problème existait depuis la v1.20.2.",
    ],
    de: [
      'Sounds mit Grundtempo (etwa „prepare“ in Built to Scale (Wii/3DS), in 64 Spielen) folgen jetzt dem Tempo des Remix, indem nur ihre Länge geändert wird, ohne die Tonhöhe zu ändern. Vorher änderte sich auch die Tonhöhe oder sie folgten dem Tempo nicht.',
      'Ein kurzer Aussetzer bei jeder Wiederholung mancher Schleifen-Sounds, etwa der drehenden Stühle in Board Meeting, wurde behoben. Das trat seit v1.20.2 auf.',
    ],
  },
  {
    v: '1.22.0', date: '2026-11-29',
    ja: [
      '保存したパターンを、ひとまとまりで置けるようにしました。設定の「編集画面」で「保存したパターンをまとめて置く」をオンにすると、置いたパターンのどれか 1 つのブロックを押すだけで、全部まとめて選べます（まとめて動かす・消す・コピーができます）。ばらばらにするときは、編集バーの「…」の「まとまりを解く」を押します',
    ],
    en: [
      'Stored patterns can now be placed as a group. Turn on "Place stored patterns as a group" under Editor in Settings, and tapping any block of a placed pattern selects the whole pattern (to move, delete or copy it together). To break it apart, choose "Ungroup" from "…" on the edit bar.',
    ],
    'zh-Hant': [
      '儲存的片段現在可以整組放置了。在設定的「編輯畫面」開啟「將儲存的片段整組放置」後，點放置的片段中任何一個方塊，就會全部選取（可以一起移動、刪除、拷貝）。要拆開時，從編輯列「…」選「解除群組」。',
    ],
    ko: [
      '저장한 패턴을 묶어서 놓을 수 있게 했어요. 설정의 "편집 화면"에서 "저장한 패턴을 묶어서 놓기"를 켜면, 놓은 패턴의 블록 하나만 눌러도 전부 선택돼요(한꺼번에 옮기기·삭제·복사). 따로따로 하려면 편집 바의 "…"에서 "묶음 풀기"를 눌러요.',
    ],
    es: [
      'Ahora los patrones guardados se pueden colocar como grupo. Activa "Colocar patrones guardados como grupo" en Editor de Configuración y, al tocar cualquier bloque de un patrón colocado, se selecciona todo el patrón (para moverlo, borrarlo o copiarlo junto). Para separarlo, elige "Desagrupar" en "…" de la barra de edición.',
    ],
    fr: [
      "Les motifs enregistrés peuvent maintenant être placés en groupe. Activez « Placer les motifs enregistrés en groupe » dans Éditeur des Paramètres : toucher n'importe quel bloc d'un motif placé sélectionne tout le motif (pour le déplacer, le supprimer ou le copier ensemble). Pour le séparer, choisissez « Dissocier » dans « … » de la barre d'édition.",
    ],
    de: [
      'Gespeicherte Muster lassen sich jetzt als Gruppe platzieren. Aktiviere in den Einstellungen unter „Editor“ die Option „Gespeicherte Muster als Gruppe platzieren“: Tippst du einen Block eines platzierten Musters an, wird das ganze Muster ausgewählt (zum gemeinsamen Verschieben, Löschen oder Kopieren). Zum Trennen wähle „Gruppierung aufheben“ unter „…“ in der Bearbeitungsleiste.',
    ],
  },
  {
    v: '1.21.1', date: '2026-11-29',
    ja: [
      'みんなで編集で、部屋に入ったままアプリを閉じたときは、次に開いたときに「部屋に入る前のリミックスに戻るか」を聞くようにしました（今までは戻せませんでした）',
      '部屋を抜けるときのボタンを「部屋のリミックスを続ける」にして、選ぶと入る前のリミックスが消えることが分かるようにしました',
    ],
    en: [
      'Edit together: if you close the app while in a room, you will be asked next time whether to go back to the remix you had before joining (before, it could not be restored).',
      'When leaving a room, the button is now "Keep the room\'s remix", and the message says your earlier remix will be deleted if you choose it.',
    ],
    'zh-Hant': [
      '一起編輯：在房間裡時關閉 App 的話，下次開啟時會詢問是否回到進入房間前的混音（以前無法回復）。',
      '離開房間時的按鈕改為「繼續使用房間的混音」，並說明選擇後進入前的混音會被刪除。',
    ],
    ko: [
      '함께 편집: 방에 있는 채로 앱을 닫았다면, 다음에 열 때 방에 들어가기 전의 리믹스로 돌아갈지 물어보게 했어요 (전에는 되돌릴 수 없었어요).',
      '방에서 나갈 때의 버튼을 "방의 리믹스 계속하기"로 바꾸고, 고르면 들어가기 전의 리믹스가 지워진다는 것을 알 수 있게 했어요.',
    ],
    es: [
      'Editar juntos: si cierras la app estando en una sala, la próxima vez se te preguntará si quieres volver al remix que tenías antes de entrar (antes no se podía recuperar).',
      'Al salir de una sala, el botón ahora es "Seguir con el remix de la sala", y el mensaje avisa de que tu remix anterior se borrará si lo eliges.',
    ],
    fr: [
      "Éditer ensemble : si vous fermez l'app pendant que vous êtes dans un salon, on vous demandera la prochaine fois si vous voulez revenir au remix d'avant (avant, il était impossible de le récupérer).",
      "En quittant un salon, le bouton s'appelle maintenant « Garder le remix du salon », et le message indique que votre remix précédent sera supprimé si vous le choisissez.",
    ],
    de: [
      'Gemeinsam bearbeiten: Wenn du die App schließt, während du in einem Raum bist, wirst du beim nächsten Öffnen gefragt, ob du zum Remix von vor dem Beitritt zurückkehren möchtest (bisher ging das nicht).',
      'Beim Verlassen eines Raums heißt der Knopf jetzt „Remix des Raums behalten“, und die Meldung sagt, dass dein vorheriger Remix dann gelöscht wird.',
    ],
  },
  {
    v: '1.20.3', date: '2026-11-28',
    ja: [
      'リズムお習字 (GBA) のパターンなどで、途中から音が鳴らなくなっていたのを直しました（v1.20.2 で起きていました）',
    ],
    en: [
      'Fixed sounds stopping partway through some patterns, such as in Power Calligraphy (GBA). This happened in v1.20.2.',
    ],
    'zh-Hant': [
      '修正了 Power Calligraphy (GBA) 等部分片段中，聲音會從中途開始不再播放的問題（v1.20.2 發生的問題）。',
    ],
    ko: [
      'Power Calligraphy (GBA) 등 일부 패턴에서 중간부터 소리가 나지 않던 문제를 고쳤어요 (v1.20.2에서 생긴 문제예요).',
    ],
    es: [
      'Se corrigió que los sonidos dejaran de oírse a mitad de algunos patrones, como en Power Calligraphy (GBA). Ocurría en la v1.20.2.',
    ],
    fr: [
      "Correction des sons qui s'arrêtaient en cours de route dans certains motifs, par exemple dans Power Calligraphy (GBA). Le problème venait de la v1.20.2.",
    ],
    de: [
      'Behoben, dass in manchen Mustern, etwa in Power Calligraphy (GBA), ab einer Stelle keine Sounds mehr zu hören waren. Das trat in v1.20.2 auf.',
    ],
  },
  {
    v: '1.20.2', date: '2026-11-28',
    ja: [
      'The☆Bon Odori の「pan - C」など、一部の音の最後に「プツッ」という音が鳴っていたのを直しました',
    ],
    en: [
      'Fixed a popping noise at the end of some sounds, such as "pan - C" in The☆Bon Odori.',
    ],
    'zh-Hant': [
      '修正了 The☆Bon Odori 的「pan - C」等部分音效，在結尾會多出「啪」一聲雜音的問題。',
    ],
    ko: [
      'The☆Bon Odori의 "pan - C" 등 일부 소리의 끝에서 "툭" 하는 잡음이 나던 문제를 고쳤어요.',
    ],
    es: [
      'Se corrigió un chasquido al final de algunos sonidos, como «pan - C» de The☆Bon Odori.',
    ],
    fr: [
      "Correction d'un claquement à la fin de certains sons, comme « pan - C » dans The☆Bon Odori.",
    ],
    de: [
      'Ein Knacken am Ende mancher Sounds, etwa „pan - C“ in The☆Bon Odori, wurde behoben.',
    ],
  },
  {
    v: '1.20.1', date: '2026-11-28',
    ja: [
      '保存したパターンのアイコンに、Rap Women（ラップウィメン）や Sweeper Star 2（デッキブラシ2）のように、同じゲームの中でアイコンが違う版も選べるようにしました。版があるアイコンは左上に数字が出ていて、押すとアイコンの上に版が並びます',
    ],
    en: [
      'Stored pattern icons can now use versions of a game that have their own icon, such as Rap Women or Sweeper Star 2. Icons with versions show a number in the top-left corner; tap one to see its versions above it.',
    ],
    'zh-Hant': [
      '儲存的片段的圖示，現在也能選擇同一個遊戲中圖示不同的版本，例如 Rap Women 或 Sweeper Star 2。有多個版本的圖示左上會顯示數字，點一下就會在圖示上方列出各版本。',
    ],
    ko: [
      '저장한 패턴의 아이콘으로, Rap Women이나 Sweeper Star 2처럼 같은 게임 안에서 아이콘이 다른 버전도 고를 수 있게 했어요. 버전이 있는 아이콘은 왼쪽 위에 숫자가 나오고, 누르면 아이콘 위에 버전이 나란히 나와요.',
    ],
    es: [
      'Ahora los iconos de los patrones guardados también pueden usar versiones de un juego con su propio icono, como Rap Women o Sweeper Star 2. Los iconos con versiones muestran un número arriba a la izquierda; tócalo para ver las versiones encima.',
    ],
    fr: [
      "Les icônes des motifs enregistrés peuvent maintenant utiliser les versions d'un jeu qui ont leur propre icône, comme Rap Women ou Sweeper Star 2. Les icônes qui ont des versions affichent un nombre en haut à gauche ; touchez-en une pour voir ses versions au-dessus.",
    ],
    de: [
      'Für die Symbole gespeicherter Muster kannst du jetzt auch Versionen eines Spiels mit eigenem Symbol wählen, zum Beispiel Rap Women oder Sweeper Star 2. Symbole mit Versionen zeigen oben links eine Zahl; tippe darauf, um die Versionen darüber zu sehen.',
    ],
  },
  {
    v: '1.20.0', date: '2026-11-27',
    ja: [
      '自分で作ったパターンを保存できるようにしました。ブロックを選んで、編集バーの「…」の「パターンとして保存」で名前を付けると、端末に保存されます。新しい「保存したパターン」タブから、ほかのリミックスでも置けます',
      '「保存したパターン」タブ（「その他」と「特殊」の間）では、スピーカーのボタンで試聴でき、名前の右のえんぴつで名前の変更・削除と、名前の横に出すアイコン（ミニゲームのアイコン）を選べます。コピーしたブロックも「クリップボード」として一番上に出ます',
    ],
    en: [
      'You can now save your own patterns. Select blocks and choose "Store as pattern" from "…" on the edit bar to save them on this device with a name. Place them in any remix from the new Stored Patterns tab.',
      'In the Stored Patterns tab (between Other and Special), the speaker button plays a preview, and the pencil next to a name lets you rename it, delete it, or choose the icon (a minigame icon) shown next to the name. Blocks you copied also appear at the top as "Clipboard".',
    ],
    'zh-Hant': [
      '現在可以儲存自己做的片段了。選取方塊後，從編輯列「…」選「儲存為片段」並取名，就會存在這台裝置上。可以從新的「儲存的片段」分頁，在其他混音中放置。',
      '在「儲存的片段」分頁（「其他」和「特殊」之間）中，用喇叭按鈕可以試聽；用名稱右邊的鉛筆可以改名、刪除，或選擇顯示在名稱旁的圖示（小遊戲的圖示）。拷貝的方塊也會以「剪貼簿」顯示在最上面。',
    ],
    ko: [
      '직접 만든 패턴을 저장할 수 있게 했어요. 블록을 선택하고 편집 바의 "…"에서 "패턴으로 저장"을 눌러 이름을 붙이면 이 기기에 저장돼요. 새 "저장한 패턴" 탭에서 다른 리믹스에도 놓을 수 있어요.',
      '"저장한 패턴" 탭("기타"와 "특수" 사이)에서는 스피커 버튼으로 미리 들을 수 있고, 이름 오른쪽의 연필로 이름 바꾸기·삭제와 이름 옆에 나오는 아이콘(미니게임 아이콘) 고르기를 할 수 있어요. 복사한 블록도 "클립보드"로 맨 위에 나와요.',
    ],
    es: [
      'Ahora puedes guardar tus propios patrones. Selecciona bloques y elige "Guardar como patrón" en "…" de la barra de edición para guardarlos en este dispositivo con un nombre. Colócalos en cualquier remix desde la nueva pestaña Patrones guardados.',
      'En la pestaña Patrones guardados (entre Otros y Especial), el botón del altavoz reproduce el patrón, y el lápiz junto al nombre permite renombrarlo, eliminarlo o elegir el icono (de un minijuego) que se muestra junto al nombre. Los bloques que copiaste también aparecen arriba como "Portapapeles".',
    ],
    fr: [
      "Vous pouvez maintenant enregistrer vos propres motifs. Sélectionnez des blocs et choisissez « Enregistrer comme motif » dans « … » de la barre d'édition pour les enregistrer sur cet appareil avec un nom. Placez-les dans n'importe quel remix depuis le nouvel onglet Motifs enregistrés.",
      "Dans l'onglet Motifs enregistrés (entre Autres et Spécial), le bouton haut-parleur permet d'écouter le motif, et le crayon à côté du nom permet de le renommer, de le supprimer ou de choisir l'icône (d'un mini-jeu) affichée à côté du nom. Les blocs copiés apparaissent aussi en haut sous « Presse-papiers ».",
    ],
    de: [
      'Du kannst jetzt eigene Muster speichern. Wähle Blöcke aus und tippe unter „…“ in der Bearbeitungsleiste auf „Als Muster speichern“, um sie mit einem Namen auf diesem Gerät zu speichern. Über den neuen Tab „Gespeicherte Muster“ kannst du sie in jedem Remix platzieren.',
      'Im Tab „Gespeicherte Muster“ (zwischen „Sonstige“ und „Spezial“) spielt der Lautsprecher das Muster ab, und mit dem Stift neben dem Namen kannst du es umbenennen, löschen oder das Symbol (eines Minispiels) neben dem Namen wählen. Kopierte Blöcke erscheinen oben als „Zwischenablage“.',
    ],
  },
  {
    v: '1.19.0', date: '2026-11-21',
    ja: [
      '「動画で書き出す」に「オプション」を足しました。再生開始の旗（緑）から始める、画面の拡大・縮小（見える拍の数）、最初に待つ時間（なし〜5 秒）、画面に出すもの（今のゲーム・テンポなど・字幕・ブロックの名前）を変えられます。はじめは今までと同じです',
      'オプションの画面では、動画の見本を見ながら変えられます。見本を横にドラッグすると動画の中を動けて、2 本指でつまむかマウスのホイールで拡大・縮小できます',
    ],
    en: [
      'Added "Options" to "Export video". You can start from the playback start flag (green), zoom in or out (how many beats are visible), change the wait before playback (none to 5 seconds), and choose what is shown (current game, tempo and so on, subtitles, block names). The defaults are the same as before.',
      'The options window shows a preview of the video as you change things. Drag the preview sideways to move through the video, and pinch with two fingers or use the mouse wheel to zoom.',
    ],
    'zh-Hant': [
      '在「匯出影片」中加入了「選項」。可以從播放開始的旗子（綠色）開始、放大／縮小畫面（看得到的拍數）、更改開始前等待的時間（無～5 秒），以及選擇畫面上顯示的內容（目前的遊戲、速度等、字幕、方塊的名稱）。預設和以前相同。',
      '在選項畫面中，可以一邊看影片的預覽一邊更改。左右拖曳預覽就能在影片中移動，用兩指縮放或滑鼠滾輪可以放大／縮小。',
    ],
    ko: [
      '"동영상 내보내기"에 "옵션"을 추가했어요. 재생 시작 깃발(초록)부터 시작하기, 화면 확대·축소(보이는 박 수), 시작 전에 기다리는 시간(없음~5초), 화면에 표시할 것(지금 게임·템포 등·자막·블록 이름)을 바꿀 수 있어요. 처음에는 지금까지와 같아요.',
      '옵션 화면에서는 동영상 미리 보기를 보면서 바꿀 수 있어요. 미리 보기를 옆으로 드래그하면 동영상 안을 움직이고, 두 손가락으로 오므리거나 펴기, 또는 마우스 휠로 확대·축소할 수 있어요.',
    ],
    es: [
      'Se añadieron "Opciones" a "Exportar vídeo". Puedes empezar desde la bandera de inicio de reproducción (verde), acercar o alejar (cuántos pulsos se ven), cambiar la espera antes de reproducir (de nada a 5 segundos) y elegir qué se muestra (juego actual, tempo, etc., subtítulos, nombres de los bloques). Por defecto, todo queda como antes.',
      'La ventana de opciones muestra una vista previa del vídeo mientras cambias cosas. Arrastra la vista previa hacia los lados para moverte por el vídeo, y pellizca con dos dedos o usa la rueda del ratón para acercar o alejar.',
    ],
    fr: [
      "Ajout d'« Options » dans « Exporter une vidéo ». Vous pouvez commencer au drapeau de début de lecture (vert), zoomer ou dézoomer (nombre de temps visibles), changer l'attente avant la lecture (aucune à 5 secondes) et choisir ce qui s'affiche (jeu en cours, tempo, etc., sous-titres, noms des blocs). Par défaut, rien ne change.",
      "La fenêtre des options affiche un aperçu de la vidéo pendant les réglages. Faites glisser l'aperçu sur le côté pour vous déplacer dans la vidéo, et pincez avec deux doigts ou utilisez la molette de la souris pour zoomer.",
    ],
    de: [
      '„Video exportieren“ hat jetzt „Optionen“. Du kannst ab der Wiedergabestart-Flagge (grün) beginnen, zoomen (wie viele Schläge sichtbar sind), die Wartezeit vor der Wiedergabe ändern (keine bis 5 Sekunden) und auswählen, was angezeigt wird (aktuelles Spiel, Tempo usw., Untertitel, Blocknamen). Standardmäßig bleibt alles wie bisher.',
      'Das Optionsfenster zeigt beim Ändern eine Vorschau des Videos. Ziehe die Vorschau zur Seite, um dich im Video zu bewegen, und zoome mit zwei Fingern oder dem Mausrad.',
    ],
  },
  {
    v: '1.18.0', date: '2026-11-21',
    ja: [
      '設定の「見た目」で、画面の文字のフォントを選べるようにしました（標準・BIZ UDPGothic・Noto Sans JP・M PLUS 1p・Zen Kaku Gothic New・IBM Plex Sans JP・M PLUS 2）。それぞれのフォントの見本が並んでいて、押すとすぐに変わります。トラックのブロックの文字や動画の文字も同じフォントになります',
    ],
    en: [
      'You can now choose the font for the app in Settings → Appearance (Standard, BIZ UDPGothic, Noto Sans JP, M PLUS 1p, Zen Kaku Gothic New, IBM Plex Sans JP, M PLUS 2). Each option shows a sample in that font, and tapping it changes the font right away. Block labels on the tracks and text in exported videos use the same font.',
    ],
    'zh-Hant': [
      '現在可以在設定的「外觀」中選擇畫面文字的字型（標準、BIZ UDPGothic、Noto Sans JP、M PLUS 1p、Zen Kaku Gothic New、IBM Plex Sans JP、M PLUS 2）。每個字型都有範例，點一下就會立刻改變。音軌上方塊的文字和影片中的文字也會使用相同的字型。在繁體中文畫面中，漢字維持台灣的字體，只有英文字母和數字會改變。',
    ],
    ko: [
      '설정의 "외관"에서 화면 글자의 글꼴을 고를 수 있게 했어요(기본·BIZ UDPGothic·Noto Sans JP·M PLUS 1p·Zen Kaku Gothic New·IBM Plex Sans JP·M PLUS 2). 글꼴마다 견본이 나와 있고, 누르면 바로 바뀌어요. 트랙의 블록 글자와 동영상의 글자도 같은 글꼴이 돼요. 한글은 지금 그대로이고, 영문자와 숫자의 모양이 바뀌어요.',
    ],
    es: [
      'Ahora puedes elegir la fuente de la aplicación en Configuración → Apariencia (Estándar, BIZ UDPGothic, Noto Sans JP, M PLUS 1p, Zen Kaku Gothic New, IBM Plex Sans JP, M PLUS 2). Cada opción muestra una muestra con esa fuente y, al tocarla, cambia al instante. Los nombres de los bloques en las pistas y el texto de los vídeos exportados usan la misma fuente.',
    ],
    fr: [
      "Vous pouvez maintenant choisir la police de l'application dans Paramètres → Apparence (Standard, BIZ UDPGothic, Noto Sans JP, M PLUS 1p, Zen Kaku Gothic New, IBM Plex Sans JP, M PLUS 2). Chaque choix affiche un exemple dans cette police, et il suffit de le toucher pour changer immédiatement. Les noms des blocs sur les pistes et le texte des vidéos exportées utilisent la même police.",
    ],
    de: [
      'Unter Einstellungen → Darstellung kannst du jetzt die Schriftart der App wählen (Standard, BIZ UDPGothic, Noto Sans JP, M PLUS 1p, Zen Kaku Gothic New, IBM Plex Sans JP, M PLUS 2). Zu jeder Schriftart gibt es ein Beispiel, und ein Tippen ändert sie sofort. Die Namen der Blöcke auf den Spuren und der Text in exportierten Videos verwenden dieselbe Schriftart.',
    ],
  },
  {
    v: '1.17.1', date: '2026-11-18',
    ja: [
      'iPhone などで数字を入れるとき（曲のテンポ・テンポの変更・トラックの数など）、決定のボタンがキーボードに隠れて押せず、キーボードも閉じられなかったのを直しました。キーボードが出ている間は、ウィンドウがキーボードの上に収まります',
      'キーボードは、ウィンドウの何もない所をタップすると閉じます。パソコンなどでは、数字の欄で Enter を押しても決定できます',
    ],
    en: [
      'Fixed a problem on iPhone and other phones where, when typing a number (song tempo, tempo change, number of tracks and so on), the OK button was hidden behind the keyboard and the keyboard could not be closed. While the keyboard is open, the window now fits above it.',
      'Tap an empty part of the window to close the keyboard. On a computer, you can also press Enter in a number box to confirm.',
    ],
    'zh-Hant': [
      '修正了在 iPhone 等裝置上輸入數字時（歌曲的速度、速度變化、音軌數量等），「確定」按鈕被鍵盤擋住無法按下、鍵盤也無法關閉的問題。鍵盤顯示時，視窗會移到鍵盤上方。',
      '點一下視窗中的空白處就能關閉鍵盤。在電腦上，也可以在數字欄按 Enter 確定。',
    ],
    ko: [
      'iPhone 등에서 숫자를 입력할 때(곡의 템포, 템포 변경, 트랙 수 등) 확인 버튼이 키보드에 가려져 누를 수 없고, 키보드도 닫을 수 없던 문제를 고쳤어요. 키보드가 나와 있는 동안에는 창이 키보드 위에 들어가요.',
      '창의 빈 곳을 탭하면 키보드가 닫혀요. 컴퓨터에서는 숫자 칸에서 Enter를 눌러도 확인돼요.',
    ],
    es: [
      'Se corrigió un problema en iPhone y otros móviles: al escribir un número (tempo de la canción, cambio de tempo, número de pistas, etc.), el botón de aceptar quedaba oculto tras el teclado y no se podía cerrar el teclado. Ahora, mientras el teclado está abierto, la ventana se coloca encima de él.',
      'Toca una parte vacía de la ventana para cerrar el teclado. En un ordenador, también puedes pulsar Intro en una casilla de número para aceptar.',
    ],
    fr: [
      "Correction d'un problème sur iPhone et d'autres téléphones : en saisissant un nombre (tempo du morceau, changement de tempo, nombre de pistes, etc.), le bouton de validation était caché par le clavier et le clavier ne pouvait pas être fermé. Quand le clavier est ouvert, la fenêtre se place maintenant au-dessus.",
      "Touchez une zone vide de la fenêtre pour fermer le clavier. Sur ordinateur, vous pouvez aussi appuyer sur Entrée dans un champ numérique pour valider.",
    ],
    de: [
      'Problem auf dem iPhone und anderen Handys behoben: Beim Eingeben einer Zahl (Songtempo, Tempowechsel, Anzahl der Spuren usw.) war der OK-Knopf von der Tastatur verdeckt, und die Tastatur ließ sich nicht schließen. Solange die Tastatur offen ist, passt das Fenster jetzt über sie.',
      'Tippe auf eine leere Stelle im Fenster, um die Tastatur zu schließen. Am Computer kannst du in einem Zahlenfeld auch mit Enter bestätigen.',
    ],
  },
  {
    v: '1.17.0', date: '2026-11-16',
    ja: [
      'パソコンで、RHRE fresh と同じキーで操作できるようになりました。A・D か ←・→ を押している間は左右に動きます（Shift か Ctrl も押すと速い）',
      'W・S か ↑・↓ で選んだブロックの音程、Shift+スペースで一時停止、Home・End・M で 0 拍目・最後のブロック・音楽の開始位置へ動きます',
      'Ctrl+X（切り取り）、Ctrl+A（全部選ぶ）、Ctrl+F・R・T（選んだブロックより後ろ・前・間を全部選ぶ）、Ctrl+N・O・E（新規作成・開く・音声のみ書き出す）も使えます',
      'キーの一覧は、メニューの「キーボードの操作」で見られます（パソコンなど、キーボードかマウスのある端末だけ）',
      '使い方の「スペースで A ボタン」という古い説明を直しました（スペースは再生・停止です）',
    ],
    en: [
      'On a computer, you can now use the same keys as RHRE fresh. Hold A/D or ←/→ to move left and right (add Shift or Ctrl to go faster).',
      'W/S or ↑/↓ change the pitch of the selected blocks, Shift+Space pauses, and Home, End and M jump to beat 0, the last block and the music start.',
      'Ctrl+X (cut), Ctrl+A (select all), Ctrl+F/R/T (select everything after / before / between the selected blocks) and Ctrl+N/O/E (new / open / export audio only) also work.',
      'See all the keys with "Keyboard shortcuts" in the menu (only on devices with a keyboard or mouse).',
      'Fixed the old help text saying Space is the A button (Space plays and stops).',
    ],
    'zh-Hant': [
      '在電腦上，現在可以用和 RHRE fresh 相同的按鍵操作。按住 A／D 或 ←／→ 可以左右移動（同時按 Shift 或 Ctrl 會更快）。',
      'W／S 或 ↑／↓ 改變所選方塊的音高，Shift+空白鍵暫停，Home、End、M 移到第 0 拍、最後的方塊、音樂開始位置。',
      '也能使用 Ctrl+X（剪下）、Ctrl+A（全選）、Ctrl+F／R／T（選取所選方塊之後／之前／之間的全部）、Ctrl+N／O／E（新建／開啟／僅匯出音訊）。',
      '按鍵清單可以在選單的「鍵盤操作」查看（只在有鍵盤或滑鼠的裝置上）。',
      '修正了使用說明中「空白鍵是 A 按鈕」的舊說明（空白鍵是播放／停止）。',
      '選單的「新建」在繁體中文中顯示為英文的問題已修正。',
    ],
    ko: [
      '컴퓨터에서 RHRE fresh와 같은 키로 조작할 수 있게 되었어요. A/D 또는 ←/→를 누르고 있으면 좌우로 움직여요(Shift나 Ctrl도 누르면 빨라요).',
      'W/S 또는 ↑/↓로 선택한 블록의 음정, Shift+스페이스로 일시 정지, Home·End·M으로 0박·마지막 블록·음악 시작 위치로 이동해요.',
      'Ctrl+X(잘라내기), Ctrl+A(모두 선택), Ctrl+F/R/T(선택한 블록보다 뒤/앞/사이를 모두 선택), Ctrl+N/O/E(새로 만들기/열기/오디오만 내보내기)도 쓸 수 있어요.',
      '키 목록은 메뉴의 "키보드 조작"에서 볼 수 있어요(키보드나 마우스가 있는 기기에서만).',
      '도움말의 "스페이스가 A 버튼"이라는 옛 설명을 고쳤어요(스페이스는 재생/정지예요).',
      '메뉴의 "새로 만들기"가 영어로 나오던 것을 고쳤어요.',
    ],
    es: [
      'En un ordenador ya puedes usar las mismas teclas que en RHRE fresh. Mantén A/D o ←/→ para moverte a izquierda y derecha (añade Shift o Ctrl para ir más rápido).',
      'W/S o ↑/↓ cambian el tono de los bloques seleccionados, Shift+Espacio pausa, y Inicio, Fin y M saltan al pulso 0, al último bloque y al inicio de la música.',
      'También funcionan Ctrl+X (cortar), Ctrl+A (seleccionar todo), Ctrl+F/R/T (seleccionar todo después / antes / entre los bloques seleccionados) y Ctrl+N/O/E (nuevo / abrir / exportar solo audio).',
      'Consulta todas las teclas en "Atajos de teclado" del menú (solo en dispositivos con teclado o ratón).',
      'Se corrigió el texto antiguo de la ayuda que decía que Espacio es el botón A (Espacio reproduce y detiene).',
      '"Nuevo" en el menú ya no aparece en inglés.',
    ],
    fr: [
      "Sur ordinateur, vous pouvez maintenant utiliser les mêmes touches que dans RHRE fresh. Maintenez A/D ou ←/→ pour aller à gauche et à droite (ajoutez Shift ou Ctrl pour aller plus vite).",
      "W/S ou ↑/↓ changent la hauteur des blocs sélectionnés, Shift+Espace met en pause, et Début, Fin et M vont au temps 0, au dernier bloc et au début de la musique.",
      "Ctrl+X (couper), Ctrl+A (tout sélectionner), Ctrl+F/R/T (sélectionner tout après / avant / entre les blocs sélectionnés) et Ctrl+N/O/E (nouveau / ouvrir / exporter l'audio seul) fonctionnent aussi.",
      "Retrouvez toutes les touches dans « Raccourcis clavier » du menu (seulement sur les appareils avec clavier ou souris).",
      "Correction de l'ancien texte de l'aide qui disait qu'Espace est le bouton A (Espace lance et arrête la lecture).",
      "« Nouveau » dans le menu ne s'affiche plus en anglais.",
    ],
    de: [
      'Am Computer kannst du jetzt dieselben Tasten wie in RHRE fresh benutzen. Halte A/D oder ←/→, um dich nach links und rechts zu bewegen (mit Shift oder Strg schneller).',
      'W/S oder ↑/↓ ändern die Tonhöhe der ausgewählten Blöcke, Shift+Leertaste pausiert, und Pos1, Ende und M springen zu Schlag 0, zum letzten Block und zum Musikstart.',
      'Außerdem gehen Strg+X (ausschneiden), Strg+A (alles auswählen), Strg+F/R/T (alles nach / vor / zwischen den ausgewählten Blöcken auswählen) und Strg+N/O/E (neu / öffnen / nur Audio exportieren).',
      'Alle Tasten findest du im Menü unter „Tastenkürzel“ (nur auf Geräten mit Tastatur oder Maus).',
      'Den alten Hilfetext, nach dem die Leertaste der A-Knopf ist, korrigiert (die Leertaste spielt ab und stoppt).',
      '„Neu“ im Menü wird nicht mehr auf Englisch angezeigt.',
    ],
  },
  {
    v: '1.16.0', date: '2026-11-15',
    ja: [
      '「みんなで編集」の部屋では、開く・サンプル・新規作成、部屋の曲を決める、トラックの数・上下反転は、部屋を作った人だけができるようになりました',
      'ほかの人が押すと、部屋を作った人に許可をお願いできます。許可されると、その操作ができます',
      '部屋を作った人（または許可された人）がファイルを開くと、部屋のリミックスが全員の分入れ替わります',
    ],
    en: [
      'In "Edit together" rooms, open, open sample and new, choosing the room\'s song, the number of tracks and flipping tracks can now only be done by the host.',
      'If someone else presses them, they can ask the host for permission. Once allowed, they can do it.',
      'When the host (or someone allowed) opens a file, the room\'s remix is replaced for everyone.',
    ],
    'zh-Hant': [
      '「一起編輯」的房間中，開啟、開啟範例、新建、決定房間的歌曲、音軌數量、上下翻轉音軌，現在只有房主能做。',
      '其他人按下時，可以向房主請求許可。獲得許可後就能進行。',
      '房主（或獲得許可的人）開啟檔案時，房間的混音會替所有人替換。',
    ],
    ko: [
      '"함께 편집" 방에서는 열기·샘플 열기·새로 만들기, 방의 곡 정하기, 트랙 수·위아래 뒤집기를 방장만 할 수 있게 되었어요.',
      '다른 사람이 누르면 방장에게 허락을 요청할 수 있어요. 허락받으면 할 수 있어요.',
      '방장(또는 허락받은 사람)이 파일을 열면 모두의 방 리믹스가 바뀌어요.',
    ],
    es: [
      'En las salas de "Editar juntos", abrir, abrir el ejemplo y nuevo, elegir la canción de la sala, el número de pistas e invertir pistas ahora solo los puede hacer el anfitrión.',
      'Si otra persona los pulsa, puede pedirle permiso al anfitrión. Si se lo concede, puede hacerlo.',
      'Cuando el anfitrión (o alguien con permiso) abre un archivo, el remix de la sala se reemplaza para todos.',
    ],
    fr: [
      "Dans les salons « Éditer ensemble », ouvrir, ouvrir l'exemple et nouveau, choisir la chanson du salon, le nombre de pistes et inverser les pistes ne peuvent maintenant être faits que par l'hôte.",
      "Si quelqu'un d'autre appuie dessus, il peut demander l'autorisation à l'hôte. Une fois autorisé, il peut le faire.",
      "Quand l'hôte (ou une personne autorisée) ouvre un fichier, le remix du salon est remplacé pour tout le monde.",
    ],
    de: [
      'In Räumen von „Gemeinsam bearbeiten“ können Öffnen, Beispiel öffnen und Neu, das Lied des Raums wählen, die Anzahl der Spuren und das Umdrehen der Spuren jetzt nur noch vom Gastgeber gemacht werden.',
      'Wenn jemand anderes darauf drückt, kann er den Gastgeber um Erlaubnis bitten. Mit Erlaubnis kann er es tun.',
      'Wenn der Gastgeber (oder jemand mit Erlaubnis) eine Datei öffnet, wird der Remix des Raums für alle ersetzt.',
    ],
  },
  {
    v: '1.15.2', date: '2026-11-15',
    ja: ['「みんなで編集」で、部屋を作った人が部屋の名前を付けられるようになりました（20 文字まで）。名前は部屋の画面・下の段の札・公開の部屋の一覧に出ます'],
    en: ['In "Edit together", the host can now name the room (up to 20 characters). The name shows in the room window, on the badge at the bottom and in the public room list.'],
    'zh-Hant': ['「一起編輯」中，房主現在可以為房間取名（最多 20 個字）。名稱會顯示在房間畫面、下方的標籤和公開房間清單中。'],
    ko: ['"함께 편집"에서 방장이 방 이름을 붙일 수 있게 되었어요(최대 20자). 이름은 방 화면, 아래쪽 표시, 공개 방 목록에 나와요.'],
    es: ['En "Editar juntos", el anfitrión ahora puede poner nombre a la sala (hasta 20 caracteres). El nombre aparece en la ventana de la sala, en la etiqueta de abajo y en la lista de salas públicas.'],
    fr: ["Dans « Éditer ensemble », l'hôte peut maintenant nommer le salon (20 caractères max.). Le nom apparaît dans la fenêtre du salon, sur l'étiquette en bas et dans la liste des salons publics."],
    de: ['In „Gemeinsam bearbeiten“ kann der Gastgeber dem Raum jetzt einen Namen geben (bis zu 20 Zeichen). Der Name erscheint im Raumfenster, auf dem Schild unten und in der Liste der öffentlichen Räume.'],
  },
  {
    v: '1.15.1', date: '2026-11-15',
    ja: ['左上のメニューのボタンの下に、「みんなで編集ができるようになりました！」のお知らせを出しました（タップするか、メニューを開くと消えます）'],
    en: ['Added a "You can now edit together!" note under the menu button at the top left (it disappears when you tap it or open the menu).'],
    'zh-Hant': ['在左上角選單按鈕的下方，加上了「現在可以一起編輯了！」的提示（點一下或打開選單就會消失）。'],
    ko: ['왼쪽 위 메뉴 버튼 아래에 "이제 함께 편집할 수 있어요!" 알림을 넣었어요(탭하거나 메뉴를 열면 사라져요).'],
    es: ['Se añadió un aviso "¡Ya puedes editar juntos!" debajo del botón de menú, arriba a la izquierda (desaparece al tocarlo o al abrir el menú).'],
    fr: ["Ajout d'un message « Vous pouvez maintenant éditer ensemble ! » sous le bouton de menu en haut à gauche (il disparaît quand vous le touchez ou ouvrez le menu)."],
    de: ['Unter dem Menüknopf oben links erscheint jetzt der Hinweis „Du kannst jetzt gemeinsam bearbeiten!“ (er verschwindet, wenn du ihn antippst oder das Menü öffnest).'],
  },
  {
    v: '1.15.0', date: '2026-11-15',
    ja: [
      'メニューに「みんなで編集」ができました。友だちなどと同じリミックスを一緒に編集できます（10 人まで）。だれかがブロックを置いたり動かしたりすると、ほかの人の画面にもすぐ出ます',
      '部屋は 2 種類です。「友だちだけの部屋」は 6 文字の合言葉を知っている人だけが入れます。「公開の部屋」はだれでも一覧から「入りたい」を送れて、部屋を作った人が許可した人だけが入れます',
      '部屋の曲は、部屋の人の端末どうしで直接届きます（サーバーには残りません）。部屋を作った人は「みんなで再生」で、全員の端末で同時に再生できます',
      'くわしくは、メニューの「使い方」の「みんなで編集」を見てください',
    ],
    en: [
      'New "Edit together" in the menu: edit the same remix together with friends and others (up to 10 people). When someone places or moves a block, it shows up on everyone\'s screen right away.',
      'There are two kinds of rooms. A "Friends-only room" can be joined only by people who know its 6-character code. Anyone can ask to join a "Public room" from the list, and only the people the host allows can join.',
      'The room\'s song goes directly between the devices in the room (it is never kept on a server). The host can use "Play together" to start playback on everyone\'s device at the same time.',
      'For details, see "Edit together" in Help in the menu.',
    ],
    'zh-Hant': [
      '選單新增了「一起編輯」。可以和朋友等人一起編輯同一個混音（最多 10 人）。有人放置或移動方塊時，其他人的畫面也會馬上出現。',
      '房間有 2 種。「好友限定房間」只有知道 6 個字元代碼的人能進來。「公開房間」任何人都能從清單申請加入，只有房主允許的人才能進來。',
      '房間的歌曲會在房間裡的人的裝置之間直接傳送（不會留在伺服器上）。房主可以用「一起播放」讓所有人的裝置同時播放。',
      '詳細內容請看選單「使用說明」中的「一起編輯」。',
    ],
    ko: [
      '메뉴에 "함께 편집"이 생겼어요. 친구 등과 같은 리믹스를 함께 편집할 수 있어요(최대 10명). 누가 블록을 놓거나 움직이면 다른 사람 화면에도 바로 나와요.',
      '방은 2종류예요. "친구 전용 방"은 6자리 코드를 아는 사람만 들어올 수 있어요. "공개 방"은 누구나 목록에서 참가를 요청할 수 있고, 방장이 허락한 사람만 들어와요.',
      '방의 곡은 방에 있는 사람들의 기기끼리 직접 보내요(서버에는 남지 않아요). 방장은 "함께 재생"으로 모든 기기에서 동시에 재생할 수 있어요.',
      '자세한 내용은 메뉴의 "도움말"에서 "함께 편집"을 보세요.',
    ],
    es: [
      'Nuevo "Editar juntos" en el menú: edita el mismo remix con amigos y otras personas (hasta 10). Cuando alguien coloca o mueve un bloque, aparece al instante en la pantalla de todos.',
      'Hay dos tipos de salas. En una "Sala solo para amigos" solo entra quien conoce su código de 6 caracteres. A una "Sala pública" cualquiera puede pedir entrar desde la lista, y solo entran las personas que el anfitrión permita.',
      'La canción de la sala se envía directamente entre los dispositivos de la sala (nunca se guarda en un servidor). El anfitrión puede usar "Reproducir juntos" para reproducir en todos los dispositivos a la vez.',
      'Para más detalles, mira "Editar juntos" en la Ayuda del menú.',
    ],
    fr: [
      "Nouveau « Éditer ensemble » dans le menu : éditez le même remix avec des amis et d'autres personnes (jusqu'à 10). Quand quelqu'un place ou déplace un bloc, cela apparaît aussitôt sur l'écran de tous.",
      "Il y a deux types de salons. Seules les personnes qui connaissent le code à 6 caractères peuvent entrer dans un « Salon entre amis ». Tout le monde peut demander à entrer dans un « Salon public » depuis la liste, et seules les personnes autorisées par l'hôte peuvent le rejoindre.",
      "La chanson du salon est envoyée directement entre les appareils du salon (elle n'est jamais gardée sur un serveur). L'hôte peut utiliser « Lire ensemble » pour lancer la lecture sur tous les appareils en même temps.",
      "Pour plus de détails, consultez « Éditer ensemble » dans l'Aide du menu.",
    ],
    de: [
      'Neu im Menü: „Gemeinsam bearbeiten“. Bearbeite denselben Remix zusammen mit Freunden und anderen (bis zu 10 Leute). Wenn jemand einen Block platziert oder verschiebt, erscheint es sofort auf allen Bildschirmen.',
      'Es gibt zwei Arten von Räumen. Einem „Raum nur für Freunde“ kann nur beitreten, wer den 6-stelligen Code kennt. Bei einem „Öffentlichen Raum“ kann jeder in der Liste um Beitritt bitten, und nur wen der Gastgeber erlaubt, kann beitreten.',
      'Das Lied des Raums wird direkt zwischen den Geräten im Raum gesendet (es bleibt nie auf einem Server). Der Gastgeber kann mit „Gemeinsam abspielen“ die Wiedergabe auf allen Geräten gleichzeitig starten.',
      'Mehr dazu unter „Gemeinsam bearbeiten“ in der Hilfe im Menü.',
    ],
  },
  {
    v: '1.14.1', date: '2026-11-15',
    ja: [
      'ゲーム名の「ゐあひ斬り伝説」が「ゐあひ斬ぎり伝説」になっていたのを直しました',
      '再生を始める位置ちょうど（0 拍目など）に置いた音楽の音量の変更が、再生・音声の書き出し・動画の書き出しで効かないことがあったのを直しました',
    ],
    en: [
      'Fixed a typo in the Japanese name of Super Samurai Slice.',
      'Fixed music volume changes placed exactly at the playback start (such as beat 0) sometimes being ignored during playback, audio export and video export.',
    ],
    'zh-Hant': [
      '修正了 Super Samurai Slice 日文名稱的錯字。',
      '修正了放在播放開始位置（例如第 0 拍）的音樂音量變更，在播放、匯出音訊和匯出影片時有時不會生效的問題。',
    ],
    ko: [
      'Super Samurai Slice의 일본어 이름 오타를 고쳤어요.',
      '재생 시작 위치(0박 등)에 놓은 음악 음량 변경이 재생·오디오 내보내기·동영상 내보내기에서 적용되지 않을 때가 있던 문제를 고쳤어요.',
    ],
    es: [
      'Se corrigió una errata en el nombre japonés de Super Samurai Slice.',
      'Se corrigió que los cambios de volumen de la música colocados justo en el inicio de la reproducción (como el tiempo 0) a veces no se aplicaban al reproducir, al exportar audio y al exportar vídeo.',
    ],
    fr: [
      "Correction d'une faute dans le nom japonais de Super Samurai Slice.",
      "Correction : les changements de volume de la musique placés exactement au début de la lecture (comme le temps 0) étaient parfois ignorés pendant la lecture, l'export audio et l'export vidéo.",
    ],
    de: [
      'Tippfehler im japanischen Namen von Super Samurai Slice behoben.',
      'Behoben: Änderungen der Musiklautstärke genau am Wiedergabestart (z. B. Schlag 0) wurden bei der Wiedergabe sowie beim Audio- und Videoexport manchmal ignoriert.',
    ],
  },
  {
    v: '1.14.0', date: '2026-11-15',
    ja: [
      '「特殊」タブのブロックを、RHRE fresh と同じ作りにしました。一覧も RHRE fresh と同じく「Special Entities」「Visual Effects」に分かれています',
      '「Shake Screen」（画面揺れ）を置けるようになりました。再生中に画面が揺れます。音程を上げるほど強く揺れます',
      '画像は、画面の中央下ではなく、トラックの上にブロックと同じ幅で出るようになりました。画像が遅れて出ることもなくなりました',
      '「Song Title」（曲名）と「Song Artist」（アーティスト名）は、再生中に左右から帯で出るようになりました',
      'End Remix・字幕・プレイアロングのブロックの見た目も RHRE fresh と同じにしました。プレゼンテーションモードと動画では、字幕・画面揺れ・プレイアロングのブロックは出ません',
    ],
    en: [
      'The blocks in the "Special" tab now work like in RHRE fresh. The list is also split into "Special Entities" and "Visual Effects", as in RHRE fresh.',
      'You can now place "Shake Screen". The screen shakes during playback, and the higher its pitch, the stronger it shakes.',
      'Images are now drawn over the tracks, as wide as the block, instead of at the bottom center of the screen. They no longer show up late.',
      '"Song Title" and "Song Artist" now slide in as banners from the left and right during playback.',
      'End Remix, subtitle and Playalong blocks now look like in RHRE fresh. Subtitle, screen shake and Playalong blocks are hidden in presentation mode and in videos.',
    ],
    'zh-Hant': [
      '「特殊」分頁的方塊改成和 RHRE fresh 相同的做法。清單也和 RHRE fresh 一樣，分成「Special Entities」和「Visual Effects」。',
      '現在可以放置「Shake Screen」（畫面震動）。播放時畫面會震動，音高調得越高，震動越強。',
      '圖片不再顯示在畫面中央下方，而是以和方塊相同的寬度畫在音軌上。圖片也不會再慢一拍才出現。',
      '「Song Title」（曲名）和「Song Artist」（演出者）會在播放時以橫條從左右滑入。',
      'End Remix、字幕和 Playalong 方塊的外觀也和 RHRE fresh 相同。在展示模式和影片中，不會顯示字幕、畫面震動和 Playalong 的方塊。',
    ],
    ko: [
      '"특수" 탭의 블록을 RHRE fresh와 같은 방식으로 바꿨어요. 목록도 RHRE fresh처럼 "Special Entities"와 "Visual Effects"로 나뉘어요.',
      '"Shake Screen"(화면 흔들림)을 놓을 수 있게 되었어요. 재생 중에 화면이 흔들리고, 음정을 올릴수록 세게 흔들려요.',
      '이미지는 화면 가운데 아래가 아니라, 블록과 같은 폭으로 트랙 위에 나와요. 이미지가 늦게 나오는 일도 없어졌어요.',
      '"Song Title"(곡 이름)과 "Song Artist"(아티스트 이름)는 재생 중에 좌우에서 띠로 미끄러져 나와요.',
      'End Remix·자막·플레이얼롱 블록의 모양도 RHRE fresh와 같게 했어요. 프레젠테이션 모드와 동영상에서는 자막·화면 흔들림·플레이얼롱 블록이 나오지 않아요.',
    ],
    es: [
      'Los bloques de la pestaña "Especial" ahora funcionan como en RHRE fresh. La lista también se divide en "Special Entities" y "Visual Effects", como en RHRE fresh.',
      'Ya puedes colocar "Shake Screen" (temblor de pantalla). La pantalla tiembla durante la reproducción, y cuanto más alto el tono, más fuerte tiembla.',
      'Las imágenes ahora se dibujan sobre las pistas, con el ancho del bloque, en lugar de abajo en el centro de la pantalla. Ya no aparecen con retraso.',
      '"Song Title" (título) y "Song Artist" (artista) ahora entran como franjas desde la izquierda y la derecha durante la reproducción.',
      'Los bloques End Remix, de subtítulos y de Playalong ahora se ven como en RHRE fresh. Los bloques de subtítulos, temblor de pantalla y Playalong no se muestran en el modo presentación ni en los vídeos.',
    ],
    fr: [
      "Les blocs de l'onglet « Spécial » fonctionnent maintenant comme dans RHRE fresh. La liste est aussi séparée en « Special Entities » et « Visual Effects », comme dans RHRE fresh.",
      "Vous pouvez maintenant placer « Shake Screen » (tremblement d'écran). L'écran tremble pendant la lecture, et plus la hauteur est élevée, plus il tremble fort.",
      "Les images sont maintenant dessinées sur les pistes, à la largeur du bloc, au lieu d'en bas au centre de l'écran. Elles n'apparaissent plus en retard.",
      "« Song Title » (titre) et « Song Artist » (artiste) glissent maintenant depuis la gauche et la droite en bandeaux pendant la lecture.",
      "Les blocs End Remix, sous-titre et Playalong ressemblent maintenant à ceux de RHRE fresh. Les blocs de sous-titre, de tremblement d'écran et de Playalong sont masqués en mode présentation et dans les vidéos.",
    ],
    de: [
      'Die Blöcke im Tab „Spezial“ funktionieren jetzt wie in RHRE fresh. Die Liste ist wie in RHRE fresh in „Special Entities“ und „Visual Effects“ aufgeteilt.',
      'Du kannst jetzt „Shake Screen“ (Bildschirmwackeln) platzieren. Der Bildschirm wackelt während der Wiedergabe – je höher die Tonhöhe, desto stärker.',
      'Bilder werden jetzt über die Spuren gezeichnet, so breit wie der Block, statt unten in der Mitte des Bildschirms. Sie erscheinen nicht mehr verspätet.',
      '„Song Title“ (Titel) und „Song Artist“ (Interpret) gleiten während der Wiedergabe als Banner von links und rechts herein.',
      'End-Remix-, Untertitel- und Playalong-Blöcke sehen jetzt aus wie in RHRE fresh. Untertitel-, Bildschirmwackeln- und Playalong-Blöcke werden im Präsentationsmodus und in Videos ausgeblendet.',
    ],
  },
  {
    v: '1.13.0', date: '2026-11-15',
    ja: [
      '画面の言語に、繁體中文（台湾・香港）・한국어（韓国語）・Español（スペイン語）・Français（フランス語）・Deutsch（ドイツ語）が増えました。設定の「言語」→「画面の言語」で変えられます',
      'アップデートのあと、言語を選ぶ画面がもう一度出ます。今までと同じ言語を選べば、そのまま使えます',
      '英語の画面でも日本語のまま出ていたメッセージ（読み込み中・音声の書き出しなど）を、英語にしました',
    ],
    en: [
      'New interface languages: 繁體中文 (Traditional Chinese), 한국어 (Korean), Español (Spanish), Français (French) and Deutsch (German). Change it under Settings → Language → Interface language.',
      'After this update, the language picker shows once more. Pick the same language as before to keep things as they are.',
      'Some messages (loading, audio export and more) that still showed in Japanese in the English interface are now in English.',
    ],
    'zh-Hant': [
      '介面語言新增了繁體中文、한국어（韓文）、Español（西班牙文）、Français（法文）、Deutsch（德文）。可以在設定的「語言」→「介面語言」更改。',
      '更新後會再出現一次選擇語言的畫面。選和之前一樣的語言，就能照常使用。',
      '小遊戲和片段的名稱維持英文。',
    ],
    ko: [
      '화면 언어에 繁體中文(중국어 번체), 한국어, Español(스페인어), Français(프랑스어), Deutsch(독일어)가 추가되었어요. 설정의 "언어" → "화면 언어"에서 바꿀 수 있어요.',
      '업데이트 후에 언어 선택 화면이 한 번 더 나와요. 전과 같은 언어를 고르면 그대로 쓸 수 있어요.',
      '미니게임과 패턴 이름은 영어 그대로예요.',
    ],
    es: [
      'Nuevos idiomas de la interfaz: 繁體中文 (chino tradicional), 한국어 (coreano), Español, Français (francés) y Deutsch (alemán). Cámbialo en Configuración → Idioma → Idioma de la interfaz.',
      'Tras esta actualización, el selector de idioma aparece una vez más. Elige el mismo idioma que antes para seguir igual.',
      'Los nombres de los minijuegos y de los patrones siguen en inglés.',
    ],
    fr: [
      "Nouvelles langues d'interface : 繁體中文 (chinois traditionnel), 한국어 (coréen), Español (espagnol), Français et Deutsch (allemand). Changez-la dans Paramètres → Langue → Langue de l'interface.",
      "Après cette mise à jour, le choix de la langue s'affiche une fois de plus. Choisissez la même langue qu'avant pour ne rien changer.",
      'Les noms des mini-jeux et des motifs restent en anglais.',
    ],
    de: [
      'Neue Sprachen für die Oberfläche: 繁體中文 (traditionelles Chinesisch), 한국어 (Koreanisch), Español (Spanisch), Français (Französisch) und Deutsch. Ändern kannst du sie unter Einstellungen → Sprache → Sprache der Oberfläche.',
      'Nach diesem Update erscheint die Sprachauswahl noch einmal. Wähle dieselbe Sprache wie bisher, dann bleibt alles wie gewohnt.',
      'Die Namen der Minispiele und Muster bleiben auf Englisch.',
    ],
  },
  {
    v: '1.12.1', date: '2026-11-14',
    ja: ['iPhone・iPad でも「＋ フォルダを追加」が出るようになりました。カスタム効果音のフォルダを、zip にしなくてもそのまま入れられます（iOS 18.4 以降）'],
    en: ['"+ Add a folder" now also shows on iPhone and iPad, so you can add custom sound folders without zipping them (iOS 18.4 or later).'],
  },
  {
    v: '1.12.0', date: '2026-11-14',
    ja: [
      'カスタム効果音を、フォルダごと入れられるようになりました。PC 版の RHRE fresh の customSounds の中のフォルダを、そのまま追加できます（スマホでは zip にして）。「カスタム」のタブの「＋ zip を追加」（パソコンでは「＋ フォルダを追加」も）から入れられます',
      'フォルダ 1 つが 1 つのゲームになり、data.json と icon.png にも対応しています。PC 版で作ったカスタム効果音入りのリミックスも、同じフォルダを入れれば音が鳴ります',
      '入れたカスタム効果音は、一覧の上の「消す」で消せます',
    ],
    en: [
      'You can now add custom sounds as whole folders. Add a folder from RHRE fresh\'s customSounds folder as it is (on phones, as a .zip) with "+ Add a .zip" in the Custom tab (computers also have "+ Add a folder").',
      'Each folder becomes its own game, and data.json and icon.png work too. Remixes made on PC with custom sounds play correctly once you add the same folders.',
      'You can remove added custom sounds with "Remove" above the list.',
    ],
  },
  {
    v: '1.11.0', date: '2026-11-14',
    ja: [
      '設定の画面を作り直しました。左のメニューで「言語」「見た目」「編集画面」「プレイアロング」を選んで、右に中身が出ます',
      'メトロノームを入れたときに跳ねるプレイやんを、出さないようにもできます（設定の「編集画面」→「メトロノームのプレイやん」）',
    ],
    en: [
      'The Settings screen has a new layout: pick Language, Appearance, Editor or Playalong from the menu on the left, and the options show on the right.',
      'You can now hide Play-Yan, who jumps while the metronome is on (Settings → Editor → "Play-Yan with the metronome").',
    ],
  },
  {
    v: '1.10.0', date: '2026-11-14',
    ja: [
      'ゲーム名を日本語で出せるようになりました（例：Karate Man (GBA) → カラテ家 (GBA)）。設定の「ゲーム名」で、いつでも日本語と英語を切り替えられます',
      'ゲームの検索は、日本語の名前でもできます（ひらがなでもカタカナでも大丈夫です）',
    ],
    en: [
      'Minigame names can now be shown in Japanese (e.g. Karate Man (GBA) → カラテ家 (GBA)). Switch between Japanese and English any time under "Game names" in Settings.',
      'You can now search minigames by their Japanese names too.',
    ],
  },
  {
    v: '1.9.21', date: '2026-11-13',
    ja: ['プレゼンテーションモードの左上の「終わる」を、文字のない丸い ✕ ボタンにしました'],
    en: ['The Exit button at the top left of presentation mode is now a round ✕ button without text.'],
  },
  {
    v: '1.9.20', date: '2026-11-13',
    ja: [
      'プレゼンテーションモードで再生しているあいだ、左上に今のゲーム（アイコンと名前）を出すようにしました（RHRE fresh と同じ）',
      '英語の画面で、プレイアロングの項目の「ボタン」の札が日本語のままだったのを直しました。言語を切り替えたときに、一覧の見出しが前の言語のまま残ることがあったのも直しました',
    ],
    en: [
      'While playing in presentation mode, the current game (icon and name) now shows at the top left, like in RHRE fresh.',
      'Fixed the "Button" tag on Playalong items staying in Japanese on the English screen, and the list heading sometimes staying in the previous language after switching languages.',
    ],
  },
  {
    v: '1.9.19', date: '2026-11-13',
    ja: ['ブロックを選んでいるときに光る小節で、明るい縦線が 1 拍ごとに来るようにしました（今までは半拍の所の線が明るく、拍とずれて見えました）'],
    en: ['In the highlighted measure while a block is selected, the brighter vertical lines now fall on each beat (before, the half-beat lines were brighter and looked off the beat).'],
  },
  {
    v: '1.9.18', date: '2026-11-13',
    ja: ['リンクを貼ったときに出る画像を、日本語のページは日本語の画面、英語のページは英語の画面にしました'],
    en: ['The picture shown when you share a link now matches the page language (Japanese screen for the Japanese page, English screen for the English page).'],
  },
  {
    v: '1.9.17', date: '2026-11-13',
    ja: ['リンクを貼ったときに出る画像を変えました'],
    en: ['Changed the picture shown when you share a link to RHRE Web.'],
  },
  {
    v: '1.9.16', date: '2026-11-13',
    ja: [
      'X などに RHRE Web のリンクを貼ったときに、アプリの画面の大きな画像が出るようにしました',
      '英語で探す人向けの紹介ページを作りました（https://pika1013.github.io/rhre-web/en/）',
    ],
    en: [
      'Sharing a link to RHRE Web (on X and other sites) now shows a large picture of the app.',
      'Added an English introduction page (https://pika1013.github.io/rhre-web/en/).',
    ],
  },
  {
    v: '1.9.15', date: '2026-11-13',
    ja: ['Google などの検索に出る、RHRE Web の説明の文を変えました（アプリの使い方は変わりません）'],
    en: ['Changed the description of RHRE Web shown in Google and other search results (nothing changes in the app).'],
  },
  {
    v: '1.9.14', date: '2026-11-13',
    ja: ['Extra Sound Effects の一番下に「拡張音源」を足して、新しい効果音「Cleared! (Switch)」を入れました。RHRE Web だけの音なので、使ったリミックスを PC 版の RHRE fresh で開くと、その音は鳴りません（初めて置くときに注意が出ます）'],
    en: ['Added "Expansion sounds" at the bottom of Extra Sound Effects, with a new sound, "Cleared! (Switch)". It exists only in RHRE Web, so it will not play if you open the remix in RHRE fresh on PC (a notice appears the first time you place it).'],
  },
  {
    v: '1.9.13', date: '2026-11-12',
    ja: ['Google などで検索したときに見つけてもらいやすいように、ページに説明を足しました（アプリの使い方は変わりません）'],
    en: ['Added a description to the page so it is easier to find on Google and other search engines (nothing changes in the app).'],
  },
  {
    v: '1.9.12', date: '2026-11-12',
    ja: ['テンポの自動検出で置いたテンポの変更は、音楽開始（赤い旗）を動かすと、曲と一緒に動くようにしました。自分で置いた・直したテンポは動きません'],
    en: ['Tempo changes placed by tempo auto-detect now move with the song when you move the music start (red flag). Tempo changes you placed or edited yourself stay put.'],
  },
  {
    v: '1.9.11', date: '2026-11-12',
    ja: [
      'パーフェクトチャレンジの失敗の音を、途中から再生したときも鳴らすようにしました。プレイモードに入ったときに音を先に読み込んでおくので、すぐ鳴ります',
      'iPhone ではボタンを押したときの振動ができなかったので、外しました（Android はそのまま振動します）',
    ],
    en: [
      'The Perfect Challenge fail sound now plays even when you start playback partway through. It is loaded when you enter play mode, so it plays right away.',
      'Removed button vibration on iPhone, since it could not vibrate there (Android still vibrates).',
    ],
  },
  {
    v: '1.9.10', date: '2026-11-12',
    ja: [
      '「パーフェクト挑戦」を「パーフェクトチャレンジ」に名前を変えました',
      'パーフェクトチャレンジの失敗の音が、鳴らないことがあったのを直しました（0 拍目に戻ったときや、最初のボタンと同じ所から再生したときなど）',
      'プレイモードでボタンを押したときの振動を、iPhone でももう一度試せるようにしました（iOS 17.4 以降）。Android は振動を少し長くして、感じやすくしました',
    ],
    en: [
      'Renamed it to "Perfect Challenge" in Japanese.',
      'Fixed the Perfect Challenge fail sound sometimes not playing (for example after going back to beat 0, or when playback starts right at the first button).',
      'Button-press vibration in play mode is back for iPhone as a try (iOS 17.4 or later). On Android the vibration is a little longer so it is easier to feel.',
    ],
  },
  {
    v: '1.9.9', date: '2026-11-12',
    ja: ['テンポの段の「ここをタップで…」の案内を、横に縮めないようにしました（入りきらない分は画面の左にはみ出します）'],
    en: ['The "Tap here to…" hint on the tempo row is no longer squeezed (the part that doesn\'t fit runs off the left edge).'],
  },
  {
    v: '1.9.8', date: '2026-11-12',
    ja: [
      'トラックの数え方を RHRE fresh と同じ「下から」にしました。RHRE Web で作った .rhref をパソコンの RHRE fresh で開くと、ブロックの段が上下逆になっていたのを直しました',
      'v1.9.7 までに RHRE Web で作ったリミックスは、上下が逆に見えます。メニューの「トラックの上下を反転」で直せます（そのあと保存してください）',
    ],
    en: [
      'Tracks are now counted from the bottom, like RHRE fresh. Fixed blocks appearing upside down when a .rhref made in RHRE Web was opened in RHRE fresh on PC.',
      'Remixes made with RHRE Web v1.9.7 or earlier now look upside down. Fix them with "Flip tracks upside down" in the menu (then save).',
    ],
  },
  {
    v: '1.9.7', date: '2026-11-12',
    ja: [
      '書き出した動画は、右下に「RHRE Web」と版、左下にサイトの URL を入れるようにしました',
      'メニューの「WAVに書き出す」を「音声のみ書き出す」に名前を変えました（中身は今までどおり WAV です）',
    ],
    en: [
      'Exported videos now show "RHRE Web" and the version in the bottom right, and the site URL in the bottom left.',
      'Renamed "Export WAV" in the menu to "Export audio only" (it still makes a WAV file).',
    ],
  },
  {
    v: '1.9.6', date: '2026-11-12',
    ja: ['書き出した動画の版と URL を左下に移し、URL は https:// から入れるようにしました'],
    en: ['Exported videos now show the version and URL in the bottom left, with the URL starting with https://.'],
  },
  {
    v: '1.9.5', date: '2026-11-12',
    ja: ['書き出した動画の右下の版の右に、サイトの URL（pika1013.github.io/rhre-web）を入れるようにしました'],
    en: ['Exported videos now show the site URL (pika1013.github.io/rhre-web) next to the version in the bottom right.'],
  },
  {
    v: '1.9.4', date: '2026-11-12',
    ja: ['再生中は、画面が自動で消えない（スリープしない）ようにしました。一時停止・停止すると元に戻ります（iPhone のホーム画面のアプリは iOS 18.4 以降）'],
    en: ['The screen no longer turns off (sleeps) during playback. It goes back to normal when you pause or stop (Home Screen app on iPhone: iOS 18.4 or later).'],
  },
  {
    v: '1.9.3', date: '2026-11-11',
    ja: ['動画の書き出しで、End Remix の所で再生のバーが止まり、1 秒待ってから動画が終わるようにしました（音楽もそこで止まり、鳴っている効果音の余韻は残ります）'],
    en: ['In video export, the playback bar now stops at End Remix and the video ends 1 second later (the music stops there too; sound effects already playing ring out).'],
  },
  {
    v: '1.9.2', date: '2026-11-11',
    ja: [
      '小節の途中の拍の縦線を、少し濃くしました',
      '小節の途中で拍子を変えたとき、編集中の小節のハイライトがずれていたのを直しました',
      '動画（と WAV）の書き出しは、End Remix があればそこでぴったり終わるようにしました（1 秒ほど通り過ぎていました）',
    ],
    en: [
      'Beat lines in the middle of a measure are a little darker.',
      'Fixed the measure highlight while editing being off when the time signature changes mid-measure.',
      'Video (and WAV) export now ends exactly at End Remix (it used to run about 1 second past it).',
    ],
  },
  {
    v: '1.9.1', date: '2026-11-11',
    ja: [
      'テンポの自動検出で、アウフタクト（小節の頭より前から鳴り始める）の曲は、2 小節目の頭から本編が始まるように音楽開始を合わせるようにしました（頭が切れないように）',
      'テンポの段の案内を「ここをタップでテンポ、拍子、音量を変更できます→」にして、文の終わりが -1 拍目に来るようにしました',
    ],
    en: [
      'Tempo auto-detect now handles songs that start with a pickup: the music start is set so the song proper begins at measure 2, so the pickup isn\'t cut off.',
      'The tempo row hint now reads "Tap here to change tempo, time signature and volume →" and ends at beat -1.',
    ],
  },
  {
    v: '1.9.0', date: '2026-11-11',
    ja: [
      '曲のテンポの「自動検出」を付けました（曲を選んだときのテンポの画面）。テンポは整数で見つけ、曲の途中で急に変わる所・だんだん変わる所には、テンポの変更も自動で置きます。倍や半分に聞こえるときは ×2・÷2 で直せます',
      'テンポの段の 0 拍目の手前に「ここをタップで音量、テンポ、拍子を変更できます」と小さく出すようにしました',
    ],
    en: [
      'Added tempo "Auto-detect" (on the song tempo screen). It finds the tempo as a whole number and also places tempo changes where the song suddenly or gradually changes tempo. Use ×2 / ÷2 if it sounds double or half.',
      'The tempo row now shows a small "Tap here to change volume, tempo and time signature" just before beat 0.',
    ],
  },
  {
    v: '1.8.5', date: '2026-11-11',
    ja: ['Guitar Lessons も、ギターの音（Assorted・Built to Scale・Glee Club）を各言語の一覧の一番下に並べました'],
    en: ['Guitar Lessons now also lists its guitar sounds (Assorted, Built to Scale, Glee Club) at the bottom of each language\'s list.'],
  },
  {
    v: '1.8.4', date: '2026-11-11',
    ja: [
      'DJ School の「Music Distortion」を置けるようにしました（パターンの下にあります）。その範囲だけ、音楽が細い音になります（RHRE fresh と同じ）',
      'Rockers のギターのコードなど、言語に関係ない音を、各言語の一覧の一番下に並べました',
      'どの効果音でも音程を変えられるようにしました（RHRE fresh の「Ignore pitch restrictions」と同じ）',
    ],
    en: [
      'You can now place DJ School\'s "Music Distortion" (below the patterns). The music sounds thin within its range, like in RHRE fresh.',
      'Rockers\' guitar chords and other language-independent sounds are now listed at the bottom of each language\'s list.',
      'You can now change the pitch of any sound effect (same as RHRE fresh\'s "Ignore pitch restrictions").',
    ],
  },
  {
    v: '1.8.3', date: '2026-11-11',
    ja: [
      '動画の書き出しが終わったら、進み具合のバーの場所に「動画を保存」ボタンが出るようにしました（小さい画面でボタンが隠れていたため）',
      '書き出した動画の右下に、小さく「RHRE Web」と版を入れるようにしました',
    ],
    en: [
      'When a video export finishes, the "Save video" button now appears where the progress bar was (it used to be hidden on small screens).',
      'Exported videos now show a small "RHRE Web" and version in the bottom right.',
    ],
  },
  {
    v: '1.8.2', date: '2026-11-11',
    ja: [
      '動画の左上に、今のゲームのアイコンと名前を出すようにしました（RHRE fresh と同じ）',
      '動画の再生位置の線の上に、テンポ・拍・時間を出すようにしました',
      '動画の最初のほうで、ブロックにゲームのアイコンが出ていなかったのを直しました',
    ],
    en: [
      'Videos now show the current game\'s icon and name in the top left, like RHRE fresh.',
      'Videos now show the tempo, beat and time above the playback line.',
      'Fixed game icons missing from blocks at the start of a video.',
    ],
  },
  {
    v: '1.8.1', date: '2026-11-11',
    ja: [
      'iPhone で書き出した動画に音が入っていなかったのを直しました',
      '動画の書き出しは、いつも 0 拍目から始まるようにしました。最初に 2 秒、止まった画面のまま待ってから再生します。動画には赤と緑の旗は出ません',
      'iPhone で「ファイルに保存」をすると、名前の書かれた .txt も一緒に保存されていたのを直しました',
    ],
    en: [
      'Fixed videos exported on iPhone having no sound.',
      'Video export now always starts from beat 0. It shows a still screen for 2 seconds before playback starts. The red and green flags are not shown in the video.',
      'Fixed an extra .txt file with the name being saved along with your file when using "Save to Files" on iPhone.',
    ],
  },
  {
    v: '1.8.0', date: '2026-11-11',
    ja: [
      '動画で書き出せるようになりました（メニューの「動画で書き出す」）。再生開始位置から最後までを、プレゼンテーションモードと同じ見た目の mp4 にします',
      'アップデートのあとに、何が変わったかをこの画面で見られるようになりました。メニューの「更新内容」からも、いつでも見られます',
    ],
    en: [
      'You can now export a video (menu → "Export video"). It turns your remix, from the playback start to the end, into an mp4 that looks like presentation mode.',
      'After an update, this screen now shows what changed. You can also open it any time from "What\'s new" in the menu.',
    ],
  },
  {
    v: '1.7.7', date: '2026-11-11',
    ja: ['「使い方」の説明を今の機能に合わせて書き直しました。英語の画面では英語の説明が出ます'],
    en: ['The Help screen now matches the current features, and it is in English when the screen language is English.'],
  },
  {
    v: '1.7.6', date: '2026-11-11',
    ja: ['ブロックの外まで音が続くもの（等間隔など）は、ブロックの外の部分を半透明にして、ブロック本体と見分けやすくしました'],
    en: ['For blocks whose sounds continue outside the block (equidistant patterns and so on), the part outside the block is now see-through, so the block itself is easier to tell apart.'],
  },
  {
    v: '1.7.5', date: '2026-11-11',
    ja: ['開いたままでも、新しい版が出たらお知らせが出るようになりました（再生中は止めてから）'],
    en: ['Even while the app stays open, you now get a notice when a new version is out (after you stop playback).'],
  },
  {
    v: '1.7.3', date: '2026-11-11',
    ja: [
      'ナイトモードの文字を小さくしました',
      '「前回の続きを開きました」などのお知らせは、タップするとすぐ消えます',
      'プレゼンテーションモードを始めても勝手に再生せず、再生位置を 0 拍目に戻すだけにしました。ブロックも薄くなりません',
    ],
    en: [
      'The Night Mode text is smaller.',
      'Notices such as "Opened where you left off" now disappear when you tap them.',
      'Starting presentation mode no longer starts playback. It just moves the playback position to beat 0, and blocks are no longer dimmed.',
    ],
  },
  {
    v: '1.7.2', date: '2026-11-11',
    ja: ['左右の端の移動ボタンを、画面の端ぎりぎりに寄せました。0 拍目に戻るボタンで、再生位置も 0 拍目になります'],
    en: ['The move buttons now sit right at the screen edges. The back-to-beat-0 button also moves the playback position to beat 0.'],
  },
  {
    v: '1.7.1', date: '2026-11-11',
    ja: ['プレイモードのボタンの丸は、いつもはトラックの真ん中に並べ、同じ拍に違うボタンがあるときだけ縦に並べるようにしました'],
    en: ['In play mode, button circles now line up in the middle of the tracks, and stack vertically only when different buttons share the same beat.'],
  },
  {
    v: '1.6.0', date: '2026-11-11',
    ja: [
      'プレイアロングで、違うボタンを同時に押すキュー（A と十字の左など）が両方とも判定されるようになりました',
      'メトロノームの音を RHRE fresh と同じカウベルにしました。メトロノームを入れている間は Play-Yan が跳ねます',
      'トラックの左右の端に、速く移動するボタンと 0 拍目に戻るボタンを付けました',
    ],
    en: [
      'In Playalong, cues for different buttons at the same time (such as A and D-pad left) are now both judged.',
      'The metronome now uses the same cowbell as RHRE fresh, and Play-Yan jumps while it is on.',
      'Added buttons at the left and right edges of the tracks to move quickly and to go back to beat 0.',
    ],
  },
];
