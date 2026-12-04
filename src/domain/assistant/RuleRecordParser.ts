import { CategoryCatalog } from "../record/CategoryCatalog";
import type { RecordKind } from "../record/RecordEntry";
import { AmountReader, type AmountSpan } from "./AmountReader";
import type { KnownCard, ParsedDraft, ParseResult } from "./ParsedDraft";
import { RecordDateReader } from "./RecordDateReader";
import { CATEGORY_KEYWORDS, EARNED_WORDS, GAVE_WORDS, IMPORTED_GOODS_CATEGORIES, IMPORTED_GOODS_WORDS, KIND_HEADER_WORDS, KIND_ONLY_KEYWORDS, NOT_PAYMENT_WORDS, PAYMENT_SUFFIXES, PLACE_FIRST_CATEGORIES } from "./recordKeywords";

// 규칙 기반 파서 (앱 rule_record_parser.dart에서 옮김). 네트워크 · 저장 · 로그가 없다.
//
// 순서: 조각으로 끊기 → 금액 읽기 → 구분 → 카테고리 → 결제수단 · 카드 이름 → 내용.
// 규칙은 문장 세트(fixtures/*.json)가 정한다. 규칙을 바꾸면 sentences.test.ts의 결과가 함께 바뀐다.
//
// 값의 범위는 여기서 보장하지 않는다. 0원 · 1조원도 그대로 내보내고 검증기(DraftValidator)가 버린다.

type Match = { kind: string; categoryId: string | null; start: number; length: number };
type Chunk = { line: string; from: number; to: number };

