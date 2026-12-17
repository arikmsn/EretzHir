# ארץ עיר

משחק ארץ עיר בעברית (עם מעבר לאנגלית), בלי פריימוורק ובלי שלב בנייה: HTML, CSS ו-JavaScript רגילים.

## הרצה

מריצים שרת מקומי (נבדק):

```
npm run dev
```

ואז לגלוש אל http://localhost:5173

## מבנה הפרויקט

| קובץ | תפקיד |
|---|---|
| `index.html` | כל המסכים (פתיחה, שם, תפריט, בוט, משחק, ניקוד, אימון, תחרויות, אונליין) |
| `css/style.css` | עיצוב, כולל מצב כהה, רקע ים ורקע כחול |
| `js/data.js` | קטגוריות, אותיות ומאגר המילים בעברית |
| `js/game.js` | משחק נגד בוטים: סיבובים, שעון, סיום, ניקוד וטבלת השוואה |
| `js/player.js` | שם השחקן, localStorage, תפריט ההגדרות |
| `js/lobby.js` | לובי אונליין: נוכחות, הזמנות, אישור ודחייה |
| `js/i18n.js` | עברית/אנגלית: מאגר מילים באנגלית, תרגומי טקסטים, `applyLang` |
| `js/trophies.js` | גביעים: ספירה, הימורים וסגירת חשבון בסוף סיבוב |
| `js/train.js` | מצב אימון בחמישה שלבים |
| `js/tour.js` | תחרויות: 5 סיבובים עם זמן קבוע ודמי כניסה |
| `js/validate.js` | בדיקת תקינות מילים (מאגר + שופט AI כשזמין) |
| `js/wheel.js` | רולטת האותיות |
| `js/online.js` | משחק אונליין אחד על אחד: סנכרון סיבובים ותשובות |
| `js/main.js` | אתחול: `applyLang()` |
| `reference/EretzHir.original.html` | הקובץ המקורי בקובץ אחד, לעיון בלבד |

הסקריפטים נטענים כסקריפטים רגילים (לא modules) בסדר הזה, כי הקוד משתמש במשתנים גלובליים ובמטפלי `onclick` בתוך ה-HTML.

## בקאנד (Neon)

האונליין ושופט המילים רצים על **Neon Function** אחת (פרויקט Neon בשם `eretz-ir`, אזור `aws-eu-central-1`):

| קובץ | תפקיד |
|---|---|
| `server/core.js` | ליבה בלתי תלויה בסביבת ריצה: relay של נוכחות ואירועים דרך Postgres, ושופט מילים דרך Neon AI Gateway |
| `functions/game.js` | נקודת הכניסה של ה-Neon Function (Hono + WebSocket) |
| `server/local.js` | אותה ליבה על Node + `ws` להרצה מקומית |
| `server/smoke.mjs` | בדיקת עשן: שני לקוחות על שני תהליכי שרת שונים |
| `server/schema.sql` | הטבלאות `ei_presence` ו-`ei_events` (כבר הוחלו על הפרויקט) |
| `neon.ts` | הצהרת השירותים לפריסה עם `neon deploy` |
| `js/platform.js` | ה-shim בצד הלקוח: מממש את `claude.use("room")` מעל WebSocket ואת `EI.judge` מעל HTTP |
| `js/config.js` | כתובת הבקאנד (`?api=` בכתובת הדף דורס אותה לצורכי פיתוח) |

### למה relay דרך Postgres?

חיבורי WebSocket מקומיים ל-isolate אחד של הפונקציה, וב-production בקשות מתפזרות בין כמה isolates. לכן כל אירוע וכל שורת נוכחות נכתבים ל-Postgres, וכל תהליך סורק את הטבלאות (פעם ב-0.8 שניות, רק כשיש לו לקוחות מחוברים) ודוחף ללקוחות שלו. ככה שני שחקנים רואים זה את זה גם כשהם על תהליכים שונים. שימו לב: כל טאב פתוח של המשחק מחזיק חיבור WebSocket, והסריקה רצה כל עוד יש חיבור כזה, כך שה-DB ער כל עוד מישהו מחזיק את הדף פתוח, ונרדם רק כשכולם סגרו אותו.

### הרצה מקומית

```
npm run server      # בקאנד על 8787 (קורא DATABASE_URL מ-.env.local)
npm run server:2    # תהליך שני על 8788, לסימולציה של שני isolates
npm run dev         # האתר על 5173
node server/smoke.mjs
```

`.env.local` (לא בגיט) מכיל `DATABASE_URL`, `ALLOWED_ORIGINS` ואת משתני ה-AI Gateway; `neon deploy` ו-`neon link` ממלאים את משתני Neon אוטומטית. בלי בקאנד מקומי אפשר פשוט לפתוח את האתר: הוא פונה לפונקציה הפרוסה.

