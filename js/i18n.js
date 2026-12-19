// 画面の言葉の切り替え。
// 日本語の文をそのままキーにして、英語があれば置き換える。{n} などは差し込み。
// ほかの言語（繁體中文・한국어・Español・Français・Deutsch）は js/lang/ にあり、英語の文をキーにして訳を引く。
// その言語が選ばれたときだけ読み込む（loadLang）。訳が無い文は英語で出る。

const EN = {
  // 拡張音源（RHRE Web だけの効果音）
  '拡張音源': 'Expansion sounds', '置く': 'Place',
  'ボタン': 'Button', // プレイアロングの項目の札
  // 曲を読み込んだら部屋の曲にして送るか聞く（v1.28.1）
  "送らない": "Don't send",
  "この曲（{f}）を部屋の曲にして、部屋の人に送りますか？送るのは、送ってもよい曲だけにしてください。": "Make this song ({f}) the room's song and send it to the people in the room? Only send songs that you are allowed to share.",
  "（部屋の曲を決めるのは管理者なので、管理者に許可をお願いします）": " (Only the host can choose the room's song, so this asks the host for permission.)",
  "まだありません。メニューの「音楽を選ぶ」で曲を選ぶと、部屋の曲にして送るか聞かれます。": "None yet. When you choose a song with \"Choose music\" in the menu, you'll be asked whether to send it as the room's song.",
  // チャットを別のウィンドウに出す（v1.32.0）
  "チャットを別のウィンドウに出せませんでした": "Couldn't open the chat in a separate window",
  "チャット": "Chat",
  // 前のリミックス（v1.31.0）
  "まだありません": "Nothing yet.",
  "前のリミックスを開きました": "Opened a previous remix",
  "前回のリミックスを開けなかったので、メニューの「前のリミックス」に取っておきました": "Couldn't open your last remix, so it was kept in \"Previous remixes\" in the menu",
  "今のリミックスを閉じて、新しく始めますか？今のリミックスは、メニューの「前のリミックス」から戻せます。": "Close the current remix and start a new one? You can get the current remix back from \"Previous remixes\" in the menu.",
  "今のリミックスを閉じて、サンプルを開きますか？今のリミックスは、メニューの「前のリミックス」から戻せます。": "Close the current remix and open the sample? You can get the current remix back from \"Previous remixes\" in the menu.",
  "部屋に入る前のリミックスに戻りますか？「部屋のリミックスを続ける」を押すと、部屋のリミックスをこのまま編集できます（入る前のリミックスは、メニューの「前のリミックス」に取っておきます）。": "Go back to the remix you had before joining? If you press \"Keep the room's remix\", you can keep editing the room's remix (your earlier remix is kept in \"Previous remixes\" in the menu).",
  "部屋に入ったままアプリを閉じたので、入る前のリミックスを取ってあります。そちらに戻りますか？「今のリミックスを続ける」を押すと、取ってあったリミックスはメニューの「前のリミックス」に移します。": "The app was closed while you were in a room, so your remix from before joining was kept. Go back to it? If you press \"Keep this remix\", the kept remix is moved to \"Previous remixes\" in the menu.",
  // 画像のブロックの絵の大きさ（v1.31.0）
  "絵の大きさ": "Picture size",
  // 部屋の画像（v1.30.0）
  "画像を確認": "Check images",
  "画像を確認（{n} 枚）": "Check images ({n})",
  "許可待ちの画像を知らせる": "Tell me when images are waiting",
  "オンにすると、確認を待っている画像があるとき、画面の上に知らせます。": "When on, a bar at the top of the screen tells you when images are waiting for you to check them.",
  "確認を待っている画像はありません": "No images are waiting to be checked.",
  "画像は、管理者が許可すると、部屋の人にも見えます": "Others in the room will see your image once the host allows it",
  "管理者が画像を許可しました。部屋の人にも見えます": "The host allowed your image. Others in the room can see it now",
  "管理者が画像を許可しませんでした。ほかの人には見えません": "The host didn't allow your image. Others can't see it",
  "画像が多すぎるので、部屋の人に届かない画像があります": "There are too many images, so some won't reach the others in the room",
  "画像の許可を待っています（{n} 枚）": "{n} image(s) waiting for your permission",
  "見る": "View",
  "タップで大きく": "Tap to enlarge",
  "見られませんでした": "Couldn't load",
  "{name}の画像": "Image from {name}",
  "拒否": "Deny",
  "許可": "Allow",
  // タップで拍を合わせる（v1.29.0）
  "▶ で曲を流して、拍に合わせて「タップ」を押してください。タップした所の拍が置き換わります。": "Press ▶ to play the song, then press \"Tap\" on each beat. The beats where you tap are replaced.",
  "▶ で曲を流して、拍に合わせて「タップ」を押してください（J・F キーでも押せます）。タップした所の拍が置き換わります。": "Press ▶ to play the song, then press \"Tap\" on each beat (the J and F keys work too). The beats where you tap are replaced.",
  "線をタップすると、その拍を選んで ◀ ▶ で動かせます。左右にドラッグで曲を動かせます。": "Tap a line to select that beat and move it with ◀ ▶. Drag left or right to move through the song.",
  "タップした所の拍を置き換えました。違っていたら「元に戻す」で戻せます。": "Replaced the beats where you tapped. If it's off, press \"Undo\".",
  "▶ で曲を流してから、拍に合わせてタップしてください": "Press ▶ to play the song first, then tap on the beats",
  "拍を消しました": "Beat deleted",
  "拍が 2 つ以上ないと決められません": "You need at least 2 beats",
  "{time}・{b} 拍目・{bpm} BPM": "{time} · beat {b} · {bpm} BPM",
  "{time}・拍 {n} 個": "{time} · {n} beats",
  "拍の並びがおかしい所があります。拍が近すぎないか見てください": "Some beats are out of order. Check that no beats are too close together.",
  "タップに合わせて、{b} 拍目から後ろにテンポの変更を {n} 個置きました": "Placed {n} tempo changes from beat {b} onward to match your taps",
  "（最初の拍に合わせて、音楽の開始位置も動かしました）": " (the music start was also moved to match the first beat)",
  // 音を聞いて合わせるタイミング調整（v1.28.0）
  "画面のどこをタッチしてもかまいません（パソコンではクリック）。": "Tap anywhere on the screen (click on a computer).",
  "右下の A か、J キー・スペースキーで押せます。": "Press the A at the bottom right, or the J key or Space.",
  "4 の音に合わせて、画面をタッチしてネ。": "Tap the screen right on the 4th sound!",
  "4 の音に合わせて {a} を押してネ。": "Press {a} right on the 4th sound!",
  "ずれがバラバラみたい…。4 の音をよく聞いて、もう一度押してネ。": "Your timing is all over the place… Listen closely to the 4th sound and try again!",
  "調整OK！": "Calibration OK!",
  "{name}を {v} にしました": "{name} is now {v}.",
  "イヤホンやスピーカーによって ずれ方がちがうから\nヘンだな～と思ったら また調整してみてネ。": "Every pair of earphones and every speaker lags a little differently, so if something feels off, come back and calibrate again!",
  "では もどりまーす！": "OK, heading back now!",
  '拡張音源は、RHRE Web だけにある効果音です。これを使ったリミックスを RHRE fresh で開くと、この音は鳴らず、赤い「MISSING ENTITY」の文字に置きかわります。': 'Expansion sounds exist only in RHRE Web. If you open a remix that uses them in RHRE fresh, these sounds will not play and show up as red "MISSING ENTITY" text instead.',
  // 動画で書き出す・更新内容
  '0 拍目から最後までを、プレゼンテーションモードと同じ見た目の動画にします（最初に 2 秒待ってから再生。全部で {d}）。': 'Makes a video of the remix from beat 0 to the end, looking like presentation mode (it waits 2 seconds before playback starts; {d} in total).',
  '計算で 1 コマずつ作るので、たいてい再生するより速く終わります。書き出しのあいだは、アプリを開いたままにしてください。': 'Frames are calculated one by one, so it usually finishes faster than playing. Keep the app open while exporting.',
  'この端末では、実際に流しながら録画します（再生と同じ時間がかかり、音も鳴ります）。新しいブラウザ（iPhone は iOS 26 以上）なら、計算で速く作れます。録画のあいだは、アプリを開いたままにしてください。': 'On this device the video is recorded while it plays (it takes as long as the remix, and you will hear it). Newer browsers (iOS 26 or later on iPhone) can make it faster by calculation. Keep the app open while recording.',
  'この端末のブラウザでは、動画を作れません。': "This browser can't make videos.",
  '効果音を読み込んでいます…': 'Loading sound effects…', '音を作っています…': 'Making the audio…', '音を固めています…': 'Encoding the audio…',
  '映像を作っています… {p}%': 'Making the video… {p}%', '録画しています… {p}%': 'Recording… {p}%',
  '書き出しました（{mb} MB、{s} 秒かかりました）。「動画を保存」で保存できます。': 'Done ({mb} MB, took {s} s). Press "Save video" to save it.',
  'アプリが裏に回ったので、録画をやめました。': 'Recording stopped because the app went to the background.',
  '書き出しをやめました。': 'Export cancelled.', '動画を作れませんでした': "Couldn't make the video",
  'この端末では、この大きさの動画（H.264）を作れません': "This device can't make H.264 video at this size", 'この端末では、動画の音（AAC）を作れません': "This device can't encode the video's audio (AAC)",
  'アップデートしました！（v{v}）': 'Updated! (v{v})',
  'トラックの上下を反転': 'Flip tracks upside down', '反転する': 'Flip', 'トラックの上下を反転しました': 'Flipped the tracks upside down',
  'すべてのブロックの段を、上下ひっくり返しますか？ RHRE Web v1.9.7 までに作ったリミックスは、上下が逆に見えます（RHRE fresh と向きをそろえたため）。元に戻すボタンで戻せます。': 'Flip the rows of all blocks upside down? Remixes made with RHRE Web v1.9.7 or earlier look upside down (the track order now matches RHRE fresh). You can undo this.',
  'ここをタップでテンポ、拍子、音量を変更できます→': 'Tap here to change tempo, time signature and volume →',
  'アウフタクト（約 {k} 拍）から始まるので、{m} 小節目の頭から本編が始まるように音楽開始を合わせます。': 'It starts with a pickup (about {k} beats), so the music start is set so the song proper begins at measure {m}. ',
  '（アウフタクトなので、{m} 小節目の頭から本編が始まるように合わせました）': ' (it starts with a pickup, so the song proper now begins at measure {m})',
  "再生位置（拍 {p}）から先を、曲の拍に合わせます。それより前のテンポと音楽の開始位置はそのままです。": "From the playback start (beat {p}) on, the tempo follows the song's beats. Tempos before it and the music start stay as they are. ",
  "再生位置より先に、曲の拍が見つかりません。": "No song beats were found after the playback start. ",
  "{n} か所にテンポの変更を置きます（{list}{more}）。決定すると、再生位置より後のテンポの変更は置き換わります。": "Places {n} tempo changes ({list}{more}). On OK, tempo changes after the playback start are replaced. ",
  "再生位置（拍 {p}）から、テンポの変更を {n} か所に置きました": "Placed {n} tempo changes from the playback start (beat {p})",
  "曲の始まりが 0 拍目に来るように、音楽の開始位置も合わせます。": "The music start will also be set so the song begins at beat 0. ",
  "（曲の始まりが 0 拍目に来るように、音楽の開始位置も合わせました）": " (the music start was also set so the song begins at beat 0)",
  // 自動検出の強さ（v1.26.0）
  "テンポがはっきり変わる所だけ置きます（今までの置き方）": "Places tempo changes only where the tempo clearly changes (the original way)",
  "曲の拍と大きくずれそうな所で、テンポを直します": "Fixes the tempo where the beats start to drift far from the song",
  "少しのずれでも、テンポを直します": "Fixes the tempo even for a small drift",
  "細かいずれも、テンポを直します": "Fixes the tempo for tiny drifts too",
  "1 拍ごとにテンポを置きます": "Places a tempo change on every beat",
  '自動検出：♩={b}。': 'Detected: ♩={b}. ', 'テンポは最後まで一定です。': 'The tempo stays the same to the end. ',
  '拍 {beat} から {w} 拍かけて ♩={b}': 'from beat {beat} over {w} beats to ♩={b}', '拍 {beat} で ♩={b}': 'at beat {beat} to ♩={b}',
  '途中で {n} 回テンポが変わります（{list}{more}）。決定すると、テンポの変更も置きます（今あるテンポの変更は置き換わります）。': 'The tempo changes {n} times ({list}{more}). OK also places these tempo changes (replacing existing ones). ',
  '倍や半分に聞こえるときは ×2・÷2 で直せます。': 'If it sounds double or half, fix it with ×2 / ÷2.',
  '曲を調べています…': 'Analyzing the song…',
  'テンポを見つけられませんでした。「テンポがわからない」で、曲に合わせてタップして測ってください。': "Couldn't find the tempo. Use \"I don't know the tempo\" to tap along with the song.",
  '最初のテンポを {b} にして、途中のテンポの変更を {n} か所に置きました': 'Set the first tempo to {b} and placed {n} tempo changes',
  '計算で作成': 'Rendered', '録画で作成': 'Recorded',
  '音を動画用に固められませんでした（この端末の音の部品が何も返しませんでした）': "Couldn't encode the audio for the video (this device's audio encoder returned nothing)",
  'オンライン人数を表示します（この端末だけ）': 'Showing the online count (on this device only)', 'オンライン人数を隠しました': 'Online count hidden',
  '0拍目に戻る（再生位置も 0 拍目に）': 'Back to beat 0 (also moves the playback start there)',
  '{n} 人がオンライン': '{n} online',
  '左へ高速移動（押し続けると流れ続ける）': 'Fast scroll left (hold to keep scrolling)', '右へ高速移動（押し続けると流れ続ける）': 'Fast scroll right (hold to keep scrolling)', '左へ高速移動': 'Fast scroll left', '右へ高速移動': 'Fast scroll right',
  'パーフェクトチャレンジ': 'Perfect Challenge', 'めざせ パーフェクト!': 'Go for a Perfect!', 'パーフェクトチャレンジの切り替え': 'Toggle Perfect Challenge',
  'キーボードで遊ぶとき': 'Playing with a keyboard', 'A ボタン': 'A button', 'B ボタン': 'B button', '十字ボタン': '+ Control Pad',
  'タッチ・はじく': 'Touch / flick', 'マウス': 'Mouse', 'マウス（緑の枠の中でクリック・ドラッグ）': 'Mouse (click and drag in the green area)', 'または': 'or',
  'RHRE fresh と同じ配置です。A ボタンは J キーです。A キーは十字の左になるので気をつけてください。': 'Same layout as RHRE fresh. The A button is the J key. Careful: the A key is Left on the + Control Pad.',
  'この案内は、プレイモードの下の段にあるキーの説明を押すと、いつでも見られます。': 'You can open this guide any time by clicking the key list at the bottom of play mode.',
  'キーボードの操作を見る': 'Show keyboard controls',
  '好きな段に置けます。左上のメニューの「プレイモード」で遊べます': 'Place them on any track. Start Play mode from the menu at the top left.',
  '詳しい情報': 'Details', '開けませんでした': "Couldn't open the file", '保存できませんでした': "Couldn't save", '保存しました': 'Saved',
  'ファイルが空です（0 バイト）。保存やコピーが途中で止まった可能性があります。': 'The file is empty (0 bytes). Saving or copying may have stopped halfway.',
  'これは音楽（音声）ファイルです。音楽はメニューの「音楽を選ぶ」から読み込んでください。': 'This is a music (audio) file. Load music from "Choose music" in the menu.',
  'これは画像ファイルです。RHRE fresh か RHRE Web で保存した .rhref ファイルを選んでください。': 'This is an image file. Choose a .rhref file saved with RHRE fresh or RHRE Web.',
  'このファイルは .rhref（ZIP 形式）ではありません。RHRE fresh か RHRE Web で保存した .rhref ファイルを選んでください。': 'This file is not a .rhref (ZIP) file. Choose a .rhref file saved with RHRE fresh or RHRE Web.',
  'RHRE2 の古い形式のファイルです。RHRE Web では開けません（RHRE3 / RHRE fresh で保存し直してください）。': 'This is an old RHRE2 file. RHRE Web can\'t open it (save it again with RHRE3 / RHRE fresh).',
  '.rhref の中にリミックスのデータ（remix.json）がありません。別のアプリの ZIP か、壊れたファイルです。': 'The remix data (remix.json) is missing. This is a ZIP from another app, or a broken file.',
  'リミックスのデータ（remix.json）が壊れていて読めません。': 'The remix data (remix.json) is broken and can\'t be read.',
  'この .rhref は、RHRE Web が読めない方法で圧縮されています。RHRE fresh で開いて保存し直すと開けるかもしれません。': 'This .rhref uses a compression RHRE Web can\'t read. Opening and saving it again in RHRE fresh may fix it.',
  'ミニゲームのデータをダウンロードできませんでした。インターネットにつながっているか確かめて、もう一度開いてください。': 'Couldn\'t download the minigame data. Check your internet connection and open it again.',
  'ファイルが壊れているか、途中で切れています（ZIP を展開できませんでした）。': 'The file is broken or cut off (the ZIP could not be extracted).',
  '読み込みの途中で問題が起きました。': 'Something went wrong while loading.',
  'サンプルをダウンロードできませんでした。インターネットにつながっているか確かめてください。': 'Couldn\'t download the sample. Check your internet connection.',
  'サンプルを開けませんでした。': 'Couldn\'t open the sample.',
  '音楽を読み込めませんでした': 'Couldn\'t load the music',
  'リミックスは開けましたが、入っている音楽（{ext}）をこの端末では再生できませんでした。形式が対応していないか、音楽のデータが壊れています。メニューの「音楽を選ぶ」で入れ直せます。': 'The remix opened, but its music ({ext}) can\'t be played on this device. The format may be unsupported or the music data is broken. You can add it again from "Choose music" in the menu.',
  'ファイルを読み取れませんでした。iCloud などにあって端末にまだダウンロードされていないか、読み取りが許可されていない可能性があります。ファイル App で一度開いてから、もう一度選んでください。': 'Couldn\'t read the file. It may be in iCloud and not downloaded yet, or reading may not be allowed. Open it once in the Files app, then choose it again.',
  'ファイルを作る途中でメモリが足りなくなりました。ほかのアプリやタブを閉じてから、もう一度保存してください。': 'The device ran out of memory while making the file. Close other apps or tabs and save again.',
  '.rhref ファイルを作る途中で問題が起きました。': 'Something went wrong while making the .rhref file.',
  'ダウンロードを始められませんでした。ブラウザの設定でダウンロードが止められていないか確かめてください。': 'Couldn\'t start the download. Check that downloads are not blocked in your browser settings.',
  '共有の画面を開くことをブラウザに止められました。': 'The browser blocked the share sheet. ',
  '共有の画面でエラーが起きました。': 'The share sheet had an error. ',
  '代わりに下のボタンで保存してください。': 'Use the button below to save instead.',
  '端末の空き容量が足りません。': 'The device is out of storage space. ',
  'プライベートブラウズなどで、このサイトがデータを保存することを許可されていません。': 'This site is not allowed to store data (for example, in private browsing). ',
  '端末にデータを書き込めませんでした。': 'Couldn\'t write data to the device. ',
  '自動保存に失敗しました': 'Autosave failed',
  '作業が消えないように、こまめに「保存」で .rhref に保存してください。': 'To avoid losing your work, save to a .rhref often with "Save".',
  'ナイトモード': 'Night Mode', 'ナイトモードをやめる': 'Exit Night Mode', 'ナイトモード挑戦中！': "You're playing in Night Mode!",
  'プレイモード中は編集できません。下の段の「やめる」で戻ってから編集してください。': 'You can\'t edit in play mode. Tap "Exit" at the bottom to go back and edit.',
  'タッチの枠を左へ': 'Touch area to the left', 'タッチの枠を右へ': 'Touch area to the right',
  'ボタンのタイミング調整': 'Button timing offset', 'タッチのタイミング調整': 'Touch timing offset',
  'タッチの枠（タッチ・はじく・スライド）': 'Touch area (tap, flick, slide)',
  'ゲームには無い操作': 'not present in-game', '例：': 'ex: ',
  '0拍目に戻る': 'Back to beat 0', '一時停止': 'Pause', '再生': 'Play', '停止': 'Stop',
  'この端末のアクセスを、また数えるようにしました': 'Visits from this device are counted again.', 'この端末のアクセスを数えないようにしました': 'Visits from this device will no longer be counted.',
  'この端末では切り替えられませんでした': "Couldn't change this on this device.",
  // チュートリアル（リミックスを作ってみよう）・曲の一覧・テンポ
  '説明を閉じる': 'Hide explanation', '説明を表示': 'Show explanation', 'この曲を使う': 'Use this song', '置きやすいように、Snap を 1/2 にしました': 'Snap set to 1/2 to make placing easier.',
  'まず上の「Snap」を押して 1/32 にしよう（細かく動かせます）。▶ で聞きながら、上の赤い旗（音楽開始）を左右にドラッグして、曲の拍が目盛りの縦線と合うようにしよう。メトロノーム（振り子のボタン）をオンにすると合わせやすいよ。合ったら「拍と合った」を押してね。': 'First tap "Snap" at the top and choose 1/32 so you can move in fine steps. Then play with ▶ and drag the red flag (music start) left or right until the song\'s beats line up with the beat lines. Turning on the metronome (pendulum button) helps. When it matches, tap "On the beat".',
  'まだ曲がありません。下の「＋ 曲を追加」から、端末の曲（mp3・wav など）を入れてください。': 'No songs yet. Use "+ Add songs" below to add songs (mp3, wav…) from this device.',
  '試聴': 'Preview', '一覧から消す': 'Remove from list', '{n} 曲を追加しました': 'Added {n} song(s).', 'この曲は再生できませんでした': "This song couldn't be played.",
  'この曲は読み込めませんでした': "This song couldn't be loaded.", '曲を消す': 'Remove song',
  '「{n}」を一覧から消しますか？（端末の元のファイルは消えません）': 'Remove "{n}" from the list? (The original file on your device is not deleted.)', '消す': 'Remove',
  '音楽を読み込んでいます…': 'Loading music…', '音楽を読み込みました：{f}': 'Loaded music: {f}',
  '音楽を読み込みました：{f}。曲の始まりが 0 拍目に来るように、音楽開始を {s} に合わせました。': 'Loaded music: {f}. The music start was set to {s} so the song begins on beat 0.',
  'この音楽ファイルは読み込めませんでした（mp3・wav・m4a などを選んでください）': "This music file couldn't be loaded (try mp3, wav, m4a…).",
  'この曲のテンポ（BPM）を教えてください。わからないときは「テンポがわからない」で、曲に合わせてタップして測れます。': 'What is the tempo (BPM) of this song? If you are not sure, tap "I don\'t know the tempo" and tap along to measure it.',
  'この曲のテンポ（BPM）を教えてください。決定すると、リミックスの最初のテンポがこの値になります。': 'What is the tempo (BPM) of this song? The remix will start at this tempo.',
  'テンポは 20〜400 の数で入れてください': 'Enter a tempo between 20 and 400.', '最初のテンポを {b} にしました': 'Starting tempo set to {b}.',
  '▶ 曲を流す': '▶ Play song', '■ 止める': '■ Stop',
  '曲を流して、拍に合わせて下の大きなボタンをタップしてください。8 回以上タップすると正確になります。': 'Play the song and tap the big button on the beat. Tap 8 times or more for a precise result.',
  '曲がまだありません。手で拍を取りながら、下の大きなボタンをタップしてください。': 'No song loaded yet. Keep the beat yourself and tap the big button.',
  '測ったテンポは {b} です。下の段のテンポに入れてみよう': 'The measured tempo is {b}. Enter it in the tempo row below.',
  'チュートリアル': 'Tutorial', '実際にリミックスを作ってみよう！': "Let's make a remix!",
  '曲を選んで、テンポと曲の頭を合わせ、効果音を置いて、書き出すところまで一緒にやってみましょう。': "We'll pick a song, match the tempo and the start, place sounds, and export it together.",
  'やってみる': "Let's go", 'あとで': 'Later', '曲を選ぼう': 'Pick a song', '曲を読み込みました。テンポ（BPM）を教えてください。': 'Song loaded. Tell us its tempo (BPM).',
  '一覧から使う曲を選んでね。曲がないときは「＋ 曲を追加」で端末の曲を入れよう。': 'Pick a song from the list. If there are none, add one from this device with "+ Add songs".',
  '曲を選ぶ': 'Choose song', 'テンポを入れる': 'Enter tempo', 'テンポを {b} にしよう': 'Set the tempo to {b}',
  'トラックの下の段（♩= の所）をタップして、テンポに {b} を入れて「決定」。このテンポにならないと次へ進めません。': 'Tap the row under the tracks (where ♩= is), enter {b} as the tempo and tap OK. You can continue once the tempo is {b}.',
  '曲の頭を合わせよう': 'Line up the start of the song',
  '▶ で聞きながら、上の赤い旗（音楽開始）を左右にドラッグして、曲の拍が目盛りの縦線と合うようにしよう。メトロノーム（振り子のボタン）をオンにすると合わせやすいよ。合ったら「拍と合った」を押してね。': 'Play with ▶ and drag the red flag (music start) left or right until the song\'s beats line up with the beat lines. Turning on the metronome (pendulum button) helps. When it matches, tap "On the beat".',
  '拍と合った': 'On the beat', 'ばっちり！': 'Nice!',
  'じつは、メニューの「音楽の開始位置」→「曲の始まりを 0 拍目に合わせる」で、自動で合わせることもできます。ただ、弱起（アウフタクト）で始まる曲はずれるので、そのときは今みたいに手で合わせよう。': 'Tip: Menu → "Music start" → "Align the song start to beat 0" can do this automatically. Songs that start with a pickup (anacrusis) come out wrong, though, so line those up by hand like you just did.',
  '効果音を置いてみよう': 'Place some sounds',
  'いいね！▶ で聞きながら、好きなだけ置こう。できたら「リミックス完成！」を押してね。': 'Great! Keep placing as many as you like while listening with ▶. When you are done, tap "Remix complete!".',
  '下の一覧でミニゲームを選び、パターンの名前を押してから、トラックの空いている所をタップ。': 'Choose a minigame in the list below, tap a pattern name, then tap an empty spot on the tracks.',
  '一覧が閉じているときは、左下の「ゲームを選ぶ」で開けます。': ' If the list is closed, open it with "Choose a game" at the bottom left.',
  'リミックス完成！': 'Remix complete!', '終わりの印を置こう': 'Place the end marker',
  '「特殊」タブ →「終わり・字幕・画像など」→「End Remix」を選んで、曲を終わらせたい所に置こう。そこで再生が止まります。': 'Open the "Special" tab → "End, subtitles, images, etc." → "End Remix", and place it where the song should end. Playback stops there.',
  '書き出してみよう': 'Export it', '左上のメニュー（☰）→「音声のみ書き出す」で、曲として保存できます。': 'Open the menu (☰) at the top left → "Export audio only" to save it as audio.',
  'リミックス完成！おつかれさま！': 'Your remix is done. Great job!',
  '保存ボタンで .rhref に保存すれば、続きを編集したり RHRE fresh で開いたりできます。これで基本操作はおしまいです。': 'Save a .rhref with the save button to keep editing later or open it in RHRE fresh. That covers the basics!',
  'おわる': 'Finish', 'テンポが合いました！': 'Tempo matched!', '赤い旗を動かして、曲の頭を合わせよう': 'Move the red flag to line up the start of the song',
  'リミックスを作ってみる': 'Make a remix', '始める': 'Start',
  '新しいリミックスで始めます。今のリミックスは閉じます。残したいときは、先に保存ボタンで保存してください。': 'This starts a new remix and closes the current one. Save it first with the save button if you want to keep it.',
  'メニューの「リミックスを作ってみる」から、いつでもまた始められます': 'You can start again anytime from Menu → "Make a remix".',
  '作ったリミックスは自動で端末に保存されます。RHRE fresh で開ける .rhref にも保存できます。次は、実際にリミックスを 1 つ作ってみましょう！': 'Your remix is saved on this device automatically, and you can also save a .rhref that opens in RHRE fresh. Next, let\'s actually make a remix!',
  // チュートリアル
  '戻る': 'Back', '次へ': 'Next', 'はじめる': 'Start',
  'RHRE Web へようこそ！': 'Welcome to RHRE Web!',
  'リズム天国のリミックスを、スマホやブラウザで作れるエディタです。基本の使い方を順番に紹介します。左上の ✕ でいつでもやめられます。': 'An editor for making Rhythm Heaven remixes on your phone or in a browser. Here is a quick tour of the basics. Tap ✕ at the top left to stop at any time.',
  'トラック': 'Tracks',
  'ここにブロック（キュー）を並べてリミックスを作ります。指で左右になぞるとスクロール、2 本指で広げたりつまんだりすると拡大・縮小です。': 'Place blocks (cues) here to build your remix. Swipe sideways to scroll; pinch with two fingers to zoom.',
  'ゲームを選ぶ': 'Choose a game',
  '下のタブ（GBA・DS・Wii など）からミニゲームを選ぶと、右にパターンが並びます。お気に入り・最近使ったもの・検索もここです。': 'Pick a minigame from the tabs (GBA, DS, Wii…) and its patterns appear on the right. Favorites, recent and search are here too.',
  '一覧が閉じているときは、左下の「ゲームを選ぶ」を押すと開きます。': 'If the list is closed, tap "Choose a game" at the bottom left to open it.',
  '置き方': 'Placing',
  'パターンの名前を押して選んでから、トラックの空いている所をタップすると置けます。スピーカーのボタンを押すと音を確かめられます。': 'Tap a pattern name, then tap an empty spot on the tracks to place it. Tap the speaker button to preview the sound.',
  '編集バー': 'Edit bar',
  '置いたブロックをタップすると、上に編集バーが出ます。ブロックはドラッグで移動、端をドラッグで長さを変更。削除・複製・音程・音量もここで変えられます。空いている所を長押しすると、範囲でまとめて選べます。': 'Tap a block to show the edit bar at the top. Drag a block to move it, or drag its edge to resize. Delete, duplicate, pitch and volume are here. Long-press an empty spot to select an area.',
  '再生': 'Playback',
  '▶ で再生、一時停止ボタン（縦 2 本線）で一時停止、■ で停止です。再生中は黄色い線が今の位置を示します。横の数字は時間と拍、虹色のつまみは再生速度です。': '▶ plays, the pause button (two bars) pauses and ■ stops. A yellow line shows the current position. Next to it are the time, the beat, and the rainbow playback-speed knob.',
  '音楽と再生の旗': 'Music and playback flags',
  '赤い旗は音楽が始まる位置、緑の旗は再生を始める位置です。どちらも横にドラッグして動かせます。上の目盛りをタップしても、再生を始める位置を変えられます。': 'The red flag is where the music starts; the green flag is where playback starts. Drag either sideways. Tapping the ruler also moves the playback start.',
  'テンポ・拍子・音量': 'Tempo, time signature, volume',
  'トラックの下の段をタップすると、テンポ・拍子・音楽の音量を変えられます。印は長押ししてからドラッグで動かせます。大きな拍子の数字をタップすると、その場で書きかえられます。': 'Tap the row under the tracks to change tempo, time signature or music volume. Long-press a marker, then drag to move it. Tap the big time-signature numbers to edit them in place.',
  'スナップ': 'Snap',
  'ブロックを置く・動かすときの目盛りの細かさです。1 拍から 1/32 拍までと、3 連符の 1/6・1/12・1/24 拍を選べます。': 'How finely blocks snap when placing or moving: from 1 beat down to 1/32, plus the triplet steps 1/6, 1/12 and 1/24.',
  'メニュー': 'Menu',
  '保存・開く・音楽を選ぶ・音声のみ書き出す・動画で書き出す・トラックの数・プレゼンテーション・プレイモードなどはここです。このチュートリアルも、ここからもう一度見られます。': 'Save, open, choose music, export audio only, export video, track count, presentation and play mode live here. You can replay this tutorial from here too.',
  '設定': 'Settings',
  'ミニゲームの声の言語、テーマの色、背景の画像、画面の言語などを変えられます。': 'Change the minigame voice language, theme colors, background image, interface language and more.',
  '準備完了！': "You're all set!",
  '作ったリミックスは自動で端末に保存されます。RHRE fresh で開ける .rhref にも保存できます。さっそく作ってみましょう！': 'Your remix is saved on this device automatically, and you can also save a .rhref that opens in RHRE fresh. Have fun!',
  // タブ・ピッカー
  'GBA': 'GBA', 'DS': 'DS', 'Wii': 'Wii', '3DS': '3DS', 'Groove': 'Groove', 'サイド': 'Side', 'その他': 'Other', '特殊': 'Special',
  '使用中': 'In use', 'お気に入り': 'Favorites', '最近': 'Recent', 'カスタム': 'Custom', '検索': 'Search', 'パターン': 'Patterns',
  '終わり・字幕・画像など': 'End, subtitles, images, etc.',
  'パターン一覧の上の ☆ を押すと、ここに並びます。': 'Tap ☆ above the pattern list to add a game here.',
  '置いたミニゲームが、ここに新しい順で並びます。': 'Games you place show up here, newest first.',
  'お気に入りから外す': 'Remove from favorites', 'お気に入りに入れる': 'Add to favorites',
  'まだ何も置いていません。上のタブからミニゲームを選んでください。': 'Nothing placed yet. Pick a minigame from the tabs above.',
  '見つかりませんでした。': 'No matches.', '表示できる項目がありません。': 'Nothing to show.',
  'ミニゲームを選ぶと、パターンが並びます。名前を押してからトラックの空いている所をタップすると置けます。スピーカーのボタンで試聴できます。':
    'Pick a minigame to list its patterns. Tap a name, then tap an empty spot on a track to place it. the speaker button previews it.',
  'パターン': 'Pattern', '繰り返し': 'Repeat', '等間隔': 'Equidistant', 'ランダム': 'Random', '複合': 'Multi', '音程別': 'By pitch',
  '終わり': 'End', '字幕': 'Subtitle', '画像': 'Image', '画面揺れ': 'Shake', '<画像なし>': '<no texture>',
  // 編集バー
  '個': 'selected', '音程': 'Pitch', '音量': 'Volume', '複数選択': 'Multi-select', '文字を編集': 'Edit text', '画像を選ぶ': 'Choose image',
  'コピー': 'Copy', '貼り付け': 'Paste', '分解': 'Split', '削除': 'Delete', '複製': 'Duplicate',
  '選択をやめる': 'Deselect', '元に戻す': 'Undo', 'やり直す': 'Redo', 'その他の操作': 'More actions',
  // ステータス・お知らせ
  '置きました': 'Placed', '{n} 個を選択中': '{n} selected', '{n} 個を削除しました（元に戻すボタンで戻せます）': 'Deleted {n} (undo to restore)',
  '{n} 個を複製しました': 'Duplicated {n}', '{n} 個をコピーしました。貼り付ける場所をタップしてください': 'Copied {n}. Tap where to paste.',
  '貼り付ける場所をタップしてください（続けて貼れます）': 'Tap where to paste (you can paste repeatedly)',
  '{n} 個を貼り付けました': 'Pasted {n}', '{n} 個に分けました': 'Split into {n} blocks',
  'ほかのブロックと重なるので置けません': "Can't place: it overlaps another block",
  'ほかのブロックと重なるので動かせません': "Can't move: it would overlap another block",
  'ほかのブロックと重なるので貼り付けられません': "Can't paste: it would overlap another block",
  '分けると、ほかのブロックと重なります': 'Splitting would overlap another block',
  'このブロックは分けられません': "This block can't be split",
  '再生中は編集できません。■ で止めてから編集してください。': "You can't edit while playing. Press ■ to stop first.",
  '選んだブロックは音程を変えられません': "The selected block's pitch can't be changed",
  '選んだブロックは音量を変えられません': "The selected block's volume can't be changed",
  '複製を置ける空きが見つかりませんでした': 'No free space found for the duplicate',
  'トラックの空いている所をタップ': 'tap an empty spot on a track',
  '「{name}」を置く：トラックの空いている所をタップ': 'Place "{name}": tap an empty spot on a track',
  '{name} ／ 名前を押してから、トラックの空いている所をタップすると置けます': '{name} / tap a name, then tap an empty spot on a track',
  '範囲を指でなぞって選んでください': 'Drag over an area to select blocks',
  'ミニゲーム {g} 種・ブロック {n} 個': '{g} games · {n} blocks', '拍 {b}': 'Beat {b}', '長さ {w}': 'Length {w}', '音程 {s}': 'Pitch {s}', '音量 {v}%': 'Volume {v}%',
  '音楽開始を {t} にしました（元に戻すボタンで戻せます）': 'Music start set to {t} (undo to restore)',
  '赤い旗（音楽開始）は、横にドラッグすると動かせます': 'Drag the red flag (music start) sideways to move it',
  '前回の続きを開きました（自動保存）': 'Reopened your last work (autosave)',
  '新しい版（v{v}）があります': 'A new version (v{v}) is available', '更新する': 'Update', 'あとで': 'Later',
  // キャンバス
  '音楽開始': 'Music start', '再生開始': 'Playback start',
  '▶ 再生': '▶ Play', 'カスタム効果音': 'Custom sounds', '＋ 音声ファイルを追加': '+ Add audio files',
  // カスタム効果音（フォルダごと）
  '＋ フォルダを追加': '+ Add a folder', '＋ zip を追加': '+ Add a .zip',
  'RHRE fresh の customSounds の中のフォルダを、そのまま追加できます（zip にしても入れられます）。': "You can add folders from RHRE fresh's customSounds folder as they are (or as a .zip).",
  'RHRE fresh の customSounds の中のフォルダを、zip にして追加できます。': "You can add folders from RHRE fresh's customSounds folder as a .zip.",
  'この端末ではフォルダを選べませんでした。フォルダを zip にして、「＋ zip を追加」から入れてください（iPhone はファイル App でフォルダを長押し →「圧縮」で zip にできます）。': "This device couldn't pick a folder. Compress the folder into a .zip and add it with \"+ Add a .zip\" (on iPhone, long-press the folder in the Files app → Compress).",
  'カスタム効果音を追加できませんでした': "Couldn't add custom sounds",
  '音声ファイル（.ogg・.mp3・.wav）が見つかりませんでした。RHRE fresh の customSounds の中のフォルダを選んでください。': "No audio files (.ogg, .mp3, .wav) were found. Choose a folder from RHRE fresh's customSounds folder.",
  'フォルダの中の data.json を読めませんでした。': "Couldn't read data.json in the folder.", 'zip ファイルを読めませんでした。': "Couldn't read the .zip file.",
  '「{name}」を追加しました（効果音 {n} 個）。': 'Added "{name}" ({n} sounds). ', 'フォルダを {k} 個追加しました（効果音 {n} 個）。': 'Added {k} folders ({n} sounds). ',
  '読めなかったフォルダ：{list}。': "Couldn't read: {list}. ",
  '保存した .rhref を RHRE fresh で開くときは、同じフォルダを RHRE fresh の customSounds フォルダに入れてください。': "To open the saved .rhref in RHRE fresh, put the same folder in RHRE fresh's customSounds folder.",
  'このカスタム効果音を端末から消す': 'Remove these custom sounds from this device', 'カスタム効果音を消す': 'Remove custom sounds',
  '「{name}」をこの端末から消します。置いてあるブロックは残りますが、音は鳴らなくなります。': 'Removes "{name}" from this device. Placed blocks stay, but they won\'t make a sound.',
  '「{name}」を消しました': 'Removed "{name}"',
  'このリミックスはカスタム効果音を使っています。「カスタム」のタブで、同じフォルダ（または zip）を追加すると鳴ります。': 'This remix uses custom sounds. Add the same folder (or .zip) in the "Custom" tab to hear them.',
  '名前を「{n}」にしました': 'Renamed to "{n}".', 'プレイアロング': 'Playalong', 'プレイアロング（プレゼンテーションモードで遊べる）': 'Playalong (play it in presentation mode)',
  '置いたら、メニューの「プレゼンテーションモード」で遊べます': 'After placing them, play from Menu → Presentation mode.', '画面をタップ': 'Tap the screen',
  'すばらしい！': 'Superb!', 'もう少し…': 'Try again…', 'スコア': 'Score',
'ダーク': 'Dark', 'ブラック': 'Black', 'ライト': 'Light', 'ネイビー': 'Navy', 'オーシャン': 'Ocean',
  'フォレスト': 'Forest', 'パープル': 'Purple', 'ワイン': 'Wine', 'サンセット': 'Sunset', 'レトロ': 'Retro', 'さくら': 'Sakura', 'ミント': 'Mint',
  'レモン': 'Lemon', 'ラベンダー': 'Lavender', 'そら': 'Sky', '背景の画像を設定しました': 'Background image set.', '背景の画像を外しました': 'Background image removed.',
  'この画像は読み込めませんでした': "This image couldn't be loaded.",
'全画面に戻る': 'Back to full screen',
  '追加しました。ホーム画面（アプリ一覧）の RHRE Web から開くと、いつも全画面です。': 'Installed. Open RHRE Web from your home screen or app list for full screen.',
'押すと .rhref の名前を変えられます': 'Tap to rename the .rhref',
  // 拍子・テンポ・音量の画面
  'テンポの印をつかみました。左右に動かしてください': 'Tempo marker grabbed. Drag it left or right.',
  '音量の印をつかみました。左右に動かしてください': 'Volume marker grabbed. Drag it left or right.',
  'その位置にはもう印があります': 'There is already a marker there.',
  'テンポを拍 {b} に動かしました': 'Moved the tempo change to beat {b}.',
  '音量の変化を拍 {b} に動かしました': 'Moved the volume change to beat {b}.',
  '1小節の拍数を入れてください': 'Type the beats per measure.',
  '音符（2・4・8・16）を入れてください': 'Type the note value (2, 4, 8 or 16).',
  '拍数は 1〜64 の数で入れてください': 'Beats per measure must be 1 to 64.',
  '音符は 2・4・8・16 のどれかで入れてください': 'The note value must be 2, 4, 8 or 16.',
  '拍子を {n}/{u} にしました': 'Time signature set to {n}/{u}.',
  '印を長押しすると、左右に動かせます。': ' Long-press the marker to drag it.',
  '大きな数字をタップしても変えられます。': ' You can also tap the big numbers to change it.',
  'テンポ': 'Tempo', '拍子': 'Time signature', '音楽の音量': 'Music volume',
  '拍 {b} のテンポです。': 'Tempo at beat {b}.', '拍 {b} から、このテンポに変わります。': 'The tempo changes to this from beat {b}.',
  '最初のテンポなので削除はできません。': "It's the first tempo, so it can't be deleted.",
  '拍 {b} の拍子です。': 'Time signature at beat {b}.', '拍 {b} から、この拍子になります。': 'This time signature starts at beat {b}.',
  '最初の拍子なので削除はできません。': "It's the first time signature, so it can't be deleted.",
  '拍 {b} の音楽の音量です。': 'Music volume at beat {b}.', '拍 {b} から、音楽の音量が変わります。': 'The music volume changes from beat {b}.',
  'テンポは 5〜600 の数で入れてください': 'Enter a tempo from 5 to 600', '音量は 0〜200 の数で入れてください': 'Enter a volume from 0 to 200',
  // v1.13.0：英語でも日本語のまま出ていたメッセージ
  'ほかのブロックと重なるので、その長さにはできません': "Can't resize: it would overlap another block", '再生中は元に戻せません。': "You can't undo while playing.",
  '再生中は置けません。■ で止めてから置いてください。': "You can't place while playing. Press ■ to stop first.", '標準': 'Standard', '読み込み中…': 'Loading…',
  '{g} を読み込めませんでした': "Couldn't load {g}", '押してからトラックをタップすると置けます': 'Tap it, then tap a track to place it', '{n} を試聴': 'Preview {n}',
  '効果音を読み込み中 {d} / {n}': 'Loading sound effects {d} / {n}', '音楽を読み込み中…': 'Loading music…',
  '見つからない ID {n} 件': '{n} missing IDs', '読めなかった音 {n} 件': "{n} sounds couldn't be read", '注意：{list}': 'Note: {list}',
  '新しいリミックスです。下の「GBA」などのタブからミニゲームを選んで置いてください。': 'This is a new remix. Choose a minigame from the tabs below (GBA and others) and place it.',
  '開いています…': 'Opening…', '新しいリミックス': 'New remix',
  '{name}（{size}）。下のボタンで保存します。RHRE fresh でそのまま開けます。': '{name} ({size}). Save it with the button below. It opens as-is in RHRE fresh.',
  '「{f}」が鳴り始める時刻（秒）です。赤い旗をドラッグしても動かせます。': 'When "{f}" starts playing (seconds). You can also drag the red flag.',
  'まだ音楽を選んでいません。先にメニューの「音楽を選ぶ」から選んでください。': 'No music chosen yet. Choose it first with "Choose music" in the menu.',
  '先に音楽を選んでください': 'Choose music first', '秒を数で入れてください': 'Enter the seconds as a number',
  '音を開始できませんでした（状態: {s}）。もう一度 ▶ を押してください。続くときはアプリを閉じて開き直してください。': "Couldn't start the sound (state: {s}). Press ▶ again. If it keeps happening, close and reopen the app.",
  '今のリミックスを閉じて、新しく始めますか？保存していない変更は消えます（自動保存も新しい方に変わります）。': 'Close the current remix and start a new one? Unsaved changes will be lost (the autosave switches to the new one too).',
  '今のリミックスを閉じて、サンプルを開きますか？保存していない変更は消えます。': 'Close the current remix and open the sample? Unsaved changes will be lost.',
  '音楽は選ばれていません': 'No music is selected', '「{f}」を外しますか？': 'Remove "{f}"?',
  '再生開始位置（{from}）から最後まで、{len} を書き出しています…': 'Exporting {len} from the playback start ({from}) to the end…',
  "再生開始位置（緑の旗）が、リミックスの終わりより後にあります。「0 拍目から」を選ぶか、緑の旗を前に動かしてください。": "The playback start (green flag) is after the end of the remix. Choose \"Beat 0\" or move the green flag earlier.",
  "0 拍目から最後まで（{len}）を書き出します。": "Exports {len} from beat 0 to the end.",
  "再生開始位置（{from}）から最後まで（{len}）を書き出します。": "Exports {len} from the playback start ({from}) to the end.",
  "0 拍目から最後まで、{len} を書き出しています…": "Exporting {len} from beat 0 to the end…",
  // テンポの変更を複数選ぶ（v1.28.0）
  "ブロック {n} 個・テンポの変更 {m} 個を選択中": "{n} blocks and {m} tempo changes selected",
  "テンポの変更 {m} 個を選択中": "{m} tempo changes selected",
  "テンポ {n} 個": "Tempo ({n})",
  "選んだテンポの変更：1 個（拍 {a}）": "Selected: 1 tempo change (beat {a})",
  "選んだテンポの変更：{n} 個（拍 {a}〜{b}）": "Selected: {n} tempo changes (beats {a}–{b})",
  "テンポの変更 {n} 個のスウィングを変えました（元に戻すボタンで戻せます）": "Changed the swing of {n} tempo changes (undo to restore)",
  "テンポの変更を {n} 個削除しました（元に戻すボタンで戻せます）": "Deleted {n} tempo changes (undo to restore)",
  // テンポの変更も、削除・複製・コピー・切り取り・貼り付け・動かす・テンポの値をまとめて変える（v1.38.0）
  "最初のテンポは削除できません": "The first tempo can't be deleted",
  "ブロック {n} 個・テンポの変更 {m} 個を削除しました（元に戻すボタンで戻せます）": "Deleted {n} blocks and {m} tempo changes (undo to restore)",
  "ブロック {n} 個・テンポの変更 {m} 個をコピーしました。貼り付ける場所をタップしてください": "Copied {n} blocks and {m} tempo changes. Tap where to paste.",
  "テンポの変更 {m} 個をコピーしました。貼り付ける場所をタップしてください": "Copied {m} tempo changes. Tap where to paste.",
  "0 拍目より前には貼り付けられません": "Can't paste before beat 0",
  "ブロック {n} 個・テンポの変更 {m} 個を貼り付けました": "Pasted {n} blocks and {m} tempo changes",
  "テンポの変更 {m} 個を貼り付けました": "Pasted {m} tempo changes",
  "ブロック {n} 個・テンポの変更 {m} 個を切り取りました。貼り付ける場所をタップしてください": "Cut {n} blocks and {m} tempo changes. Tap where to paste.",
  "テンポの変更 {m} 個を切り取りました。貼り付ける場所をタップしてください": "Cut {m} tempo changes. Tap where to paste.",
  "ブロック {n} 個・テンポの変更 {m} 個を複製しました": "Duplicated {n} blocks and {m} tempo changes",
  "テンポの変更 {m} 個を複製しました": "Duplicated {m} tempo changes",
  "テンポの変更は 0 拍目より後にしか動かせません": "Tempo changes can only be moved after beat 0",
  "テンポの変更 {m} 個を動かしました": "Moved {m} tempo changes",
  "テンポが 5〜600 を越えるので変えられません（♩={b}）": "Can't change it: a tempo would go outside 5–600 (♩={b})",
  "テンポの変更 {n} 個を変えました（元に戻すボタンで戻せます）": "Changed {n} tempo changes (undo to restore)",
  "選んだブロック・テンポの変更を削除": "Delete the selected blocks and tempo changes",
  '書き出しました（{mb} MB）。下のボタンで保存できます。': 'Done ({mb} MB). Save it with the button below.', '書き出しに失敗しました: {e}': 'Export failed: {e}',
  '{n} 個の音声を追加しました。保存した .rhref を RHRE fresh で開くときは、同じファイルを RHRE fresh のカスタム効果音フォルダ「web」に入れてください。':
    'Added {n} audio file(s). To open the saved .rhref in RHRE fresh, put the same files in RHRE fresh\'s custom sounds folder "web".',
  'この音声ファイルは読み込めませんでした': "This audio file couldn't be loaded",
  'データベースを読み込み中…': 'Loading the database…', 'ミニゲームの定義を読み込み中 {d}/{n}（{g}）': 'Loading minigame data {d}/{n} ({g})',
  // 特殊
  'トラックの数は 5〜10 です': 'Tracks: 5 to 10', 'はみ出すブロックがあるので、トラックを減らせません': "Can't remove tracks: some blocks would be cut off",
  // みんなで編集
  // 部屋を作った人だけができること・お願い（v1.16.0）
  'ファイルを開く（部屋のリミックスが入れ替わります）': "Open a file (replaces the room's remix)",
  'サンプルを開く（部屋のリミックスが入れ替わります）': "Open the sample (replaces the room's remix)",
  '新規作成（部屋のリミックスが空になります）': "New (empties the room's remix)",
  'トラックの数を変える': "Change the number of tracks",
  '部屋のリミックスを入れ替える': "Replace the room's remix",
  '部屋のリミックスが、全員の分入れ替わります。よろしいですか？': "The room's remix will be replaced for everyone. Continue?",
  '入れ替える': "Replace",
  '管理者の許可が要ります': "The host's permission is needed",
  '「{action}」は、管理者だけができます。管理者に許可をお願いしますか？': "Only the host can do \"{action}\". Ask the host for permission?",
  'お願いする': "Ask",
  '管理者に許可をお願いしました': "Asked the host for permission",
  '管理者にことわられました': "The host declined",
  '許可されました。もう一度「開く」を押してください': "Permission granted. Press \"Open\" again.",
  '許可されました': "Permission granted",
  '{name}がリミックスを入れ替えました': "{name} replaced the remix",
  '{name}が「{action}」をしたいそうです': "{name} wants to do: {action}",
  '許可する': "Allow",
  // 部屋の名前（v1.15.2）
  '部屋の名前': 'Room name', '部屋の名前（20 文字まで）': 'Room name (up to 20 characters)', '変える': 'Change', '名前を付ける': 'Set name',
  '{title}・{n} 人': '{title} · {n}', '部屋の名前を変えました': 'Room name changed', '部屋の名前が「{name}」になりました': 'The room is now called "{name}"',
  // 新しい機能のお知らせ（v1.15.1）
  'みんなで編集ができるようになりました！': 'You can now edit together!',
  '閉じる': 'Close',
  'みんなで編集': 'Edit together', 'やめる': 'Cancel',
  '部屋に入りました': 'You joined the room', '部屋の曲': "Room's song", '曲 {p}%': 'Song {p}%', '曲を送る': 'Send the song', '送る': 'Send',
  'この曲（{f}）を部屋の人に送ります。送るのは、送ってもよい曲だけにしてください。': 'This song ({f}) will be sent to the people in the room. Only send songs that you are allowed to share.',
  '曲が届きました：{f}': 'Song received: {f}', 'この端末にあります': 'On this device', '受け取っています {p}%': 'Receiving {p}%', '受け取る準備をしています…': 'Getting ready to receive…',
  '曲を持っている人につないでいます…': 'Connecting to someone who has the song…', '曲を持っている人が混んでいるので、順番を待っています…': 'Everyone with the song is busy. Waiting for a turn…',
  '曲を待っています': 'Waiting for the song', 'もう一度受け取る': 'Receive again',
  '曲が届きませんでした。メニューの「音楽を選ぶ」で、同じ曲（{f}）を選んでください': 'The song didn\'t arrive. Choose the same song ({f}) with "Choose music" in the menu.',
  'iCloud の「プライベートリレー」や VPN を使っていると、曲が届かないことがあります。設定の自分の名前 →「iCloud」→「プライベートリレー」で切ってから、「もう一度受け取る」を押してみてください（切っている間は、見ているサイトに IP アドレスが伝わります）。': 'Songs may not arrive while iCloud "Private Relay" or a VPN is on. Turn it off in Settings > your name > "iCloud" > "Private Relay", then press "Receive again" (while it\'s off, sites you visit can see your IP address).',
  '届きませんでした。メニューの「音楽を選ぶ」で、同じ曲を選んでください': 'It didn\'t arrive. Choose the same song with "Choose music" in the menu.',
  'まだありません。メニューの「音楽を選ぶ」で曲を選ぶと、ここから部屋の人に送れます。': 'None yet. Choose a song with "Choose music" in the menu, then you can send it to the room from here.',
  '自分の曲を部屋の曲にする': 'Make my song the room\'s song', '部屋の曲を受け取る': "Get the room's song", '部屋の曲とちがう曲を使っています': "You're using a different song from the room's", 'この曲を部屋の人に送る': 'Send this song to the room', '公開の部屋を作る': 'Create a public room', '公開の部屋をさがす': 'Find public rooms', '公開の部屋': 'Public room', '公開の部屋の一覧': 'Public rooms',
  '公開の部屋は、だれでも一覧から見つけて「入りたい」を押せます。入れるのは、あなたが「入れる」を押した人だけです。': 'Anyone can find a public room in the list and ask to join. Only the people you let in can join.',
  '公開の部屋では、曲や画像を送るために相手の端末と直接つながります。そのため、相手にだいたいの地域や回線の会社が分かることがあります（名前や細かい住所は分かりません）。':
    'In public rooms, devices connect directly to each other to send songs and images. Because of this, others may be able to tell your rough area and internet provider (not your name or exact address).',
  '作る': 'Create', '入れる': 'Let in', 'ことわる': 'Decline', '{name}が入りたがっています': '{name} wants to join', '返事を待っています…': 'Waiting for an answer…',
  '管理者の返事を待っています…': 'Waiting for the host to let you in…', '返事がありませんでした': 'There was no answer',
  '入れませんでした（管理者がことわりました）': "You couldn't join (the host declined)", '部屋から外されました': 'You were removed from the room',
  '公開の部屋 #{num}・{n} 人': 'Public room #{num} · {n}', '公開の部屋 #{num}': 'Public room #{num}',
  'みんなで再生': 'Play together',
  // 自己責任のお願い（v1.27.1）
  "チャットやみんなで編集でのやりとりは、使う人どうしの自己責任でお願いします。作者はチャットの中身を見ておらず、やりとりで起きたトラブルの責任は負えません。名前・住所・連絡先など、自分のことが分かる情報は書かないでください。困った人がいたら、部屋を抜けるか、管理者が外してください。": "Chat and everything else in \"Edit together\" are at your own risk between users. The author doesn't see chat messages and can't take responsibility for trouble between users. Don't write anything that identifies you, such as your name, address or contact details. If someone causes trouble, leave the room or have the host remove them.",
  // 管理者まわり（v1.27.0）
  "音楽の開始位置は管理者だけ": "Only the host moves the music start", "オンにすると、ほかの人は音楽の開始位置（赤い旗）を動かせません。テンポの自動検出でも動きません。": "When on, other people can't move the music start (red flag). Tempo auto-detect won't move it either.", "音楽の開始位置を、管理者だけが動かせるようにしました": "Now only the host can move the music start", "音楽の開始位置を、だれでも動かせるようにしました": "Now anyone can move the music start", "管理者が、音楽の開始位置を動かせないようにしました": "The host made the music start unmovable for others", "音楽の開始位置を、また動かせるようになりました": "You can move the music start again", "音楽の開始位置は、管理者だけが動かせます（管理者の設定）": "Only the host can move the music start (host setting)", "部屋の曲と別のファイルなので、曲の始まりを部屋の曲に合わせました（{s} 秒）": "Your file is different from the room's song, so its start was lined up with the room's song ({s} s)", "部屋の曲と別のファイルを使っています（曲の始まりは部屋の曲に合わせています）": "Using a different file from the room's song (its start is lined up with the room's song)",
  "管理者にする": "Make host", "{name}を管理者にしますか？あなたは管理者ではなくなります（部屋を抜けて戻っても、管理者には戻りません）。": "Make {name} the host? You will no longer be the host (even if you leave and come back).", "あなたが管理者になりました": "You are now the host", "{name}が管理者になりました": "{name} is now the host", "部屋を巻き戻す": "Rewind the room", "巻き戻すのをやめる": "Cancel rewind", "まだ取っておいた中身がありません。編集が始まると、3 分ごとに取っておきます。": "Nothing saved yet. Once people start editing, the room is saved every 3 minutes.", "どのときに戻しますか？部屋の中身（ブロック・テンポなど）が、全員の分戻ります。戻す前の中身も取っておくので、あとでまた戻せます。": "Which point do you want to go back to? The room (blocks, tempo and so on) goes back for everyone. What it was before is saved too, so you can go back again later.", "{m} 分前": "{m} min ago", "1 分以内": "less than a minute ago", "ブロック {n} 個": "{n} blocks", "戻す": "Restore", "部屋の中身を、全員の分「{when}」に戻しますか？": "Take the room back to how it was {when} for everyone?", "部屋を「{when}」の中身に戻しました": "Took the room back to how it was {when}", "{name}が部屋を「{when}」の中身に戻しました": "{name} took the room back to how it was {when}", "外した人": "Removed people", "{name}を戻しました（また入れるようになります）": "Let {name} back in (they can join again)",
  '外す': 'Remove', '{name}を部屋から外しますか？「外した人」の一覧から戻すまで、この端末からはこの部屋に入れなくなります。': "Remove {name} from the room? That device won't be able to join this room until you let them back in from \"Removed people\".",
  '締める（新しい人を入れない）': 'Close (no new people)', '締めるのをやめる': 'Open again',
  'みんなで再生が始まりました。画面をタップすると、途中から入ります': 'Playing together has started. Tap the screen to join in.', 'みんなで再生します': 'Playing together',
  'さがしています…': 'Searching…', '一覧を読み込めませんでした。インターネットにつながっているか確かめてください。': "Couldn't load the list. Check your internet connection.",
  '今は公開の部屋がありません。「部屋を作る」→「公開の部屋」で作れます。': 'There are no public rooms right now. You can make one with "Create a room" → "Public room".', 
  '友だちだけの部屋': 'Friends-only room', 'ほかの画面からこの部屋に入り直したので、こちらは部屋を抜けました': 'You rejoined this room from another screen, so this one left the room.', 'しばらくだれも使わなかったので、部屋を閉じました': 'The room was closed because nobody used it for a while.', '部屋の合言葉：{code}': 'Room code: {code}', 'アプリを開いたら、メニューの「みんなで編集」→「部屋に入る」で、この合言葉を入れてください。': 'After opening the app, enter this code under Menu → "Edit together" → "Join a room".', '公開の部屋を作りました。入りたい人が来たら、画面の上に出ます': 'Public room created. When someone asks to join, it shows at the top of the screen.', '締めています。新しい人は入れません。': 'Closed. New people cannot join.', '一覧に出ています。入りたい人が来たら、画面の上に出ます。': 'Listed. When someone asks to join, it shows at the top of the screen.',
  '部屋にいる人（{n}/{max}）': 'People in the room ({n}/{max})', '管理者の操作': 'Host controls',
  '「みんなで再生」を押すと、全員の端末で、あなたの再生開始（緑の旗）から同時に再生します。': '"Play together" starts playback on everyone\'s device at the same time, from your playback start (green flag).',
  'まず、あなたの名前を決めてください': 'First, choose your name', '名前': 'Name', '次へ': 'Next', '部屋の人に見える名前です。なくても大丈夫です。': 'People in the room will see this name. You can leave it empty.',
  '{name}さん': '{name}', 'どうしますか？': 'What would you like to do?', '部屋に入る': 'Join a room',
  '今のリミックスで部屋を作って、みんなを呼びます': 'Make a room with your current remix and invite people', '友だちの部屋や、公開の部屋に入ります': "Join a friend's room or a public room",
  'どんな部屋にしますか？': 'What kind of room?', '合言葉を知っている人だけが入れます': 'Only people who know the room code can join',
  'だれでも一覧から見つけて「入りたい」を送れます。入れるのは、あなたが許可した人だけです': 'Anyone can find it in the list and ask to join. Only people you allow can join',
  'どの部屋に入りますか？': 'Which room?', '友だちの部屋': "A friend's room", '友だちから聞いた 6 文字の合言葉を入れてください': 'Enter the 6-character room code from your friend',
  '今開いている公開の部屋の一覧から選びます': 'Choose from the public rooms open right now','{n}/{max} 人': '{n}/{max}', '満員': 'Full', '入りたい': 'Ask to join', 'もどる': 'Back', 'もう一度さがす': 'Search again', '部屋を作る': 'Create a room', '入る': 'Join',
  '合言葉': 'Room code', '合言葉を送る': 'Send the room code', '部屋を抜ける': 'Leave the room', '（あなた）': ' (you)', '管理者': 'Host', '名前なし': 'No name',
  'つないでいます…': 'Connecting…', 'つなぎ直しています…': 'Reconnecting…', '部屋 {code}・{n} 人': 'Room {code} · {n}',
  '{name}が入りました': '{name} joined', '{name}が抜けました': '{name} left',
  'その合言葉の部屋は見つかりませんでした': 'No room was found with that code', '部屋がいっぱいです（10 人まで）': 'The room is full (10 people max)',
  'この部屋は締め切られています': 'This room is closed to new people', '部屋がなくなりました': 'The room is gone', '部屋に入れませんでした': "Couldn't join the room",
  '合言葉は 6 文字です（I・O・0・1 は使いません）': 'Room codes have 6 characters (I, O, 0 and 1 are not used)',
  '部屋を作りました。合言葉を送って、友だちを呼びましょう': 'Room created. Send the room code to invite your friends!',
  '部屋にいる間は、ほかのリミックスを開けません。先に「みんなで編集」から部屋を抜けてください。': 'You can\'t open another remix while in a room. Leave the room from "Edit together" first.',
  'ほかの人がこのブロックを消しました': 'Someone else deleted this block', '部屋を抜けました': 'You left the room',
  '部屋に入る前のリミックスに戻りますか？「部屋のリミックスを続ける」を押すと、部屋のリミックスをこのまま編集できますが、入る前のリミックスは消えます。':
    "Go back to the remix you had before joining? If you press \"Keep the room's remix\", you can keep editing the room's remix, but your earlier remix will be deleted.",
  '部屋のリミックスを続ける': "Keep the room's remix", '部屋に入る前のリミックス': "Your remix from before joining", '今のリミックスを続ける': "Keep this remix",
  '部屋に入ったままアプリを閉じたので、入る前のリミックスを取ってあります。そちらに戻りますか？「今のリミックスを続ける」を押すと、取ってあったリミックスは消えます。':
    "The app was closed while you were in a room, so your remix from before joining was kept. Go back to it? If you press \"Keep this remix\", the kept remix will be deleted.",
  '前のリミックスに戻る': 'Go back to my remix', '部屋 {code} に入りますか？': 'Join room {code}?',
  'RHRE Web で一緒にリミックスを作ろう！合言葉：{code}': "Let's make a remix together in RHRE Web! Room code: {code}", 'コピーしました': 'Copied',
  // キーボードの操作（パソコン）
  '左・右に動く（押している間。Shift か {mod} も押すと速い）': 'Move left / right (while held; add Shift or {mod} to go faster)',
  '選んだブロックの音程を上げる・下げる（{mod} も押すと 2 つずつ）': 'Raise / lower the pitch of the selected blocks (add {mod} for 2 at a time)',
  '再生・停止': 'Play / stop', '一時停止・続きから再生': 'Pause / resume', '0 拍目へ・最後のブロックへ': 'Go to beat 0 / the last block',
  '音楽の開始位置（赤い旗）へ': 'Go to the music start (red flag)', '元に戻す・やり直す': 'Undo / redo', 'コピー・切り取り・貼り付け': 'Copy / cut / paste',
  '選んだブロックを削除': 'Delete the selected blocks', 'ブロックを全部選ぶ': 'Select all blocks',
  '選んだブロックより後ろ・前・間のブロックを全部選ぶ（何も選んでいないときは、再生を始める位置から）':
    'Select every block after / before / between the selected blocks (with nothing selected: from the playback start)',
  '新規作成・開く・保存・音声のみ書き出す': 'New / open / save / export audio only',
  '選ぶのをやめる・置くのをやめる・プレゼンテーションモードを終わる': 'Deselect / stop placing / leave presentation mode',
  'クリック': 'Click', 'ドラッグ': 'Drag', 'ホイール': 'Wheel', 'ブロックを選び足す・外す': 'Add / remove a block from the selection',
  '何もない所をドラッグすると、まとめて選ぶ': 'Drag over an empty spot to select several blocks', '左右に動く': 'Move left / right', '拡大・縮小': 'Zoom in / out',
  '{mod}+N・{mod}+T は、ブラウザによってはブラウザの操作（新しいウィンドウ・タブ）が先に動きます。{mod}+R は、ページの再読み込みの代わりに「前を全部選ぶ」になります。プレイモードの間は、J・K・W A S D・矢印キーがボタンになります。':
    '{mod}+N and {mod}+T may open a new window or tab instead, depending on your browser. {mod}+R selects everything before instead of reloading the page. In play mode, J, K, W A S D and the arrow keys are the buttons.',
  '{n} 個を切り取りました。貼り付ける場所をタップしてください': 'Cut {n}. Tap where to paste.',
  // 動画のオプション（v1.19.0）
  "なし": "None",
  "{s} 秒": "{s} s",
  "{n} 拍": "{n} beats",
  "（今の画面と同じ）": "(same as the editor)",
  "再生開始の旗が最後より後ろにあるので、動画を作れません。オプションで「0 拍目」にするか、旗を動かしてください。": "The playback start flag is past the end, so a video can't be made. Choose \"Beat 0\" in Options, or move the flag.",
  "0 拍目から最後までを、プレゼンテーションモードと同じ見た目の動画にします（全部で {d}）。": "Makes a video from beat 0 to the end, looking like presentation mode ({d} in total).",
  "再生開始の旗から最後までを、プレゼンテーションモードと同じ見た目の動画にします（全部で {d}）。": "Makes a video from the playback start flag to the end, looking like presentation mode ({d} in total).",
  "最初に {s} 秒待ってから再生します。": "It waits {s} seconds before playback starts.",
  // 保存したパターン（v1.20.0）
  "保存したパターン": "Stored Patterns",
  "パターンとして保存": "Store as pattern",
  "＋ 選んだブロックを保存": "+ Store selected blocks",
  "ブロックを選んでから「＋ 選んだブロックを保存」を押すと、名前を付けて保存できます（編集バーの「…」の「パターンとして保存」でも）。ほかのリミックスでも置けます。": "Select blocks, then press \"+ Store selected blocks\" to save them with a name (or use \"Store as pattern\" in \"…\" on the edit bar). You can place them in any remix.",
  "名前の変更・削除": "Rename or delete",
  "クリップボード": "Clipboard",
  "コピーしたブロックを貼り付けます": "Paste the blocks you copied",
  "{n} 個のブロック": "{n} blocks",
  "まだ保存したパターンはありません。": "No stored patterns yet.",
  "パターンを編集": "Edit pattern",
  "パターンを保存": "Store a pattern",
  "名前を変えるか、消すことができます。": "You can rename or delete it.",
  "名前を決めて保存します。「保存したパターン」タブから、ほかのリミックスでも置けます。": "Enter a name to save it. You can place it in any remix from the Stored Patterns tab.",
  "パターンの名前": "Pattern name",
  "同じ名前のパターンがもうあります。": "A pattern with that name already exists.",
  "保存": "Save",
  "保存したいブロックを選んでから押してください。": "Select the blocks you want to store first.",
  "名前を「{name}」に変えました": "Renamed to \"{name}\"",
  "「{name}」を保存しました。「保存したパターン」タブから、ほかのリミックスでも置けます。": "Stored \"{name}\". You can place it in any remix from the Stored Patterns tab.",
  "パターンを消す": "Delete a pattern",
  "「{name}」を消しますか？元に戻せません。": "Delete \"{name}\"? This can't be undone.",
  "「{name}」を消しました": "Deleted \"{name}\"",
  "このパターンは読み込めませんでした": "This pattern could not be loaded.",
  "トラックが足りないので置けません（{n} 段使います）": "Not enough tracks to place this (it uses {n}).",
  "アイコン": "Icon",
  "アイコンを選ぶ": "Choose icon",
  "アイコンなし": "No icon",
  "自分のパターンを保存できるようになりました！": "You can now save your own patterns!",
  // まとまり（保存したパターンをまとめて置く）
  "まとまりを解く": "Ungroup",
  "まとまりを解きました。ブロックを 1 つずつ選べます": "Ungrouped. You can now select the blocks one by one.",
  "まとまり（{n} 個）を選択中": "Selected a group ({n} blocks)",
  // 保存したパターンの並べ方
  "名前順": "By name",
  "新しい順": "Newest",
  "古い順": "Oldest",
  "並べ方": "Sort order",
  // マウス・キーの操作（RHRE fresh のパソコン版と同じに。v1.22.3）
  "ホイールで音程を変えます（Tab で音量に切り替え）": "The wheel now changes pitch (Tab switches to volume)",
  "ホイールで音量を変えます（Tab で音程に切り替え）": "The wheel now changes volume (Tab switches to pitch)",
  "右クリック": "Right-click",
  "中クリック": "Middle-click",
  "選んだブロックをパターンとして保存": "Store the selected blocks as a pattern",
  "ホイールで変えるものを、音程と音量で切り替える": "Switch what the wheel changes: pitch or volume",
  "再生を始める位置（緑の旗）を動かす（1 つだけ選んでいる字幕・画像のブロックの上なら、文字の編集・画像を選ぶ）": "Move the playback start (green flag). On the only selected subtitle or image block, edit its text or choose its image",
  "音楽の開始位置（赤い旗）を動かす（Shift で目盛りに合わせない）。ブロックの上なら、そのゲームを一覧で開く": "Move the music start (red flag); hold Shift to ignore the snap. On a block, open its game in the list",
  "何もない所か、選んでいないブロックからドラッグすると、まとめて選ぶ。選んでいるブロックはドラッグで動かせる（下のゲームの一覧まで持っていくと消える）": "Drag from empty space or an unselected block to select an area. Drag selected blocks to move them (drop them on the game list below to delete them)",
  "ブロックを選び足す（ドラッグで選ぶときも）": "Add blocks to the selection (also when selecting by dragging)",
  "ドラッグで選ぶとき、範囲の中の選び方を反転する": "When selecting by dragging, invert the selection inside the area",
  "選んだブロックのコピーを動かす（もとは残る）": "Move a copy of the selected blocks (the originals stay)",
  "選んでいるブロックの音程（Tab で音量）を変える。何も選んでいないときと Shift を押しているときは左右に動く（Shift+{mod} で速く）": "Change the pitch (or volume, with Tab) of the selected blocks. With nothing selected, or with Shift, move left and right (faster with Shift+{mod})",
  // 画面の遅れ（v1.23.0）
  "このブラウザでは遅れを測れません。再生しながら、つまみで合わせてください": "This browser can't measure the delay. Adjust the slider while playing.",
  "{n}ms にしました": "Set to {n} ms",
  // みんなで編集のチャット（v1.24.0）
  "ゆっくり送ってください（10 秒に 5 回まで）": "Please slow down (up to 5 messages every 10 seconds)",
  "まだメッセージはありません": "No messages yet",
  "みんなで編集の部屋にいるとき、チャットに書く（Enter で送る・Esc でやめる）": "In an Edit together room, write in the chat (Enter sends, Esc stops)",
  // ゲームの表示・トラックの後ろのアイコン（v1.24.0）
  "ゲームの表示": "Game display",
  "表示を変える": "Change display",
  "表示：{name}": "Show: {name}",
  "画像あり": "Image set",
  "隠す（フェード）": "Hide (fade)",
  "隠す（すぐ消える）": "Hide (instantly)",
  "RHRE Web だけ": "RHRE Web only",
  "出すゲームを選ぶ": "Choose the game to show",
  // 公開の部屋ができたときの通知（設定）
  "iPhone・iPad では、Safari の共有ボタンから「ホーム画面に追加」した RHRE Web で使えます": "On iPhone and iPad, it works in RHRE Web added to the Home Screen from Safari's Share button",
  "この端末・ブラウザでは通知を使えません": "Notifications aren't available on this device or browser",
  "通知が許可されていません。端末の設定で、RHRE Web の通知を許可してください": "Notifications aren't allowed. Allow notifications for RHRE Web in your device settings",
  "登録しています…": "Registering…",
  "オンにしました。確かめの通知を 1 つ送りました": "Turned on. A test notification was sent",
  "オンにしました": "Turned on",
  "登録できませんでした。ネットにつながっているか確かめて、もう一度試してください": "Couldn't register. Check your internet connection and try again",
  "公開の部屋は、だれでも一覧から見つけて、許可なしですぐ入れます（部屋の画面の「許可なしで入れる」をオフにすると、あなたが許可した人だけになります）。": "Anyone can find a public room in the list and join right away without permission. (Turn off \"Let people in without permission\" on the room screen to allow only people you let in.)",
  "だれでも一覧から見つけて、許可なしですぐ入れます": "Anyone can find it in the list and join right away without permission",
  "公開の部屋を作りました。だれでもすぐ入れます": "Public room created. Anyone can join right away",
  "一覧に出ています。だれでもすぐ入れます。": "Listed. Anyone can join right away.",
  "許可なしで入れる": "Let people in without permission",
  "オンにすると、入りたい人を待たせずに、だれでもすぐ入れます（外した人は入れません）。次に作る公開の部屋も同じになります。": "When on, anyone who wants to join gets in right away without waiting (except people you removed). Public rooms you create next will be the same.",
};

