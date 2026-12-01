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
  }
];
