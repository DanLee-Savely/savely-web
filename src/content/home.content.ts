import { ASSISTANT_CHAT_HREF } from "@/lib/assistantLink";

// 화면 문구 원본: docs/spec/content.json (Figma 라이트 시안). 문구를 바꿀 때는 사용자 확인 후 두 파일을 함께 고친다.
// \n은 Figma의 수동 줄바꿈이다. pc/mobile 값이 나뉜 문구는 BreakText로 그린다.
// 초안(사용자 확인 필요): meta, hero.device.screens[].alt, waitlistDialog.submitting · errors, a11y
export const homeContent = {
  meta: {
    // 제목 · 설명은 검색어를 담아 바꿨다 (90-measurement-search §4, 대표 승인 2026-11-26)
    title: "세이블리 — 대화로 적는 AI 가계부",
    description:
      "직접 입력하는 수기 가계부의 습관은 지키고, 귀찮은 입력은 AI와 대화로 줄였어요. 하루를 마무리하면 세이블리 포인트가 쌓이는 기록 앱테크, 출시 알림을 신청하세요.",
    // 검색엔진에 주는 조직 정보(Organization · WebSite JSON-LD, 90 §3-2). sameAs에는 공식 채널 주소를 넣는다
    organization: {
      name: "세이블리",
      alternateName: "Savely",
      email: "contact@savelyglobal.com",
      sameAs: ["https://blog.naver.com/savelyglobal"],
    },
  },
  gnb: {
    menu: [
      {
        label: "소개",
        target: "#empathy",
      },
    ],
    cta: "출시 알림 신청",
  },
  hero: {
    eyebrow: "직접 적으며 소비를 돌아보는 가계부",
    title: {
      pc: "오늘의 기록이 습관이 되고,\n그 습관이 인생을 바꿉니다",
      mobile: "오늘의 기록이\n습관이 되고,\n그 습관이\n인생을 바꿉니다",
    },
    desc: "하루 한 번 적고 마무리하는 작은 습관으로\n나와 가족의 소비를 함께 돌아봐요.",
    cta: "출시 알림 신청",
    // 보조 버튼: /app 기록 체험판 (00-decisions M10). PC만 표시. 대화 패널을 연 채로 들어간다(80 E5)
    secondaryCta: { label: "웹에서 체험하기", href: ASSISTANT_CHAT_HREF },
    note: "iOS · Android로 출시될 예정이에요",
    device: {
      screens: [
        {
          label: "홈 · 오늘의 기록",
          image: "savely_light_01_home.png",
          alt: "세이블리 앱 홈 화면 — 오늘 기록 전 상태와 이번 달 소비 요약, 목표 진행률",
        },
        {
          label: "기록 작성",
          image: "savely_light_02_record_input.png",
          alt: "세이블리 기록 작성 화면 — 카테고리, 금액, 지출 이유를 입력",
        },
        {
          label: "달력 · 마무리 도장",
          image: "savely_light_03_calendar.png",
          alt: "세이블리 달력 화면 — 마무리한 날에 도장이 찍힌 10월 달력",
        },
        {
          label: "하루 기록 상세",
          image: "savely_light_04_day_detail.png",
          alt: "세이블리 하루 기록 상세 화면 — 마무리 완료와 기록 3건",
        },
        {
          label: "AI 리포트",
          image: "savely_light_05_report.png",
          alt: "세이블리 AI 리포트 화면 — 이번 달 총지출과 주차별 지출 추이",
        },
      ],
    },
  },
  empathy: {
    id: "empathy",
    eyebrow: "이런 적 있으신가요",
    title: "가계부, 써 봤는데\n달라진 게 없었다면",
    bubbles: [
      "명세서를 봐도 뭘 샀는지 기억나지 않아요",
      "월말 카드값은 늘 생각보다 많아요",
      "그래프는 봤는데, 그다음을 모르겠어요",
    ],
    closing: {
      pc: "몇 번을 다시 시작해도 몇 주를 넘기기 어려웠다면,\n의지의 문제가 아닐 수 있어요.",
      mobile:
        "몇 번을 다시 시작해도\n몇 주를 넘기기 어려웠다면,\n의지의 문제가 아닐 수 있어요.",
    },
    typing: "•  •  •",
  },
  problem: {
    id: "problem",
    eyebrow: "문제는",
    title: {
      pc: "모르는 사이에 같은 한 달이 반복돼요",
      mobile: "모르는 사이에\n같은 한 달이\n반복돼요",
    },
    desc: "돈을 몰라서가 아니라, 돌아볼 틈이 없어서예요.",
    steps: [
      {
        title: "쓰고",
        desc: "결제는 터치\n한 번이면 끝나요",
      },
      {
        title: "잊고",
        desc: "작은 결제는 금방\n기억에서 사라져요",
      },
      {
        title: "놀라고",
        desc: "월말 명세서에서야\n합계를 봐요",
      },
      {
        title: "반복하고",
        desc: "무엇을 바꿀지 모른 채\n다음 달이 시작돼요",
      },
    ],
    repeat: "점검이 빠지면 이 흐름이 매달 반복돼요",
    example: {
      label: "그 사이 작은 지출이 쌓이면 (예시)",
      items: [
        {
          label: "하루",
          value: "5,000원",
        },
        {
          label: "한 달",
          value: "150,000원",
        },
        {
          label: "1년",
          value: "1,825,000원",
          emphasis: true,
        },
      ],
      note: "30일 · 365일 기준으로 단순 계산했어요.",
    },
  },
  literacy: {
    id: "literacy",
    eyebrow: "그래서 중요한 것",
    title: {
      pc: "금융 문해력이 왜 중요할까요",
      mobile: "금융 문해력이\n왜 중요할까요",
    },
    desc: {
      pc: "아는 것뿐 아니라, 챙기는 습관까지가 금융 문해력이에요",
      mobile: "아는 것뿐 아니라,\n챙기는 습관까지가 금융 문해력이에요",
    },
    stats: [
      {
        label: "돈에 대해 아는 것",
        value: "73.6",
        unit: "점",
        desc: "OECD 평균(66.9점)보다 높아요.",
        tooltip: "금융 지식 영역 점수예요. (OECD 평균 66.9점)",
        avg: { value: 66.9, label: "OECD 평균 66.9" },
      },
      {
        label: "미래를 대비하는 태도",
        value: "53.7",
        unit: "점",
        desc: "OECD 평균(58.0점)보다 낮아요.",
        tooltip: "미래 대비와 관련된 금융 태도 점수예요. (OECD 평균 58.0점)",
        avg: { value: 58.0, label: "OECD 평균 58.0" },
      },
      {
        label: "평소 내 돈 상황을 점검하는 습관",
        value: "43.4",
        unit: "점",
        desc: "절반에도 못 미쳐요.\n알고 있어도 꾸준히 챙기기는 쉽지 않아요.",
        tooltip: "금융 행위 영역의 세부 항목 ‘평소 재무 상황 점검’ 점수예요.",
        // OECD/INFE 2023 Annex D Table 2.13 (00-decisions D11)
        avg: { value: 70.2, label: "OECD 평균 70.2" },
      },
    ],
    tooltipSource:
      "출처: 한국은행 · 금융감독원 「2024 전국민 금융이해력 조사」 (2025.4.29 발표)",
    // 문제 카드 — 값은 [숫자 + 단위] 묶음 배열, valueText는 스크린리더용. 수치는 출시 전 최신 값으로 재확인(00-decisions G5)
    issues: {
      title: {
        pc: "아는 것은 상위권, 챙기는 습관은 아직이에요",
        mobile: "아는 것은 상위권,\n챙기는 습관은 아직이에요",
      },
      desc: {
        pc: "한국은 경제 규모 세계 13위, 금융 지식은 국제 조사 39개국 중 4위예요.\n하지만 점검하고 대비하는 습관이 약한 사이, 이런 일들이 늘고 있어요.",
        mobile:
          "한국은 경제 규모 세계 13위,\n금융 지식은 국제 조사 39개국 중 4위예요.\n하지만 점검하고 대비하는 습관이 약한 사이,\n이런 일들이 늘고 있어요.",
      },
      relatedLabel: "관련 지표",
      cards: [
        {
          label: "카드값을 다음 달로 미루는 리볼빙",
          value: [
            { num: "7", unit: "조" },
            { num: "521", unit: "억 원" },
          ],
          valueText: "7조 521억 원",
          desc: "이번 달 카드값을 다 내지 못하고\n다음 달로 넘긴 잔액이에요. (2026년 9월 말)",
          related: "평소 재무 상황 점검 43.4점",
          // 억 원, 여신금융협회 집계 3~9월 말
          chart: {
            bars: [
              { label: "3월", value: 66725, valueLabel: "6조 6,725억" },
              { label: "4월", value: 67065 },
              { label: "5월", value: 67999 },
              { label: "6월", value: 68321 },
              { label: "7월", value: 68759 },
              { label: "8월", value: 69994 },
              { label: "9월", value: 70521, valueLabel: "7조 521억" },
            ],
          },
        },
        {
          label: "준비 없이 맞는 노후",
          value: [{ num: "39.7", unit: "%" }],
          valueText: "39.7%",
          desc: "노인 소득 빈곤율 OECD 1위,\n평균(14.8%)의 약 2.7배예요.",
          related: "장기 재무 목표 설정 42.5점",
          chart: {
            bars: [
              { label: "OECD 평균", value: 14.8, valueLabel: "14.8%" },
              { label: "한국", value: 39.7, valueLabel: "39.7%" },
            ],
          },
        },
        {
          label: "보이스피싱 피해",
          value: [
            { num: "1", unit: "조" },
            { num: "2,578", unit: "억 원" },
          ],
          valueText: "1조 2,578억 원",
          desc: "2025년 피해액으로, 처음 1조 원을 넘었어요.\n(전년보다 47.2% 증가)",
          related: "디지털 금융이해력 43점 (OECD 평균 55점)",
          chart: {
            bars: [
              { label: "2024년", value: 8546, valueLabel: "8,546억" },
              { label: "2025년", value: 12578, valueLabel: "1조 2,578억" },
            ],
          },
        },
      ],
    },
    quote: {
      title: "금융문해력이란?",
      text: "“올바른 금융 결정을 내리고 결국 나의 금융 웰빙을 이루기 위해 필요한 인식, 지식, 기술, 태도, 행동을 모두 합한 것”",
      cite: "OECD/INFE (2020) · 번역 가안",
    },
    source: {
      pc: "출처: 한국은행 · 금융감독원 「2024 전국민 금융이해력 조사」(2025.4.29 발표) · OECD/INFE (2020)\nIMF 세계경제전망(2026.10, 2025년 GDP) · OECD/INFE 금융이해력 조사(2023) · 여신금융협회(2026.9월 말 기준) · OECD 「한눈에 보는 연금 2025」 · 경찰청(2026.1 발표)",
      mobile: "출처: 한국은행 · 금융감독원 「2024 전국민 금융이해력 조사」(2025.4.29 발표) · OECD/INFE (2020) · IMF 세계경제전망(2026.10, 2025년 GDP) · OECD/INFE 금융이해력 조사(2023) · 여신금융협회(2026.9월 말 기준) · OECD 「한눈에 보는 연금 2025」 · 경찰청(2026.1 발표)",
    },
  },
  solution: {
    id: "solution",
    eyebrow: "해결책은 세이블리",
    title: {
      pc: "점검을 습관으로 만드는 가계부, 세이블리",
      mobile: "점검을 습관으로\n만드는 가계부,\n세이블리",
    },
    desc: {
      pc: "적고, 돌아보고, 마무리하는 하루 한 번의 정리로 아는 것을 습관으로 바꿔요.",
      mobile:
        "적고, 돌아보고, 마무리하는 하루 한 번의 정리로\n아는 것을 습관으로 바꿔요.",
    },
    steps: [
      {
        no: "01",
        title: "쓴 돈을 직접 적어요",
        desc: "자동으로 불러오지 않고 직접 적기 때문에, 쓰는 순간을 한 번 더 생각하게 돼요.",
        image: "savely_light_02_record_input.png",
      },
      {
        no: "02",
        title: "하루를 돌아보고 마무리해요",
        desc: "정해 둔 시간이 되면 오늘 기록을 확인하고 마무리해요. 얼마를 썼고 어디에 많이 썼는지 바로 보여요.",
        image: "savely_light_03_calendar.png",
      },
      {
        no: "03",
        title: "쌓인 기록에서 내 습관을 발견해요",
        desc: "이번 달 어디에 많이 썼는지, 지난달과 무엇이 달라졌는지, 어떤 기분일 때 지갑이 열렸는지 리포트로 알려드려요.",
        image: "savely_light_05_report.png",
      },
    ],
    report: { before: "10월 가장 많이 쓴 곳은 ", em: "식비", after: "예요" },
  },
  // 05b 대화로 기록하기 (대표 확정 2026-11-26). 대화 그림은 실제 패널을 본뜬 정적 그림이다
  assistant: {
    id: "assistant",
    eyebrow: "자주 듣는 이야기",
    title: {
      pc: "“매일 적기 너무 귀찮아요”\n— 그래서 대화로 적게 했어요",
      mobile: "“매일 적기\n너무 귀찮아요”\n그래서 대화로\n적게 했어요",
    },
    desc: {
      pc: "직접 적는 수기 가계부라야 쓰는 순간을 돌아보게 되고, 그게 습관이 돼요. 그래서 세이블리는 적는 일을 없애지 않고, AI 기록 도우미와 대화하듯 한 문장으로 적는 AI 가계부를 만들었어요.",
      mobile:
        "직접 적는 수기 가계부라야 쓰는 순간을\n돌아보게 되고, 그게 습관이 돼요. 그래서\n세이블리는 적는 일을 없애지 않고,\nAI 기록 도우미와 대화하듯 한 문장으로\n적는 AI 가계부를 만들었어요.",
    },
    // 버튼은 PC만 표시(/app은 PC 전용 — M16). 대화 패널을 연 채로 들어간다(80 E5)
    cta: { label: "웹 체험판에서 AI 기록 도우미 써 보기", href: ASSISTANT_CHAT_HREF },
    chat: {
      title: "대화로 기록하기",
      messages: [
        { from: "me", text: "매일 적는 거, 너무 귀찮은데 어떻게 해요?" },
        { from: "assistant", text: "「점심 9천원, 커피 4500원」처럼 한 문장만 적어 주세요. 정리는 제가 할게요." },
        { from: "me", text: "점심 김치찌개 9천원, 다이소에서 세제 만이천원" },
        { from: "assistant", text: "2건으로 정리했어요. 맞는지 확인하고 저장해 주세요" },
      ],
      drafts: [
        { icon: "food", title: "점심 김치찌개", sub: "지출 · 식비", amount: "9,000원", ai: false, reasons: true },
        { icon: "grocery", title: "다이소 세제", sub: "지출 · 마트·생필품", amount: "12,000원", ai: true, reasons: false },
      ],
      aiBadge: "AI가 정리",
      reasons: ["필요해서", "충동적", "가치소비", "필수지출", "기타"],
      pickedReason: "필요해서",
    },
    cards: [
      {
        icon: "sparkles",
        title: "한 문장이면, AI 기록 도우미가 정리해요",
        desc: "「점심 9천원, 커피 4500원」처럼 적으면 날짜 · 금액 · 카테고리를 알아듣고 기록 카드로 만들어 드려요. 확인하고 저장만 누르면 돼요.",
      },
      {
        icon: "smile",
        title: "이유와 기분은 내가 골라요",
        desc: "왜 썼는지, 그때 기분은 어땠는지는 AI가 대신 채우지 않아요. 직접 고르는 그 순간이 소비를 자각하게 해요.",
      },
      {
        icon: "question",
        title: "물어보면, 내 기록으로 답해요",
        desc: "「이번 달 카페 얼마」처럼 물어보면 적은 기록에서 센 숫자로 바로 답해요. 대화하며 내 돈의 흐름을 돌아봐요.",
      },
    ],
  },
  reward: {
    id: "reward",
    eyebrow: "습관이 되는 앱테크",
    title: {
      pc: "매일의 마무리가, 쓸 수 있는 포인트로 쌓여요",
      mobile: "매일의 마무리가,\n쓸 수 있는 포인트로\n쌓여요",
    },
    desc: {
      pc: "꾸준히 마무리할수록 포인트가 쌓이고, 쌓인 포인트가 내일 다시 기록할 이유가 돼요.",
      mobile:
        "꾸준히 마무리할수록 포인트가 쌓이고,\n쌓인 포인트가 내일 다시 기록할 이유가 돼요.",
    },
    loop: ["적고", "마무리하고", "포인트 받고", "내일 또 적고"],
    loopBadge: "+P",
    cards: [
      {
        title: "마무리할 때마다",
        desc: "하루를 마무리하면\n세이블리 포인트가 쌓여요.",
      },
      {
        title: "꾸준할수록 더",
        desc: "한 주를 빠짐없이 채우면\n보너스 포인트가 더해져요.",
      },
      {
        title: "쓸 수 있는 포인트",
        desc: "마켓이 열리면 편의점 · 배달\n상품권 등으로 바꿀 수 있어요.",
      },
    ],
  },
  habit: {
    id: "habit",
    eyebrow: "달라지는 한 달",
    title: {
      pc: "점검이 습관이 되면, 한 달이 달라져요",
      mobile: "점검이 습관이 되면,\n한 달이 달라져요",
    },
    desc: "같은 한 달이라도, 매일 돌아보면 흐름이 바뀌어요.",
    before: {
      label: "점검이 빠진 한 달",
      steps: [
        {
          title: "쓰고",
          desc: "결제는 터치\n한 번이면 끝나요",
        },
        {
          title: "잊고",
          desc: "작은 결제는 금방\n기억에서 사라져요",
        },
        {
          title: "놀라고",
          desc: "월말 명세서에서야\n합계를 봐요",
        },
        {
          title: "반복하고",
          desc: "무엇을 바꿀지 모른 채\n다음 달이 시작돼요",
        },
      ],
    },
    after: {
      label: "세이블리와 함께한 한 달",
      steps: [
        {
          title: "적고",
          desc: "쓰는 순간 직접 적으며\n한 번 더 생각해요",
        },
        {
          title: "마무리하고",
          desc: "정해 둔 시간에\n오늘 쓴 돈을 돌아봐요",
        },
        {
          title: "발견하고",
          desc: "어디에 많이 썼는지\n리포트로 봐요",
        },
        {
          title: "바꾸고",
          desc: "작은 것 하나부터\n바꿔 봐요",
        },
      ],
    },
    calendar: { month: "10월", count: "마무리 {n}/31일" },
    repeat: {
      pc: "이 흐름이 반복될수록 습관이 되고, 습관이 되면 한 달이 달라져요.",
      mobile:
        "이 흐름이 반복될수록 습관이 되고,\n습관이 되면 한 달이 달라져요.",
    },
  },
  waitlistSection: {
    id: "waitlist",
    title: {
      pc: "출시되면 가장 먼저 알려드릴게요",
      mobile: "출시되면\n가장 먼저 알려드릴게요",
    },
    desc: {
      pc: "출시 알림을 신청하시면, 오픈 소식을 가장 먼저 보내 드려요.",
      mobile: "출시 알림을 신청하시면,\n오픈 소식을 가장 먼저 보내 드려요.",
    },
    cta: "출시 알림 신청",
  },
  waitlistDialog: {
    title: "출시 알림 신청",
    desc: "세이블리가 출시되면 가장 먼저 알려드릴게요.",
    emailLabel: "이메일",
    emailPlaceholder: "이메일 주소를 입력해 주세요",
    consent: "개인정보 수집 · 이용에 동의해요 (필수)",
    consentView: "보기",
    consentSummary:
      "수집 항목: 이메일 · 이용 목적: 출시 알림 발송 · 보관 기간: 출시 알림 발송 후 지체 없이 파기 (최대 신청일로부터 1년)",
    consentDetails: [
      "수집 항목: 이메일",
      "이용 목적: 출시 알림 발송",
      "보관 기간: 출시 알림 발송 후 지체 없이 파기 (최대 신청일로부터 1년)",
      "동의를 거부할 수 있어요. 거부하면 출시 알림을 받을 수 없어요.",
    ],
    consentHide: "접기",
    consentPrivacyLink: "개인정보처리방침",
    submit: "알림 신청하기",
    submitting: "신청 중…",
    doneTitle: "신청이 완료됐어요",
    doneDesc: "출시 소식을 {email}으로\n가장 먼저 보내 드릴게요.",
    doneConfirm: "확인",
    errors: {
      invalidEmail: "이메일 주소를 다시 확인해 주세요.",
      consentRequired: "개인정보 수집 · 이용에 동의해 주세요.",
      network: "잠시 후 다시 시도해 주세요.",
    },
  },
  mobileMenu: {
    items: [
      {
        label: "소개",
        target: "#empathy",
      },
    ],
    cta: "출시 알림 신청",
    note: "iOS · Android로 출시될 예정이에요",
  },
  footer: {
    company: "세이블리",
    contact: "문의 contact@savelyglobal.com",
    site: "www.savelyglobal.com",
    privacyLink: {
      label: "개인정보처리방침",
      href: "/home/privacy",
    },
    copyright: "© SAVELY. All rights reserved.",
  },
  floatingCta: "출시 알림 받기",
  // 가이드 /home/guide (91-content §4). 이 블록의 문구는 대표 승인(2026-11-26)을 받았다.
  // approved가 false면 글 끝 안내 상자와 푸터의 가이드 링크를 화면에 넣지 않는다 — 문구를 바꿔 다시 승인받는 동안 끌 때 쓴다.
  // 게시한 글(status: published)이 있는데 approved가 false면 테스트가 실패한다(src/content/guide/guides.test.ts)
  guide: {
    approved: true as boolean,
    path: "/home/guide",
    title: "가계부 가이드",
    description: "가계부를 꾸준히 쓰는 방법과 소비를 돌아보는 법을 정리했어요.",
    /** 글 화면 위의 목록 링크 */
    backToList: "가이드 목록",
    /** 게시한 뒤 고친 글의 날짜 뒤에 붙인다 — 「2026년 12월 8일 수정」 */
    revised: "수정",
    /** 글 끝 안내 상자. 버튼은 「출시 알림 신청」(신청 위치 guide) · PC만 「웹에서 체험하기」 · 「홈페이지로 이동」(소개 페이지 /home, 대표 2026-12-18) */
    endBox: {
      title: "직접 적으며 소비를 돌아보는 가계부, 세이블리",
      desc: "하루 한 번 적고 마무리하는 작은 습관으로 소비를 돌아봐요. iOS · Android로 출시될 예정이에요.",
      cta: "출시 알림 신청",
      demo: { label: "웹에서 체험하기", href: ASSISTANT_CHAT_HREF },
      home: { label: "홈페이지로 이동", href: "/home" },
    },
  },
  privacy: {
    meta: {
      title: "개인정보처리방침 | 세이블리",
    },
    title: "개인정보처리방침",
    draft: "초안",
    draftNote: "정식 운영 전 전문가 검토를 거쳐 내용이 바뀔 수 있어요.",
    intro:
      "세이블리는 출시 알림 신청을 받고 기록 체험판을 운영하기 위해 아래와 같이 개인정보를 처리해요.",
    sections: [
      {
        title: "1. 처리 목적",
        items: [
          "세이블리 앱 출시 소식을 이메일로 알려 드리는 데만 써요.",
          "기록 체험판(/app)에 적은 기록은 체험판 화면에 보여 주는 데만 써요. 체험판은 로그인 없이 모든 방문자가 같은 기록을 보고 고치는 공개 공간이라, 실제 소비 내역이나 개인정보는 적지 않도록 화면에서 안내해요.",
          "기록 체험판의 「대화로 기록하기」에 적은 문장은 기록 초안으로 정리하는 데만 써요.",
        ],
      },
      {
        title: "2. 처리 항목",
        items: [
          "이메일 주소 (필수)",
          "동의 시각 · 신청 시각 · 신청한 위치(사이트 안의 버튼 위치)",
          "출시 알림 신청 정보에는 IP 주소 · 기기 정보를 함께 저장하지 않아요. 과도한 신청을 막기 위해 접속 IP를 잠깐 확인하지만 저장하지 않아요.",
          "기록 체험판: 방문자가 적은 기록(금액 · 날짜 · 내용 · 메모 · 사진 등)과 등록한 카드 이름 · 고정지출을 저장해요. 누가 적었는지는 저장하지 않아요. 과도한 요청을 막기 위해 접속 IP를 잠깐 확인하지만 저장하지 않아요.",
          "대화로 기록하기: 적은 문장과 그 응답은 저장하지 않아요. 문장 가운데 세이블리가 스스로 정리하지 못한 부분만 OpenAI로 보내요(5번).",
          "안내를 한 번만 보여 주기 위한 표시는 방문자의 브라우저에만 저장하고 서버로 보내지 않아요.",
          "방문 통계: 사이트를 어떻게 둘러보는지 알기 위해 Google 애널리틱스 · Amplitude의 쿠키로 방문한 페이지, 본 구역, 누른 버튼, 들어온 경로, 브라우저 · 기기 종류, 대략적인 지역(도시 수준)을 모아요. Amplitude에는 접속 IP 주소도 기록돼요. 이메일 · 대화로 적은 문장 · 기록 내용은 보내지 않아요.",
        ],
      },
      {
        title: "3. 보유 기간과 파기",
        items: [
          "출시 알림 발송 후 지체 없이 파기해요. 출시가 늦어져도 신청일로부터 최대 1년까지만 보관해요.",
          "삭제를 요청하시면 바로 파기해요.",
          "파기는 데이터베이스에서 복구할 수 없게 지우는 방식으로 해요.",
          "기록 체험판의 기록은 방문자가 지우거나 체험판 운영을 마칠 때까지 남아 있어요. 누구나 화면에서 바로 지울 수 있어요.",
          "대화로 기록하기에 적은 문장은 세이블리 서버에 보관하지 않아요.",
        ],
      },
      {
        title: "4. 제3자 제공",
        items: ["개인정보를 다른 곳에 제공하지 않아요."],
      },
      {
        title: "5. 처리 위탁과 국외 이전",
        items: [
          "받는 곳 ①: Cloudflare, Inc. (미국)",
          "이전 항목: 2번의 저장 항목",
          "목적과 방법: 사이트 운영과 신청 정보 · 체험판 기록 저장(Cloudflare D1 · R2). 신청하거나 기록을 저장할 때 네트워크로 전송해요.",
          "보유 기간: 3번과 같아요.",
          "국외 이전을 원하지 않으시면 신청하지 않으셔도 돼요. 이 경우 출시 알림을 받을 수 없어요.",
          "받는 곳 ②: OpenAI OpCo, LLC (미국)",
          "이전 항목: 「대화로 기록하기」에 적은 문장 가운데 세이블리가 정리하지 못한 부분, 카테고리를 찾지 못한 항목의 내용, 등록한 카드 이름",
          "목적과 방법: 문장을 기록 초안으로 정리하는 데 써요. 문장을 보낼 때 네트워크로 전송해요.",
          "보유 기간: OpenAI에 저장하지 않도록 설정해서 보내요. 다만 OpenAI가 남용 방지를 위한 기록을 최대 30일 보관할 수 있어요. 보낸 내용은 OpenAI의 모델 학습에 쓰이지 않아요.",
          "원하지 않으시면 「대화로 기록하기」 대신 「직접 입력」으로 기록할 수 있어요. 이 경우 OpenAI로 보내는 것이 없어요.",
          "받는 곳 ③: Google LLC (미국)",
          "이전 항목: 2번의 방문 통계 항목",
          "목적과 방법: 방문 통계. 페이지를 볼 때 네트워크로 전송해요. Google은 IP 주소로 대략적인 지역만 알아내고 IP 주소 자체는 저장하지 않는다고 밝히고 있어요.",
          "보유 기간: 방문자별 기록은 2개월 뒤 자동으로 지워지고, 날짜별 합계 통계만 남아요.",
          "받는 곳 ④: Amplitude, Inc. (미국)",
          "이전 항목: 2번의 방문 통계 항목과 접속 IP 주소",
          "목적과 방법: 방문 통계. 페이지를 볼 때 네트워크로 전송해요.",
          "보유 기간: 수집일로부터 1년(365일)이 지나면 자동으로 지워져요.",
          "원하지 않으시면 6번의 방법으로 쿠키를 막을 수 있어요. 막아도 사이트와 체험판은 그대로 쓸 수 있어요.",
        ],
      },
      {
        title: "6. 쿠키 등 자동 수집 장치",
        items: [
          "무엇을: Google 애널리틱스 · Amplitude가 브라우저에 쿠키를 저장해 같은 방문자인지 구분해요.",
          "왜: 어떤 안내가 도움이 되는지 알고 사이트를 고치기 위해서예요. 맞춤형 광고에는 쓰지 않아요.",
          "거부 방법: 브라우저 설정에서 이 사이트(savelyglobal.com)의 쿠키를 막으면 방문 통계에 포함되지 않아요. Google 애널리틱스는 Google이 제공하는 차단 부가 기능으로도 막을 수 있어요 (tools.google.com/dlpage/gaoptout).",
        ],
      },
      {
        title: "7. 정보주체의 권리",
        items: [
          "언제든지 내 개인정보의 열람 · 정정 · 삭제 · 처리 정지를 요청할 수 있어요.",
          "contact@savelyglobal.com으로 요청하시면 지체 없이 처리해요.",
        ],
      },
      {
        title: "8. 안전성 확보 조치",
        items: [
          "관리 권한이 있는 사람만 신청 정보에 접근해요.",
          "모든 전송은 HTTPS로 암호화해요.",
          "이메일 주소를 기록(로그)에 남기지 않아요.",
          "대화로 기록하기에 적은 문장과 기록의 금액 · 내용을 기록(로그)에 남기지 않아요.",
        ],
      },
      {
        title: "9. 개인정보 보호책임자",
        items: ["세이블리 운영 담당 · contact@savelyglobal.com"],
      },
      {
        title: "10. 권익 침해 구제",
        items: [
          "개인정보 침해 신고나 상담이 필요하면 아래 기관에 문의할 수 있어요.",
          "개인정보침해신고센터 (privacy.kisa.or.kr)",
          "개인정보분쟁조정위원회 (www.kopico.go.kr)",
        ],
      },
      {
        title: "11. 방침 변경",
        items: ["내용이 바뀌면 이 페이지에서 알려 드려요."],
      },
    ],
    effective: "시행일: 2026년 10월 29일 · 개정일: 2026년 11월 27일 (초안)",
  },
  // /home/delete-account — Google Play 계정 삭제 요청 주소 (00-decisions PV-2)
  deleteAccount: {
    meta: {
      title: "계정 삭제 안내 | 세이블리",
      description: "세이블리 계정과 데이터를 지우는 방법, 지우는 정보와 남는 정보를 안내해요.",
    },
    title: "계정 삭제 안내",
    intro: "세이블리 계정과 데이터를 지우는 방법을 안내해요. 앱이 없어도 이메일로 요청할 수 있어요.",
    sections: [
      {
        title: "1. 앱에서 삭제하기",
        items: [
          "세이블리 앱에서 마이페이지 › 이용약관 › 계정 삭제를 누르세요.",
          "안내를 확인하고 「계정 삭제」를 누르면 바로 처리돼요.",
        ],
      },
      {
        title: "2. 이메일로 요청하기",
        items: [
          "앱을 지웠거나 쓸 수 없다면 contact@savelyglobal.com으로 요청하세요.",
          "로그인에 쓴 수단(카카오 · Google · Apple)과 세이블리 닉네임을 적어 주세요. 본인 계정인지 확인하려고 더 여쭤볼 수 있어요.",
          "확인되면 지체 없이 처리하고 결과를 메일로 알려 드려요.",
        ],
      },
      {
        title: "3. 바로 일어나는 일",
        items: [
          "그 계정으로 더는 로그인할 수 없고, 앱과 웹에서 기록을 볼 수 없어요.",
          "앱에서 삭제하면 휴대폰에 저장된 기록과 설정도 함께 지워져요.",
        ],
      },
      {
        title: "4. 30일 뒤 지우는 정보",
        items: [
          "이메일 · 닉네임, 소셜 계정 식별값, 접속 IP · 기기 식별값, 기록의 내용 · 메모, 등록한 카드, 고정지출 · 고정수입, 목표",
          "복구할 수 없게 지워요.",
        ],
      },
      {
        title: "5. 삭제 후에도 남는 정보",
        items: [
          "세이블리 포인트 적립 내역, 하루 마무리 기록, 기록의 금액 · 날짜 · 종류 · 카테고리, 카드별로 쓴 금액과 갚은 금액, 부정 이용 여부를 판정한 기록, 약관 동의 내역은 누구의 것인지 알 수 있는 정보를 지운 상태로 탈퇴일로부터 5년 동안 보관한 뒤 지워요. 포인트 적립에 관한 문의와 분쟁에 답하고, 동의를 받았다는 근거를 남기기 위해서예요.",
          "이용이 제한된 계정은 다시 가입해 제한을 피하지 못하도록, 소셜 계정 식별값을 원래 값을 알 수 없게 바꾼 값(해시)으로 남겨요. 제한한 사유와 날짜를 적은 제재 기록도 함께 남겨요.",
          "로그인 기록은 3개월이 지나면 지워요.",
        ],
      },
      {
        title: "6. 다시 가입하기",
        items: [
          "탈퇴한 뒤 30일이 지나야 같은 계정으로 다시 가입할 수 있어요. 이전 기록은 되살릴 수 없어요.",
        ],
      },
      {
        title: "7. 계정은 두고 기록만 지우려면",
        items: [
          "앱에서 기록을 하나씩 지우거나, 이메일로 요청하세요.",
        ],
      },
    ],
    more: {
      text: "자세한 내용은 개인정보처리방침에서 볼 수 있어요.",
      link: {
        label: "개인정보처리방침",
        href: "/home/privacy",
      },
    },
  },
  stamps: {
    records: [
      { icon: "coffee", label: "카페", amount: "4,800원" },
      { icon: "meal", label: "점심", amount: "9,000원" },
      { icon: "bus", label: "교통", amount: "1,450원" },
      { icon: "cart", label: "장보기", amount: "32,000원" },
    ],
    streak: "{n}일 연속 달성 중",
    weekdays: ["월", "화", "수", "목", "금", "토", "일"],
    month: { days: 31, firstWeekday: 3 },
  },
  a11y: {
    logo: "세이블리",
    mainNav: "주요 메뉴",
    menu: "메뉴",
    menuOpen: "메뉴 열기",
    menuClose: "메뉴 닫기",
    heroCarousel: "세이블리 앱 화면",
    prevScreen: "이전 화면",
    nextScreen: "다음 화면",
    screenDot: "{n}번째 화면: {label}",
    dialogClose: "닫기",
  },
} as const;

export type HomeContent = typeof homeContent;
export type LiteracyIssue = HomeContent["literacy"]["issues"]["cards"][number];
