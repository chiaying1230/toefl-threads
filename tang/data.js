// 唐詩英文 Tang Poems in English — quiz data, one entry per published episode.
// Source of truth for the poem text / English lines: tang_poetry_claude_handoff (poem.json, video captions).
// Translations and explainers are toEfu's own; no third-party translations or modern commentary.
window.TANG_EPISODES = [
  {
    ep: 1,
    slug: "jing-ye-si",
    title: "靜夜思",
    author: "李白",
    authorEn: "Li Bai",
    titleEn: "Thoughts on a Quiet Night",
    lines: [
      { zh: "床前明月光", en: "Moonlight shines beside my bed.", audio: "audio/ep01-line1.mp3" },
      { zh: "疑是地上霜", en: "Could it be frost upon the floor?", audio: "audio/ep01-line2.mp3" },
      { zh: "舉頭望明月", en: "I lift my eyes toward the moon.", audio: "audio/ep01-line3.mp3" },
      { zh: "低頭思故鄉", en: "I lower my head and think of home.", audio: "audio/ep01-line4.mp3" }
    ],
    explainer: {
      en: "Li Bai was far from home. Moonlight looked like frost, so he looked up at the moon and felt homesick.",
      zh: "李白離家很遠。月光看起來像霜，他抬頭望月，想家了。",
      audio: "audio/ep01-explainer.mp3"
    },
    words: {
      moonlight: { pos: "n.", zh: "月光", ex: "Moonlight shines beside my bed.", exZh: "床前明月光" },
      frost: { pos: "n.", zh: "霜", ex: "Could it be frost upon the floor?", exZh: "疑是地上霜" },
      lift: { pos: "v.", zh: "抬起；舉起", ex: "I lift my eyes toward the moon.", exZh: "舉頭望明月" },
      lower: { pos: "v.", zh: "放低；低下", ex: "I lower my head and think of home.", exZh: "低頭思故鄉" },
      homesick: { pos: "adj.", zh: "想家的", ex: "He looked up at the moon and felt homesick.", exZh: "他抬頭望月，想家了。" }
    },
    questions: [
      { type: "en2zh", word: "frost", prompt: "frost", options: ["霜", "霧", "雪", "露水"], answer: "霜" },
      { type: "zh2en", word: "homesick", prompt: "想家的", options: ["homesick", "homeless", "homework", "handsome"], answer: "homesick" },
      { type: "cloze", word: "lift", prompt: "I ___ my eyes toward the moon.", hint: "舉頭望明月", options: ["lift", "close", "wash", "lose"], answer: "lift" },
      { type: "cloze", word: "lower", prompt: "I ___ my head and think of home.", hint: "低頭思故鄉", options: ["lower", "lift", "shake", "fill"], answer: "lower" },
      { type: "listen", word: "moonlight", audio: "audio/ep01-line1.mp3", prompt: "聽一句詩，選出你聽到的單字", options: ["moonlight", "midnight", "sunlight", "candlelight"], answer: "moonlight" }
    ]
  },
  {
    ep: 2,
    slug: "feng-qiao-ye-bo",
    title: "楓橋夜泊",
    author: "張繼",
    authorEn: "Zhang Ji",
    titleEn: "Night Mooring at Maple Bridge",
    lines: [
      { zh: "月落烏啼霜滿天", en: "Moon sets. Crows cry. Frost fills the sky.", audio: "audio/ep02-line1.mp3" },
      { zh: "江楓漁火對愁眠", en: "Maples, fishing lights; I cannot sleep.", audio: "audio/ep02-line2.mp3" },
      { zh: "姑蘇城外寒山寺", en: "Hanshan Temple stands outside Suzhou.", audio: "audio/ep02-line3.mp3" },
      { zh: "夜半鐘聲到客船", en: "At midnight, its bell reaches my boat.", audio: "audio/ep02-line4.mp3" }
    ],
    explainer: {
      en: "Zhang Ji lay awake on a boat near Suzhou. Cold, alone and sad, he heard a temple bell ring at midnight.",
      zh: "張繼在蘇州附近的船上，睡不著。又冷、又孤單、又憂愁，半夜裡他聽見寺裡的鐘聲。",
      audio: "audio/ep02-explainer.mp3"
    },
    words: {
      crow: { pos: "n.", zh: "烏鴉", ex: "Moon sets. Crows cry. Frost fills the sky.", exZh: "月落烏啼霜滿天" },
      maple: { pos: "n.", zh: "楓樹", ex: "Maples, fishing lights; I cannot sleep.", exZh: "江楓漁火對愁眠" },
      temple: { pos: "n.", zh: "寺廟", ex: "Hanshan Temple stands outside Suzhou.", exZh: "姑蘇城外寒山寺" },
      midnight: { pos: "n.", zh: "半夜", ex: "At midnight, its bell reaches my boat.", exZh: "夜半鐘聲到客船" },
      awake: { pos: "adj.", zh: "醒著的", ex: "Zhang Ji lay awake on a boat near Suzhou.", exZh: "張繼在蘇州附近的船上，睡不著。" }
    },
    questions: [
      { type: "en2zh", word: "maple", prompt: "maple", options: ["楓樹", "柳樹", "松樹", "竹子"], answer: "楓樹" },
      { type: "zh2en", word: "awake", prompt: "醒著的", options: ["awake", "aware", "away", "asleep"], answer: "awake" },
      { type: "cloze", word: "crow", prompt: "Moon sets. ___ cry. Frost fills the sky.", hint: "月落烏啼霜滿天", options: ["Crows", "Cows", "Clouds", "Crowds"], answer: "Crows" },
      { type: "cloze", word: "midnight", prompt: "At ___, its bell reaches my boat.", hint: "夜半鐘聲到客船", options: ["midnight", "morning", "noon", "sunset"], answer: "midnight" },
      { type: "listen", word: "temple", audio: "audio/ep02-line3.mp3", prompt: "聽一句詩，選出你聽到的單字", options: ["temple", "table", "tunnel", "simple"], answer: "temple" }
    ]
  },
  {
    ep: 3,
    slug: "jiang-xue",
    title: "江雪",
    author: "柳宗元",
    authorEn: "Liu Zongyuan",
    titleEn: "River Snow",
    lines: [
      { zh: "千山鳥飛絕", en: "Across a thousand peaks, no birds fly.", audio: "audio/ep03-line1.mp3" },
      { zh: "萬逕人蹤滅", en: "On every path, all human tracks are gone.", audio: "audio/ep03-line2.mp3" },
      { zh: "孤舟蓑笠翁", en: "Lone boat. Old man in straw cape and hat.", audio: "audio/ep03-line3.mp3" },
      { zh: "獨釣寒江雪", en: "Alone, he fishes a cold river in snow.", audio: "audio/ep03-line4.mp3" }
    ],
    explainer: {
      en: "Liu Zongyuan wrote this poem in exile. Snow covers every mountain and path, but one old man still fishes alone.",
      zh: "柳宗元被貶到遠方時，寫下這首詩。大雪覆蓋每座山、每條路，卻有一位老翁，仍獨自釣魚。",
      audio: "audio/ep03-explainer.mp3"
    },
    words: {
      peak: { pos: "n.", zh: "山峰", ex: "Across a thousand peaks, no birds fly.", exZh: "千山鳥飛絕" },
      path: { pos: "n.", zh: "小路", ex: "On every path, all human tracks are gone.", exZh: "萬逕人蹤滅" },
      tracks: { pos: "n.", zh: "足跡；痕跡", ex: "On every path, all human tracks are gone.", exZh: "萬逕人蹤滅" },
      alone: { pos: "adv.", zh: "獨自", ex: "Alone, he fishes a cold river in snow.", exZh: "獨釣寒江雪" },
      exile: { pos: "n.", zh: "流放；被貶到遠方", ex: "Liu Zongyuan wrote this poem in exile.", exZh: "柳宗元被貶到遠方時，寫下這首詩。" }
    },
    questions: [
      { type: "en2zh", word: "peak", prompt: "peak", options: ["山峰", "山谷", "河岸", "森林"], answer: "山峰" },
      { type: "zh2en", word: "exile", prompt: "流放；被貶到遠方", options: ["exile", "exit", "excite", "explain"], answer: "exile" },
      { type: "cloze", word: "path", prompt: "On every ___, all human tracks are gone.", hint: "萬逕人蹤滅", options: ["path", "peak", "boat", "roof"], answer: "path" },
      { type: "cloze", word: "alone", prompt: "___, he fishes a cold river in snow.", hint: "獨釣寒江雪", options: ["Alone", "Along", "Asleep", "Afraid"], answer: "Alone" },
      { type: "listen", word: "tracks", audio: "audio/ep03-line2.mp3", prompt: "聽一句詩，選出你聽到的單字", options: ["tracks", "trucks", "tricks", "trains"], answer: "tracks" }
    ]
  },
  {
    ep: 4,
    slug: "chun-xiao",
    title: "春曉",
    author: "孟浩然",
    authorEn: "Meng Haoran",
    titleEn: "Spring Dawn",
    lines: [
      { zh: "春眠不覺曉", en: "I sleep through dawn in spring.", audio: "audio/ep04-line1.mp3" },
      { zh: "處處聞啼鳥", en: "All around, I hear the birds sing.", audio: "audio/ep04-line2.mp3" },
      { zh: "夜來風雨聲", en: "Last night brought wind and rain.", audio: "audio/ep04-line3.mp3" },
      { zh: "花落知多少", en: "How many flowers fell? Who can say?", audio: "audio/ep04-line4.mp3" }
    ],
    explainer: {
      en: "On a spring morning, birds sing everywhere. Last night's wind and rain knocked many flowers down. Spring is beautiful, but short.",
      zh: "春天的早晨，到處是鳥叫。昨夜的風雨，打落了許多花。春天很美，卻很短暫。",
      audio: "audio/ep04-explainer.mp3"
    },
    words: {
      dawn: { pos: "n.", zh: "黎明；天剛亮", ex: "I sleep through dawn in spring.", exZh: "春眠不覺曉" },
      around: { pos: "adv.", zh: "四處；周圍", ex: "All around, I hear the birds sing.", exZh: "處處聞啼鳥" },
      wind: { pos: "n.", zh: "風", ex: "Last night brought wind and rain.", exZh: "夜來風雨聲" },
      fell: { pos: "v.", zh: "落下（fall 的過去式）", ex: "How many flowers fell? Who can say?", exZh: "花落知多少" },
      "knock down": { pos: "v.", zh: "打落；擊倒", ex: "Last night's wind and rain knocked many flowers down.", exZh: "昨夜的風雨，打落了許多花。" }
    },
    questions: [
      { type: "en2zh", word: "dawn", prompt: "dawn", options: ["黎明", "黃昏", "午夜", "中午"], answer: "黎明" },
      { type: "zh2en", word: "wind", prompt: "風", options: ["wind", "window", "wine", "wing"], answer: "wind" },
      { type: "cloze", word: "fell", prompt: "How many flowers ___? Who can say?", hint: "花落知多少", options: ["fell", "fill", "feel", "fly"], answer: "fell" },
      { type: "cloze", word: "around", prompt: "All ___, I hear the birds sing.", hint: "處處聞啼鳥", options: ["around", "alone", "about", "above"], answer: "around" },
      { type: "listen", word: "dawn", audio: "audio/ep04-line1.mp3", prompt: "聽一句詩，選出你聽到的單字", options: ["dawn", "down", "town", "dark"], answer: "dawn" }
    ]
  },
  {
    ep: 5,
    slug: "deng-guan-que-lou",
    title: "登鸛雀樓",
    author: "王之渙",
    authorEn: "Wang Zhihuan",
    titleEn: "Climbing Stork Tower",
    lines: [
      { zh: "白日依山盡", en: "The sun sinks behind the mountains.", audio: "audio/ep05-line1.mp3" },
      { zh: "黃河入海流", en: "The Yellow River flows toward the sea.", audio: "audio/ep05-line2.mp3" },
      { zh: "欲窮千里目", en: "To see a thousand miles away,", audio: "audio/ep05-line3.mp3" },
      { zh: "更上一層樓", en: "Go up one more level of the tower.", audio: "audio/ep05-line4.mp3" }
    ],
    explainer: {
      en: "The sun sets and the river runs to the sea. To see farther, climb higher. Keep going, one more step at a time.",
      zh: "太陽西沉，河水流向大海。想看得更遠，就要爬得更高。繼續往前，一次多走一步。",
      audio: "audio/ep05-explainer.mp3"
    },
    words: {
      sink: { pos: "v.", zh: "下沉；落下", ex: "The sun sinks behind the mountains.", exZh: "白日依山盡" },
      flow: { pos: "v.", zh: "流動", ex: "The Yellow River flows toward the sea.", exZh: "黃河入海流" },
      thousand: { pos: "num.", zh: "一千", ex: "To see a thousand miles away,", exZh: "欲窮千里目" },
      level: { pos: "n.", zh: "層；樓層", ex: "Go up one more level of the tower.", exZh: "更上一層樓" },
      farther: { pos: "adv.", zh: "更遠地", ex: "To see farther, climb higher.", exZh: "想看得更遠，就要爬得更高。" }
    },
    questions: [
      { type: "en2zh", word: "sink", prompt: "sink", options: ["下沉", "升起", "照亮", "游泳"], answer: "下沉" },
      { type: "zh2en", word: "farther", prompt: "更遠地", options: ["farther", "father", "faster", "fatter"], answer: "farther" },
      { type: "cloze", word: "flow", prompt: "The Yellow River ___ toward the sea.", hint: "黃河入海流", options: ["flows", "flies", "falls", "fills"], answer: "flows" },
      { type: "cloze", word: "level", prompt: "Go up one more ___ of the tower.", hint: "更上一層樓", options: ["level", "lesson", "letter", "label"], answer: "level" },
      { type: "listen", word: "thousand", audio: "audio/ep05-line3.mp3", prompt: "聽一句詩，選出你聽到的單字", options: ["thousand", "thunder", "hundred", "thirty"], answer: "thousand" }
    ]
  },
  {
    ep: 6,
    slug: "xiang-si",
    title: "相思",
    author: "王維",
    authorEn: "Wang Wei",
    titleEn: "Longing",
    lines: [
      { zh: "紅豆生南國", en: "Red seeds grow in the southern lands.", audio: "audio/ep06-line1.mp3" },
      { zh: "春來發幾枝", en: "How many new shoots come with spring?", audio: "audio/ep06-line2.mp3" },
      { zh: "願君多採擷", en: "Please gather more of these red seeds.", audio: "audio/ep06-line3.mp3" },
      { zh: "此物最相思", en: "They speak most deeply of longing.", audio: "audio/ep06-line4.mp3" }
    ],
    explainer: {
      en: "Red seeds are a symbol of missing someone. The poet asks his friend to pick many. Each one says, \"I miss you.\"",
      zh: "紅豆是想念的象徵。詩人請朋友多摘一些。每一顆都在說「我想你」。",
      audio: "audio/ep06-explainer.mp3"
    },
    words: {
      southern: { pos: "adj.", zh: "南方的", ex: "Red seeds grow in the southern lands.", exZh: "紅豆生南國" },
      shoot: { pos: "n.", zh: "嫩芽；新枝", ex: "How many new shoots come with spring?", exZh: "春來發幾枝" },
      gather: { pos: "v.", zh: "採集；收集", ex: "Please gather more of these red seeds.", exZh: "願君多採擷" },
      longing: { pos: "n.", zh: "渴望；思念", ex: "They speak most deeply of longing.", exZh: "此物最相思" },
      symbol: { pos: "n.", zh: "象徵", ex: "Red seeds are a symbol of missing someone.", exZh: "紅豆是想念的象徵。" }
    },
    questions: [
      { type: "en2zh", word: "gather", prompt: "gather", options: ["採集", "丟棄", "種植", "煮熟"], answer: "採集" },
      { type: "zh2en", word: "symbol", prompt: "象徵", options: ["symbol", "simple", "signal", "single"], answer: "symbol" },
      { type: "cloze", word: "shoot", prompt: "How many new ___ come with spring?", hint: "春來發幾枝", options: ["shoots", "shoes", "shouts", "sheets"], answer: "shoots" },
      { type: "cloze", word: "southern", prompt: "Red seeds grow in the ___ lands.", hint: "紅豆生南國", options: ["southern", "northern", "modern", "hidden"], answer: "southern" },
      { type: "listen", word: "longing", audio: "audio/ep06-line4.mp3", prompt: "聽一句詩，選出你聽到的單字", options: ["longing", "belonging", "lightning", "morning"], answer: "longing" }
    ]
  },
  {
    ep: 7,
    slug: "yong-e",
    title: "詠鵝",
    author: "駱賓王",
    authorEn: "Luo Binwang",
    titleEn: "Ode to the Goose",
    lines: [
      { zh: "鵝，鵝，鵝", en: "Goose, goose, goose!", audio: "audio/ep07-line1.mp3" },
      { zh: "曲項向天歌", en: "You lift your curved neck and sing.", audio: "audio/ep07-line2.mp3" },
      { zh: "白毛浮綠水", en: "White feathers float on green water.", audio: "audio/ep07-line3.mp3" },
      { zh: "紅掌撥清波", en: "Red feet paddle through clear ripples.", audio: "audio/ep07-line4.mp3" }
    ],
    explainer: {
      en: "Luo Binwang is said to have written this at age seven. He watched a goose and painted it with words.",
      zh: "相傳駱賓王七歲寫下這首詩。他看著一隻鵝，用文字把牠畫了出來。",
      audio: "audio/ep07-explainer.mp3"
    },
    words: {
      curved: { pos: "adj.", zh: "彎曲的", ex: "You lift your curved neck and sing.", exZh: "曲項向天歌" },
      feather: { pos: "n.", zh: "羽毛", ex: "White feathers float on green water.", exZh: "白毛浮綠水" },
      float: { pos: "v.", zh: "漂浮", ex: "White feathers float on green water.", exZh: "白毛浮綠水" },
      paddle: { pos: "v.", zh: "划水", ex: "Red feet paddle through clear ripples.", exZh: "紅掌撥清波" },
      ripple: { pos: "n.", zh: "漣漪", ex: "Red feet paddle through clear ripples.", exZh: "紅掌撥清波" }
    },
    questions: [
      { type: "en2zh", word: "float", prompt: "float", options: ["漂浮", "沉沒", "燃燒", "折斷"], answer: "漂浮" },
      { type: "zh2en", word: "feather", prompt: "羽毛", options: ["feather", "father", "further", "weather"], answer: "feather" },
      { type: "cloze", word: "curved", prompt: "You lift your ___ neck and sing.", hint: "曲項向天歌", options: ["curved", "carved", "cured", "crowded"], answer: "curved" },
      { type: "cloze", word: "paddle", prompt: "Red feet ___ through clear ripples.", hint: "紅掌撥清波", options: ["paddle", "puddle", "peddle", "pedal"], answer: "paddle" },
      { type: "listen", word: "ripple", audio: "audio/ep07-line4.mp3", prompt: "聽一句詩，選出你聽到的單字", options: ["ripples", "riddles", "rivals", "raffles"], answer: "ripples" }
    ]
  },
  {
    ep: 8,
    slug: "xun-yin-zhe-bu-yu",
    title: "尋隱者不遇",
    author: "賈島",
    authorEn: "Jia Dao",
    titleEn: "Visiting a Hermit",
    lines: [
      { zh: "松下問童子", en: "Beneath a pine, I ask a boy.", audio: "audio/ep08-line1.mp3" },
      { zh: "言師採藥去", en: "His master has gone to gather herbs.", audio: "audio/ep08-line2.mp3" },
      { zh: "只在此山中", en: "He is somewhere on this mountain.", audio: "audio/ep08-line3.mp3" },
      { zh: "雲深不知處", en: "Clouds run deep; the boy knows not where.", audio: "audio/ep08-line4.mp3" }
    ],
    explainer: {
      en: "The poet climbs far to visit a hermit, but never meets him. Only the deep clouds know where he is.",
      zh: "詩人遠道上山拜訪隱者，卻沒見到他。只有深深的白雲知道他在哪裡。",
      audio: "audio/ep08-explainer.mp3"
    },
    words: {
      beneath: { pos: "prep.", zh: "在…之下", ex: "Beneath a pine, I ask a boy.", exZh: "松下問童子" },
      master: { pos: "n.", zh: "師父", ex: "His master has gone to gather herbs.", exZh: "言師採藥去" },
      herb: { pos: "n.", zh: "草藥", ex: "His master has gone to gather herbs.", exZh: "言師採藥去" },
      somewhere: { pos: "adv.", zh: "某處", ex: "He is somewhere on this mountain.", exZh: "只在此山中" },
      hermit: { pos: "n.", zh: "隱士", ex: "The poet climbs far to visit a hermit, but never meets him.", exZh: "詩人遠道上山拜訪隱者，卻沒見到他。" }
    },
    questions: [
      { type: "en2zh", word: "herb", prompt: "herb", options: ["草藥", "花瓣", "樹根", "石頭"], answer: "草藥" },
      { type: "zh2en", word: "hermit", prompt: "隱士", options: ["hermit", "helmet", "permit", "summit"], answer: "hermit" },
      { type: "cloze", word: "beneath", prompt: "___ a pine, I ask a boy.", hint: "松下問童子", options: ["Beneath", "Become", "Believe", "Benefit"], answer: "Beneath" },
      { type: "cloze", word: "master", prompt: "His ___ has gone to gather herbs.", hint: "言師採藥去", options: ["master", "monster", "mattress", "muster"], answer: "master" },
      { type: "listen", word: "somewhere", audio: "audio/ep08-line3.mp3", prompt: "聽一句詩，選出你聽到的單字", options: ["somewhere", "somehow", "sometimes", "summer"], answer: "somewhere" }
    ]
  },
  {
    ep: 9,
    slug: "shan-xing",
    title: "山行",
    author: "杜牧",
    authorEn: "Du Mu",
    titleEn: "Mountain Journey",
    lines: [
      { zh: "遠上寒山石徑斜", en: "A stone path winds up the chilly hill.", audio: "audio/ep09-line1.mp3" },
      { zh: "白雲生處有人家", en: "Homes stand where white clouds rise.", audio: "audio/ep09-line2.mp3" },
      { zh: "停車坐愛楓林晚", en: "I stop my cart for the evening maples.", audio: "audio/ep09-line3.mp3" },
      { zh: "霜葉紅於二月花", en: "Frost-red leaves outshine February blooms.", audio: "audio/ep09-line4.mp3" }
    ],
    explainer: {
      en: "Du Mu stops his cart just to look at maple trees. To him, autumn's red leaves are brighter than spring flowers.",
      zh: "杜牧停下車，只為了看楓樹。對他來說，秋天的紅葉比春天的花還要鮮豔。",
      audio: "audio/ep09-explainer.mp3"
    },
    words: {
      chilly: { pos: "adj.", zh: "寒冷的", ex: "A stone path winds up the chilly hill.", exZh: "遠上寒山石徑斜" },
      cart: { pos: "n.", zh: "車；推車", ex: "I stop my cart for the evening maples.", exZh: "停車坐愛楓林晚" },
      maple: { pos: "n.", zh: "楓樹", ex: "I stop my cart for the evening maples.", exZh: "停車坐愛楓林晚" },
      frost: { pos: "n.", zh: "霜", ex: "Frost-red leaves outshine February blooms.", exZh: "霜葉紅於二月花" },
      outshine: { pos: "v.", zh: "比…更耀眼", ex: "Frost-red leaves outshine February blooms.", exZh: "霜葉紅於二月花" }
    },
    questions: [
      { type: "en2zh", word: "maple", prompt: "maple", options: ["楓樹", "松樹", "柳樹", "竹子"], answer: "楓樹" },
      { type: "zh2en", word: "frost", prompt: "霜", options: ["frost", "front", "frog", "forest"], answer: "frost" },
      { type: "cloze", word: "chilly", prompt: "A stone path winds up the ___ hill.", hint: "遠上寒山石徑斜", options: ["chilly", "silly", "chili", "jelly"], answer: "chilly" },
      { type: "cloze", word: "cart", prompt: "I stop my ___ for the evening maples.", hint: "停車坐愛楓林晚", options: ["cart", "card", "cat", "cast"], answer: "cart" },
      { type: "listen", word: "outshine", audio: "audio/ep09-line4.mp3", prompt: "聽一句詩，選出你聽到的單字", options: ["outshine", "outside", "sunshine", "outline"], answer: "outshine" }
    ]
  }
];