// 쉼표 · 빗금 · 쌍반점 · 가운뎃점, 그리고 숫자가 이어지지 않는 마침표
const DELIMITER = /[,，、/;·。]|\.(?!\d)/g;
// 금액에 붙여 쓴 조사 · 접미사(`4500원이랑`, `9천원을`, `2만원짜리`)는 내용이 아니다
const PARTICLE = /^(?:짜리|어치|이랑|랑|하고|을|를|은|는|이|가|에|도|씩|쯤)(?=\s|$)/;
const EDGE = /^[\s\-–—~:·()[\]"'.,]+|[\s\-–—~:·()[\]"'.,]+$/g;
const LEADING_JOIN = /^(?:이랑|랑|하고|그리고|및)\s+/;
const SPACES = /\s+/g;
const GAVE = new RegExp(`^(?:${GAVE_WORDS.join("|")})\\S*$`);
/** 번 돈임을 알리는 덩어리(`벌었어`) */
const EARNED = new RegExp(`(?<=^|\\s)(?:${EARNED_WORDS.join("|")})\\S*(?=\\s|$)`, "g");
/** 건의 글자 맨 앞에 선 「벌었어」 */
const LEADING_EARNED = new RegExp(`^\\s*(?:${EARNED_WORDS.join("|")})\\S*(?=\\s|$)`);

const end = (m: Match): number => m.start + m.length;

/** 이름 없이 적은 카드(앱 CardWord): 「카드」 — 종류 모름, 「신용카드」 · 「체크카드」 — 그 종류 */
export type CardWord = "any" | "credit" | "check";
/** 결제수단 뒤에 붙여 쓴 조사 — `카드로` `현금으로` `우리카드로` (대화로 기록하기 §15-2) */
const BY_PARTICLE = /^(?:으로|로)(?=\s|$)/;
const BY_PARTICLE_END = /(?:으로|로)$/;
const trimPiece = (raw: string): string => raw.replace(SPACES, " ").replace(EDGE, "");

/** 문장을 읽어 가며 「지금 날짜」를 들고 다닌다. 날짜는 한 번 나오면 뒤 항목이 이어받는다(`어제 점심 9천원, 커피 4500원`) */
class DateCursor {
  /** 지금까지 읽은 날짜. null이면 아직 날짜를 적지 않았다 — 화면 날짜로 저장한다 */
  current: string | null = null;

  constructor(private readonly today: string) {}

  /** [text]에 날짜가 있으면 current를 바꾸고, 날짜 표현을 걷어 낸 글자를 돌려준다 */
  take(text: string): string {
    const read = RecordDateReader.read(text, this.today);
    if (read.date !== null) this.current = read.date;
    return read.rest;
  }
}

/** 문장을 읽어 가며 「지금 종류」를 들고 다닌다 — `수입 2라운드 15만원 팁 3만원`의 팁도 수입이다(앱 _KindCursor) */
class KindCursor {
  /** 지금까지 읽은 머리말. null이면 아직 적지 않았다 */
  current: RecordKind | null = null;

  /** [text]에 종류 머리말이 있으면 current를 바꾸고, 머리말을 걷어 낸 글자를 돌려준다. here는 이 글자에서 읽은 머리말 */
  take(text: string): { rest: string; here: RecordKind | null } {
    const tokens = text.split(/\s+/).filter(Boolean);
    for (let i = 0; i < tokens.length; i++) {
      const kind = KIND_HEADER_WORDS[tokens[i].replace(/[:：-]+$/, "")];
      if (!kind) continue;
      // `수입 맥주` — 바로 뒤가 물건이면 머리말이 아니라 수입품이다
      if (kind === "income" && i + 1 < tokens.length && RuleRecordParser.isImportedGoods(tokens[i + 1])) continue;
      this.current = kind;
      tokens.splice(i, 1);
      return { rest: tokens.join(" "), here: kind };
    }
    return { rest: text, here: null };
  }
}

export class RuleRecordParser {
  private readonly cards: KnownCard[];

  /** [cards]는 등록된 카드. 긴 이름부터 본다 — `삼성카드 taptap`이 `삼성카드`에 먼저 걸리지 않게 */
  constructor(cards: readonly KnownCard[] = []) {
    this.cards = [...cards].sort((a, b) => b.name.length - a.name.length);
  }

  /** [today]는 실제 오늘('YYYY-MM-DD', Asia/Seoul) — `어제` `3일 전`을 읽는 기준이다(화면 날짜가 아니다) */
  parse(text: string, today: string): ParseResult {
    const result: ParseResult = { drafts: [], unparsed: [] };
    const dates = new DateCursor(today);
    // 종류 머리말(`수입` `지출`)도 날짜처럼 이어받는다
    const kinds = new KindCursor();
    // 빗금은 조각을 끊는 기호다 — `11/20`은 끊기 전에 날짜로 바꿔 둔다
    for (const line of text.split("\n")) this.parseLine(RecordDateReader.normalizeSlashDates(line), result, dates, kinds);
    return result;
  }

  /** 한 줄을 쉼표 · 빗금 같은 구분 기호에서 끊는다. 금액 속의 쉼표 · 점(`4,500` `1.2만`)은 끊지 않는다 */
  static splitPieces(line: string): string[] {
    const spans = AmountReader.read(line);
    const pieces: string[] = [];
    let from = 0;
    for (const m of line.matchAll(DELIMITER)) {
      if (spans.some((s) => s.start <= m.index && m.index < s.end)) continue;
      pieces.push(line.slice(from, m.index));
      from = m.index + m[0].length;
    }
    pieces.push(line.slice(from));
    return pieces;
  }

  private parseLine(line: string, result: ParseResult, dates: DateCursor, kinds: KindCursor): void {
    const spans = AmountReader.read(line);
    let from = 0;
    for (const m of line.matchAll(DELIMITER)) {
      // `4,500`의 쉼표와 `1.2만`의 점은 금액의 일부다
      if (spans.some((s) => s.start <= m.index && m.index < s.end)) continue;
      this.parseChunk({ line, from, to: m.index }, spans, result, dates, kinds);
      from = m.index + 1;
    }
    this.parseChunk({ line, from, to: line.length }, spans, result, dates, kinds);
  }

  private parseChunk({ line, from, to }: Chunk, all: AmountSpan[], result: ParseResult, dates: DateCursor, kinds: KindCursor): void {
    if (from >= to) return;
    const inChunk = all.filter((s) => s.start >= from && s.end <= to);
    // 단위가 붙은 금액이 있으면 단위 없는 숫자는 내용이다(`아이폰 15 케이스 2만원`)
    const withUnit = inChunk.filter((s) => s.hasUnit);
    const amounts = withUnit.length ? withUnit : inChunk;
    if (!amounts.length) {
      // 금액 없이 날짜만 적은 조각(`어제, 커피 만원`)은 뒤 항목의 날짜다.
      // 알아듣지 못했다고 알릴 때는 적은 그대로 보여 준다(날짜 낱말을 빼지 않는다).
      // 머리말만 적은 조각(`수입, 2라운드 15만원`)도 뒤 항목의 종류다
      const chunk = line.slice(from, to);
      if (trimPiece(kinds.take(dates.take(chunk)).rest)) result.unparsed.push(trimPiece(chunk));
      return;
    }
    for (const [amount, text] of this.itemsOf({ line, from, to }, amounts)) {
      // 이 건의 글자에 날짜가 있으면 여기서부터 그 날짜다. 없으면 앞의 날짜를 이어받는다
      const rest = dates.take(text);
      // 이 건의 글자에 종류 머리말이 있으면 여기서부터 그 종류다(날짜와 같다)
      const head = kinds.take(rest);
      result.drafts.push({ ...this.draft(amount, head.rest, head.here, kinds.current), date: dates.current });
    }
  }

  /** 금액이 나올 때마다 한 건이다. 금액이 맨 앞에 오는 문장(`4500원 커피 9000원 점심`)은 금액 **뒤** 글자가 그 건의 내용이다 */
  private itemsOf({ line, from, to }: Chunk, amounts: AmountSpan[]): [number, string][] {
    const amountFirst = amounts.length > 1 && !line.slice(from, amounts[0].start).trim();
    const items = amounts.map((a, i): [number, string] => {
      const isLast = i === amounts.length - 1;
      let before = "";
      let after: string;
      if (amountFirst) {
        after = line.slice(a.end, isLast ? to : amounts[i + 1].start);
      } else {
        before = line.slice(i === 0 ? from : amounts[i - 1].end, a.start);
        // 마지막 금액 뒤에 남은 글자(`… 체크카드`)는 마지막 건에 붙는다
        after = isLast ? line.slice(a.end, to) : "";
      }
      return [a.value, `${before} ${after.replace(PARTICLE, "")}`];
    });
    // `알바로 15만원 벌었어 점심 8천원` — 금액 바로 뒤의 「벌었어」는 그 금액의 말이다.
    // 금액 사이의 글자는 뒤 건의 내용으로 읽으므로, 이 낱말만 앞 건으로 돌려보낸다
    if (!amountFirst) {
      for (let i = 1; i < items.length; i++) {
        const lead = LEADING_EARNED.exec(items[i][1]);
        if (!lead) continue;
        items[i - 1][1] = `${items[i - 1][1]} ${lead[0].trim()}`;
        items[i][1] = items[i][1].slice(lead.index + lead[0].length);
      }
    }
    return items;
  }

  // ── 한 건 만들기 ──────────────────────────────────────

  /** [header]는 이 건의 글자에 적힌 종류 머리말, [inherited]는 앞에서 이어받은 머리말(이 건에 머리말이 있으면 둘은 같다) */
  private draft(amount: number, rawText: string, header: RecordKind | null = null, inherited: RecordKind | null = null): Omit<ParsedDraft, "date"> {
    // 1. 등록한 카드 이름
    const taken = this.takeCard(rawText);
    const { card } = taken;
    let { text } = taken;
    // 2. 구분 · 카테고리. 번 돈임을 알리는 낱말(`벌었어`)은 구분만 알려 주고 내용에는 남기지 않는다
    const earned = new RegExp(EARNED.source).test(text);
    if (earned) text = text.replace(EARNED, " ");
    let match = RuleRecordParser.classify(text);
    let kind = (match?.kind ?? "expense") as RecordKind;
    // 사전의 낱말이 수입 · 상환 · 저축이라고 하면 그대로 따른다(`수입 월급 300만원`은 급여다)
    if (match === null || match.kind === "expense") {
      // 이 건에 직접 적은 말(`수입 …` · `… 벌었어`)이 먼저다. 이어받은 머리말은 이 건에 구분을 알 만한 낱말이 없을 때만 —
      // `수입 알바 15만원 점심 9천원`의 점심은 지출이다
      const said = header ?? (earned ? "income" : null);
      const wanted = said ?? (match === null && !RuleRecordParser.gaveIn(text) ? inherited : null) ?? "expense";
      if (wanted !== "expense") {
        // 지출 카테고리를 수입에 붙이지 않는다 — 비워 둔다(「기타」로 채우지 않는다)
        kind = wanted;
        match = null;
      }
    }
    // 3. 결제수단 낱말
    const paid = RuleRecordParser.takePayment(text, match, card?.method ?? null);
    // 4. 카드라고만 적었을 때(`카드로` · `신용카드로`) — 등록한 카드가 하나로 정해지면 그 카드다(§15-3)
    const picked = !card && paid.saidCard ? RuleRecordParser.cardForWord(paid.saidCard, this.cards) : null;
    const isExpense = kind === "expense";
    return {
      kind,
      amount,
      categoryId: match?.categoryId ?? null,
      title: RuleRecordParser.title(paid.kept.join(" ")),
      paymentMethod: isExpense ? (picked?.method ?? paid.method) : null,
      cardName: isExpense ? ((picked ? picked.card?.name : card?.name) ?? null) : null,
    };
  }

  private takeCard(text: string): { card: KnownCard | null; text: string } {
    for (const card of this.cards) {
      const name = card.name.trim();
      const at = name ? text.indexOf(name) : -1;
      // 이름 뒤에 붙여 쓴 조사(`우리카드로`)는 내용이 아니다
      if (at >= 0) return { card, text: `${text.slice(0, at)} ${text.slice(at + name.length).replace(BY_PARTICLE, "")}` };
    }
    return { card: null, text };
  }

  /**
   * 이름 없이 적은 카드([said])를 등록한 카드([cards])와 맞춘다(대화로 기록하기 §15-3, 앱 cardForWord 와 같다).
   * 그 종류의 카드가 한 장뿐이면 그 카드. 여러 장이면 고르지 않는다 — 종류만 남기고 화면이 되묻는다.
   * 「카드」만 적었는데 등록한 카드가 모두 체크카드면 체크카드, 그 밖에는 신용카드
   */
  static cardForWord(said: CardWord, cards: readonly KnownCard[]): { card: KnownCard | null; method: string } {
    const named = cards.filter((c) => c.name.trim());
    const fits = said === "any" ? named : named.filter((c) => c.method === (said === "credit" ? "credit_card" : "check_card"));
    if (fits.length === 1) return { card: fits[0], method: fits[0].method };
    if (said !== "any") return { card: null, method: said === "credit" ? "credit_card" : "check_card" };
    return { card: null, method: named.length && named.every((c) => c.method === "check_card") ? "check_card" : "credit_card" };
  }

  /** 결제수단 낱말은 내용에서 뺀다. 카테고리 낱말의 일부(`교통카드`, `카드 대금`)면 건드리지 않는다 */
  private static takePayment(text: string, match: Match | null, cardMethod: string | null): { method: string | null; kept: string[]; saidCard: CardWord | null } {
    let method = cardMethod;
    let saidCard: CardWord | null = null;
    const kept: string[] = [];
    let cursor = 0;
    for (const token of text.split(/\s+/)) {
      const at = text.indexOf(token, cursor);
      cursor = at + token.length;
      if (!token) continue;
      const pay = RuleRecordParser.paymentOf(token);
      const partOfKeyword = match !== null && match.start >= 0 && at < end(match) && match.start < cursor;
      if (pay !== null && !partOfKeyword) {
        if (method === null) {
          method = pay.method;
          saidCard = pay.card;
        }
      } else kept.push(token);
    }
    return { method, kept, saidCard };
  }

  /**
   * 결제수단 낱말인가. 조사가 붙어도 알아본다(`카드로` · `신용카드로` · `현금으로`, §15-2).
   * 낱말이 딱 「카드」 · 「신용카드」 · 「체크카드」뿐일 때만 이름 없이 적은 카드다 — `삼성카드`처럼 앞에 이름이 붙었으면
   * (등록하지 않은) 다른 카드라 등록한 카드와 맞추지 않는다
   */
  private static paymentOf(token: string): { method: string; card: CardWord | null } | null {
    for (const t of new Set([token, token.replace(BY_PARTICLE_END, "")])) {
      if (!t) continue;
      if (NOT_PAYMENT_WORDS.includes(t)) return null;
      const hit = PAYMENT_SUFFIXES.find(([suffix]) => t.endsWith(suffix));
      if (!hit) continue;
      const [suffix, method] = hit;
      const card: CardWord | null = t !== suffix ? null : method === "credit_card" ? (suffix === "카드" ? "any" : "credit") : method === "check_card" ? "check" : null;
      return { method, card };
    }
    return null;
  }

  /** [text]에 돈을 준 쪽임을 알리는 낱말이 있는가 */
  private static gaveIn(text: string): boolean {
    return text.split(/\s+/).some((t) => t && GAVE.test(t));
  }

  /** `수입 맥주`의 맥주처럼, 「수입」 바로 뒤에 와서 수입품임을 알리는 덩어리인가 */
  static isImportedGoods(token: string): boolean {
    const lower = token.toLowerCase();
    if (IMPORTED_GOODS_WORDS.some((w) => lower.includes(w))) return true;
    const match = RuleRecordParser.classify(lower);
    return match !== null && match.kind === "expense" && match.categoryId !== null && IMPORTED_GOODS_CATEGORIES.includes(match.categoryId);
  }

  // ── 구분 · 카테고리 ─────────────────────────────────────

  /**
   * 구분을 먼저 정하고 그 구분 안에서 카테고리를 찾는다.
   * 수입 · 상환 · 저축 낱말이 하나라도 있으면 그 구분이다(`보험 환급`은 수입).
   * 없으면 지출이고, 카테고리 낱말도 없으면 비워 둔다 — 「기타」로 채우지 않는다
   */
  private static classify(text: string): Match | null {
    const lower = text.toLowerCase();
    const tokens = lower.split(/\s+/).filter(Boolean);
    const found = RuleRecordParser.findKeywords(lower, tokens);
    if (!found.length) return null;
    const nonExpense = found.filter((m) => m.kind !== "expense");
    if (!nonExpense.length) return RuleRecordParser.bestExpense(found);
    const kind = RuleRecordParser.best(nonExpense)!.kind;
    // `엄마 용돈 드림` — 수입 낱말이 있어도 준 돈이면 지출이다. 수입과 지출이 뒤바뀌면 합계가 틀어진다.
    // 카테고리는 지출 낱말이 따로 없으면 비워 둔다
    if (kind === "income" && tokens.some((t) => GAVE.test(t))) return RuleRecordParser.bestExpense(found.filter((m) => m.kind === "expense"));
    const inKind = found.filter((m) => m.kind === kind);
    return RuleRecordParser.best(inKind.filter((m) => m.categoryId !== null)) ?? RuleRecordParser.best(inKind);
  }

  /**
   * [text]에서 구분과 카테고리를 읽는다 — 기록 초안을 만들 때와 **같은 사전, 같은 규칙**이다. 낱말을 찾지 못하면 null.
   * 대화로 물어보기가 「이번 달 카페 얼마」의 카테고리를 읽는 데 쓴다(사전을 따로 두면 기록과 질문이 같은 낱말을 다르게 읽는다)
   */
  static classifyText(text: string): { kind: string; categoryId: string | null } | null {
    const match = RuleRecordParser.classify(text);
    return match && { kind: match.kind, categoryId: match.categoryId };
  }

  private static findKeywords(lower: string, tokens: string[]): Match[] {
    const found: Match[] = [];
    const look = (keyword: string, kind: string, categoryId: string | null): void => {
      if (keyword.startsWith("=")) {
        const word = keyword.slice(1);
        if (tokens.includes(word)) found.push({ kind, categoryId, start: lower.indexOf(word), length: word.length });
        return;
      }
      const at = lower.indexOf(keyword);
      if (at >= 0) found.push({ kind, categoryId, start: at, length: keyword.length });
    };
    for (const [id, words] of Object.entries(CATEGORY_KEYWORDS)) {
      const kind = CategoryCatalog.kindOf(id);
      if (kind !== null) for (const w of words) look(w, kind, id);
    }
    for (const [kind, words] of Object.entries(KIND_ONLY_KEYWORDS)) for (const w of words) look(w, kind, null);
    return found;
  }

  private static bestExpense(matches: Match[]): Match | null {
    return RuleRecordParser.best(matches.filter((m) => m.categoryId !== null && PLACE_FIRST_CATEGORIES.includes(m.categoryId))) ?? RuleRecordParser.best(matches);
  }

  /** 긴 낱말이 이기고, 길이가 같으면 앞에 나온 낱말이 이긴다 */
  private static best(matches: Match[]): Match | null {
    let best: Match | null = null;
    for (const m of matches) {
      if (best === null || m.length > best.length || (m.length === best.length && m.start < best.start)) best = m;
    }
    return best;
  }

  // ── 내용 ──────────────────────────────────────────────

  private static title(raw: string): string | null {
    const t = trimPiece(raw).replace(LEADING_JOIN, "").trim();
    return t || null;
  }
}