### פריסה

```
npm i -g neon
neon login
neon link        # לבחור את הפרויקט eretz-ir
neon deploy      # מפעיל AI Gateway ופורס את הפונקציה game
neon functions get game
```

הפונקציה פרוסה בכתובת `https://br-ancient-night-bhpwqjyc-game.compute.c-10.eu-central-1.aws.neon.tech`, וזו ברירת המחדל ב-`js/config.js`. כשהאתר יתארח בדומיין משלו, מוסיפים את ה-origin שלו ל-`ALLOWED_ORIGINS` ב-`neon.ts` ומריצים `neon deploy` שוב.

### שופט המילים

מילה שמתחילה באות הנכונה אבל לא נמצאת במאגר נשלחת ל-`POST /judge`. הפונקציה בודקת קודם בטבלת `ei_words` (פסקי דין קודמים), ורק מילים חדשות נשלחות למודל. לכל מילה שנפסלה המודל מחזיר סיבה קצרה, והיא מוצגת מתחת למילה בטבלת הניקוד, באימון ובטורניר, וגם אצל היריב באונליין. מילה שאושרה ע"י המודל מסומנת ב-🤖.

**ספק המודל:**
- **Claude** (מומלץ): כשמוגדר `ANTHROPIC_API_KEY`, השופט קורא ל-Anthropic API עם `claude-opus-5-5` (נקבע ב-`CLAUDE_MODEL` ב-`neon.ts`), effort נמוך ופלט מובנה (structured outputs). מופעלים גם fallbacks בצד השרת (`fallbacks: "default"`), כך שאם המודל מסרב לבקשה היא עוברת אוטומטית למודל אחר.
- **Neon AI Gateway**: בלי מפתח Anthropic, השופט פונה ל-Gateway (ברירת מחדל `gpt-oss-120b`). כרגע ה-Gateway חסום בחשבון ("paid_plan_required").

כשאף מודל לא זמין, המילה מתקבלת ומסומנת "לא נבדק".

**חיבור מפתח Claude** (המפתח נשאר אצלכם, לא בגיט ולא בצ'אט):
1. יוצרים מפתח ב-Claude Console: https://platform.claude.com/settings/keys
2. מוסיפים שורה ל-`.env.local`: `ANTHROPIC_API_KEY=...`
3. פורסים: `npx neon deploy --env .env.local`
4. `npm run server` המקומי קורא את אותו מפתח מ-`.env.local`.

בדיקות: `node server/judge.test.mjs` (בלי רשת). עם מפתח, `node --env-file=.env.local server/judge-eval-claude.mjs` מריץ 12 מקרים בעברית מול Claude (נבדק: 12/12 עם `claude-opus-5-5`, כ-3 שניות ל-6 מילים). `server/judge-eval.mjs` עושה את אותו הדבר מול מודלים ב-Gateway.

### יריב AI ורולטת AI

- **בוטים קלאסיים** (דני, נועה, איתי, רובוט-אקס): כשיש חיבור לשרת, Claude כותב את המילים שלהם לפי הרמה ומוסיף משפט אחד באופי שלהם. בלי חיבור הם ממשיכים לבחור מהמאגר כמו קודם.
- **🎰 רולטת AI**: קרוסלה של 8 סוכנים (תמונות דמה ב-`img/agents/`), כל אחד ברמה ובאישיות משלו. משחקים מול מי שהרולטה נופלת עליו.
- הנתיב בשרת: `POST /opponent` עם `{lang, letter, bots}`. השרת מקבל רק מזהי דמויות מתוך `PERSONAS` ב-`server/core.js` ולא טקסט חופשי. כל מילה נבדקת שהיא מתחילה באות, ואז עוברת דרך אותו שופט ואותו cache.
- הקושי נשאר בקוד: הסיכוי להשאיר משבצת ריקה וזמן הסיום לפי הרמה. Claude קובע רק כמה נדירות המילים.
- התשובות מתבקשות בזמן שהרולטה של האות מסתובבת. תשובה שמגיעה אחרי שמישהו סיים נזרקת, והבוט נשאר עם מילים מהמאגר.
- מגבלות עלות: 12 קריאות לדקה לכל IP, ומכסה יומית ב-Postgres (טבלת `ei_usage`): 1,500 סיבובי יריב ו-5,000 קריאות שופט. אפשר לשנות דרך `OPPONENT_DAILY_CAP`.
- בדיקות: `node server/opponent.test.mjs` (בלי רשת), `node --env-file=.env.local server/opponent-eval.mjs ב pixel savta prof` (חי).
- התחרויות נשארות על המאגר.
