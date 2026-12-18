import type { StaticImageData } from "next/image";
import aiGagyebuCover from "./images/ai-gagyebu/00-cover.png";
import aiGagyebuFlow from "./images/ai-gagyebu/01-flow.png";
import aiGagyebuExamples from "./images/ai-gagyebu/02-examples.png";
import aiGagyebuPromise from "./images/ai-gagyebu/03-promise.png";
import apptechGagyebuCover from "./images/apptech-gagyebu/00-cover.png";
import apptechGagyebuChecklist from "./images/apptech-gagyebu/01-checklist.png";
import apptechGagyebuHabit from "./images/apptech-gagyebu/02-habit.png";
import chungdongGumaeCover from "./images/chungdong-gumae/00-cover.png";
import chungdongGumaeResearch from "./images/chungdong-gumae/01-research.png";
import chungdongGumaeFive from "./images/chungdong-gumae/02-five.png";
import chungdongGumaeQuestions from "./images/chungdong-gumae/03-questions.png";
import gagyebuAppGoreugiCover from "./images/gagyebu-app-goreugi/00-cover.png";
import gagyebuAppGoreugiCriteria from "./images/gagyebu-app-goreugi/01-criteria.png";
import gagyebuAppGoreugiSavely from "./images/gagyebu-app-goreugi/02-savely.png";
import gagyebuAppGoreugiApp from "./images/gagyebu-app-goreugi/03-app.png";
import gagyebuHabitCover from "./images/gagyebu-habit/00-cover.png";
import gagyebuHabitHome from "./images/gagyebu-habit/01-home.png";
import gagyebuHabitComposer from "./images/gagyebu-habit/02-composer.png";
import gagyebuHabitAssistant from "./images/gagyebu-habit/03-assistant.png";
import gagyebuHabitReport from "./images/gagyebu-habit/04-report.png";
import gojeongJichulCover from "./images/gojeong-jichul/00-cover.png";
import gojeongJichulTable from "./images/gojeong-jichul/01-table.png";
import gojeongJichulQuestions from "./images/gojeong-jichul/02-questions.png";
import handalJichulCover from "./images/handal-jichul/00-cover.png";
import handalJichulQuestions from "./images/handal-jichul/01-questions.png";
import handalJichul15min from "./images/handal-jichul/02-15min.png";
import honjaSaenghwalbiCover from "./images/honja-saenghwalbi/00-cover.png";
import honjaSaenghwalbiStats from "./images/honja-saenghwalbi/01-stats.png";
import honjaSaenghwalbiCompare from "./images/honja-saenghwalbi/02-compare.png";
import honjaSaenghwalbiSteps from "./images/honja-saenghwalbi/03-steps.png";
import keopigapCover from "./images/keopigap/00-cover.png";
import keopigapResearch from "./images/keopigap/01-research.png";
import keopigapMath from "./images/keopigap/02-math.png";
import keopigapTips from "./images/keopigap/03-tips.png";
import mujichulChallengeCover from "./images/mujichul-challenge/00-cover.png";
import mujichulChallengeResearch from "./images/mujichul-challenge/01-research.png";
import mujichulChallengeRules from "./images/mujichul-challenge/02-rules.png";
import sikbiCover from "./images/sikbi/00-cover.png";
import sikbiStats from "./images/sikbi/01-stats.png";
import sikbiResearch from "./images/sikbi/02-research.png";
import sikbiFive from "./images/sikbi/03-five.png";
import sobiSeupgwanCover from "./images/sobi-seupgwan/00-cover.png";
import sobiSeupgwanWords from "./images/sobi-seupgwan/01-words.png";
import sobiSeupgwan4weeks from "./images/sobi-seupgwan/02-4weeks.png";
import sobiSeupgwanInsight from "./images/sobi-seupgwan/03-insight.png";
import sugiVsJadongGagyebuCover from "./images/sugi-vs-jadong-gagyebu/00-cover.png";
import sugiVsJadongGagyebuCompare from "./images/sugi-vs-jadong-gagyebu/01-compare.png";
import sugiVsJadongGagyebuCheck from "./images/sugi-vs-jadong-gagyebu/02-check.png";
import sugiVsJadongGagyebuRecord from "./images/sugi-vs-jadong-gagyebu/03-record.png";
import sugiVsJadongGagyebuResearch from "./images/sugi-vs-jadong-gagyebu/04-research.png";
import tongjangJjogaegiCover from "./images/tongjang-jjogaegi/00-cover.png";
import tongjangJjogaegiAccounts from "./images/tongjang-jjogaegi/01-accounts.png";
import tongjangJjogaegiResearch from "./images/tongjang-jjogaegi/02-research.png";
import tongjangJjogaegiChecklist from "./images/tongjang-jjogaegi/03-checklist.png";
import yeonmalJichulCover from "./images/yeonmal-jichul/00-cover.png";
import yeonmalJichulFive from "./images/yeonmal-jichul/01-five.png";
import yeonmalJichulBudget from "./images/yeonmal-jichul/02-budget.png";
import yeonmalJichulExample from "./images/yeonmal-jichul/03-example.png";
import yeonmaljeongsanCardCover from "./images/yeonmaljeongsan-card/00-cover.png";
import yeonmaljeongsanCardRates from "./images/yeonmaljeongsan-card/01-rates.png";
import yeonmaljeongsanCardThreshold from "./images/yeonmaljeongsan-card/02-threshold.png";
import yeonmaljeongsanCardSteps from "./images/yeonmaljeongsan-card/03-steps.png";
import yeonmaljeongsanCardApp from "./images/yeonmaljeongsan-card/04-app.png";

