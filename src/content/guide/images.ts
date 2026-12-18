import type { StaticImageData } from "next/image";
import aiGagyebuCover from "./images/ai-gagyebu/00-cover.png";
import aiGagyebuFlow from "./images/ai-gagyebu/01-flow.png";
import aiGagyebuExamples from "./images/ai-gagyebu/02-examples.png";
import aiGagyebuPromise from "./images/ai-gagyebu/03-promise.png";
import apptechGagyebuCover from "./images/apptech-gagyebu/00-cover.png";
import apptechGagyebuChecklist from "./images/apptech-gagyebu/01-checklist.png";
import apptechGagyebuHabit from "./images/apptech-gagyebu/02-habit.png";
import gagyebuAppGoreugiCover from "./images/gagyebu-app-goreugi/00-cover.png";
import gagyebuAppGoreugiCriteria from "./images/gagyebu-app-goreugi/01-criteria.png";
import gagyebuAppGoreugiSavely from "./images/gagyebu-app-goreugi/02-savely.png";
import gagyebuAppGoreugiApp from "./images/gagyebu-app-goreugi/03-app.png";
import gagyebuHabitCover from "./images/gagyebu-habit/00-cover.png";
import gagyebuHabitHome from "./images/gagyebu-habit/01-home.png";
import gagyebuHabitComposer from "./images/gagyebu-habit/02-composer.png";
import gagyebuHabitAssistant from "./images/gagyebu-habit/03-assistant.png";
import gagyebuHabitReport from "./images/gagyebu-habit/04-report.png";
import sugiVsJadongGagyebuCover from "./images/sugi-vs-jadong-gagyebu/00-cover.png";
import sugiVsJadongGagyebuCompare from "./images/sugi-vs-jadong-gagyebu/01-compare.png";
import sugiVsJadongGagyebuCheck from "./images/sugi-vs-jadong-gagyebu/02-check.png";
import sugiVsJadongGagyebuRecord from "./images/sugi-vs-jadong-gagyebu/03-record.png";
import sugiVsJadongGagyebuResearch from "./images/sugi-vs-jadong-gagyebu/04-research.png";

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
};