// 画面の言語。v は js/lang/ の訳を直したら上げる（古い訳を保存したままにしないため）
export const LANGS = [
  { code: 'ja', name: '日本語' },
  { code: 'en', name: 'English' },
  { code: 'zh-Hant', name: '繁體中文', v: 54 },
  { code: 'ko', name: '한국어', v: 54 },
  { code: 'es', name: 'Español', v: 54 },
  { code: 'fr', name: 'Français', v: 54 },
  { code: 'de', name: 'Deutsch', v: 54 },
];
const CODES = LANGS.map((l) => l.code);
export const validLang = (l) => (CODES.includes(l) ? l : null);

// 言語を選ぶ画面の見出し（訳を読み込む前に出すので、ここに書く）。[初めて, 言語が増えたとき, その下の説明]
export const PICK_TEXT = {
  ja: ['言語を選んでください', '言語が増えました！', '使う言語を選んでください。'],
  en: ['Choose your language', 'New languages added!', 'Choose the language you want to use.'],
  'zh-Hant': ['請選擇語言', '新增了更多語言！', '請選擇要使用的語言。'],
  ko: ['언어를 선택하세요', '언어가 추가되었어요!', '사용할 언어를 선택하세요.'],
  es: ['Elige tu idioma', '¡Hay nuevos idiomas!', 'Elige el idioma que quieres usar.'],
  fr: ['Choisissez votre langue', 'Nouvelles langues disponibles !', 'Choisissez la langue à utiliser.'],
  de: ['Wähle deine Sprache', 'Neue Sprachen verfügbar!', 'Wähle die Sprache, die du verwenden möchtest.'],
};

