// READ+ v9. The extension keeps the existing consent gate, recorder and lesson keys.
(()=>{
'use strict'
const units=[
  {
    "id": "umbrella",
    "icon": "☂️",
    "title": "沒人拿走的黃傘",
    "skill": "找出證據",
    "paras": [
      {
        "t": "下課時，雨一下子大了起來。小晴到傘架找那把畫著白兔的黃傘，卻只看到一把畫著小魚的黃傘。她拉住門口的阿禾，說他一定拿錯了。",
        "key": "小晴到傘架找那把畫著白兔的黃傘，卻只看到一把畫著小魚的黃傘",
        "words": {}
      },
      {
        "t": "阿禾攤開雙手，指了指窗邊。剛才風把幾把傘吹倒了，值日生怕大家踩到，就把倒下的傘掛在窗邊。小晴踮起腳尖，看見一對白耳朵。",
        "key": "值日生怕大家踩到，就把倒下的傘掛在窗邊",
        "words": {}
      },
      {
        "t": "小晴拿下自己的傘，臉一下子熱了。她向阿禾道歉，說自己還沒弄清楚就怪他。兩人走進雨裡，白兔和阿禾傘上的小熊一路並排。",
        "key": "她向阿禾道歉，說自己還沒弄清楚就怪他",
        "words": {}
      }
    ],
    "check": [
      {
        "q": "小晴怎麼知道架上的傘不對？",
        "opts": [
          "圖案是小魚",
          "顏色是黃色",
          "傘面是濕的"
        ],
        "ans": 0,
        "find": "小晴到傘架找那把畫著白兔的黃傘，卻只看到一把畫著小魚的黃傘",
        "hint": "把兩把傘放在一起想，哪裡一樣，哪裡不同？",
        "why": "兩把都是黃色，圖案才是分辨它們的線索。"
      },
      {
        "q": "值日生移動雨傘的原因是什麼？",
        "opts": [
          "想把傘借給阿禾",
          "想把相同顏色的傘放一起",
          "怕有人踩到倒下的傘"
        ],
        "ans": 2,
        "find": "值日生怕大家踩到，就把倒下的傘掛在窗邊",
        "hint": "先找出風吹倒雨傘後，地上會有什麼。",
        "why": "倒在地上的傘容易被踩到，值日生才把它們掛起來。"
      },
      {
        "q": "小晴的臉為什麼熱了？",
        "opts": [
          "擔心兔子被雨淋濕",
          "發現自己誤會了阿禾",
          "生氣阿禾沒帶雨傘"
        ],
        "ans": 1,
        "find": "她向阿禾道歉，說自己還沒弄清楚就怪他",
        "hint": "留意她接著對阿禾說了什麼。",
        "why": "道歉和說明原因讓我們知道，她覺得不好意思。"
      }
    ],
    "boss": [
      {
        "q": "白兔傘為什麼不在原來的地方？請把兩件事連起來說。",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "詮釋整合",
        "accept": [
          [
            [
              "風",
              "吹"
            ],
            [
              "窗",
              "掛",
              "移"
            ]
          ]
        ],
        "hints": [
          "想想風做了什麼，值日生又做了什麼。",
          "找出值日生接著做的事。",
          {
            "para": 1,
            "find": "值日生怕大家踩到，就把倒下的傘掛在窗邊"
          },
          null,
          "風吹倒了傘，值日生把它掛到窗邊。"
        ]
      },
      {
        "q": "有人說阿禾拿走了白兔傘。哪個發現可以推翻這個說法？",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "比較評估",
        "accept": [
          [
            [
              "窗邊",
              "窗旁",
              "小熊"
            ]
          ]
        ],
        "hints": [
          "比較最後兩個人各拿了哪把傘。",
          "看看雨裡並排的兩個圖案。",
          {
            "para": 2,
            "find": "白兔和阿禾傘上的小熊一路並排"
          },
          null,
          "小晴在窗邊找到了白兔傘，阿禾拿的是小熊傘。"
        ]
      }
    ]
  },
  {
    "id": "bread",
    "icon": "🥖",
    "title": "星期五的麵包單",
    "skill": "讀懂順序",
    "paras": [
      {
        "t": "每週五，麵包車會開到山上的小學。星期四晚上，外婆交給小安一張訂單，上面寫著兩個紅豆麵包和一個奶油麵包。小安把它收進書包。",
        "key": "訂單，上面寫著兩個紅豆麵包和一個奶油麵包",
        "words": {}
      },
      {
        "t": "早上，外婆在門口喊：「紅豆的少買一個，奶油的照舊！」小安正忙著穿鞋，只在紙上把「兩」改成「一」。",
        "key": "紅豆的少買一個，奶油的照舊",
        "words": {}
      },
      {
        "t": "車子來了，老闆把兩個紅豆麵包放進袋子。小安沒有馬上付錢，他把訂單攤開，請老闆把其中一個換成奶油麵包。",
        "key": "請老闆把其中一個換成奶油麵包",
        "words": {}
      }
    ],
    "check": [
      {
        "q": "原來一共要買幾個麵包？",
        "opts": [
          "兩個",
          "三個",
          "四個"
        ],
        "ans": 1,
        "find": "訂單，上面寫著兩個紅豆麵包和一個奶油麵包",
        "hint": "先數紅豆口味，再算進奶油口味。",
        "why": "兩個加一個，一共三個。"
      },
      {
        "q": "外婆說的「照舊」是什麼意思？",
        "opts": [
          "和原來一樣",
          "多買一個",
          "今天不買"
        ],
        "ans": 0,
        "find": "紅豆的少買一個，奶油的照舊",
        "hint": "哪種口味的數量被小安改過？",
        "why": "改的是紅豆口味，奶油口味仍然買一個。"
      },
      {
        "q": "小安請老闆換麵包時，哪一點需要改？",
        "opts": [
          "袋子裡的總數",
          "買麵包的日子",
          "其中一個的口味"
        ],
        "ans": 2,
        "find": "請老闆把其中一個換成奶油麵包",
        "hint": "兩個都是紅豆的，和修改後的訂單一樣嗎？",
        "why": "總數是兩個沒有錯，但兩個口味要各一個。"
      }
    ],
    "boss": [
      {
        "q": "修改前後，紅豆麵包的數量有什麼變化？",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "詮釋整合",
        "accept": [
          [
            [
              "兩",
              "二",
              "2"
            ],
            [
              "一",
              "1"
            ]
          ]
        ],
        "hints": [
          "對照昨天晚上的紙條和今天早上的喊話。",
          "看小安把哪個字改掉了。",
          {
            "para": 1,
            "find": "只在紙上把「兩」改成「一」"
          },
          null,
          "紅豆麵包從兩個變成一個。"
        ]
      },
      {
        "q": "如果老闆只數麵包有幾個，能發現裝錯嗎？請用袋子裡的內容說明。",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "比較評估",
        "accept": [
          [
            [
              "不能",
              "不行",
              "不會",
              "沒辦法",
              "無法"
            ],
            [
              "口味",
              "紅豆",
              "奶油"
            ]
          ]
        ],
        "hints": [
          "數量對了，還有哪些地方可能不對？",
          "注意老闆最先裝了什麼。",
          {
            "para": 2,
            "find": "老闆把兩個紅豆麵包放進袋子"
          },
          null,
          "不能，數量都是兩個，可是口味不對，袋裡都是紅豆的。"
        ]
      }
    ]
  },
  {
    "id": "pond",
    "icon": "🐸",
    "title": "消失的蛙聲",
    "skill": "比較兩次觀察",
    "paras": [
      {
        "t": "傍晚，阿泰和姊姊到池塘邊散步。還沒看見池塘，他們就聽見一片蛙聲。阿泰興奮地跑過去，鞋底把木橋踩得咚咚響。",
        "key": "還沒看見池塘，他們就聽見一片蛙聲",
        "words": {}
      },
      {
        "t": "到了橋上，四周突然安靜了。阿泰說青蛙全都回家了，姊姊卻指向水邊，兩片葉子中間還露著一雙圓眼睛。",
        "key": "兩片葉子中間還露著一雙圓眼睛",
        "words": {}
      },
      {
        "t": "他們坐下來，誰也沒說話。過了一會兒，那雙眼睛下面鼓起一個小泡泡，接著傳來一聲「呱」。不久，池塘又熱鬧起來。",
        "key": "那雙眼睛下面鼓起一個小泡泡，接著傳來一聲「呱」",
        "words": {}
      }
    ],
    "check": [
      {
        "q": "哪件事最先發生？",
        "opts": [
          "跑上木橋",
          "看見池塘",
          "聽見蛙聲"
        ],
        "ans": 2,
        "find": "還沒看見池塘，他們就聽見一片蛙聲",
        "hint": "找一找「還沒」和「就」中間寫了什麼。",
        "why": "還沒看見池塘時，兩人已經先聽見蛙聲了。"
      },
      {
        "q": "姊姊指出哪個線索，讓阿泰想再看清楚？",
        "opts": [
          "池塘裡的倒影",
          "葉子之間的眼睛",
          "木橋上的鞋印"
        ],
        "ans": 1,
        "find": "兩片葉子中間還露著一雙圓眼睛",
        "hint": "順著姊姊手指的方向找。",
        "why": "水邊還露出一雙眼睛，值得留下來看一看。"
      },
      {
        "q": "「又熱鬧起來」最可能指什麼？",
        "opts": [
          "蛙聲再次響起",
          "遊客來到橋上",
          "姊姊開始唱歌"
        ],
        "ans": 0,
        "find": "那雙眼睛下面鼓起一個小泡泡，接著傳來一聲「呱」",
        "hint": "把這裡的聲音和文章開頭連起來。",
        "why": "開頭的蛙聲停過一陣子，現在又聽得見了。"
      }
    ],
    "boss": [
      {
        "q": "阿泰跑上橋和安靜坐下後，池塘的聲音有什麼不同？",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "詮釋整合",
        "accept": [
          [
            [
              "停",
              "沒聲",
              "安靜",
              "不叫"
            ],
            [
              "又",
              "再",
              "恢復"
            ]
          ]
        ],
        "hints": [
          "把青蛙有沒有叫分成前後兩次來看。",
          "注意坐下來以後發生的事。",
          {
            "para": 2,
            "find": "那雙眼睛下面鼓起一個小泡泡，接著傳來一聲「呱」"
          },
          null,
          "跑上橋時蛙聲停了，安靜坐下後又聽到蛙聲。"
        ]
      },
      {
        "q": "「沒聽見蛙聲，就表示青蛙全走了。」用故事中的線索說說你的看法。",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "比較評估",
        "accept": [
          [
            [
              "眼睛",
              "圓眼",
              "葉子中間",
              "葉子間"
            ]
          ]
        ],
        "hints": [
          "聲音停下來時，有沒有別的線索？",
          "回到姊姊手指的地方。",
          {
            "para": 1,
            "find": "兩片葉子中間還露著一雙圓眼睛"
          },
          null,
          "不一定，葉子中間還看得見眼睛，後來那裡還傳出叫聲。"
        ]
      }
    ]
  },
  {
    "id": "library",
    "icon": "📚",
    "title": "圖書館的兩張公告",
    "skill": "辨認更新資訊",
    "paras": [
      {
        "t": "星期一，圖書館門上貼了一張公告。上面寫著：「星期三下午一點，在圖書館聽故事。請帶一張空白紙。」小佳把時間和地點抄進聯絡簿。",
        "key": "星期三下午一點，在圖書館聽故事",
        "words": {}
      },
      {
        "t": "星期二，圖書館的屋頂漏水。老師在原來的公告旁貼上新通知：「聽故事改到音樂教室，時間不變。紙由老師準備。」",
        "key": "聽故事改到音樂教室，時間不變",
        "words": {}
      },
      {
        "t": "星期三中午，小佳看見同學拿著紙往圖書館走。她帶他去看第二張通知，兩人趕在一點前走進音樂教室。故事老師已經把紙放在每個座位上了。",
        "key": "兩人趕在一點前走進音樂教室",
        "words": {}
      }
    ],
    "check": [
      {
        "q": "依第一張公告，故事活動在哪裡舉行？",
        "opts": [
          "圖書館",
          "音樂教室",
          "四年一班"
        ],
        "ans": 0,
        "find": "星期三下午一點，在圖書館聽故事",
        "hint": "先看小佳星期一抄下的內容。",
        "why": "第一張公告把活動地點寫成圖書館。"
      },
      {
        "q": "新通知裡，哪一件事沒變？",
        "opts": [
          "活動地點",
          "準備紙張的人",
          "活動時間"
        ],
        "ans": 2,
        "find": "聽故事改到音樂教室，時間不變",
        "hint": "看看「不變」前面的兩個字。",
        "why": "換了教室，活動仍在星期三下午一點開始。"
      },
      {
        "q": "哪個細節證明老師照新通知準備了材料？",
        "opts": [
          "兩人一點前到達",
          "每個座位上都有紙",
          "同學手上拿著紙"
        ],
        "ans": 1,
        "find": "故事老師已經把紙放在每個座位上了",
        "hint": "要找的是老師做的事。",
        "why": "座位上的紙是故事老師事先準備的。"
      }
    ],
    "boss": [
      {
        "q": "比較兩張公告，地點和準備紙張的人分別有什麼改變？",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "詮釋整合",
        "accept": [
          [
            [
              "圖書館"
            ],
            [
              "音樂"
            ],
            [
              "老師"
            ],
            [
              "自己",
              "自備",
              "學生",
              "同學"
            ]
          ]
        ],
        "hints": [
          "分兩項回答。先說去哪裡，再說誰帶紙。",
          "新通知改了兩件事。",
          {
            "para": 1,
            "find": "聽故事改到音樂教室，時間不變"
          },
          null,
          "地點從圖書館改到音樂教室，原本自己帶紙，後來由老師準備。"
        ]
      },
      {
        "q": "一位同學只抄了第一張公告。你會提醒他先確認哪一項，才不會跑錯地方？為什麼？",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "比較評估",
        "accept": [
          [
            [
              "地點",
              "在哪",
              "地方",
              "教室"
            ],
            [
              "音樂"
            ]
          ]
        ],
        "hints": [
          "想一想他照舊公告走會到哪裡。",
          "看看最後兩人走進哪一間教室。",
          {
            "para": 2,
            "find": "兩人趕在一點前走進音樂教室"
          },
          null,
          "先看新通知的地點，因為活動改到音樂教室了。"
        ]
      }
    ]
  },
  {
    "id": "seed",
    "icon": "🌱",
    "title": "哪一盆先發芽",
    "skill": "找出公平的比較",
    "paras": [
      {
        "t": "自然課上，兩組同學想知道每天澆水的量會不會影響綠豆發芽。大家約好用一樣的杯子和棉花，每杯都放五顆綠豆。",
        "key": "每天澆水的量會不會影響綠豆發芽",
        "words": {}
      },
      {
        "t": "第一組每天加一匙水，把杯子放在窗邊。第二組每天加三匙水，卻把杯子放進櫃子。三天後，窗邊有四顆發芽，櫃子裡只有兩顆。",
        "key": "窗邊有四顆發芽，櫃子裡只有兩顆",
        "words": {}
      },
      {
        "t": "小茹搖搖頭：「水量不同，杯子放的地方也不同。」這次大家把兩杯並排放在同一扇窗前，換上新的綠豆，仍然一杯加一匙，另一杯加三匙。",
        "key": "大家把兩杯並排放在同一扇窗前",
        "words": {}
      }
    ],
    "check": [
      {
        "q": "他們最想比較的是哪一件事？",
        "opts": [
          "杯子大小和顏色的關係",
          "澆水的量和發芽的關係",
          "綠豆和紅豆的味道"
        ],
        "ans": 1,
        "find": "每天澆水的量會不會影響綠豆發芽",
        "hint": "先找出大家想知道的問題。",
        "why": "同學想知道的是每天澆多少水會不會影響發芽。"
      },
      {
        "q": "三天後，哪一項紀錄正確？",
        "opts": [
          "窗邊比櫃子多兩顆發芽",
          "兩組各有五顆發芽",
          "櫃子比窗邊多兩顆發芽"
        ],
        "ans": 0,
        "find": "窗邊有四顆發芽，櫃子裡只有兩顆",
        "hint": "分清楚「放進杯子」和「已經發芽」的顆數。",
        "why": "四顆減掉兩顆，窗邊多兩顆發芽。"
      },
      {
        "q": "第二次為什麼要把兩杯放在一起？",
        "opts": [
          "讓兩杯水量相同",
          "讓種子一定都發芽",
          "讓放置地點相同"
        ],
        "ans": 2,
        "find": "大家把兩杯並排放在同一扇窗前",
        "hint": "小茹擔心同時有幾件事不同？",
        "why": "固定地點，才能更清楚比較不同水量的影響。"
      }
    ],
    "boss": [
      {
        "q": "第一次比較時，除了水量，兩個杯子還有哪裡不同？請說出兩個地點。",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "詮釋整合",
        "accept": [
          [
            [
              "窗"
            ],
            [
              "櫃"
            ]
          ]
        ],
        "hints": [
          "跟著兩組同學看看他們把杯子放到哪裡。",
          "第一組和第二組用的是不同位置。",
          {
            "para": 1,
            "find": "第二組每天加三匙水，卻把杯子放進櫃子"
          },
          null,
          "一杯放窗邊，一杯放在櫃子裡。"
        ]
      },
      {
        "q": "只看第一次的結果，能確定是一匙水讓更多綠豆發芽嗎？為什麼？",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "比較評估",
        "accept": [
          [
            [
              "不能",
              "不確定",
              "不一定",
              "無法",
              "不行"
            ],
            [
              "地點",
              "地方",
              "位置",
              "窗",
              "櫃"
            ]
          ]
        ],
        "hints": [
          "想想除了水量，還有什麼可能影響結果。",
          "找出小茹的提醒。",
          {
            "para": 2,
            "find": "水量不同，杯子放的地方也不同"
          },
          null,
          "不能確定，因為兩杯放的地點也不同。"
        ]
      }
    ]
  },
  {
    "id": "map",
    "icon": "🗺️",
    "title": "從哪個門出發",
    "skill": "轉換視角",
    "paras": [
      {
        "t": "校慶那天，四年級在操場旁擺攤。小岑站在南門，面向北邊的操場，在紙上畫了一張地圖。她把北方畫在紙的上方，左邊畫了花圃，右邊畫了水池。",
        "key": "她把北方畫在紙的上方，左邊畫了花圃，右邊畫了水池",
        "words": {}
      },
      {
        "t": "弟弟從北門進來，面向南邊的操場。小岑在電話裡說：「往你的左邊走，我在花圃等你。」弟弟照著走，卻只看見水池。",
        "key": "弟弟照著走，卻只看見水池",
        "words": {}
      },
      {
        "t": "小岑這才想起來，兩人是從相反的方向走進學校的。她改口說：「請沿著水池旁的小路直走，走過操場，找那棵開紅花的大樹。」弟弟終於在樹下看見了她。",
        "key": "兩人是從相反的方向走進學校的",
        "words": {}
      }
    ],
    "check": [
      {
        "q": "在這張地圖上，花圃在哪一邊？",
        "opts": [
          "右邊",
          "正上方",
          "左邊"
        ],
        "ans": 2,
        "find": "她把北方畫在紙的上方，左邊畫了花圃，右邊畫了水池",
        "hint": "先把自己想成正在畫圖的小岑。",
        "why": "題目問的是紙上的位置，花圃畫在左邊。"
      },
      {
        "q": "弟弟往自己的左邊走到了哪裡？",
        "opts": [
          "花圃",
          "水池",
          "南門"
        ],
        "ans": 1,
        "find": "弟弟照著走，卻只看見水池",
        "hint": "把小岑要他去的地方和他真的走到的地方分開。",
        "why": "「卻」後面寫的是他實際看見的東西。"
      },
      {
        "q": "為什麼兩人說的左邊不同？",
        "opts": [
          "他們面向相反的方向",
          "他們看的花顏色不同",
          "水池換了位置"
        ],
        "ans": 0,
        "find": "兩人是從相反的方向走進學校的",
        "hint": "回想小岑和弟弟各從哪一個門進來。",
        "why": "兩人面對面時，各自的左手指向相反的方向。"
      }
    ],
    "boss": [
      {
        "q": "小岑和弟弟各從哪個門進校？這怎麼影響他們說的左邊？",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "詮釋整合",
        "accept": [
          [
            [
              "南門"
            ],
            [
              "北門"
            ],
            [
              "相反",
              "不同",
              "不一樣"
            ]
          ]
        ],
        "hints": [
          "把兩個入口和兩人的面向一起說出來。",
          "小岑後來才發現問題出在哪裡。",
          {
            "para": 2,
            "find": "兩人是從相反的方向走進學校的"
          },
          null,
          "小岑從南門，弟弟從北門，面向相反，所以左邊不同。"
        ]
      },
      {
        "q": "如果同學不知道自己從哪個門進來，你會用什麼明顯的東西告訴他集合位置？請說出特徵。",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "比較評估",
        "accept": [
          [
            [
              "紅花",
              "紅色的花",
              "紅色花"
            ],
            [
              "樹"
            ]
          ]
        ],
        "hints": [
          "選一個從不同方向都認得出的地標。",
          "看看弟弟最後找到什麼。",
          {
            "para": 2,
            "find": "找那棵開紅花的大樹"
          },
          null,
          "找那棵開紅花的大樹，在樹下集合。"
        ]
      }
    ]
  },
  {
    "id": "drum",
    "icon": "🥁",
    "title": "不只用耳朵的鼓隊",
    "skill": "理解不同需求",
    "paras": [
      {
        "t": "鼓隊排練時，大家要等指揮敲兩下木魚才開始。小宇戴著助聽器，附近的鼓聲一響，他就很難分清楚木魚聲。每到開頭，他總要先看別人的手。",
        "key": "附近的鼓聲一響，他就很難分清楚木魚聲",
        "words": {}
      },
      {
        "t": "指揮問小宇怎樣比較方便。小宇說：「木魚可以照敲。你再把旗子舉高，放下的時候我們一起開始。」大家決定先試一次。",
        "key": "你再把旗子舉高，放下的時候我們一起開始",
        "words": {}
      },
      {
        "t": "第一回，後排有兩個同學被前面的人擋住，看不到旗子。大家把直直的隊伍排成半圓，讓每個人都看得見指揮。這一回，第一聲鼓響得又齊又亮。",
        "key": "大家把直直的隊伍排成半圓，讓每個人都看得見指揮",
        "words": {}
      }
    ],
    "check": [
      {
        "q": "小宇為什麼要先看別人的手？",
        "opts": [
          "他想知道何時開始",
          "他忘了帶鼓棒",
          "他想換到別人的位置"
        ],
        "ans": 0,
        "find": "附近的鼓聲一響，他就很難分清楚木魚聲",
        "hint": "大家靠什麼知道該開始了？",
        "why": "小宇聽不清楚開始的信號，就從別人的動作找線索。"
      },
      {
        "q": "按照新約定，看到什麼動作才開始打鼓？",
        "opts": [
          "旗子剛舉高",
          "小宇轉過頭",
          "旗子放下"
        ],
        "ans": 2,
        "find": "你再把旗子舉高，放下的時候我們一起開始",
        "hint": "注意舉高和放下是兩個不同的動作。",
        "why": "舉高是準備，放下才開始。"
      },
      {
        "q": "排成半圓解決了哪個問題？",
        "opts": [
          "木魚的聲音太小",
          "後排的視線被擋住",
          "鼓棒的長度不同"
        ],
        "ans": 1,
        "find": "大家把直直的隊伍排成半圓，讓每個人都看得見指揮",
        "hint": "想想後排同學剛才看不見什麼。",
        "why": "半圓讓大家都能看清楚指揮的動作。"
      }
    ],
    "boss": [
      {
        "q": "新方法讓大家可以用哪兩種方式知道開始時間？",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "詮釋整合",
        "accept": [
          [
            [
              "木魚",
              "聽聲",
              "聲音"
            ],
            [
              "旗",
              "看動作"
            ]
          ]
        ],
        "hints": [
          "留意原來的辦法有沒有取消。",
          "小宇先說哪一件事可以照舊？",
          {
            "para": 1,
            "find": "木魚可以照敲"
          },
          null,
          "可以聽木魚聲，也可以看旗子放下。"
        ]
      },
      {
        "q": "只加一面旗子就夠了嗎？用第一次試排的情形來說明。",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "比較評估",
        "accept": [
          [
            [
              "後排",
              "後面",
              "同學",
              "有人"
            ],
            [
              "擋",
              "看不見",
              "看不到"
            ]
          ]
        ],
        "hints": [
          "從隊伍最後面往前看，會發生什麼？",
          "注意第一次試排時後排同學的處境。",
          {
            "para": 2,
            "find": "後排有兩個同學被前面的人擋住，看不到旗子"
          },
          null,
          "不夠，後排有人被擋住，看不到旗子。"
        ]
      }
    ]
  },
  {
    "id": "postcard",
    "icon": "✉️",
    "title": "寄給明天的明信片",
    "skill": "推想人物心情",
    "paras": [
      {
        "t": "搬家前一天，安安和鄰居小禾把兩張明信片放進鐵盒，約好一年後再打開。小禾寫了滿滿一面，安安卻只寫了七個字：「你還會記得我嗎？」",
        "key": "你還會記得我嗎",
        "words": {}
      },
      {
        "t": "這一年，小禾每個月都寄來一張自己畫的明信片。有一張畫著兩人以前常去的早餐店，有一張畫著巷口那隻缺了一小截尾巴的貓。",
        "key": "小禾每個月都寄來一張自己畫的明信片",
        "words": {}
      },
      {
        "t": "一年後，安安回到老家。鐵盒打開了，她看見自己當初寫的問句，笑著從背包裡拿出十二張畫，說：「答案都在這裡了。」",
        "key": "笑著從背包裡拿出十二張畫",
        "words": {}
      }
    ],
    "check": [
      {
        "q": "安安心裡最擔心什麼？",
        "opts": [
          "鐵盒裝不下明信片",
          "搬走後小禾會忘了她",
          "一年後自己不會寫字"
        ],
        "ans": 1,
        "find": "你還會記得我嗎",
        "hint": "把安安寫的問句讀一次。",
        "why": "她問的是對方會不會記得自己。"
      },
      {
        "q": "早餐店和巷口的貓有什麼共同點？",
        "opts": [
          "都和兩人以前生活的地方有關",
          "都是安安新家的景物",
          "都是鐵盒上的花紋"
        ],
        "ans": 0,
        "find": "小禾每個月都寄來一張自己畫的明信片",
        "hint": "留意「以前常去」和「巷口」。",
        "why": "圖畫裡有兩個人都熟悉的地方和動物。"
      },
      {
        "q": "安安說的「答案」指的是什麼？",
        "opts": [
          "小禾想換一個鐵盒",
          "那隻貓搬走了",
          "小禾一直記得她"
        ],
        "ans": 2,
        "find": "笑著從背包裡拿出十二張畫",
        "hint": "把她一年前的問題和手中的十二張畫放在一起想。",
        "why": "每個月寄來的畫，讓安安知道朋友沒有忘記她。"
      }
    ],
    "boss": [
      {
        "q": "安安一開始擔心什麼？一年後，她為什麼笑了？",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "詮釋整合",
        "accept": [
          [
            [
              "忘",
              "記得"
            ],
            [
              "明信片",
              "畫",
              "卡片"
            ]
          ]
        ],
        "hints": [
          "先讀開頭的問句，再想想背包裡裝了什麼。",
          "她用什麼東西回答自己的問題？",
          {
            "para": 2,
            "find": "笑著從背包裡拿出十二張畫"
          },
          null,
          "她本來怕小禾忘記她，後來收到十二張明信片，知道朋友一直記得她。"
        ]
      },
      {
        "q": "有人說小禾只在約定那天才想起安安。哪件事最能反駁他？",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "比較評估",
        "accept": [
          [
            [
              "每月",
              "每個月",
              "每一個月",
              "月月",
              "十二張"
            ],
            [
              "寄",
              "畫",
              "明信片"
            ]
          ]
        ],
        "hints": [
          "找出一個能表示事情反覆發生的詞。",
          "注意小禾多久寄一次。",
          {
            "para": 1,
            "find": "小禾每個月都寄來一張自己畫的明信片"
          },
          null,
          "小禾每個月都寄明信片給安安。"
        ]
      }
    ]
  },
  {
    "id": "vote",
    "icon": "🎭",
    "title": "真的有一半嗎",
    "skill": "用數字查證",
    "paras": [
      {
        "t": "四年甲班要選出一齣戲，在期末演出。全班有三十人，每人投一票。三齣戲都有人喜歡，開票時大家緊張得不敢出聲。",
        "key": "全班有三十人，每人投一票",
        "words": {}
      },
      {
        "t": "黑板上寫著：小木偶十二票，月亮船十票，森林郵局八票。班長宣布：「小木偶的票最多！」小林接著說：「原來超過一半的人都選小木偶。」",
        "key": "小木偶十二票，月亮船十票，森林郵局八票",
        "words": {}
      },
      {
        "t": "小恩在紙上畫了三十個圓圈，把其中十二個塗黑。她把紙對折，讓每一邊各有十五個圓圈。黑色的圓圈連一邊都填不滿，小林看了點點頭。",
        "key": "她把紙對折，讓每一邊各有十五個圓圈",
        "words": {}
      }
    ],
    "check": [
      {
        "q": "如果全班都投了票，票箱裡應有幾票？",
        "opts": [
          "十五票",
          "九十票",
          "三十票"
        ],
        "ans": 2,
        "find": "全班有三十人，每人投一票",
        "hint": "分清楚人數和每個人能投的票數。",
        "why": "三十個人各投一票，就是三十票。"
      },
      {
        "q": "小木偶比月亮船多幾票？",
        "opts": [
          "四票",
          "兩票",
          "十票"
        ],
        "ans": 1,
        "find": "小木偶十二票，月亮船十票，森林郵局八票",
        "hint": "只比較前兩齣戲。",
        "why": "十二票減去十票，差兩票。"
      },
      {
        "q": "為什麼要讓兩邊各有十五個圓圈？",
        "opts": [
          "看出三十的一半是多少",
          "把十五票加給小木偶",
          "把票數相同的戲放一起"
        ],
        "ans": 0,
        "find": "她把紙對折，讓每一邊各有十五個圓圈",
        "hint": "把一張紙平均分成兩份，每一份代表多少人？",
        "why": "三十人的一半是十五人，可以用來和十二票比較。"
      }
    ],
    "boss": [
      {
        "q": "班長和小林說的話，哪一句符合票數？請用十二票和十五票說明。",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "詮釋整合",
        "accept": [
          [
            [
              "班長",
              "最多"
            ],
            [
              "十二",
              "12"
            ],
            [
              "十五",
              "15"
            ],
            [
              "不到",
              "少",
              "沒",
              "不滿",
              "小於"
            ]
          ]
        ],
        "hints": [
          "得票第一和超過一半，是兩個不同的條件。",
          "先看最高票有幾票，再和全班的一半比較。",
          {
            "para": 1,
            "find": "小木偶十二票，月亮船十票，森林郵局八票"
          },
          null,
          "班長說的票最多是對的，但十二票不到十五票，沒有超過一半。"
        ]
      },
      {
        "q": "若要把結果寫在班報上，可以寫「全班過半支持小木偶」嗎？為什麼？",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "比較評估",
        "accept": [
          [
            [
              "不可以",
              "不能",
              "不行",
              "不到",
              "沒有",
              "未",
              "錯"
            ],
            [
              "十二",
              "12"
            ],
            [
              "十五",
              "15"
            ]
          ]
        ],
        "hints": [
          "先算出一半，再檢查有沒有超過。",
          "紙對折後，每一邊各有幾個圓圈？",
          {
            "para": 2,
            "find": "她把紙對折，讓每一邊各有十五個圓圈"
          },
          null,
          "不可以，三十人的一半是十五人，十二票還不到一半。"
        ]
      }
    ]
  },
  {
    "id": "radio",
    "icon": "🎙️",
    "title": "最後一段廣播",
    "skill": "整合多條線索",
    "paras": [
      {
        "t": "午休前，校園廣播響了：「有人在操場撿到一個藍色水壺，請失主到學務處領回。」才過五分鐘，就有三個人跑來，因為他們不見的水壺都是藍色的。",
        "key": "他們不見的水壺都是藍色的",
        "words": {}
      },
      {
        "t": "老師請三個人分開寫下自己水壺的特徵。小棠寫著黃色背帶，小棋寫著壺底有一顆星星，小文寫著壺底有星星，壺蓋裡還刻了一個「文」字。",
        "key": "小文寫著壺底有星星，壺蓋裡還刻了一個「文」字",
        "words": {}
      },
      {
        "t": "老師拿出水壺。它有紅色背帶，壺底有一顆星星。老師轉開壺蓋，裡面果然有個「文」字。下午的廣播只說：「失主已經領回水壺，謝謝大家。」",
        "key": "老師轉開壺蓋，裡面果然有個「文」字",
        "words": {}
      }
    ],
    "check": [
      {
        "q": "為什麼有三個人來認領同一個水壺？",
        "opts": [
          "他們弄丟的水壺顏色相同",
          "他們三人合買一個水壺",
          "廣播說有三個水壺"
        ],
        "ans": 0,
        "find": "他們不見的水壺都是藍色的",
        "hint": "想想第一段廣播描述了水壺的哪一點。",
        "why": "廣播只提到顏色，三個人的水壺都符合。"
      },
      {
        "q": "哪一個特徵是小棋和小文都寫到的？",
        "opts": [
          "背帶是黃色的",
          "壺蓋裡有字",
          "壺底有星星"
        ],
        "ans": 2,
        "find": "小棋寫著壺底有一顆星星，小文寫著壺底有星星",
        "hint": "把兩個人寫的內容各讀一次，找重複的地方。",
        "why": "兩人都提到星星，只有小文提到壺蓋裡的字。"
      },
      {
        "q": "依照三人的描述，誰最可能領回水壺？",
        "opts": [
          "小棋",
          "小文",
          "小棠"
        ],
        "ans": 1,
        "find": "老師轉開壺蓋，裡面果然有個「文」字",
        "hint": "先比對背帶和壺底，再看壺蓋裡的線索。",
        "why": "只有小文事先寫出了星星和壺蓋裡的字。"
      }
    ],
    "boss": [
      {
        "q": "只看壺底的星星，為什麼還不能決定誰是失主？",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "詮釋整合",
        "accept": [
          [
            [
              "小棋"
            ],
            [
              "小文"
            ],
            [
              "星",
              "都",
              "一樣"
            ]
          ]
        ],
        "hints": [
          "數數看有幾個人提到了星星。",
          "找出兩份描述相同的部分。",
          {
            "para": 1,
            "find": "小棋寫著壺底有一顆星星，小文寫著壺底有星星"
          },
          null,
          "小棋和小文都寫到星星，還要看壺蓋裡的字才能分辨。"
        ]
      },
      {
        "q": "如果一開始就在廣播裡說出壺蓋裡的字，老師還能靠這個字認出失主嗎？為什麼？",
        "paras": [
          0,
          1,
          2
        ],
        "proc": "比較評估",
        "accept": [
          [
            [
              "大家",
              "每個人",
              "別人",
              "其他人",
              "全部",
              "所有人"
            ],
            [
              "知道",
              "聽到",
              "寫出",
              "聽見"
            ]
          ]
        ],
        "hints": [
          "想一想，聽完廣播的人會多知道什麼？",
          "注意最後用來分辨失主的是哪個特徵。",
          {
            "para": 2,
            "find": "老師轉開壺蓋，裡面果然有個「文」字"
          },
          null,
          "很難，因為大家都知道壺蓋裡的字，就能寫出相同的答案。"
        ]
      }
    ]
  }
]
const extra=Object.fromEntries('拿ㄋㄚˊ 傘ㄙㄢˇ 雨ㄩˇ 晴ㄑㄧㄥˊ 架ㄐㄧㄚˋ 兔ㄊㄨˋ 魚ㄩˊ 她ㄊㄚ 拉ㄌㄚ 門ㄇㄣˊ 禾ㄏㄜˊ 圖ㄊㄨˊ 濕ㄕ 辨ㄅㄧㄢˋ 攤ㄊㄢ 雙ㄕㄨㄤ 窗ㄔㄨㄤ 剛ㄍㄤ 風ㄈㄥ 吹ㄔㄨㄟ 倒ㄉㄠˇ 日ㄖˋ 怕ㄆㄚˋ 踩ㄘㄞˇ 掛ㄍㄨㄚˋ 踮ㄉㄧㄢˋ 腳ㄐㄧㄠˇ 尖ㄐㄧㄢ 耳ㄦˇ 朵ㄉㄨㄛˇ 借ㄐㄧㄝˋ 歉ㄑㄧㄢˋ 弄ㄋㄨㄥˋ 楚ㄔㄨˇ 怪ㄍㄨㄞˋ 熊ㄒㄩㄥˊ 誤ㄨˋ 擔ㄉㄢ 淋ㄌㄧㄣˊ 翻ㄈㄢ 星ㄒㄧㄥ 五ㄨˇ 麵ㄇㄧㄢˋ 週ㄓㄡ 車ㄔㄜ 婆ㄆㄛˊ 安ㄢ 訂ㄉㄧㄥˋ 紅ㄏㄨㄥˊ 豆ㄉㄡˋ 奶ㄋㄞˇ 油ㄧㄡˊ 買ㄇㄞˇ 喊ㄏㄢˇ 舊ㄐㄧㄡˋ 穿ㄔㄨㄢ 鞋ㄒㄧㄝˊ 紙ㄓˇ 今ㄐㄧㄣ 闆ㄅㄢˇ 袋ㄉㄞˋ 付ㄈㄨˋ 錢ㄑㄧㄢˊ 昨ㄗㄨㄛˊ 條ㄊㄧㄠˊ 無ㄨˊ 蛙ㄨㄚ 傍ㄅㄤˋ 泰ㄊㄞˋ 姊ㄐㄧㄝˇ 池ㄔˊ 塘ㄊㄤˊ 興ㄒㄧㄥ 奮ㄈㄣˋ 跑ㄆㄠˇ 木ㄇㄨˋ 橋ㄑㄧㄠˊ 咚ㄉㄨㄥ 周ㄓㄡ 靜ㄐㄧㄥˋ 青ㄑㄧㄥ 水ㄕㄨㄟˇ 葉ㄧㄝˋ 露ㄌㄨˋ 坐ㄗㄨㄛˋ 兒ㄦˊ 鼓ㄍㄨˇ 泡ㄆㄠˋ 呱ㄍㄨㄚ 鬧ㄋㄠˋ 客ㄎㄜˋ 唱ㄔㄤˋ 歌ㄍㄜ 陣ㄓㄣˋ 故ㄍㄨˋ 館ㄍㄨㄢˇ 佳ㄐㄧㄚ 抄ㄔㄠ 聯ㄌㄧㄢˊ 絡ㄌㄨㄛˋ 簿ㄅㄨˋ 樂ㄩㄝˋ 室ㄕˋ 屋ㄨ 漏ㄌㄡˋ 備ㄅㄟˋ 趕ㄍㄢˇ 節ㄐㄧㄝˊ 材ㄘㄞˊ 項ㄒㄧㄤˋ 盆ㄆㄣˊ 芽ㄧㄚˊ 組ㄗㄨˇ 澆ㄐㄧㄠ 杯ㄅㄟ 棉ㄇㄧㄢˊ 顆ㄎㄜ 匙ㄔˊ 櫃ㄍㄨㄟˋ 茹ㄖㄨˊ 扇ㄕㄢˋ 視ㄕˋ 慶ㄑㄧㄥˋ 操ㄘㄠ 場ㄔㄤˇ 岑ㄘㄣˊ 南ㄋㄢˊ 北ㄅㄟˇ 圃ㄆㄨˇ 弟ㄉㄧˋ 等ㄉㄥˇ 際ㄐㄧˋ 沿ㄧㄢˊ 棵ㄎㄜ 終ㄓㄨㄥ 隊ㄉㄨㄟˋ 求ㄑㄧㄡˊ 揮ㄏㄨㄟ 敲ㄑㄧㄠ 宇ㄩˇ 戴ㄉㄞˋ 忘ㄨㄤˋ 棒ㄅㄤˋ 靠ㄎㄠˋ 該ㄍㄞ 擋ㄉㄤˇ 伍ㄨˇ 齊ㄑㄧˊ 亮ㄌㄧㄤˋ 境ㄐㄧㄥˋ 寄ㄐㄧˋ 鄰ㄌㄧㄣˊ 居ㄐㄩ 鐵ㄊㄧㄝˇ 盒ㄏㄜˊ 滿ㄇㄢˇ 月ㄩㄝˋ 店ㄉㄧㄢˋ 巷ㄒㄧㄤˋ 缺ㄑㄩㄝ 截ㄐㄧㄝˊ 尾ㄨㄟˇ 貓ㄇㄠ 景ㄐㄧㄥˇ 紋ㄨㄣˊ 熟ㄕㄡˊ 悉ㄒㄧ 初ㄔㄨ 笑ㄒㄧㄠˋ 十ㄕˊ 朋ㄆㄥˊ 友ㄧㄡˇ 駁ㄅㄛˊ 甲ㄐㄧㄚˇ 齣ㄔㄨ 末ㄇㄛˋ 演ㄧㄢˇ 投ㄊㄡˊ 票ㄆㄧㄠˋ 喜ㄒㄧˇ 緊ㄐㄧㄣˇ 敢ㄍㄢˇ 箱ㄒㄧㄤ 九ㄐㄧㄡˇ 黑ㄏㄟ 板ㄅㄢˇ 偶ㄡˇ 船ㄔㄨㄢˊ 森ㄙㄣ 林ㄌㄧㄣˊ 郵ㄧㄡˊ 局ㄐㄩˊ 八ㄅㄚ 宣ㄒㄩㄢ 布ㄅㄨˋ 恩ㄣ 塗ㄊㄨˊ 折ㄓㄜˊ 填ㄊㄧㄢˊ 廣ㄍㄨㄤˇ 撿ㄐㄧㄢˇ 壺ㄏㄨˊ 務ㄨˋ 領ㄌㄧㄥˇ 鐘ㄓㄨㄥ 丟ㄉㄧㄡ 棠ㄊㄤˊ 棋ㄑㄧˊ 蓋ㄍㄞˋ 謝ㄒㄧㄝˋ'.trim().split(/\s+/).map(v=>[v[0],v.slice(1)]))
const menu=$('inLesson')
const group=document.createElement('optgroup')
group.label='四年級 · 阿讀的故事島'
for(const [i,u] of units.entries()){
  BASE[u.id]={title:u.title,icon:u.icon,level:'elem',genre:'記敘文',paras:u.paras,questions:[null,null,...u.boss]}
  CHECK[u.id]=u.check
  group.append(new Option((i+1)+'　'+u.title,u.id))
}
menu.prepend(group)
const css=document.createElement('style')
css.textContent=`
#student .start{max-width:990px;margin:10px auto;grid-template-columns:165px 1fr;gap:24px}
#student .start>div{min-width:0}
#sStart h2{font-size:1.55rem}
#sStart input,#sStart select{max-width:100%;min-height:44px}
#sStart .note{margin:8px 0}
#sStart .opts{margin:9px 0;flex-wrap:wrap}
#storyShelf{margin:24px 0 12px}
#storyShelf .shelfHead{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}
#storyShelf h3{font-size:1.1rem;margin:0}
#storyShelf small{font-size:.9rem;color:#405b51}
#storyList{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#storyList button{display:grid;grid-template-columns:2.6rem 1fr auto;gap:9px;align-items:center;background:white;border:1px solid #ded9cb;text-align:left;padding:10px;color:#2d352f;font-size:1rem;border-radius:10px;line-height:1.5}
#storyList button:hover,#storyList [aria-pressed=true]{border-color:#28614e;background:#eef8ef;box-shadow:0 0 0 1px #28614e inset}
#storyList button .tile{display:grid;place-items:center;background:#f7f3e8;border-radius:8px;aspect-ratio:1;font-size:1.5rem}
#storyList button b,#storyList button small{display:block}
#storyList button small{font-weight:400;font-size:.86rem}
#storyList button .tag{font-size:.82rem;color:#236046}
#student button:focus-visible,#student .sent:focus-visible,#student select:focus-visible{outline:3px solid #244fc4;outline-offset:3px}
#storyName{font-size:1.12rem;font-weight:700;color:#255943;text-align:center;margin:16px 0 0}
#student .para.past{opacity:.83}
#student .sent[role=button]{cursor:pointer}
#student .choice{min-height:48px}
#sEnd .opts{flex-wrap:wrap}
#student .zyPlus{font-family:"Microsoft JhengHei",sans-serif;display:inline-block;white-space:nowrap}
#student.zy .zyPlus:after{content:attr(data-sound);display:inline-block;vertical-align:middle;font-size:.36em;line-height:1;writing-mode:vertical-rl;text-orientation:upright;letter-spacing:0;margin:0 .12em 0 .04em}
#student .zyPlus:after{content:none}
#text mark{outline:1px solid #835600;text-decoration:underline;text-underline-offset:3px}
#student .shelfNav{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}
@media(max-width:850px){#student .start{grid-template-columns:1fr;gap:4px}#mStart{text-align:center}#mStart .adu{width:90px!important;height:90px!important}#sStart h2{text-align:center}}
@media(max-width:570px){#storyList{grid-template-columns:1fr}#student.wrap{padding:12px}#student .top h1{font-size:1.16rem}#sEnd .bubble{grid-template-columns:1fr!important}#sStart label{max-width:100%}.panel{min-width:0}#sStart #btnGo{width:100%}#student .play{display:block}#student .side{position:static;margin-top:16px}#student #text{overflow:visible;max-height:none}}
@media(prefers-reduced-motion:reduce){#student *{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
`
document.head.append(css)
const local=location.protocol==='file:'&&document.documentElement.hasAttribute('data-sample')
const done=new Set()
if(local)try{for(const u of units)if(localStorage.getItem('read-sample:v1:'+u.id)==='yes')done.add(u.id)}catch{}
const shelf=document.createElement('section')
shelf.id='storyShelf'
shelf.innerHTML='<div class="shelfHead"><h3>阿讀的故事島</h3><small id="shelfCount" role="status"></small></div><div id="storyList"></div>'
$('btnGo').after(shelf)
const title=document.createElement('div')
title.id='storyName';$('sPlay').prepend(title)
const originalStart=$('btnGo').onclick
function repaint(){
 $('shelfCount').textContent='完成 '+done.size+' / '+units.length+' 篇　·　每篇 3 關＋2 題總挑戰'
 for(const b of $('storyList').children){
  const sel=menu.value===b.dataset.story
  b.setAttribute('aria-pressed',String(sel))
  b.querySelector('.tag').textContent=(done.has(b.dataset.story)?'已讀完':'')+(sel?' ✓':'')
 }
 $('btnGo').textContent='開始閱讀《'+BASE[menu.value].title+'》 →'
}
function choose(key){menu.value=key;$('inZy').checked=BASE[key].level==='elem';repaint()}
function launch(){
 ptrPara=-1;pend=null;lastMove=lastSample=pubT=0
 title.textContent=BASE[menu.value].title
 originalStart()
 if(S&&S.stage==='read')$('bReady')?.focus({preventScroll:true})
}
for(const [i,u] of units.entries()){
 const b=document.createElement('button');b.type='button';b.dataset.story=u.id
 b.innerHTML='<span class="tile" aria-hidden="true">'+u.icon+'</span><span><b>'+String(i+1).padStart(2,'0')+'　'+esc(u.title)+'</b><small>'+esc(u.skill)+'</small></span><span class="tag"></span>'
 b.onclick=()=>{if(menu.value!==u.id)$('inZy').checked=true;menu.value=u.id;repaint();launch()}
 $('storyList').append(b)
}
menu.onchange=()=>choose(menu.value)
$('btnGo').onclick=launch
choose(units.find(u=>!done.has(u.id))?.id||units[0].id)
function back(){
 $('sEnd').classList.add('hidden');$('sStart').classList.remove('hidden')
 $('student').classList.remove('zy');$('hudZy').classList.add('hidden');$('hudStars').classList.add('hidden')
 repaint();menu.focus();window.scrollTo(0,0)
}
const finish=showEnd
showEnd=function(){
 finish()
 const i=units.findIndex(u=>u.id===S.lesson)
 if(i>=0){done.add(S.lesson);if(local)try{localStorage.setItem('read-sample:v1:'+S.lesson,'yes')}catch{}}
 const nav=document.createElement('div');nav.className='shelfNav'
 const add=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;nav.append(b)}
 if(i>=0&&i<units.length-1)add('下一篇 · '+units[i+1].title,()=>{back();choose(units[i+1].id);launch()})
 add('回故事島選讀',()=>{back();choose(units.find(u=>!done.has(u.id))?.id||units[0].id)})
 $('bAgain').onclick=()=>{back();launch()}
 $('sEnd').querySelector('.card').prepend(nav);nav.firstChild.focus()
}
const collect=finishCheck
finishCheck=function(ok){
 collect(ok)
 for(const sp of $('text').querySelectorAll('.para.cur .sent')){
   sp.tabIndex=0;sp.setAttribute('role','button')
   sp.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();sp.click()}}
 }
 $('text').querySelector('.para.cur .sent')?.focus({preventScroll:true})
}
// Supply Bopomofo for characters missing from the original subset, without
// changing the lesson text, matching offsets or the student's typed answer.
function supplement(root){
 if(root.nodeType!==1||root.closest('textarea,.zyPlus'))return
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode)
 for(const node of nodes){
  if(node.parentElement.closest('textarea,.zyPlus')||!Array.from(node.data).some(c=>extra[c]))continue
  const frag=document.createDocumentFragment()
  let plain=''
  for(const c of node.data){
   if(!extra[c]){plain+=c;continue}
   if(plain){frag.append(plain);plain=''}
   const el=document.createElement('span');el.className='zyPlus';el.dataset.sound=extra[c];el.textContent=c;frag.append(el)
  }
  frag.append(plain);node.replaceWith(frag)
 }
}
if(window.MutationObserver){
 const obs=new MutationObserver(ms=>{if(S&&units.some(u=>u.id===S.lesson))for(const m of ms)for(const n of m.addedNodes)supplement(n)})
 for(const id of ['text','panel'])obs.observe($(id),{childList:true,subtree:true})
}
})()