// 가이드 글의 그림 등록부 (91-content §3-8 · §4-A). 그림은 src/content/guide/images/<slug>/<파일>.png에 두고 여기에 한 줄을 더한다.
// 원고가 가리키는 그림(머리말 cover · 본문 `![설명](파일.png)`)과 폴더의 파일 · 이 등록부가 서로 빠짐없이 맞는지는 guides.test.ts가 확인한다.
// 빌드할 때 코드에 묶이므로 가로 · 세로 크기를 미리 알 수 있다 — 그림이 뜨면서 글이 밀리지 않는다
export const guideImages: Record<string, Record<string, StaticImageData>> = {
  "gagyebu-habit": {
    "00-cover.png": gagyebuHabitCover,
    "01-home.png": gagyebuHabitHome,
    "02-composer.png": gagyebuHabitComposer,
    "03-assistant.png": gagyebuHabitAssistant,
    "04-report.png": gagyebuHabitReport,
  },
  "sugi-vs-jadong-gagyebu": {
    "00-cover.png": sugiVsJadongGagyebuCover,
    "01-compare.png": sugiVsJadongGagyebuCompare,
    "02-check.png": sugiVsJadongGagyebuCheck,
    "03-record.png": sugiVsJadongGagyebuRecord,
    "04-research.png": sugiVsJadongGagyebuResearch,
  },
  "ai-gagyebu": {
    "00-cover.png": aiGagyebuCover,
    "01-flow.png": aiGagyebuFlow,
    "02-examples.png": aiGagyebuExamples,
    "03-promise.png": aiGagyebuPromise,
  },
  "apptech-gagyebu": {
    "00-cover.png": apptechGagyebuCover,
    "01-checklist.png": apptechGagyebuChecklist,
    "02-habit.png": apptechGagyebuHabit,
  },
  "gagyebu-app-goreugi": {
    "00-cover.png": gagyebuAppGoreugiCover,
    "01-criteria.png": gagyebuAppGoreugiCriteria,
    "02-savely.png": gagyebuAppGoreugiSavely,
    "03-app.png": gagyebuAppGoreugiApp,
  },
  "sobi-seupgwan": {
    "00-cover.png": sobiSeupgwanCover,
    "01-words.png": sobiSeupgwanWords,
    "02-4weeks.png": sobiSeupgwan4weeks,
    "03-insight.png": sobiSeupgwanInsight,
  },
  "gojeong-jichul": {
    "00-cover.png": gojeongJichulCover,
    "01-table.png": gojeongJichulTable,
    "02-questions.png": gojeongJichulQuestions,
  },
  "handal-jichul": {
    "00-cover.png": handalJichulCover,
    "01-questions.png": handalJichulQuestions,
    "02-15min.png": handalJichul15min,
  },
  "yeonmal-jichul": {
    "00-cover.png": yeonmalJichulCover,
    "01-five.png": yeonmalJichulFive,
    "02-budget.png": yeonmalJichulBudget,
    "03-example.png": yeonmalJichulExample,
  },
  "honja-saenghwalbi": {
    "00-cover.png": honjaSaenghwalbiCover,
    "01-stats.png": honjaSaenghwalbiStats,
    "02-compare.png": honjaSaenghwalbiCompare,
    "03-steps.png": honjaSaenghwalbiSteps,
  },
  "chungdong-gumae": {
    "00-cover.png": chungdongGumaeCover,
    "01-research.png": chungdongGumaeResearch,
    "02-five.png": chungdongGumaeFive,
    "03-questions.png": chungdongGumaeQuestions,
  },
  "tongjang-jjogaegi": {
    "00-cover.png": tongjangJjogaegiCover,
    "01-accounts.png": tongjangJjogaegiAccounts,
    "02-research.png": tongjangJjogaegiResearch,
    "03-checklist.png": tongjangJjogaegiChecklist,
  },
  "yeonmaljeongsan-card": {
    "00-cover.png": yeonmaljeongsanCardCover,
    "01-rates.png": yeonmaljeongsanCardRates,
    "02-threshold.png": yeonmaljeongsanCardThreshold,
    "03-steps.png": yeonmaljeongsanCardSteps,
    "04-app.png": yeonmaljeongsanCardApp,
  },
  "keopigap": {
    "00-cover.png": keopigapCover,
    "01-research.png": keopigapResearch,
    "02-math.png": keopigapMath,
    "03-tips.png": keopigapTips,
  },
  "mujichul-challenge": {
    "00-cover.png": mujichulChallengeCover,
    "01-research.png": mujichulChallengeResearch,
    "02-rules.png": mujichulChallengeRules,
  },
  "sikbi": {
    "00-cover.png": sikbiCover,
    "01-stats.png": sikbiStats,
    "02-research.png": sikbiResearch,
    "03-five.png": sikbiFive,
  },
};
