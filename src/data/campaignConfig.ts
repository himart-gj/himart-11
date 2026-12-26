import type { ServiceIconKey } from './storePortalData';

export type CampaignPhaseMode = 'event' | 'regular';

export interface CampaignModuleConfig {
  /**
   * 'auto' switches automatically at EVENT_END_KST_ISO (2027-01-10T23:59:59+09:00).
   * Can also be pinned to 'event' or 'regular' or previewed via ?mode=event | ?mode=regular.
   */
  modePolicy: 'auto' | CampaignPhaseMode;
  eventStartKstIso: string;
  eventEndDayKstIso: string;
  eventHideAfterKstIso: string;
  eventCopy: {
    subHeadline: string;
    mainHeadlineTop: string;
    mainHeadlineAccent: string;
    pointPrefix: string;
    pointHighlight: string;
    pointSuffix: string;
    urgencyBadges: string[];
    discountRate: string;
    packageLabel: string;
    baseTotalPrice: string;
    benefitPriceNumber: string;
    benefitPriceUnit: string;
    periodLabel: string;
  };
  regularCopy: {
    subHeadline: string;
    mainHeadlineTop: string;
    mainHeadlineBottom: string;
    pointPrefix: string;
    pointHighlight: string;
    pointSuffix: string;
    regularBadges: string[];
  };
}

export const CAMPAIGN_MODULE_CONFIG: CampaignModuleConfig = {
  modePolicy: 'auto',
  eventStartKstIso: '2027-01-01T00:00:00+09:00',
  eventEndDayKstIso: '2027-01-10T00:00:00+09:00',
  eventHideAfterKstIso: '2027-01-10T23:59:59+09:00',
  eventCopy: {
    subHeadline: 'A·B동 14관, 경기권 최대 규모',
    mainHeadlineTop: 'GRAND OPEN',
    mainHeadlineAccent: '삼세페 x 엘라쇼',
    pointPrefix: '7품목 결합 시 최대 ',
    pointHighlight: '2,400만 원',
    pointSuffix: ' 혜택',
    urgencyBadges: ['사전예약 대기 0분', '20세트 한정'],
    discountRate: '58%',
    packageLabel: '7품목 오픈 한정 패키지 기준 합산',
    baseTotalPrice: '1,711만',
    benefitPriceNumber: '789',
    benefitPriceUnit: '만',
    periodLabel: '1. 1(금) ~ 1. 10(일) 한정',
  },
  regularCopy: {
    subHeadline: 'A·B동 14관, 경기권 최대 규모',
    mainHeadlineTop: '경기권 최대 규모 14관에서',
    mainHeadlineBottom: '직접 보고 결정하세요',
    pointPrefix: '다품목 결합 최대 ',
    pointHighlight: '2,400만 원',
    pointSuffix: ' 상시 지원 혜택',
    regularBadges: ['전면 무료 주차', '전담 마이스터 1:1 설계'],
  },
};

export interface ActiveCampaignState {
  phase: CampaignPhaseMode;
  dDayBadge: string;
}

const MS_PER_DAY = 86_400_000;

export function resolveCampaignState(nowMs: number = Date.now(), searchQuery: string = ''): ActiveCampaignState {
  let forced: CampaignPhaseMode | null = null;
  if (CAMPAIGN_MODULE_CONFIG.modePolicy !== 'auto') {
    forced = CAMPAIGN_MODULE_CONFIG.modePolicy;
  } else if (searchQuery) {
    try {
      const q = new URLSearchParams(searchQuery).get('mode');
      if (q === 'event' || q === 'regular') {
        forced = q;
      }
    } catch {
      /* ignore */
    }
  }

  const endCutoffMs = Date.parse(CAMPAIGN_MODULE_CONFIG.eventHideAfterKstIso);
  const startMs = Date.parse(CAMPAIGN_MODULE_CONFIG.eventStartKstIso);
  const endDayMs = Date.parse(CAMPAIGN_MODULE_CONFIG.eventEndDayKstIso);

  const phase: CampaignPhaseMode = forced ?? (nowMs <= endCutoffMs ? 'event' : 'regular');
  if (phase === 'regular') {
    return { phase: 'regular', dDayBadge: '' };
  }

  const kstShifted = new Date(nowMs + 9 * 3600 * 1000);
  const kstTodayStartMs =
    Date.UTC(kstShifted.getUTCFullYear(), kstShifted.getUTCMonth(), kstShifted.getUTCDate()) - 9 * 3600 * 1000;

  if (nowMs < startMs) {
    const daysUntilOpen = Math.max(1, Math.round((startMs - kstTodayStartMs) / MS_PER_DAY));
    return {
      phase: 'event',
      dDayBadge: `오픈 D-${daysUntilOpen}`,
    };
  }

  const daysUntilEnd = Math.max(0, Math.round((endDayMs - kstTodayStartMs) / MS_PER_DAY));
  return {
    phase: 'event',
    dDayBadge: daysUntilEnd === 0 ? '오늘 마감 D-DAY' : `1/10 마감 D-${daysUntilEnd}`,
  };
}

export interface FeaturedShowroomSlide {
  id: string;
  badge: string;
  title: string;
  caption: string;
  tags: string[];
  imageSrc: string;
  buildingKey: 'A' | 'B';
  floorKey: '1F' | '2F';
  linkedCategoryId: ServiceIconKey;
}

export const FEATURED_SHOWROOM_SLIDES: FeaturedShowroomSlide[] = [
  {
    id: 'slide-a2f-kitchen',
    badge: '01 · A동 2층 빌트인·장리폼관',
    title: '비스포크 · 오브제 키친핏 & 맞춤 냉장고장 쇼룸',
    caption: '냉장고·올인원 세탁건조기 실물 수납 비교부터 돌출 없는 맞춤 가구장 무료 실측까지 한자리에서 설계합니다.',
    tags: ['비스포크 키친핏', '오브제컬렉션', '워시타워·AI콤보', '맞춤 냉장고장'],
    imageSrc: './a_2f_corner1.jpg',
    buildingKey: 'A',
    floorKey: '2F',
    linkedCategoryId: 'appliance',
  },
  {
    id: 'slide-b1f-cinema',
    badge: '02 · B동 1층 영상·로봇청소기관',
    title: '65~98인치 초대형 TV 홈시네마 & 로봇청소기 시연존',
    caption: '거실 평수별 시청거리에 맞춘 Neo QLED·OLED 화질 맞비교와 직배수 로봇청소기 실물 시연을 체험하세요.',
    tags: ['65~98인치 초대형 TV', '천장형 시스템에어컨', '로보락·드리미 시연', '다이슨'],
    imageSrc: './b_1f_corner1.jpg',
    buildingKey: 'B',
    floorKey: '1F',
    linkedCategoryId: 'appliance',
  },
  {
    id: 'slide-exterior-parking',
    badge: '03 · A·B동 2개 관 단독 메가스토어',
    title: '이배재로 8 전면 대형 무료 주차 & 14개 전문 체험관',
    caption: '모바일·IT(A동 1F)부터 KCC창호·영림중문·안마의자(B동 2F)까지 주차 걱정 없이 여유롭게 비교하세요.',
    tags: ['A·B동 14관', '전면 무료 주차', '애플·갤럭시·KT알뜰폰', '창호·중문·안마의자'],
    imageSrc: './store_exterior.jpg',
    buildingKey: 'A',
    floorKey: '1F',
    linkedCategoryId: 'integrated',
  },
];
