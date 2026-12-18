// 사이트에 보이는 모든 내용은 이 파일에서 고칩니다.
// "(예시)"가 붙은 항목은 실제 내용으로 바꿔 주세요.

export const profile = {
  name: "도라베리",
  nameEn: "Doravery",
  role: "차량 샤시 및 플랫폼 개발 엔지니어",
  tagline: "달리고, 돌고, 서는 차의 기본기를 설계합니다.",
  email: "a01067333092@gmail.com",
  links: [] as { label: string; href: string }[], // 예: { label: "LinkedIn", href: "https://..." }
  about: [
    "차량 샤시 시스템과 플랫폼 개발을 담당하는 엔지니어입니다.",
    "서스펜션·스티어링·브레이크 같은 샤시 부품부터 여러 차종이 함께 쓰는 플랫폼 구조까지, 차의 기본 성능과 개발 효율을 함께 높이는 일을 합니다.",
  ],
  interests: ["샤시 시스템", "차량 플랫폼 아키텍처", "차량 동역학(R&H)", "모듈화·공용화 설계"],
}

export const skills: { category: string; items: string[] }[] = [
  { category: "샤시 시스템", items: ["서스펜션", "스티어링", "브레이크", "휠/타이어"] },
  { category: "플랫폼 개발", items: ["플랫폼 아키텍처", "모듈화·공용화 설계", "패키징"] },
  { category: "해석·검증", items: ["차량 동역학(R&H)", "내구", "NVH", "시험 평가"] },
  { category: "도구", items: ["CATIA", "CAE", "MATLAB/Simulink"] },
]

export const experience: {
  org: string
  period: string
  role: string
  highlights: string[]
}[] = [
  {
    org: "(예시) 완성차 OEM",
    period: "20XX – 현재",
    role: "샤시·플랫폼 개발 엔지니어",
    highlights: ["신규 플랫폼 샤시 레이아웃 개발", "서스펜션 지오메트리 설계 및 검증"],
  },
  {
    org: "(예시) 샤시 부품사",
    period: "20XX – 20XX",
    role: "샤시 설계 엔지니어",
    highlights: ["서스펜션 모듈 설계", "시험 평가 및 설계 개선"],
  },
]

export const projects: {
  title: string
  period: string
  role: string
  tags: string[]
  summary: string
  problem: string
  approach: string
  result: string
}[] = [
  {
    title: "(예시) 차세대 전동화 플랫폼 샤시 개발",
    period: "20XX – 20XX",
    role: "샤시 레이아웃 담당",
    tags: ["플랫폼", "서스펜션", "패키징"],
    summary: "여러 차급이 함께 쓰는 전동화 플랫폼의 샤시 구조를 설계했습니다.",
    problem: "배터리 탑재로 늘어난 무게와 공간 제약 속에서 승차감과 조종 안정성을 확보해야 했습니다.",
    approach: "하드포인트 최적화와 모듈 공용화로 차급별 대응 범위를 넓혔습니다.",
    result: "(예시) 부품 공용화율 향상, 개발 기간 단축",
  },
  {
    title: "(예시) 서스펜션 R&H 성능 개선",
    period: "20XX",
    role: "해석·튜닝",
    tags: ["차량 동역학", "CAE", "시험"],
    summary: "해석과 실차 시험을 연계해 승차감과 핸들링 균형을 개선했습니다.",
    problem: "목표 대비 부족한 조종 응답성과 승차감 사이의 상충 관계가 있었습니다.",
    approach: "부싱·스프링·댐퍼 특성을 해석으로 선별한 뒤 실차 시험으로 검증했습니다.",
    result: "(예시) 목표 성능 달성, 시험 횟수 감소",
  },
  {
    title: "(예시) 브레이크 시스템 경량화",
    period: "20XX",
    role: "설계 담당",
    tags: ["브레이크", "경량화"],
    summary: "제동 성능을 유지하면서 브레이크 부품 무게를 줄였습니다.",
    problem: "연비·전비 목표를 위해 스프링 아래 질량을 줄여야 했습니다.",
    approach: "재질 변경과 형상 최적화를 적용하고 내구 시험으로 확인했습니다.",
    result: "(예시) 부품 중량 감소",
  },
]