// まだ言語を選んでいない人には、ブラウザの言語に近いものを出す（無ければ英語）
export function detectLang() {
  const list = (typeof navigator !== 'undefined' && (navigator.languages?.length ? navigator.languages : [navigator.language])) || [];
  for (const raw of list) {
    const l = String(raw || '').toLowerCase();
    if (l.startsWith('zh')) return 'zh-Hant';
    const base = l.split('-')[0];
    if (CODES.includes(base)) return base;
  }
  return 'en';
}

let lang = 'ja';
let pack = null; // 読み込んだ訳（ja・en 以外）
const packs = new Map();

export function langReady(l) { return l === 'ja' || l === 'en' || packs.has(l); }
export async function loadLang(l) {
  if (langReady(l)) return true;
  const L = LANGS.find((x) => x.code === l);
  if (!L) return false;
  try {
    const m = await import(`./lang/${l}.js?v=${L.v}`);
    packs.set(l, m.default);
    return true;
  } catch (_) { return false; }
}
export function setLang(l) {
  lang = validLang(l) || 'ja';
  pack = packs.get(lang) || null;
}
export function getLang() { return lang; }
export function langPack() { return pack; }

// 英語の文を、今の言語に（訳が無ければ英語のまま）
export function tEn(en) { return en != null && pack?.strings[en] != null ? pack.strings[en] : en; }
function fromJa(ja, en) {
  if (lang === 'ja') return ja;
  if (pack?.ja[ja] != null) return pack.ja[ja];
  return en != null ? tEn(en) : ja;
}

