// 언어: 게임 코드는 한국어로 두고, 화면에 나가는 글자를 여기서 바꾼다. 한 줄은 한국어 | English | 日本語
const LANG_TABLE = `
조립식 잡동사니 난투: 잡권|Junk Brawl: Zakken|ガラクタ乱闘: 雑拳
雜拳 잡권|雜拳 Zakken|雜拳 ザッケン
雜拳 잡권 Zakken|雜拳 Zakken|雜拳 ザッケン
책상 서랍을 뒤지는 중|Digging through the desk drawer|机の引き出しを探しています
테이프 자르는 중|Cutting the tape|テープを切っています
이동|Move|移動
좌클릭|Left click|左クリック
우클릭|Right click|右クリック
펀치|Punch|パンチ
킥|Kick|キック
스페이스|Space|スペース
점프|Jump|ジャンプ
잡기, 던지기|Grab, throw|つかむ・投げる
잡기|Grab|つかむ
막기|Block|ガード
앉기|Crouch|しゃがむ
W, 스페이스|W, Space|W, スペース
1:1은 옆에서 보는 고정 화면. W 점프, S 앉기. 앉으면 주먹과 돌려차기가 머리 위로 지나간다.|1 vs 1 uses a fixed side view. W jumps, S crouches. Crouch and punches and roundhouses go over your head.|1対1は横から見る固定画面。Wでジャンプ、Sでしゃがむ。しゃがむとパンチと回し蹴りが頭上を通り過ぎる。
1:1은 옆에서 보는 고정 화면. 스틱 위로 점프, 아래로 앉기. 앉으면 주먹과 돌려차기가 머리 위로 지나간다.|1 vs 1 uses a fixed side view. Stick up jumps, stick down crouches. Crouch and punches and roundhouses go over your head.|1対1は横から見る固定画面。スティック上でジャンプ、下でしゃがむ。しゃがむとパンチと回し蹴りが頭上を通り過ぎる。
Shift + 스페이스|Shift + Space|Shift + スペース
뒤로 회피|Back dodge|後ろ回避
뒤로 훌쩍 물러나며 잠깐 맞지 않는다. 모으던 기도 버리고 피한다.|Hop back and dodge hits for a moment. Works while charging too.|後ろへ飛びのき、一瞬攻撃が当たらない。ため中でも出せる。
콤보 리스트|Combo list|コンボ一覧
고르면 내 파이터가 직접 보여 줍니다. 앞 동작이 나가는 동안 다음 버튼을 누르면 이어집니다.|Pick one and your fighter will show it. Press the next button while a move is still going to chain it.|選ぶと自分のファイターが実演します。技が出ている間に次のボタンを押すとつながります。
기본 콤보|Basic combo|基本コンボ
잽, 스트레이트, 돌려차기. 상대를 옆으로 날린다.|Jab, straight, roundhouse. Knocks the rival away.|ジャブ、ストレート、回し蹴り。相手を吹き飛ばす。
앞차기 띄우기|Front kick launcher|前蹴り打ち上げ
주먹 세 방 뒤 앞차기로 높이 띄운다. 떨어질 때 더 때릴 수 있다.|Three punches, then a front kick that launches high. Hit again on the way down.|パンチ3発から前蹴りで高く浮かせる。落ちてくる所に追撃できる。
네 박자 어퍼|Four-beat uppercut|4拍子アッパー
주먹만 네 번. 마지막 어퍼컷으로 턱을 올려 친다.|Four punches, ending in an uppercut to the chin.|パンチだけ4発。最後はアッパーであごを打ち上げる。
몸통 박치기|Body tackle|体当たり
온몸으로 들이받아 멀리 밀어낸다. 가장자리에서 좋다.|Ram with your whole body. Great near the edge.|全身でぶつかって遠くへ押し出す。端で有効。
다리 걸기|Leg sweep|足払い
낮게 휩쓸어 그 자리에 넘어뜨린다.|A low sweep that drops the rival on the spot.|低く払ってその場に転ばせる。
회오리 차기|Whirlwind kick|竜巻蹴り
킥 세 번. 한 바퀴 돌며 가장 멀리 날린다.|Three kicks. A full spin that knocks the rival farthest.|キック3発。一回転して一番遠くへ飛ばす。
내려찍기|Hammer drop|叩きつけ
킥으로 열고 주먹을 망치처럼 내리꽂는다. 가장 아프다.|Open with a kick, then drop your fist like a hammer. Hurts the most.|キックから拳をハンマーのように振り下ろす。一番痛い。
승천 어퍼|Rising uppercut|昇天アッパー
킥 두 번 뒤 뛰어오르며 친다. 가장 높이 띄운다.|Two kicks, then a leaping uppercut. Launches the highest.|キック2発から跳び上がって打つ。一番高く浮かせる。
좌/우클릭 꾹|Hold click|クリック長押し
기 모으기|Charge|ため攻撃
일시정지|Pause|一時停止
방향키|Arrows|矢印キー
2P 이동|2P move|2P 移動
몸통, 팔, 다리를 골라 800g 안에서 붙이면 완성!|Pick a body, arms and legs. Keep it under 800g!|胴体・腕・脚を選んで800g以内で完成!
인원|Mode|人数
무작위 조립|Random build|おまかせ
난이도|Level|難易度
언어|Language|言語
순위표|Leaderboard|ランキング
싸우기|Fight|たたかう
닫기|Close|閉じる
마지막 라운드에 체력이 가장 많이 남은 10명만 이름이 남습니다.|Only the 10 players with the most health left in the final round stay on the board.|最終ラウンドの残り体力が多い10人だけが名前を残せます。
둘이서 1:1|1 vs 1|1対1
넷이서 난투|4-way brawl|4人乱闘
2:2 팀전|2 vs 2|2対2
고수|Master|達人
보통|Normal|ふつう
어려움|Hard|むずかしい
컴퓨터|Computer|コンピュータ
같은 키보드로|Same keyboard|同じキーボード
몸통|Body|胴体
팔|Arms|腕
다리|Legs|脚
팔@hud|Arm|腕
발@hud|Leg|足
이동 속도|Speed|移動速度
맷집|Toughness|タフさ
펀치 힘|Punch power|パンチ力
펀치 빠르기|Punch speed|パンチ速度
킥 힘|Kick power|キック力
킥 빠르기|Kick speed|キック速度
점프 높이|Jump height|ジャンプ力
팔다리 한계|Limb strength|手足の耐久
이 파이터는 친구가 직접 조립합니다.|Your friend builds this fighter.|このファイターは友だちが組み立てます。
친구가 준비완료를 누르면 시작할 수 있습니다.|You can start once your friend presses Ready.|友だちが準備完了を押すと始められます。
마지막 라운드|Final round|最終ラウンド
싸워!|Fight!|ファイト!
장외!|Ring out!|場外!
시간 종료|Time up|時間切れ
무승부|Draw|引き分け
나|Me|自分
친구|Friend|友だち
상대 팀|Rival team|相手チーム
우리 팀|Our team|味方チーム
우리 편|ally|味方
상대|rival|相手
규칙에서 거절됨|rejected by the rules|ルールで拒否
올리는 중|Uploading|アップロード中
모두의 순위는|The shared leaderboard is on|みんなのランキングは
깃헙 페이지|the GitHub page|GitHubページ
에서 볼 수 있습니다.|.|で見られます。
순위를 불러오는 중입니다.|Loading the leaderboard.|ランキングを読み込んでいます。
순위 저장소에 연결하지 못했습니다. 잠시 뒤 다시 열어 주세요.|Could not reach the leaderboard. Please try again shortly.|ランキングに接続できませんでした。しばらくしてから開いてください。
아직 기록이 없습니다. 이기고 첫 이름을 남기세요!|No records yet. Win and leave the first name!|まだ記録がありません。勝って最初の名前を残そう!
이름은 게임을 하는 모두에게 보입니다.|Names are visible to everyone who plays.|名前はプレイする全員に見えます。
기록은 이 기기에 저장됩니다.|Records are saved on this device.|記録はこの端末に保存されます。
이름 (8자까지)|Name (max 8)|名前 (8文字まで)
순위표에 남길 이름, 8자까지|Name for the leaderboard, up to 8 characters|ランキングに残す名前、8文字まで
이름 남기기|Save name|名前を残す
저장 중|Saving|保存中
다시 시도|Try again|もう一度
그사이 10위 밖으로 밀렸습니다|Someone just pushed you out of the top 10|その間に10位圏外になりました
승리|Victory|勝利
. 친구가 다시 싸우기를 누르면 이어집니다.|. Continues when your friend presses Fight again.|。友だちが「もう一度」を押すと続きます。
조립대로|Back to workbench|組み立て台へ
다시 싸우기|Fight again|もう一度
친구가 잠시 멈췄습니다.|Your friend paused the game.|友だちが一時停止しました。
기다리지 않고 돌아가기|Leave without waiting|待たずに戻る
계속하기|Resume|つづける
소리 끄기|Sound off|サウンドを切る
소리 켜기|Sound on|サウンドを入れる
돌아가기 (조립 화면)|Quit to workbench|組み立て画面に戻る
처음부터 다시|Restart match|最初からやり直す
Esc를 누르면 바로 이어서 싸웁니다.|Press Esc to jump back in.|Escですぐに再開します。
준비 취소|Cancel ready|準備をやめる
준비완료|Ready|準備完了
친구가 조립하는 중|Friend is building|友だちが組み立て中
친구를 기다리는 중|Waiting for friend|友だちを待っています
친구에게 연결하는 중입니다.|Connecting to your friend.|友だちに接続しています。
준비됐습니다. 친구가 싸우기를 누르면 바로 시작합니다.|You're ready. The match starts when your friend presses Fight.|準備できました。友だちが「たたかう」を押すと始まります。
친구 방에 들어왔습니다. 조립을 마치고 준비완료를 누르세요.|You joined your friend's room. Finish your build and press Ready.|友だちの部屋に入りました。組み立てたら準備完了を押してください。
나가기|Leave|退出
초대 끝내기|End invite|招待を終える
초대 링크|Invite link|招待リンク
링크 복사|Copy link|リンクをコピー
링크를 친구에게 보내세요. 셋까지 들어올 수 있고, 로그인은 필요 없습니다.|Send the link to up to three friends. No login needed.|リンクを友だちに送ってください。3人まで入れます。ログインは不要です。
친구가 열고 참가하기를 누를 때까지 이 화면을 켜 두세요.|Keep this screen open until your friend opens it and presses Join.|友だちが開いて「参加」を押すまで、この画面を開いておいてください。
초대 취소|Cancel invite|招待をやめる
친구 초대|Invite|友だち招待
복사됨!|Copied!|コピーしました!
친구가 둘 이상이면 1:1은 고를 수 없습니다.|1 vs 1 is off with two or more friends.|友だちが2人以上のときは1対1を選べません。
친구 대전은 깃헙 페이지에서 열립니다.|Friend matches open on the GitHub page.|友だち対戦はGitHubページで開きます。
친구가 대전에 초대했습니다!|A friend invited you to a match!|友だちから対戦の招待です!
참가하기|Join|参加
링크를 길게 누르거나 Ctrl+C로 복사해 주세요.|Long-press the link or use Ctrl+C to copy it.|リンクを長押しするか、Ctrl+Cでコピーしてください。
친구가 들어왔습니다!|Your friend joined!|友だちが入りました!
친구가 조립대로 돌아갔습니다.|Your friend went back to the workbench.|友だちが組み立て台に戻りました。
초대한 친구의 방을 찾을 수 없습니다. 친구가 초대 화면을 켜 두었는지 확인해 주세요.|Can't find your friend's room. Check that they still have the invite screen open.|友だちの部屋が見つかりません。招待画面が開いているか確認してください。
연결 서버에 닿지 못했습니다. 인터넷을 확인하고 다시 해 주세요.|Can't reach the connection server. Check your internet and try again.|接続サーバーに届きませんでした。インターネットを確認してやり直してください。
방이 꽉 찼습니다. 모두 넷까지 들어갈 수 있습니다.|This room is full. Up to four can play.|部屋が満員です。全部で4人まで入れます。
연결 도구를 불러오지 못했습니다. 인터넷을 확인해 주세요.|Could not load the connection tool. Check your internet.|接続ツールを読み込めませんでした。インターネットを確認してください。
친구가 방에서 나갔습니다.|Your friend left the room.|友だちが部屋を出ました。
친구가 초대를 끝냈습니다.|Your friend ended the invite.|友だちが招待を終えました。
친구와 연결이 끊겼습니다.|Lost the connection to your friend.|友だちとの接続が切れました。
친구에게 연결하지 못했습니다. 다른 와이파이나 데이터로 다시 해 보세요.|Could not connect to your friend. Try another Wi-Fi or mobile data.|友だちに接続できませんでした。別のWi-Fiやモバイル通信で試してください。
친구의 응답을 기다리는 중|Waiting for your friend to respond|友だちの応答を待っています
3D 엔진을 불러오지 못했습니다. 인터넷 연결을 확인하고 새로고침해 주세요.|Could not load the 3D engine. Check your internet and refresh.|3Dエンジンを読み込めませんでした。インターネットを確認して再読み込みしてください。
이 브라우저에서는 WebGL(3D 그래픽)을 쓸 수 없어 게임을 실행할 수 없습니다.|This browser can't use WebGL (3D graphics), so the game can't run.|このブラウザではWebGL(3Dグラフィックス)が使えないため、ゲームを実行できません。
팔이 없어서 못 잡아요|No arms left to grab with|腕がなくてつかめない
놀이터|Playground|公園
축구공이 굴러온다|A soccer ball rolls through|サッカーボールが転がってくる
공 굴러온다!|Ball incoming!|ボールが来るぞ!
거실|Living room|リビング
로봇 청소기가 돌아다닌다|A robot vacuum roams around|ロボット掃除機が走り回る
청소기 터보 모드!|Vacuum turbo mode!|掃除機ターボモード!
교실|Classroom|教室
높이가 다른 책상 네 개|Four desks of different heights|高さの違う4つの机
과자 판|Cracker table|クラッカー台
가장자리부터 부서져 우유에 빠진다|The edges crumble into the milk|端から崩れてミルクに落ちる
가장자리가 부서진다!|The edge is crumbling!|端が崩れるぞ!
피아노|Piano|ピアノ
밟으면 소리 나는 건반|Keys play when you step on them|踏むと音が鳴る鍵盤
종이컵|Paper cup|紙コップ
깃털처럼 가볍고 잘 날아간다. 한 대만 맞아도 구겨진다.|Light as a feather and flies far. One hit crumples it.|羽のように軽くてよく飛ぶ。一発でくしゃくしゃ。
빈 캔|Empty can|空き缶
빠르지만 찌그러지는 소리가 요란하다.|Fast, but it dents loudly.|速いけど、へこむ音がうるさい。
고무 오리|Rubber duck|ゴムのアヒル
맞으면 탱탱 튄다. 바닥에서도 튀어 올라 빨리 일어난다.|Bounces when hit. Springs off the floor and gets up fast.|殴られるとよく弾む。床でも弾んですぐ起きる。
숟가락|Spoon|スプーン
얇아서 맞히기 어렵고 단단하다. 대신 휜다.|Thin, hard to hit and tough. But it bends.|細くて当てにくく硬い。ただし曲がる。
퍼즐 큐브|Puzzle cube|パズルキューブ
무난한 무게. 맞을수록 조각이 어긋난다.|A handy weight. Its pieces slip out of line with every hit.|ほどよい重さ。殴られるほどピースがずれる。
왕건전지|Big battery|単1電池
묵직한 쇳덩이. 때린 쪽 팔이 먼저 상한다.|A heavy lump of metal. The arm that hits it breaks first.|ずっしり鉄の塊。殴った腕のほうが先に傷む。
휴지곽|Tissue box|ティッシュ箱
100장 남은 휴지곽. 푹신하게 충격을 먹는다.|100 tissues left. Soaks up hits softly.|残り100枚。ふんわり衝撃を吸収する。
박스테이프|Packing tape|ガムテープ
80m 새 롤. 가장 튼튼하고 가장 굼뜨다.|A fresh 80m roll. The toughest and the slowest.|新品80m。いちばん丈夫でいちばん鈍い。
빨대 묶음|Straw bundle|ストローの束
빨대 10개. 제일 빠르지만 금방 꺾인다.|Ten straws. The fastest, but they snap in no time.|ストロー10本。最速だけどすぐ折れる。
몽당연필|Stubby pencil|ちび鉛筆
짧고 통통하다. 바짝 붙어 뾰족한 끝으로 찌른다.|Short and chubby. Gets in close and pokes with its sharp tip.|短くて太め。近づいてとがった先で突く。
나무젓가락|Chopsticks|割りばし
가장 길고 가늘다. 멀리서 콕콕 찌른다.|The longest and thinnest. Pokes from far away.|いちばん長くて細い。遠くからつつく。
왕클립 사슬|Paperclip chain|大クリップの鎖
큰 클립 12개. 긴 채찍처럼 늦게 따라와 휘감긴다.|Twelve jumbo clips. Trails behind and lashes like a long whip.|大きなクリップ12個。長いムチのように遅れて絡みつく。
굵은 스프링|Thick spring|太いバネ
때릴 때 1.4배로 늘어난다. 점프도 높다.|Stretches 1.4x when it hits. Jumps high too.|攻撃時に1.4倍伸びる。ジャンプも高い。
왕집게|Binder clip|ダブルクリップ
가장 짧고 옆으로 넓다. 붙으면 무섭게 물어뜯는다.|The shortest and widest. Bites hard up close.|いちばん短くて幅広。近づくと激しくかみつく。
AA 건전지 2개|2 AA batteries|単3電池2本
중간 크기의 묵직한 한 방.|Medium size, heavy punch.|中くらいの大きさで重い一撃。
대형 볼트|Giant bolt|大型ボルト
M16×100. 길고 굵은 쇳덩이. 느리지만 맞으면 날아간다.|M16×100. A long, thick chunk of steel. Slow, but it sends you flying.|M16×100。長くて太い鉄の塊。遅いが当たると吹っ飛ぶ。
나뭇가지|Twig|小枝
조약돌|Pebble|小石
병뚜껑|Bottle cap|ビンのふた
모래삽|Sand shovel|砂場のシャベル
도토리|Acorn|どんぐり
왕구슬|Big marble|大きなビー玉
리모컨|Remote|リモコン
조립 블록|Toy brick|ブロック
열쇠|Key|カギ
머리빗|Comb|くし
주사위|Dice|サイコロ
지우개|Eraser|消しゴム
분필|Chalk|チョーク
15cm 자|15cm ruler|15cm定規
연필깎이|Sharpener|鉛筆削り
붓|Paintbrush|筆
통나무|Log|丸太
바윗돌|Rock|岩
물뿌리개|Watering can|じょうろ
아령|Dumbbell|ダンベル
프라이팬|Frying pan|フライパン
머그컵|Mug|マグカップ
국어사전|Dictionary|国語辞典
보온병|Thermos|水筒
꽉 찬 필통|Stuffed pencil case|パンパンの筆箱
명중!|HIT!|命中!
빠직|CRUNCH|バキッ
퍽|POW|ボカッ
빡|SMACK|バシッ
쾅|BOOM|ドカン
뻥|BAM|ドーン
뻥!|BAM!|ドーン!
쿵|THUD|ドスン
박치기|HEADBUTT|頭突き
따악|WHACK|ガツン
콰앙|KABOOM|ドガーン
빠각|CRACK|バキッ
어어?|WHOA?|おっと?
막음|BLOCK|ガード
구깃|CRUMPLE|クシャッ
찌그덕|CREAK|ベコッ
휘청|WOBBLE|グラッ
찌직|CRACKLE|ミシッ
꺾!|BEND!|グキッ!
뚝!|SNAP!|ポキッ!
챙강!|CLANG!|ガシャン!
뽀각!|CRUNCH!|バキッ!
위잉쾅|VROOOM|ウィーンドカン
`;
// 숫자나 이름이 끼는 문장. $1 은 번역해서, $r1 은 그대로 넣는다. 위에서부터 먼저 맞는 것을 쓴다
const LANG_RULES = [
  [/^([PK]{3,4}) (.+)!$/, '$r1 $2!', '$r1 $2!'],
  [/^(.+) · (우리 편|상대)$/, '$1 · $2', '$1 · $2'],
  [/^\/ (\d+)g, (-?\d+)g 남음$/, '/ $r1g, $r2g left', '/ $r1g、残り$r2g'],
  [/^(\d+)g 초과$/, '$r1g over', '$r1gオーバー'],
  [/^한계량 (\d+)( · 무게는 추정)?$/, m => `Strength ${m[1]}${m[2] ? ' · weight estimated' : ''}`, m => `耐久 ${m[1]}${m[2] ? ' · 重さは推定' : ''}`],
  [/^(.+)[을를] 달면 (\d+)g! (\d+)g을 넘으니 다른 부위를 먼저 가볍게 바꾸세요\.$/, '$1 makes it $r2g! That is over $r3g, so lighten another part first.', '$1を付けると$r2g! $r3gを超えるので、先に他の部位を軽くしてください。'],
  [/^라운드 (\d+)$/, 'Round $r1', 'ラウンド$r1'],
  [/^(.+) 라운드 승리$/, m => (m[1] === '나' ? 'You win' : tr(m[1]) + ' wins') + ' the round', '$1のラウンド勝利'],
  [/^(\d+)연타!$/, '$r1 hits!', '$r1連打!'],
  [/^(\dP) (.+) 장외!$/, '$r1 $2: ring out!', '$r1 $2 場外!'],
  [/^(\dP) (.+) 팔 부러짐!$/, '$r1 $2: arm broken!', '$r1 $2 腕が折れた!'],
  [/^(\dP) (.+) 다리 부러짐!$/, '$r1 $2: leg broken!', '$r1 $2 脚が折れた!'],
  [/^(.+) (\d+)g 획득$/, 'Got: $1, $r2g', '$1 $r2g ゲット'],
  [/^부러진 (.+)$/, 'Broken $1', '折れた$1'],
  [/^친구 (\d)$/, 'Friend $r1', '友だち$r1'],
  [/^친구 (\d)\/3명 참가, (\d)명 준비 완료$/, 'Friends joined: $r1/3, ready: $r2', '友だち$r1/3人参加、$r2人準備完了'],
  [/^(\d+)번 방 참가$/, 'Join room $r1', '部屋$r1に参加'],
  [/^(.+누르세요\.) 장소: (.+)$/, '$1 Stage: $2', '$1 ステージ: $2'],
  [/^올리지 못했습니다 \((.+)\)\. 다시 시도$/, 'Upload failed ($1). Try again', 'アップロード失敗 ($1)。もう一度'],
  [/^저장하지 못했습니다 \((.*)\)$/, 'Could not save ($1)', '保存できませんでした ($1)'],
  [/^이 기기에만 있는 기록 (\d+)개 올리기 \((.+)\)$/, 'Upload $r1 record(s) saved only on this device ($r2)', 'この端末だけの記録$r1件をアップロード ($r2)'],
  [/^남은 체력 (\d+)%$/, 'Health left $r1%', '残り体力 $r1%'],
  [/^남은 체력 (\d+)%, (\d+)위!$/, 'Health left $r1%, rank $r2!', '残り体力 $r1%、$r2位!'],
  [/^남은 체력 (\d+)%\. 10위는 (\d+)%$/, 'Health left $r1%. 10th place has $r2%', '残り体力 $r1%。10位は$r2%'],
  [/^남은 체력 (\d+)%, 이름을 남겼습니다$/, 'Health left $r1%, name saved', '残り体力 $r1%、名前を残しました'],
  [/^남은 체력 (\d+)%\. 순위 저장소에 연결하지 못했습니다$/, 'Health left $r1%. Could not reach the leaderboard', '残り体力 $r1%。ランキングに接続できませんでした'],
  [/^(.+?): (.+) \+ (.+) 팔 \+ (.+) 다리, (\d+)g(\. .+)?$/, '$1: $2 + $3 arms + $4 legs, $r5g$6', '$1: $2 + 腕 $3 + 脚 $4、$r5g$6'],
  [/^([^:]+): (.+)$/, '$1: $2', '$1: $2'],
  [/^(.+) (\d+)g$/, '$1 $r2g', '$1 $r2g'],
  [/^([^,]+), ([^,]+)$/, '$1, $2', '$1、$2'],
];
const LANGS = { ko: '한국어', en: 'English', ja: '日本語' }, HAN = /[가-힣]/, LDICT = { en: new Map(), ja: new Map() };
for (const l of LANG_TABLE.trim().split('\n')) { const [k, e, j] = l.split('|'); LDICT.en.set(k, e); LDICT.ja.set(k, j); }
let LANG = 'ko';
function tr(s) {
  if (LANG === 'ko' || !HAN.test(s)) return s; const k = s.trim(), D = LDICT[LANG]; let o = D.get(k);
  if (o === undefined) for (const [re, en, ja] of LANG_RULES) { const m = re.exec(k); if (!m) continue; const t = LANG === 'en' ? en : ja; o = typeof t === 'function' ? t(m) : t.replace(/\$(r?)(\d)/g, (_, r, i) => { const v = m[i] || ''; return r ? v : tr(v); }); break; }
  return o === undefined ? s : s.replace(k, () => o);
}
// 화면 글자가 생기거나 바뀌면 그리기 전에 번역한다. data-raw 안쪽(사람이 지은 이름)은 건드리지 않는다
const Lang = (() => {
  const src = new WeakMap(), AT = ['placeholder', 'aria-label'];
  const one = (n, get, set, key, hud) => { const now = get(), r = src.get(n) || {}, e = r[key]; const from = e && e.out === now ? e.from : now; let out = from; if (HAN.test(from)) { out = hud ? tr(from + '@hud') : tr(from); if (hud && out === from + '@hud') out = tr(from); } if (e || out !== from) { r[key] = { from, out }; src.set(n, r); } if (out !== now) set(out); };
  const text = n => { const p = n.parentElement; if (p && !p.closest('[data-raw],script,style')) one(n, () => n.data, v => { n.data = v; }, 'text', !!p.closest('.lm')); };
  const attrs = e => { for (const a of AT) if (e.hasAttribute(a)) one(e, () => e.getAttribute(a), v => e.setAttribute(a, v), a); };
  const walk = n => { if (n.nodeType === 3) return text(n); if (n.nodeType !== 1) return; attrs(n); for (const c of n.childNodes) walk(c); };
  const all = () => { document.documentElement.lang = LANG; document.title = tr('雜拳 잡권'); walk(document.body); };
  const set = l => { if (!LANGS[l]) return; LANG = l; all(); };
  let l = ''; try { l = localStorage.getItem('zakken-lang'); } catch (e) {} if (!LANGS[l]) { const n = (navigator.language || 'ko').slice(0, 2).toLowerCase(); l = LANGS[n] ? n : 'en'; }
  const pick = document.getElementById('lang'); pick.innerHTML = Object.entries(LANGS).map(([k, v]) => `<option value="${k}">${v}</option>`).join(''); pick.dataset.raw = ''; pick.value = l; set(l);
  pick.addEventListener('change', () => { try { localStorage.setItem('zakken-lang', pick.value); } catch (e) {} set(pick.value); pick.blur(); });
  new MutationObserver(M => { for (const m of M) if (m.type === 'childList') m.addedNodes.forEach(walk); else if (m.type === 'attributes') attrs(m.target); else text(m.target); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: AT });
  return { set };
})();
