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
  }
];