export function t(ja, vars) {
  let s = fromJa(ja, EN[ja]);
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

// 固定の文（HTML）を、元の日本語を覚えておいて切り替える
const STATIC_EN = {
  // v1.38.0：テンポの変更をまとめて変える
  "2 倍": "Double",
  "半分": "Half",
  "数を入れる": "Enter a number",
  "音を聞いて合わせる": "Calibrate by listening",
  'トラックの上下を反転': 'Flip tracks upside down', '自動検出': 'Auto-detect', '動画で書き出す': 'Export video', '更新内容': "What's new", 'アップデートしました！': 'Updated!', '内容を確認': "See what's new", '画面が逆さまなら': 'Upside down?', '上下を入れ替える': 'Flip it', '完了': 'Done',
  '0 拍目から最後までを、プレゼンテーションモードと同じ見た目の動画にします（最初に 2 秒待ってから再生）。': 'Makes a video from beat 0 to the end, looking like presentation mode (it waits 2 seconds before playback starts).',
  '大きさ': 'Size', 'なめらかさ': 'Smoothness', '30 コマ／秒': '30 fps', '60 コマ／秒': '60 fps', '書き出す': 'Export', '動画を保存': 'Save video',
  '0拍目に戻る（再生位置も 0 拍目に）': 'Back to beat 0 (also moves the playback start there)',
  '左へ高速移動（押し続けると流れ続ける）': 'Fast scroll left (hold to keep scrolling)', '右へ高速移動（押し続けると流れ続ける）': 'Fast scroll right (hold to keep scrolling)', '左へ高速移動': 'Fast scroll left', '右へ高速移動': 'Fast scroll right',
  'パーフェクトチャレンジ': 'Perfect Challenge', 'めざせ パーフェクト!': 'Go for a Perfect!', 'パーフェクトチャレンジの切り替え': 'Toggle Perfect Challenge',
  'ホーム画面に追加したアプリや Android アプリでは、一度使ったミニゲームは、ネットにつながっていなくても使えます（最初の 1 回はネットが必要です）': 'In the home screen app or the Android app, minigames you have used once work without an internet connection (the first time needs the internet).',
  'キーボードで遊ぶとき': 'Playing with a keyboard', 'A ボタン': 'A button', 'B ボタン': 'B button', '十字ボタン': '+ Control Pad',
  'タッチ・はじく': 'Touch / flick', 'マウス': 'Mouse', 'マウス（緑の枠の中でクリック・ドラッグ）': 'Mouse (click and drag in the green area)', 'または': 'or',
  'RHRE fresh と同じ配置です。A ボタンは J キーです。A キーは十字の左になるので気をつけてください。': 'Same layout as RHRE fresh. The A button is the J key. Careful: the A key is Left on the + Control Pad.',
  'この案内は、プレイモードの下の段にあるキーの説明を押すと、いつでも見られます。': 'You can open this guide any time by clicking the key list at the bottom of play mode.',
  'キーボードの操作を見る': 'Show keyboard controls',
  'ナイトモード': 'Night Mode', 'ナイトモードをやめる': 'Exit Night Mode', 'ナイトモード挑戦中！': "You're playing in Night Mode!",
  'プレイモード中は編集できません。下の段の「やめる」で戻ってから編集してください。': 'You can\'t edit in play mode. Tap "Exit" at the bottom to go back and edit.',
  'タッチの枠を左へ': 'Touch area to the left', 'タッチの枠を右へ': 'Touch area to the right',
  'ボタンのタイミング調整': 'Button timing offset', 'タッチのタイミング調整': 'Touch timing offset',
  'タッチの枠（タッチ・はじく・スライド）': 'Touch area (tap, flick, slide)',
  'メニュー': 'Menu', '新規作成': 'New', '開く（.rhref）': 'Open (.rhref)', 'サンプルを開く': 'Open sample', '保存（.rhref）': 'Save (.rhref)',
  '音声のみ書き出す': 'Export audio only', '音楽を選ぶ': 'Choose music', '音楽の開始位置': 'Music start position', '音楽を外す': 'Remove music',
  'トラックの数': 'Number of tracks', 'プレゼンテーションモード': 'Presentation mode', '使い方': 'Help', '閉じる': 'Close',
  '決定': 'OK', '削除': 'Delete', 'やめる': 'Cancel', 'OK': 'OK', '設定': 'Settings',
  'ゲーム名': 'Game names', '日本語で表示': 'Show in Japanese', '英語のまま': 'Keep English', '日本語にする': 'Use Japanese',
  // 設定の左のメニュー・メトロノームのプレイやん
  '言語': 'Language', '見た目': 'Appearance', '編集画面': 'Editor', 'メトロノームのプレイやん': 'Play-Yan with the metronome',
  'メトロノームを入れているとき、トラックの上で拍に合わせて跳ねるプレイやんを出すかどうかです。': 'Whether Play-Yan jumps to the beat above the tracks while the metronome is on.',
  'ゲームの名前を日本語で出すかどうかです。画面の言語とは別に選べます。検索は日本語の名前でも英語の名前でもできます。':
    'Whether to show minigame names in Japanese. This is separate from the interface language. Search works with either name.',
  'ゲーム名も日本語にしますか？': 'Show game names in Japanese too?',
  'ゲームの名前を日本語で出せます（例：Karate Man (GBA) → カラテ家 (GBA)）。あとから「設定」の「ゲーム名」でいつでも変えられます。':
    'Minigame names can be shown in Japanese (e.g. Karate Man (GBA) → カラテ家 (GBA)). You can change this any time under "Game names" in Settings.',
  'ミニゲームの言語': 'Minigame language', '画面の言語': 'Interface language', '再生速度': 'Playback speed', 'テーマ': 'Theme',
  'ダーク': 'Dark', 'ブラック': 'Black', 'ライト': 'Light',
  '同じミニゲームで言語ごとに声が違うものは、1つのアイコンにまとめて、ここで選んだ言語を出します。その言語が無いゲームは標準の版を出します。パターン一覧の上のボタンで、ほかの言語にも切り替えられます。':
    'Minigames with per-language voices are grouped into one icon showing the language chosen here (or the default version). Switch languages with the buttons above the pattern list.',
  '再生速度は、テンポと音程の両方が変わります（RHRE fresh と同じ）。WAV の書き出しは常に 1.0 倍です。':
    'Playback speed changes both tempo and pitch (as in RHRE fresh). WAV export always uses 1.0×.',
  'ゲームを選ぶ': 'Choose game', '音楽の開始位置': 'Music start position',
  '曲の始まりを 0 拍目に合わせる': 'Align song start to beat 0', '緑の旗（再生開始位置）に合わせる': 'Align to the green flag',
  '音楽が鳴り始める時刻（秒）です。赤い旗をドラッグしても動かせます。': 'When the music starts (seconds). You can also drag the red flag.',
  '秒': 'sec', '♩=': '♩=', '変化にかける拍数': 'Ramp length (beats)', 'スウィング': 'Swing', '1小節の拍数': 'Beats per measure', '音符': 'Note value',
  'なし': 'None', '軽め': 'Light', '強め': 'Hard', '8分': '8th', '16分': '16th', '%': '%',
  '字幕の文字': 'Subtitle text', 'トラックの数（5〜10）': 'Tracks (5–10)', '保存': 'Save', '.rhref を保存': 'Save .rhref', 'WAVを保存': 'Save WAV',
  '準備中…': 'Loading…', 'リミックスを読み込んでいます。': 'Loading the remix.', '開けませんでした': "Couldn't open",
  'カスタム効果音': 'Custom sounds', '＋ 音声ファイルを追加': '+ Add audio files',
  '■ 終わる': '■ Exit', '▶ 再生': '▶ Play',
  "アイコン": "Icon",
  "アイコンを選ぶ": "Choose icon",
  "アイコンなし": "No icon",
  "オプション": "Options",
  "字幕": "Subtitle",
  "動画のオプション": "Video options",
  "見本の位置": "Preview position",
  "見本を横にドラッグすると動画の中を動けます。2 本指でつまむか、マウスのホイールで拡大・縮小できます。": "Drag the preview sideways to move through the video. Pinch with two fingers or use the mouse wheel to zoom in or out.",
  "始める所": "Start from",
  "0 拍目": "Beat 0",
  "再生開始の旗": "Playback start flag",
  "画面の拡大・縮小": "Zoom",
  "今の画面に合わせる": "Match the editor",
  "最初に待つ時間": "Wait before playback",
  "画面に出すもの": "Show on screen",
  "今のゲーム（左上）": "Current game (top left)",
  "再生位置のテンポ・拍・時間": "Tempo, beat and time at the playhead",
  "ブロックの名前": "Block names",
  "はじめに戻す": "Reset to default",
  'フォント': 'Font', 'この言語の文字は今のままで、英字と数字の形が変わります。': "Your language's own characters stay the same; letters and numbers change.",
  '背景の画像': 'Background image', '画像を選ぶ': 'Choose image', '外す': 'Remove', '表示': 'Fit', '濃さ': 'Strength',
  '画面いっぱい': 'Fill the screen', '全体が見えるように': 'Show the whole image', '背景': 'Background', '線': 'Lines', 'アクセント': 'Accent',
  '終わる': 'Exit', 'このサイトは GoatCounter でアクセス数を数えています。Cookie は使わず、個人を特定する情報は集めません。': 'This site counts visits with GoatCounter. It uses no cookies and collects nothing that identifies you.', '曲を選ぶ': 'Choose a song', 'リミックスに使う曲を選んでください。「＋ 曲を追加」で端末の曲を入れられます。': 'Choose a song for your remix. Add songs from this device with "+ Add songs".',
  '＋ 曲を追加': '+ Add songs', '曲のテンポ': 'Song tempo', 'この曲のテンポ（BPM）を教えてください。': 'What is the tempo (BPM) of this song?', 'テンポがわからない': "I don't know the tempo",
  'テンポを測る': 'Measure the tempo', 'タップ': 'Tap', 'やり直す': 'Reset', 'この BPM にする': 'Use this BPM', '横向きにしてください': 'Please turn your phone sideways',
  'RHRE Web は横向きで使うアプリです。': 'RHRE Web is used in landscape.', 'テンポを測る': 'Measure tempo', 'リミックスを作ってみる': 'Make a remix',
  'ボタンの音': 'Button sound', '鳴らす': 'On', '鳴らさない': 'Off', 'チュートリアル': 'Tutorial', 'チュートリアル': 'Tutorial', 'チュートリアルをやめる': 'Close the tutorial', '戻る': 'Back', '次へ': 'Next', 'はじめる': 'Start',
'プレイモード': 'Play mode', 'プレイモード（ボタンのキューに合わせて押して遊ぶ）': 'Play mode (press along with the input cues)',
  'プレイモード：▶ で再生して、キューに合わせて押してください': 'Play mode: press ▶ and hit the inputs in time.',
  '置くとトラックの一番下に入ります。左上のメニューの「プレイモード」で遊べます': 'Inputs go on the bottom track. Start Play mode from the menu at the top left.',
  'プレイモード': 'Play mode', 'プレイモードをやめる': 'Exit play mode', '✕ やめる': '✕ Exit', 'プレイモードをやめる': 'Exit play mode',
'プレイアロング': 'Playalong', 'タイミング調整': 'Timing offset', 'もう一度': 'Retry',
  '音が遅れて聞こえる（Bluetooth イヤホンなど）ときはプラスにします。パソコンのキーボードでは A＝J、B＝K、十字＝矢印キーです。': 'Use a plus value if the sound reaches you late (Bluetooth earphones etc.). On a keyboard: A = J, B = K, D-pad = arrow keys.',
'ゲーム一覧の高さ': 'Game list height', 'チャットの高さ': 'Chat height', 'ドラッグで高さを変える（ダブルタップで元に戻す）': 'Drag to resize (double-tap to reset)', '保存': 'Save', 'ホーム画面に追加して使ってください': 'Add to your Home Screen to use it', '全画面で使う': 'Use in full screen',
  '全画面で始める': 'Start in full screen', 'アプリとして追加': 'Install as an app', '作業中のリミックスを .rhref で保存': 'Save the current remix as .rhref',
'名前を決めて保存します。RHRE fresh でそのまま開けます。': 'Name it and save. It opens as-is in RHRE fresh.', '名前を変える': 'Rename', '保存するときの .rhref の名前です。': 'The name used when saving the .rhref.',
  '新規作成': 'New', '開く（.rhref）': 'Open (.rhref)', 'サンプルを開く': 'Open sample', '保存（.rhref）': 'Save (.rhref)',
  '音声のみ書き出す': 'Export audio only', '音楽を選ぶ': 'Choose music', '音楽の開始位置': 'Music start position', '音楽を外す': 'Remove music',
  'トラックの数': '☰ Number of tracks', 'プレゼンテーションモード': 'Presentation mode', '使い方': 'Help',
  'テンポ': 'Tempo', '拍子': 'Time signature', '音楽の音量': 'Music volume', 'スウィング': 'Swing', '新規作成': 'New', 'サンプルを開く': 'Open sample', '開く': 'Open', '外す': 'Remove',
  'みんなで編集': 'Edit together', 'キーボードの操作': 'Keyboard shortcuts',
  // 公開の部屋のお知らせ（左上）と、その設定
  '公開の部屋が新しくできました': 'A new public room has opened',
  '公開の部屋のお知らせ': 'Public room notices',
  'だれかが公開の部屋を作ったとき、左上に小さく知らせるかどうかです。': 'Whether to show a small notice in the top-left when someone creates a public room.',
  // まとまりの設定
  "保存したパターンをまとめて置く": "Place stored patterns as a group",
  "オンにすると、保存したパターンを置いたときにブロックがひとまとまりになり、どれか 1 つを押すと全部選ばれます。ばらばらにするときは、編集バーの「…」の「まとまりを解く」を押します。": "When on, a stored pattern you place stays together as a group: tapping any of its blocks selects them all. To break it apart, choose \"Ungroup\" from \"\u2026\" on the edit bar.",
  // 画面の遅れ（設定）
  "画面の遅れ（ワイヤレスイヤホン用）": "Screen delay (for wireless earphones)",
  "ワイヤレスイヤホンなどで音が遅れて聞こえるとき、再生バーやブロックが光る時刻を同じだけ遅らせて、音に合わせます。プレイアロングのボタンの判定は、「プレイアロング」のタイミング調整で合わせます。": "If you hear the sound late (for example with wireless earphones), the playback bar and block flashes are delayed by the same amount to match it. For Playalong button judging, use the timing offsets under Playalong.",
  "自動で合わせる": "Set automatically",
  // みんなで編集のチャット
  'チャット': 'Chat',
  '常識の範囲内で！': 'Use common sense!',
  // 自動検出の強さ（v1.26.0）
  "自動検出の強さ": "Auto-detect strength",
  // 再生位置から合わせる（v1.26.4）
  "合わせ始める所": "Align from",
  "最初から": "The start",
  "再生位置から": "Playback start",
  "テンポの自動検出": "Auto-detect tempo",
  // 音声のみ書き出すの始める所（v1.28.0）
  "0 拍目から": "Beat 0",
  "再生開始位置から": "Playback start",
  // タップで拍を合わせる（v1.29.0）
  "タップで拍を合わせる": "Tap to set beats",
  "元に戻す": "Undo",
  "クリック音": "Click sound",
  "◀ 0.01 秒": "◀ 0.01 s",
  "0.01 秒 ▶": "0.01 s ▶",
  "この拍を消す": "Delete this beat",
  "J・F キー": "J / F keys",
  "直した拍を捨てて閉じますか？": "Discard your beat changes and close?",
  "「決定」を押すまで、テンポは変わりません。": "The tempo doesn't change until you press \"OK\".",
  "捨てて閉じる": "Discard and close",
  "拡大": "Zoom in",
  "縮小": "Zoom out",
  "曲の中の位置": "Position in the song",
  // チャットを別のウィンドウに出す（v1.32.0）
  "チャットを別のウィンドウに出す": "Open chat in a separate window",
  // 前のリミックス（v1.31.0）
  "前のリミックス": "Previous remixes",
  "新規作成・開く・サンプルを開くなどで入れ替わる前のリミックスを、新しい 3 つまで端末に取ってあります。開くと、今のリミックスもここに取っておきます。": "Remixes from before they were replaced by New, Open, Open sample and so on are kept on this device (the newest 3). When you open one, your current remix is kept here too.",
  // 部屋の画像の確認（v1.30.0）
  "画像の確認": "Check images",
  "部屋の人が置いた画像です。許可すると、部屋の全員に見えます。拒否すると、置いた人の画面にだけ出ます。": "These are images placed by people in the room. If you allow one, everyone in the room can see it. If you deny it, it only shows on the screen of the person who placed it.",
  "すべて拒否": "Deny all",
  "すべて許可": "Allow all",
  // テンポの変更をまとめて変える（v1.28.0）
  "テンポの変更をまとめて変える": "Edit tempo changes together",
  "そのまま": "Keep",
  "スウィングは、そのテンポの変更から次のテンポの変更までにかかります。最初のテンポは削除できません。": "Swing applies from each tempo change until the next one. The first tempo can't be deleted.",
  // ゲームの表示・トラックの後ろのアイコン（v1.24.0）
  "ゲームの表示": "Game display",
  "このブロックがある間だけ、プレゼンテーションと動画の左上の「今のゲーム」と、トラックの後ろのアイコンを変えます。音は鳴りません。ブロックが終わると、ふだんの表示に戻ります。": "While this block lasts, it changes the current game shown at the top left in presentation mode and videos, and the icons behind the tracks. It makes no sound. After the block ends, the usual display comes back.",
  "ゲームを選んで出す": "Show a game you choose",
  "名前と画像を決めて出す": "Show your own name and image",
  "隠す（すぐ消える）": "Hide (instantly)",
  "隠す（フェード）": "Hide (fade)",
  "決める": "OK",
  "トラックの後ろにゲームのアイコン": "Game icons behind the tracks",
  "RHRE fresh の「ゲームの境界」と同じです。ゲームが続いている所ごとに、そのゲームのアイコンをトラックの後ろに薄く並べます。": "Same as \"Game boundaries\" in RHRE fresh. For each stretch where a game continues, its icon is shown faintly behind the tracks.",
  // 公開の部屋ができたときの通知（設定）
  "公開の部屋ができたら通知する": "Notify me when a public room opens",
  "アプリを閉じていても、だれかが公開の部屋を作ったときに、この端末に通知します（10 分に 1 回まで）。オンにすると、通知の宛先を RHRE Web の部屋のサーバーに預けます（オフにすると消します）。iPhone・iPad では、ホーム画面に追加した RHRE Web で使えます。": "Sends a notification to this device when someone creates a public room, even when the app is closed (at most once every 10 minutes). Turning it on stores this device's notification address on the RHRE Web room server (it is deleted when you turn it off). On iPhone and iPad, it works in RHRE Web added to the Home Screen.",
};

export function applyStatic(root = document.body) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    if (n.parentElement?.closest('script, style, #list, #gameGrid, #statusText, #toast, #loadMsg, #loadTitle, #helpModal ul, #helpModal p')) continue;
    const raw = n.nodeValue;
    const key = raw.trim();
    if (!key) continue;
    if (n.__ja == null) {
      if (STATIC_EN[key] == null && !Object.values(STATIC_EN).includes(key)) continue;
      n.__ja = STATIC_EN[key] != null ? key : Object.keys(STATIC_EN).find((k) => STATIC_EN[k] === key);
      if (n.__ja == null) continue;
    }
    const target = fromJa(n.__ja, STATIC_EN[n.__ja]);
    n.nodeValue = raw.replace(key, target);
  }
  for (const el of root.querySelectorAll('[title], [aria-label], [placeholder]')) {
    for (const attr of ['title', 'aria-label', 'placeholder']) {
      const v = el.getAttribute(attr);
      if (!v) continue;
      const jaKey = `data-ja-${attr}`;
      if (!el.hasAttribute(jaKey)) el.setAttribute(jaKey, v);
      const ja = el.getAttribute(jaKey);
      const en = STATIC_EN[ja] || EN[ja] || ATTR_EN[ja];
      el.setAttribute(attr, en ? fromJa(ja, en) : ja);
    }
  }
}

