import { GuideArticle } from "@/domain/guide/GuideArticle";
import { GuideCatalog } from "@/domain/guide/GuideCatalog";
import aiGagyebu from "./ai-gagyebu.md";
import apptechGagyebu from "./apptech-gagyebu.md";
import chungdongGumae from "./chungdong-gumae.md";
import gagyebuAppGoreugi from "./gagyebu-app-goreugi.md";
import gagyebuHabit from "./gagyebu-habit.md";
import gojeongJichul from "./gojeong-jichul.md";
import handalJichul from "./handal-jichul.md";
import honjaSaenghwalbi from "./honja-saenghwalbi.md";
import keopigap from "./keopigap.md";
import mujichulChallenge from "./mujichul-challenge.md";
import sikbi from "./sikbi.md";
import sobiSeupgwan from "./sobi-seupgwan.md";
import sugiVsJadongGagyebu from "./sugi-vs-jadong-gagyebu.md";
import tongjangJjogaegi from "./tongjang-jjogaegi.md";
import yeonmalJichul from "./yeonmal-jichul.md";
import yeonmaljeongsanCard from "./yeonmaljeongsan-card.md";

// 가이드 글 원고 등록부 (91-content §4-2). 새 글은 이 폴더에 <slug>.md를 두고 아래 목록에 한 줄을 더한다.
// 폴더의 원고가 빠짐없이 등록됐는지, 파일 이름과 slug가 같은지는 guides.test.ts가 확인한다.
// 원고 형식이 틀리면 여기서 오류가 나 빌드가 멈춘다
export const guideSources: Record<string, string> = {
  "gagyebu-habit": gagyebuHabit,
  "sugi-vs-jadong-gagyebu": sugiVsJadongGagyebu,
  "ai-gagyebu": aiGagyebu,
  "apptech-gagyebu": apptechGagyebu,
  "gagyebu-app-goreugi": gagyebuAppGoreugi,
  "sobi-seupgwan": sobiSeupgwan,
  "gojeong-jichul": gojeongJichul,
  "handal-jichul": handalJichul,
  "yeonmal-jichul": yeonmalJichul,
  "honja-saenghwalbi": honjaSaenghwalbi,
  "chungdong-gumae": chungdongGumae,
  "tongjang-jjogaegi": tongjangJjogaegi,
  "yeonmaljeongsan-card": yeonmaljeongsanCard,
  "keopigap": keopigap,
  "mujichul-challenge": mujichulChallenge,
  "sikbi": sikbi,
};

export const guideCatalog = new GuideCatalog(Object.values(guideSources).map((source) => GuideArticle.parse(source)));