const ATTR_EN = {
  "テンポ（BPM）": "Tempo (BPM)",
  'メニュー（新規・開く・保存・音楽など）': 'Menu (new, open, save, music…)', '新規': 'New', '開く（.rhref）': 'Open (.rhref)', '保存（.rhref）': 'Save (.rhref)',
  '元に戻す（Ctrl+Z）': 'Undo (Ctrl+Z)', 'やり直す（Ctrl+Shift+Z）': 'Redo (Ctrl+Shift+Z)', 'メトロノーム': 'Metronome',
  'スナップ（置く・動かす間隔）': 'Snap (placing and moving grid)', '一時停止': 'Pause', '再生（スペース）': 'Play (Space)', '再生': 'Play', '停止': 'Stop', '0拍目に戻る': 'Back to beat 0',
  '全画面': 'Fullscreen', '使い方': 'Help', '設定': 'Settings', '設定の項目': 'Settings sections', 'ゲーム一覧を隠す／出す': 'Show/hide the game list',
  'ミニゲームを検索': 'Search minigames', '検索': 'Search', 'トラック': 'Tracks',
  '再生速度（ダブルタップで 1.0 に戻す）': 'Playback speed (double-tap to reset to 1.0)', '再生速度': 'Playback speed',
  '十字の上': 'D-pad up', '十字の下': 'D-pad down', '十字の左': 'D-pad left', '十字の右': 'D-pad right',
  'プレゼンテーションを終わる': 'Exit presentation', 'ファイル名': 'File name',
  'メッセージ（120 文字まで）': 'Message (up to 120 characters)',
  '出す名前（なくてもよい）': 'Name to show (optional)',
};
