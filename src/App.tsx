import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CategoryVectorIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  KakaoIcon,
  MapPinIcon,
  PhoneIcon,
} from './components/PortalIcons';
import { SpringNumberTicker } from './components/SpringNumberTicker';
import {
  CAMPAIGN_MODULE_CONFIG,
  FEATURED_SHOWROOM_SLIDES,
  resolveCampaignState,
  type ActiveCampaignState,
} from './data/campaignConfig';
import {
  GAS_RESERVATION_WEBHOOK_URL,
  HIFREED_FTC_NOTICES,
  HIFREED_TIERS,
  KT_MVNO_PLANS_DATA,
  KT_MVNO_PLANS_LIST,
  SERVICE_CATEGORIES,
  SHOWROOM_BUILDINGS,
  STORE_LINKS,
  type ServiceCategory,
  type ServiceIconKey,
  type ShowroomCorner,
} from './data/storePortalData';

type BenefitHubTab = 'hifreed' | 'mvno' | 'subscription';

function getStoreOpenStatus(): { isOpen: boolean; shortLabel: string; detailLabel: string } {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Seoul',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    const mins = h * 60 + m;
    if (mins >= 600 && mins < 1200) {
      return {
        isOpen: true,
        shortLabel: '영업 중',
        detailLabel: '지금 영업 중 (20:00 마감)',
      };
    }
    return {
      isOpen: false,
      shortLabel: '예약 접수중',
      detailLabel: '24시간 온라인 예약 접수중',
    };
  } catch {
    return {
      isOpen: true,
      shortLabel: '영업 중',
      detailLabel: '연중무휴 10:00 ~ 20:00',
    };
  }
}

export default function App() {
  const openStatus = useMemo(() => getStoreOpenStatus(), []);
  const [campaignState, setCampaignState] = useState<ActiveCampaignState>(() =>
    resolveCampaignState(Date.now(), typeof window !== 'undefined' ? window.location.search : ''),
  );

  useEffect(() => {
    const sync = () => {
      setCampaignState(
        resolveCampaignState(Date.now(), typeof window !== 'undefined' ? window.location.search : ''),
      );
    };
    sync();
    const timer = window.setInterval(sync, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const isEventPhase = campaignState.phase === 'event';
  const ev = CAMPAIGN_MODULE_CONFIG.eventCopy;
  const reg = CAMPAIGN_MODULE_CONFIG.regularCopy;

  // Showroom 3-Slide Swipe Deck + Optional 14-Zone Accordion Explorer
  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(0);
  const [allZonesOpen, setAllZonesOpen] = useState<boolean>(false);
  const [selectedBuilding, setSelectedBuilding] = useState<'A' | 'B'>('A');
  const [selectedFloor, setSelectedFloor] = useState<'1F' | '2F'>('2F');
  const [selectedCornerId, setSelectedCornerId] = useState<string>('a-2f-fridge');
  const touchStartXRef = useRef<number | null>(null);

  // Category Sub-Option Sheet Modal State
  const [modalCategory, setModalCategory] = useState<ServiceCategory | null>(null);
  const [activeMvnoPlan, setActiveMvnoPlan] = useState<string>('월 9,900원');

  // Benefit Hub Tab & Bottom Accordions (Reduced clutter, detailed conditions in accordions)
  const [benefitTab, setBenefitTab] = useState<BenefitHubTab>('hifreed');
  const [hfCalcOpen, setHfCalcOpen] = useState<boolean>(false);
  const [selectedHfId, setSelectedHfId] = useState<string>('hf-300');
  const [hfMultiplier, setHfMultiplier] = useState<number>(1);
  const [showAllHfTable, setShowAllHfTable] = useState<boolean>(false);
  const [conditionsOpen, setConditionsOpen] = useState<boolean>(false);
  const [ftcExpanded, setFtcExpanded] = useState<boolean>(false);

  // Reservation Form States (Privacy checkbox MUST remain unchecked by default)
  const [bookingSubmitted, setBookingSubmitted] = useState<boolean>(false);
  const [selectedServiceId, setSelectedServiceId] = useState<ServiceIconKey>('appliance');
  const [selectedChecks, setSelectedChecks] = useState<string[]>([]);
  const [consultationType, setConsultationType] = useState<'매장 방문' | '비대면 상담'>('매장 방문');

  const [custName, setCustName] = useState<string>('');
  const [custPhone, setCustPhone] = useState<string>('');
  const [customerNote, setCustomerNote] = useState<string>('');
  const [noteOpen, setNoteOpen] = useState<boolean>(false);
  const [privacyAgreed, setPrivacyAgreed] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<{ field?: 'name' | 'phone' | 'privacy'; msg: string } | null>(null);
  const [completedData, setCompletedData] = useState<{
    serviceName: string;
    checks: string[];
    consultationType: string;
    name: string;
    phone: string;
    submittedAt: string;
  } | null>(null);

  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState<boolean>(false);
  const [isFormInView, setIsFormInView] = useState<boolean>(true);

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const submitInFlightRef = useRef<boolean>(false);
  const lastSubmittedSnapRef = useRef<{ fingerprint: string; ts: number } | null>(null);

  const [trafficSource, setTrafficSource] = useState<{ source?: string; campaign?: string }>({});

  useEffect(() => {
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', '#0F131A');
    }
    try {
      const params = new URLSearchParams(window.location.search);
      const utmSource =
        params.get('utm_source') ||
        (document.referrer.includes('instagram.com')
          ? 'Instagram'
          : document.referrer.includes('facebook.com')
          ? 'Facebook'
          : 'Direct');
      const utmCampaign = params.get('utm_campaign') || (isEventPhase ? '그랜드오픈 삼세페x엘라쇼' : '평상시 예약');
      setTrafficSource({ source: utmSource, campaign: utmCampaign });

      if (typeof window !== 'undefined' && (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq) {
        (window as unknown as { fbq: (...args: unknown[]) => void }).fbq('track', 'PageView');
      }
    } catch {
      /* ignore */
    }
  }, [isEventPhase]);

  useEffect(() => {
    if (!modalCategory && !isPrivacyModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalCategory(null);
        setIsPrivacyModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [modalCategory, isPrivacyModalOpen]);

  // Smart CTA Hierarchy Guard: Hide fixed/floating bar while primary hero form is visible
  useEffect(() => {
    const formEl = document.getElementById('reservationFormSection');
    if (!formEl || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        setIsFormInView(entries.some((entry) => entry.isIntersecting));
      },
      { rootMargin: '36px 0px 36px 0px', threshold: 0.08 },
    );
    obs.observe(formEl);
    return () => obs.disconnect();
  }, []);

  const trackMetaEvent = (eventName: string, params: Record<string, unknown> = {}) => {
    try {
      const w = window as unknown as { fbq?: (...args: unknown[]) => void };
      if (typeof window !== 'undefined' && typeof w.fbq === 'function') {
        w.fbq('track', eventName, params);
      }
    } catch {
      /* ignore */
    }
  };

  const scrollToForm = () => {
    window.setTimeout(() => {
      const el = document.getElementById('reservationFormSection');
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 72;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    }, 50);
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 68;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  };

  const handleCardClick = (cat: ServiceCategory) => {
    if (selectedServiceId !== cat.id) {
      setSelectedServiceId(cat.id);
      setSelectedChecks([]);
    }
    setModalCategory(cat);
    trackMetaEvent('ViewContent', { content_name: cat.name, content_category: cat.id });
  };

  const handleDirectCategoryReserve = (cat: ServiceCategory) => {
    if (selectedServiceId !== cat.id) {
      setSelectedServiceId(cat.id);
      setSelectedChecks([]);
    }
    setBookingSubmitted(false);
    trackMetaEvent('InitiateCheckout', { content_name: cat.name, content_category: cat.id });
    scrollToForm();
  };

  const toggleCheckItem = (item: string) => {
    setSelectedChecks((prev) => (prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]));
  };

  const handleMvnoPlanSelect = (planFee: string, mvnoPlanList: string[]) => {
    setActiveMvnoPlan(planFee);
    setSelectedChecks((prev) => {
      const filtered = prev.filter((i) => !mvnoPlanList.includes(i));
      if (prev.includes(planFee)) {
        return filtered;
      }
      return [...filtered, planFee];
    });
  };

  const handleApplyMvnoFromHub = (planKey: string) => {
    const allKeys = KT_MVNO_PLANS_LIST.map((p) => p.key);
    setSelectedServiceId('smartphone');
    setActiveMvnoPlan(planKey);
    setSelectedChecks((prev) => {
      const withoutPlans = prev.filter((x) => !allKeys.includes(x) && x !== '알뜰요금제');
      return ['알뜰요금제', planKey, ...withoutPlans];
    });
    setBookingSubmitted(false);
    trackMetaEvent('InitiateCheckout', {
      content_name: `KT망 알뜰폰 ${planKey}`,
      content_category: 'smartphone',
      checked_items: `알뜰요금제, ${planKey}`,
    });
    scrollToForm();
  };

  const handleProceedToBooking = () => {
    if (!modalCategory) return;
    setBookingSubmitted(false);
    const catName = modalCategory.name;
    const catId = modalCategory.id;
    setModalCategory(null);
    trackMetaEvent('InitiateCheckout', {
      content_name: catName,
      content_category: catId,
      checked_items: selectedChecks.length > 0 ? selectedChecks.join(', ') : '미선택',
    });
    scrollToForm();
  };

  const activeHfTier = HIFREED_TIERS.find((t) => t.id === selectedHfId) || HIFREED_TIERS[3];
  const simTotalSupport = activeHfTier.supportManwon * hfMultiplier;
  const simMonthlySupport = activeHfTier.monthlySupportWon * hfMultiplier;
  const simMonthlyFee = activeHfTier.monthlyFeeWon * hfMultiplier;
  const simMaturityRefund = activeHfTier.refundManwon * hfMultiplier;

  const handleHiFreedBooking = () => {
    const label =
      hfMultiplier > 1
        ? `하이프리드 결합 (${activeHfTier.name} ×${hfMultiplier}개 / 총 ${simTotalSupport.toLocaleString('ko-KR')}만 원 지원)`
        : `하이프리드 결합 (${activeHfTier.name} / 총 ${activeHfTier.supportManwon}만 원 지원)`;

    setSelectedServiceId('appliance');
    setSelectedChecks((prev) => {
      const cleaned = prev.filter((x) => !x.startsWith('하이프리드'));
      return [...cleaned, label];
    });
    setBookingSubmitted(false);
    setModalCategory(null);

    trackMetaEvent('InitiateCheckout', {
      content_name: '가전구매 (하이프리드 결합 혜택)',
      content_category: 'appliance',
      checked_items: label,
    });
    scrollToForm();
  };

  const handlePrevSlide = () => {
    setActiveSlideIdx((prev) => (prev - 1 + FEATURED_SHOWROOM_SLIDES.length) % FEATURED_SHOWROOM_SLIDES.length);
  };

  const handleNextSlide = () => {
    setActiveSlideIdx((prev) => (prev + 1) % FEATURED_SHOWROOM_SLIDES.length);
  };

  const handleSlideTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleSlideTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current == null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 42) {
      if (delta < 0) handleNextSlide();
      else handlePrevSlide();
    }
  };

  const handleSelectBuilding = (buildingKey: 'A' | 'B') => {
    setSelectedBuilding(buildingKey);
    const defaultFloor: '1F' | '2F' = '1F';
    setSelectedFloor(defaultFloor);
    const firstCorner = SHOWROOM_BUILDINGS[buildingKey].floors[defaultFloor].corners[0];
    if (firstCorner) setSelectedCornerId(firstCorner.id);
    trackMetaEvent('ViewContent', {
      content_name: `매장투어_${buildingKey}동`,
      content_category: 'showroom_tour',
    });
  };

  const handleSelectFloor = (floorKey: '1F' | '2F') => {
    setSelectedFloor(floorKey);
    const firstCorner = SHOWROOM_BUILDINGS[selectedBuilding].floors[floorKey].corners[0];
    if (firstCorner) setSelectedCornerId(firstCorner.id);
    trackMetaEvent('ViewContent', {
      content_name: `매장투어_${selectedBuilding}동_${floorKey}`,
      content_category: 'showroom_tour',
    });
  };

  const handleSelectZoneShortcut = (buildingKey: 'A' | 'B', floorKey: '1F' | '2F') => {
    setSelectedBuilding(buildingKey);
    setSelectedFloor(floorKey);
    const firstCorner = SHOWROOM_BUILDINGS[buildingKey].floors[floorKey].corners[0];
    if (firstCorner) setSelectedCornerId(firstCorner.id);
    trackMetaEvent('ViewContent', {
      content_name: `매장투어_${buildingKey}동_${floorKey}`,
      content_category: 'showroom_tour',
    });
  };

  const handleCornerBooking = (buildingKey: 'A' | 'B', floorKey: '1F' | '2F', corner: ShowroomCorner) => {
    const floorText = floorKey === '1F' ? '1층' : '2층';
    const tourPrefill = `[매장투어 선택: ${buildingKey}동 ${floorText} ${corner.cleanTitle}] `;

    setSelectedServiceId(corner.linkedCategoryId);
    setNoteOpen(true);
    setCustomerNote((prev) => {
      const stripped = prev.replace(/^\[매장투어 선택:[^\]]+\]\s*/, '');
      return `${tourPrefill}${stripped}`;
    });
    setBookingSubmitted(false);
    setModalCategory(null);

    trackMetaEvent('InitiateCheckout', {
      content_name: `${corner.cleanTitle} (${buildingKey}동 ${floorText})`,
      content_category: corner.linkedCategoryId,
      checked_items: tourPrefill.trim(),
    });
    scrollToForm();
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, '').slice(0, 11);
    if (raw.length <= 3) {
      setCustPhone(raw);
    } else if (raw.length <= 7) {
      setCustPhone(`${raw.slice(0, 3)}-${raw.slice(3)}`);
    } else {
      setCustPhone(`${raw.slice(0, 3)}-${raw.slice(3, 7)}-${raw.slice(7, 11)}`);
    }
    if (formError?.field === 'phone') setFormError(null);
  };

  const handleSubmitReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || submitInFlightRef.current) return;
    setFormError(null);

    if (!custName.trim() || custName.trim().length < 2) {
      setFormError({ field: 'name', msg: '예약자 성함을 2자 이상 입력해 주세요.' });
      nameInputRef.current?.focus();
      return;
    }

    const rawPhone = custPhone.replace(/[^0-9]/g, '');
    if (rawPhone.length < 10) {
      setFormError({ field: 'phone', msg: '휴대폰 번호 10~11자리를 정확히 입력해 주세요.' });
      phoneInputRef.current?.focus();
      return;
    }

    if (!privacyAgreed) {
      setFormError({ field: 'privacy', msg: '상담 예약을 위해 [필수] 개인정보 수집·상담 동의에 체크해 주세요.' });
      return;
    }

    const currentCat = SERVICE_CATEGORIES.find((c) => c.id === selectedServiceId) || SERVICE_CATEGORIES[0];
    const checksSummary = selectedChecks.length > 0 ? selectedChecks.join(', ') : '기본 상담';
    const cleanNote = customerNote.trim() || '없음';
    const currentFingerprint = [
      rawPhone,
      custName.trim(),
      currentCat.name,
      checksSummary,
      consultationType,
      cleanNote,
    ].join('|');

    const nowMs = Date.now();
    const isFollowUpUpdate = Boolean(
      completedData && completedData.phone.replace(/[^0-9]/g, '') === rawPhone,
    );

    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(
      now.getDate(),
    ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    // 3분 이내 완전히 동일한 내용 재클릭·연타 시 서버 중복 행 생성 원천 차단
    if (
      lastSubmittedSnapRef.current &&
      lastSubmittedSnapRef.current.fingerprint === currentFingerprint &&
      nowMs - lastSubmittedSnapRef.current.ts < 180_000
    ) {
      setCompletedData({
        serviceName: currentCat.name,
        checks: selectedChecks.length > 0 ? selectedChecks : ['1:1 맞춤 종합 비교견적'],
        consultationType,
        name: custName.trim(),
        phone: custPhone.trim(),
        submittedAt: completedData?.submittedAt || dateStr,
      });
      setBookingSubmitted(true);
      return;
    }

    submitInFlightRef.current = true;
    setIsSubmitting(true);

    try {
      if (!isFollowUpUpdate) {
        trackMetaEvent('Lead', {
          content_name: currentCat.name,
          content_category: currentCat.id,
          consultation_type: consultationType,
          value: 1,
          currency: 'KRW',
        });
      }

      if (GAS_RESERVATION_WEBHOOK_URL) {
        const payloadObj = {
          action: 'upsertLead',
          상담종류: currentCat.name,
          체크사항: checksSummary,
          상담방식: consultationType,
          고객명: custName.trim(),
          연락처: custPhone.trim(),
          문의사항: cleanNote,
          접수일시: now.toLocaleString('ko-KR'),
          유입채널: trafficSource.source || '직접 방문',
          광고캠페인: trafficSource.campaign || '기본',
          매장명: '롯데하이마트 경기광주점',
          매장전화: '031-767-1044',
        };

        await fetch(GAS_RESERVATION_WEBHOOK_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payloadObj),
        });
      }

      lastSubmittedSnapRef.current = { fingerprint: currentFingerprint, ts: Date.now() };

      const prevChecks = completedData && isFollowUpUpdate ? completedData.checks.filter((c) => c !== '1:1 맞춤 종합 비교견적') : [];
      const mergedChecks = Array.from(new Set([...prevChecks, ...selectedChecks]));

      setCompletedData({
        serviceName: currentCat.name,
        checks: mergedChecks.length > 0 ? mergedChecks : ['1:1 맞춤 종합 비교견적'],
        consultationType,
        name: custName.trim(),
        phone: custPhone.trim(),
        submittedAt: dateStr,
      });

      setBookingSubmitted(true);
    } catch {
      setFormError({
        msg: '일시적인 통신 오류가 발생했습니다. 잠시 후 다시 시도하거나 매장 전화(031-767-1044)로 문의해 주세요.',
      });
    } finally {
      submitInFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleResetBooking = () => {
    setBookingSubmitted(false);
  };

  const currentSelectedCategory =
    SERVICE_CATEGORIES.find((c) => c.id === selectedServiceId) || SERVICE_CATEGORIES[0];
  const currentBuildingData = SHOWROOM_BUILDINGS[selectedBuilding];
  const currentFloorData = currentBuildingData.floors[selectedFloor];
  const currentCornerData =
    currentFloorData.corners.find((c) => c.id === selectedCornerId) || currentFloorData.corners[0];
  const activeMvnoInfo = KT_MVNO_PLANS_DATA[activeMvnoPlan] || KT_MVNO_PLANS_LIST[2];
  const activeSlide = FEATURED_SHOWROOM_SLIDES[activeSlideIdx] || FEATURED_SHOWROOM_SLIDES[0];

  return (
    <div className="min-h-dvh bg-surface text-ink pb-24 min-[600px]:pb-14">
      {/* 1. CLEAN FLAGSHIP TOP BAR (Black / White / Himart Red) */}
      <header className="sticky top-0 z-30 bg-obsidian text-on-ink border-b border-obsidian-rule">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-block w-2 h-5 rounded-xs bg-accent shrink-0" aria-hidden="true" />
            <h1 className="text-[15px] sm:text-base font-black text-on-ink tracking-tight whitespace-nowrap">
              롯데하이마트 경기광주점
            </h1>
            <span
              role="status"
              className="hidden min-[420px]:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-obsidian-surface text-[11px] font-bold text-on-ink/85 whitespace-nowrap"
            >
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full ${openStatus.isOpen ? 'bg-live-dot' : 'bg-subtle'}`}
              />
              <span className="sm:hidden">{openStatus.shortLabel}</span>
              <span className="hidden sm:inline">{openStatus.detailLabel}</span>
            </span>
          </div>

          <nav aria-label="주요 섹션 이동" className="hidden lg:flex items-center gap-6 text-xs font-bold text-on-ink/80">
            <button
              type="button"
              onClick={() => scrollToSection('servicesSection')}
              className="hover:text-on-ink transition-colors cursor-pointer whitespace-nowrap"
            >
              6대 전문 상담
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('showroomFloorPanel')}
              className="hover:text-on-ink transition-colors cursor-pointer whitespace-nowrap"
            >
              층별 실사 쇼룸
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('benefitHubSection')}
              className="hover:text-on-ink transition-colors cursor-pointer whitespace-nowrap"
            >
              핵심 혜택 · 조건
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('storeInfoSection')}
              className="hover:text-on-ink transition-colors cursor-pointer whitespace-nowrap"
            >
              무료 주차 · 오시는 길
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={STORE_LINKS.phone}
              aria-label="매장 전화 031-767-1044"
              onClick={() => trackMetaEvent('Contact', { channel: '상단_전화문의' })}
              className="inline-flex items-center justify-center gap-1.5 h-9 w-9 sm:w-auto sm:px-3 rounded-full bg-obsidian-surface hover:bg-obsidian-rule text-on-ink text-xs font-bold transition-colors tabular-nums whitespace-nowrap"
            >
              <PhoneIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">031-767-1044</span>
            </a>
            <button
              type="button"
              onClick={scrollToForm}
              className="inline-flex items-center h-9 px-3.5 rounded-full bg-surface hover:bg-paper text-ink text-xs font-black transition-colors cursor-pointer whitespace-nowrap tabular-nums"
            >
              {selectedChecks.length > 0 ? `선택 ${selectedChecks.length}건 예약` : '상담 예약'}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* 2. FIRST FOLD: REAL STORE PHOTO + DIM OVERLAY + BOLD TYPOGRAPHY + WHITE RESERVATION FORM
            Foldable responsive rules:
            - <600px (Fold vertical / mobile): 1-col stack, fluid headline, vertical 1-col form inputs
            - >=600px (Fold unfolded / tablet / desktop): 2-column split (left headline / right white form), centered bg */}
        <section
          aria-label="경기광주점 핵심 혜택 및 1:1 상담 예약"
          className="relative bg-obsidian text-on-ink overflow-hidden"
        >
          {/* Real Store Photo Background (Centered & Dimmed for Crisp Contrast) */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <img
              src="./a_2f_corner1.jpg"
              alt=""
              fetchPriority="high"
              className="h-full w-full object-cover object-center scale-[1.01]"
            />
            <div className="absolute inset-0 bg-obsidian/68 min-[600px]:bg-obsidian/64" />
            <div className="absolute inset-0 bg-gradient-to-b from-obsidian/75 via-obsidian/45 to-obsidian/88 min-[600px]:bg-gradient-to-r min-[600px]:from-obsidian/88 min-[600px]:via-obsidian/65 min-[600px]:to-obsidian/58" />
          </div>

          <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-7 min-[600px]:py-12 lg:py-16">
            <div className="grid grid-cols-1 min-[600px]:grid-cols-12 gap-6 min-[600px]:gap-7 lg:gap-12 items-center">
              {/* LEFT COLUMN: Ultra-Bold Typography, Short Phrases, Gold Highlight Numbers */}
              <div className="min-[600px]:col-span-6 lg:col-span-7 space-y-4 min-[600px]:space-y-6">
                {/* Period Module Status Pills */}
                {isEventPhase ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      role="status"
                      className="inline-flex items-center px-3 py-1 rounded-full bg-accent text-accent-ink text-xs sm:text-[13px] font-black tabular-nums whitespace-nowrap"
                    >
                      {campaignState.dDayBadge}
                    </span>
                    {ev.urgencyBadges.map((b) => (
                      <span
                        key={b}
                        className="inline-flex items-center px-3 py-1 rounded-full bg-obsidian-surface border border-obsidian-rule text-xs font-extrabold text-gold whitespace-nowrap"
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {reg.regularBadges.map((b) => (
                      <span
                        key={b}
                        className="inline-flex items-center px-3 py-1 rounded-full bg-obsidian-surface border border-obsidian-rule text-xs font-extrabold text-on-ink whitespace-nowrap"
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                )}

                {/* Sub Headline + Giant Main Headline + Gold Point Line */}
                <div className="space-y-2.5 sm:space-y-3.5">
                  <p className="text-sm sm:text-lg lg:text-xl font-extrabold text-on-ink/90 tracking-tight break-keep">
                    {isEventPhase ? ev.subHeadline : reg.subHeadline}
                  </p>

                  {isEventPhase ? (
                    <h2 className="hero-fluid-title font-black text-on-ink break-keep">
                      <span className="block">{ev.mainHeadlineTop}</span>
                      <span className="block mt-1">{ev.mainHeadlineAccent}</span>
                    </h2>
                  ) : (
                    <h2 className="hero-fluid-regular-title font-black text-on-ink break-keep">
                      <span className="block">{reg.mainHeadlineTop}</span>
                      <span className="block mt-1">{reg.mainHeadlineBottom}</span>
                    </h2>
                  )}

                  <p className="pt-1 text-[17px] min-[390px]:text-[19px] lg:text-[27px] font-black text-on-ink tracking-tight leading-snug break-keep tabular-nums">
                    <span>{isEventPhase ? ev.pointPrefix : reg.pointPrefix}</span>
                    <span className="text-gold">{isEventPhase ? ev.pointHighlight : reg.pointHighlight}</span>
                    <span>{isEventPhase ? ev.pointSuffix : reg.pointSuffix}</span>
                  </p>
                </div>

                {/* Period-Specific Core Numbers Block (Zero clutter, giant Gold/White contrast) */}
                {isEventPhase ? (
                  <div className="rounded-2xl bg-obsidian-surface/90 border border-obsidian-rule p-4 sm:p-5 space-y-3 max-w-xl tabular-nums">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-center">
                      <div className="lg:col-span-5 lg:border-r lg:border-obsidian-rule lg:pr-4 flex lg:block items-baseline justify-between gap-2">
                        <span className="block text-xs font-bold text-on-ink/80 whitespace-nowrap">웨딩·입주 최대 할인</span>
                        <strong className="mt-0.5 block text-4xl lg:text-5xl font-black text-gold leading-none tracking-tight whitespace-nowrap">
                          {ev.discountRate}
                        </strong>
                      </div>
                      <div className="lg:col-span-7 pt-2.5 lg:pt-0 border-t lg:border-t-0 border-obsidian-rule">
                        <span className="block text-xs font-bold text-on-ink/80">
                          7품목 패키지 기준가 <span className="line-through text-on-ink/55">{ev.baseTotalPrice}</span>
                        </span>
                        <div className="mt-1 flex items-baseline gap-1.5 whitespace-nowrap">
                          <span className="text-xs sm:text-sm font-extrabold text-on-ink/90">혜택가</span>
                          <strong className="text-3xl lg:text-[42px] font-black text-gold leading-none tracking-tight">
                            {ev.benefitPriceNumber}
                          </strong>
                          <strong className="text-lg lg:text-xl font-black text-gold">{ev.benefitPriceUnit} 원</strong>
                        </div>
                      </div>
                    </div>
                    <div className="pt-2.5 border-t border-obsidian-rule flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-on-ink/80">
                      <span>{ev.periodLabel} · 전면 무료 주차</span>
                      <button
                        type="button"
                        onClick={() => {
                          setConditionsOpen(true);
                          scrollToSection('conditionsAccordionSection');
                        }}
                        className="text-on-ink/75 hover:text-on-ink underline underline-offset-4 cursor-pointer whitespace-nowrap"
                      >
                        혜택 조건 상세 보기
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="max-w-xl rounded-2xl bg-obsidian-surface/90 border border-obsidian-rule px-4 py-3.5 sm:px-5 sm:py-4 grid grid-cols-3 divide-x divide-obsidian-rule tabular-nums">
                    <div className="pr-2">
                      <span className="block text-[11px] sm:text-xs font-semibold text-on-ink/70">매장 규모</span>
                      <strong className="mt-0.5 block text-base sm:text-2xl font-black text-on-ink">A·B동 14관</strong>
                    </div>
                    <div className="px-3">
                      <span className="block text-[11px] sm:text-xs font-bold text-gold">결합 최대 지원</span>
                      <strong className="mt-0.5 block text-base sm:text-2xl font-black text-gold">2,400만 원</strong>
                    </div>
                    <div className="pl-3">
                      <span className="block text-[11px] sm:text-xs font-semibold text-on-ink/70">주차 · 상담</span>
                      <strong className="mt-0.5 block text-base sm:text-2xl font-black text-on-ink">무료 주차</strong>
                    </div>
                  </div>
                )}

                {/* Compact Metric Strip (Always preserves A·B동 14관 & 무료 주차) */}
                {isEventPhase && (
                  <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-on-ink/90">
                    <span className="px-2.5 py-1 rounded-lg bg-obsidian-surface/85 whitespace-nowrap">A·B동 14관</span>
                    <span className="px-2.5 py-1 rounded-lg bg-obsidian-surface/85 whitespace-nowrap">무료 주차</span>
                    <span className="px-2.5 py-1 rounded-lg bg-obsidian-surface/85 whitespace-nowrap">1:1 전담 마이스터</span>
                  </div>
                )}
              </div>

              {/* RIGHT COLUMN: Pure-White Touch-Friendly 1:1 Consultation Form */}
              <div className="min-[600px]:col-span-6 lg:col-span-5">
                <div
                  id="reservationFormSection"
                  className="scroll-mt-20 rounded-3xl bg-surface text-ink shadow-2xl p-5 sm:p-6 lg:p-7"
                >
                  {bookingSubmitted && completedData ? (
                    <div className="py-2 space-y-4">
                      <div className="space-y-1.5">
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-positive-soft text-xs font-extrabold text-positive">
                          <CheckIcon className="w-3.5 h-3.5" />
                          <span>1:1 상담 예약 접수 완료</span>
                        </span>
                        <h3 className="text-xl font-black text-ink">
                          {completedData.name} 고객님, 예약되었습니다
                        </h3>
                        <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">
                          선택하신 방식({completedData.consultationType})으로 전담 마이스터가 맞춤 혜택표를 안내해 드립니다.
                        </p>
                      </div>

                      <div className="rounded-2xl bg-paper p-4 space-y-2 text-xs sm:text-[13px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-muted font-semibold">상담 분야</span>
                          <strong className="font-extrabold text-ink">{completedData.serviceName}</strong>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-muted font-semibold shrink-0">선택 항목</span>
                          <span className="font-bold text-ink text-right">{completedData.checks.join(', ')}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-muted font-semibold">연락처 · 접수</span>
                          <span className="font-bold text-ink tabular-nums">
                            {completedData.phone} ({completedData.submittedAt})
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-rule">
                          <span className="text-muted font-semibold">매장 위치</span>
                          <span className="font-bold text-ink">이배재로 8 (무료 주차)</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <a
                          href={STORE_LINKS.phone}
                          onClick={() => trackMetaEvent('Contact', { channel: '완료_전화' })}
                          className="h-11 rounded-xl bg-field hover:bg-field-hover text-xs font-extrabold text-ink inline-flex items-center justify-center transition-colors whitespace-nowrap"
                        >
                          전화 문의
                        </a>
                        <a
                          href={STORE_LINKS.kakaoChat}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => trackMetaEvent('Contact', { channel: '완료_카톡' })}
                          className="h-11 rounded-xl bg-field hover:bg-field-hover text-xs font-extrabold text-ink inline-flex items-center justify-center transition-colors whitespace-nowrap"
                        >
                          카카오 상담
                        </a>
                        <a
                          href={STORE_LINKS.naverMap}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => trackMetaEvent('FindLocation', { location: '완료_길찾기' })}
                          className="h-11 rounded-xl bg-field hover:bg-field-hover text-xs font-extrabold text-ink inline-flex items-center justify-center transition-colors whitespace-nowrap"
                        >
                          길안내
                        </a>
                      </div>

                      <button
                        type="button"
                        onClick={handleResetBooking}
                        className="w-full h-12 rounded-xl bg-ink hover:bg-ink-hover text-on-ink text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        희망 품목 추가 · 예약내용 변경
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitReservation} noValidate className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xl sm:text-[22px] font-black tracking-tight text-ink">
                          1:1 상담 예약
                        </h3>
                        <span className="px-2.5 py-1 rounded-full bg-accent-soft text-[11px] font-extrabold text-accent whitespace-nowrap">
                          {isEventPhase ? '대기 0분 우선 배정' : '사전예약 특별 혜택'}
                        </span>
                      </div>

                      {/* 1. Consultation Category (Large Touch Chips: grid-cols-2 on narrow Fold vertical, grid-cols-3 on >=380px) */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-ink-2">상담 분야</span>
                          <button
                            type="button"
                            onClick={() => setModalCategory(currentSelectedCategory)}
                            className="text-xs font-extrabold text-positive hover:underline cursor-pointer whitespace-nowrap"
                          >
                            {selectedChecks.length > 0 ? `세부 품목 (${selectedChecks.length})` : '+ 세부 품목 선택'}
                          </button>
                        </div>
                        <div
                          role="group"
                          aria-label="상담 분야 선택"
                          className="grid grid-cols-2 min-[380px]:grid-cols-3 gap-1.5"
                        >
                          {SERVICE_CATEGORIES.map((cat) => {
                            const active = selectedServiceId === cat.id;
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => {
                                  if (selectedServiceId !== cat.id) {
                                    setSelectedServiceId(cat.id);
                                    setSelectedChecks([]);
                                  }
                                }}
                                className={`h-11 px-2.5 rounded-xl text-[13px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                                  active ? 'bg-ink text-on-ink' : 'bg-field hover:bg-field-hover text-ink-2'
                                }`}
                              >
                                {cat.shortChipLabel}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Selected Sub-Options Summary */}
                      {selectedChecks.length > 0 && (
                        <div className="rounded-2xl bg-paper px-3.5 py-2.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-extrabold text-ink">선택 품목 ({selectedChecks.length}건)</span>
                            <button
                              type="button"
                              onClick={() => setSelectedChecks([])}
                              className="text-[11px] font-bold text-muted hover:text-ink cursor-pointer whitespace-nowrap"
                            >
                              초기화
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {selectedChecks.map((item) => {
                              const mvno = KT_MVNO_PLANS_DATA[item];
                              return (
                                <span
                                  key={item}
                                  className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface text-xs font-bold text-ink"
                                >
                                  {item}
                                  {mvno ? ` (${mvno.contractType})` : ''}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* 2. Consultation Method */}
                      <div className="space-y-1.5">
                        <span className="block text-xs font-extrabold text-ink-2">상담 방식</span>
                        <div role="tablist" aria-label="희망 상담 방식" className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-field">
                          <button
                            type="button"
                            role="tab"
                            aria-selected={consultationType === '매장 방문'}
                            onClick={() => setConsultationType('매장 방문')}
                            className={`h-11 rounded-xl text-[13px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                              consultationType === '매장 방문'
                                ? 'bg-surface text-ink shadow-xs'
                                : 'text-ink-2 hover:text-ink'
                            }`}
                          >
                            매장 방문 (무료주차)
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={consultationType === '비대면 상담'}
                            onClick={() => setConsultationType('비대면 상담')}
                            className={`h-11 rounded-xl text-[13px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                              consultationType === '비대면 상담'
                                ? 'bg-surface text-ink shadow-xs'
                                : 'text-ink-2 hover:text-ink'
                            }`}
                          >
                            비대면 (카톡·문자)
                          </button>
                        </div>
                      </div>

                      {/* 3. Full-Width Single-Column Large Inputs (Fold vertical friendly, >=16px zero iOS zoom) */}
                      <div className="space-y-2.5">
                        <div>
                          <label htmlFor="store-cust-name" className="block text-xs font-extrabold text-ink-2 mb-1">
                            이름 <span className="text-accent">*</span>
                          </label>
                          <input
                            id="store-cust-name"
                            ref={nameInputRef}
                            name="customer_name"
                            type="text"
                            required
                            autoComplete="name"
                            maxLength={40}
                            placeholder="성함을 입력해 주세요"
                            value={custName}
                            aria-invalid={formError?.field === 'name'}
                            onChange={(e) => {
                              setCustName(e.target.value);
                              if (formError?.field === 'name') setFormError(null);
                            }}
                            className={`w-full h-12 px-4 rounded-xl bg-field focus:bg-surface border text-base font-semibold text-ink placeholder:text-subtle transition-colors ${
                              formError?.field === 'name' ? 'border-accent' : 'border-transparent focus:border-ink'
                            }`}
                          />
                        </div>

                        <div>
                          <label htmlFor="store-cust-phone" className="block text-xs font-extrabold text-ink-2 mb-1">
                            연락처 <span className="text-accent">*</span>
                          </label>
                          <input
                            id="store-cust-phone"
                            ref={phoneInputRef}
                            name="customer_phone"
                            type="tel"
                            required
                            inputMode="numeric"
                            autoComplete="tel"
                            maxLength={13}
                            placeholder="010-0000-0000"
                            value={custPhone}
                            aria-invalid={formError?.field === 'phone'}
                            onChange={handlePhoneChange}
                            className={`w-full h-12 px-4 rounded-xl bg-field focus:bg-surface border text-base font-semibold text-ink placeholder:text-subtle tabular-nums transition-colors ${
                              formError?.field === 'phone' ? 'border-accent' : 'border-transparent focus:border-ink'
                            }`}
                          />
                        </div>
                      </div>

                      {noteOpen && (
                        <div>
                          <label htmlFor="custNoteField" className="sr-only">
                            희망 모델명 및 요청사항
                          </label>
                          <textarea
                            id="custNoteField"
                            rows={2}
                            maxLength={320}
                            placeholder="희망 모델명이나 방문 예정일을 적어주세요 (선택)"
                            value={customerNote}
                            onChange={(e) => setCustomerNote(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl bg-field focus:bg-surface border border-transparent focus:border-ink text-base text-ink placeholder:text-subtle resize-none"
                          />
                        </div>
                      )}

                      {/* 4. Mandatory Privacy Consent Checkbox (Default Unchecked) */}
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="flex items-center gap-2.5 py-1 cursor-pointer select-none min-w-0">
                            <input
                              type="checkbox"
                              required
                              checked={privacyAgreed}
                              onChange={(e) => {
                                setPrivacyAgreed(e.target.checked);
                                if (formError?.field === 'privacy') setFormError(null);
                              }}
                              className="h-5 w-5 rounded border-rule-strong accent-accent shrink-0 cursor-pointer"
                            />
                            <span className="text-xs sm:text-[13px] font-bold text-ink-2">
                              [필수] 개인정보 수집·상담 동의
                            </span>
                          </label>
                          <div className="flex items-center gap-2.5 shrink-0">
                            <button
                              type="button"
                              aria-expanded={noteOpen}
                              onClick={() => setNoteOpen((v) => !v)}
                              className="text-xs font-bold text-muted hover:text-ink cursor-pointer whitespace-nowrap"
                            >
                              {noteOpen ? '메모 닫기' : '+ 요청 메모'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setIsPrivacyModalOpen(true)}
                              className="text-xs font-bold text-muted hover:text-ink underline underline-offset-2 cursor-pointer whitespace-nowrap"
                            >
                              약관보기
                            </button>
                          </div>
                        </div>

                        {formError && (
                          <p className="text-xs font-extrabold text-accent" role="alert">
                            {formError.msg}
                          </p>
                        )}
                      </div>

                      {/* 5. #1 Priority Primary Submit CTA + Subtle Secondary Channels */}
                      <div className="space-y-2.5 pt-0.5">
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          aria-busy={isSubmitting}
                          className={`w-full h-14 px-5 rounded-2xl text-accent-ink text-base sm:text-[17px] font-black tracking-tight transition-colors whitespace-nowrap ${
                            isSubmitting
                              ? 'bg-accent/70 cursor-not-allowed'
                              : 'bg-accent hover:bg-accent-hover cursor-pointer'
                          }`}
                        >
                          {isSubmitting
                            ? '예약 접수 중...'
                            : completedData && completedData.phone.replace(/[^0-9]/g, '') === custPhone.replace(/[^0-9]/g, '')
                            ? '선택 품목 반영 · 예약 업데이트'
                            : '1:1 상담 예약하기'}
                        </button>

                        <div className="flex items-center justify-between gap-2 pt-1 text-xs text-muted">
                          <span className="font-semibold">권유 전화 없이 맞춤 견적 안내</span>
                          <div className="flex items-center gap-3 shrink-0 font-bold text-ink-2">
                            <a
                              href={STORE_LINKS.phone}
                              onClick={() => trackMetaEvent('Contact', { channel: '폼보조_전화' })}
                              className="inline-flex items-center gap-1 hover:text-ink transition-colors whitespace-nowrap"
                            >
                              <PhoneIcon className="w-3.5 h-3.5" />
                              <span>전화</span>
                            </a>
                            <a
                              href={STORE_LINKS.kakaoChat}
                              target="_blank"
                              rel="noreferrer"
                              onClick={() => trackMetaEvent('Contact', { channel: '폼보조_카톡' })}
                              className="inline-flex items-center gap-1 hover:text-ink transition-colors whitespace-nowrap"
                            >
                              <KakaoIcon className="w-3.5 h-3.5" />
                              <span>카카오</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. SECTION 2: 6 SPECIALIZED CONSULTATIONS (Spacious, Bold Typography, One Clear Idea) */}
        <section
          id="servicesSection"
          aria-label="6대 전문 상담"
          className="bg-surface py-14 sm:py-20 lg:py-24 scroll-mt-14"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-2">
                <h2 className="section-fluid-title font-black text-ink">
                  가전부터 시공·이사까지, 6대 전문 상담
                </h2>
                <p className="text-sm sm:text-base text-ink-2 break-keep">
                  단품 1대부터 입주 풀패키지까지 분야별 전담 마이스터가 1:1로 설계합니다.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {SERVICE_CATEGORIES.map((cat) => {
                const isSelected = selectedServiceId === cat.id;
                const checkedCount = isSelected ? selectedChecks.length : 0;
                return (
                  <article
                    key={cat.id}
                    className={`rounded-3xl bg-paper p-6 flex flex-col justify-between gap-5 transition-colors border ${
                      isSelected ? 'border-2 border-ink bg-surface' : 'border-transparent hover:border-rule-strong'
                    }`}
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-ink text-on-ink'
                                : cat.isFeaturedAccent
                                ? 'bg-accent text-accent-ink'
                                : 'bg-surface text-ink'
                            }`}
                          >
                            <CategoryVectorIcon id={cat.id} className="w-5 h-5" />
                          </span>
                          <span className="px-3 py-1 rounded-full bg-surface text-xs font-extrabold text-ink whitespace-nowrap">
                            {cat.domainTag}
                          </span>
                        </div>

                        {checkedCount > 0 && (
                          <span className="px-2.5 py-1 rounded-full bg-accent-soft text-xs font-extrabold text-accent whitespace-nowrap tabular-nums">
                            {checkedCount}건 선택
                          </span>
                        )}
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-xl font-black text-ink tracking-tight">{cat.name}</h3>
                        <p className="text-xs sm:text-sm text-ink-2 leading-relaxed break-keep">{cat.shortSummary}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-3 border-t border-rule">
                      <button
                        type="button"
                        onClick={() => handleCardClick(cat)}
                        className="h-10 px-3 rounded-xl bg-surface hover:bg-field text-xs font-extrabold text-ink transition-colors cursor-pointer whitespace-nowrap"
                      >
                        세부 품목 고르기
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDirectCategoryReserve(cat)}
                        className="h-10 px-3 rounded-xl bg-ink hover:bg-ink-hover text-xs font-extrabold text-on-ink transition-colors cursor-pointer whitespace-nowrap"
                      >
                        바로 예약
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. SECTION 3: A·B WING 14-ZONE SHOWROOM (3 Large Swipe Slides + Clean Accordion Floor Explorer) */}
        <section
          id="showroomFloorPanel"
          aria-label="A·B동 14관 실사 쇼룸"
          className="bg-obsidian text-on-ink py-14 sm:py-20 lg:py-24 scroll-mt-14"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs sm:text-sm font-extrabold text-gold">A·B동 14관 · 전면 무료 주차</p>
                <h2 className="section-fluid-title font-black text-on-ink">
                  백화점급 실사 쇼룸, 직접 보고 결정하세요
                </h2>
              </div>

              {/* Slide Counter & Arrow Controls */}
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  aria-label="이전 쇼룸 사진"
                  onClick={handlePrevSlide}
                  className="w-11 h-11 rounded-full bg-obsidian-surface hover:bg-obsidian-rule border border-obsidian-rule flex items-center justify-center text-on-ink transition-colors cursor-pointer"
                >
                  <ChevronLeftIcon className="w-5 h-5" />
                </button>
                <span className="px-3 text-sm font-black text-on-ink tabular-nums">
                  0{activeSlideIdx + 1} <span className="text-on-ink/45">/ 0{FEATURED_SHOWROOM_SLIDES.length}</span>
                </span>
                <button
                  type="button"
                  aria-label="다음 쇼룸 사진"
                  onClick={handleNextSlide}
                  className="w-11 h-11 rounded-full bg-obsidian-surface hover:bg-obsidian-rule border border-obsidian-rule flex items-center justify-center text-on-ink transition-colors cursor-pointer"
                >
                  <ChevronRightIcon className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Large Representative 3-Photo Swipe Stage (No photo wall clutter) */}
            <div
              onTouchStart={handleSlideTouchStart}
              onTouchEnd={handleSlideTouchEnd}
              className="rounded-3xl overflow-hidden bg-obsidian-surface border border-obsidian-rule grid grid-cols-1 lg:grid-cols-12"
            >
              <div className="lg:col-span-8 relative aspect-[16/10] bg-obsidian overflow-hidden">
                <img
                  src={activeSlide.imageSrc}
                  alt={activeSlide.title}
                  loading="lazy"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian/80 via-transparent to-obsidian/20" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-obsidian/85 border border-obsidian-rule text-xs font-extrabold text-gold">
                    {activeSlide.badge}
                  </span>
                  <div className="flex items-center gap-1.5" role="tablist" aria-label="대표 쇼룸 슬라이드 선택">
                    {FEATURED_SHOWROOM_SLIDES.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        role="tab"
                        aria-selected={idx === activeSlideIdx}
                        aria-label={`${idx + 1}번 쇼룸 보기`}
                        onClick={() => setActiveSlideIdx(idx)}
                        className={`h-2 rounded-full transition-colors cursor-pointer ${
                          idx === activeSlideIdx ? 'w-7 bg-gold' : 'w-2 bg-on-ink/40 hover:bg-on-ink/70'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <h3 className="text-xl sm:text-2xl font-black text-on-ink leading-snug break-keep">
                    {activeSlide.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-on-ink/75 leading-relaxed break-keep">
                    {activeSlide.caption}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeSlide.tags.map((t) => (
                      <span
                        key={t}
                        className="px-2.5 py-1 rounded-lg bg-obsidian border border-obsidian-rule text-xs font-bold text-on-ink/90 whitespace-nowrap"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedServiceId(activeSlide.linkedCategoryId);
                    setBookingSubmitted(false);
                    trackMetaEvent('InitiateCheckout', {
                      content_name: activeSlide.title,
                      content_category: activeSlide.linkedCategoryId,
                    });
                    scrollToForm();
                  }}
                  className="w-full h-12 px-5 rounded-2xl bg-surface hover:bg-paper text-ink text-sm font-black transition-colors cursor-pointer whitespace-nowrap"
                >
                  이 전문관 1:1 방문 예약하기
                </button>
              </div>
            </div>

            {/* Progressive Accordion: Full A·B Wing 1·2F 14-Corner Explorer (Preserves all floor data cleanly) */}
            <div className="rounded-2xl bg-obsidian-surface border border-obsidian-rule overflow-hidden">
              <button
                type="button"
                aria-expanded={allZonesOpen}
                onClick={() => setAllZonesOpen((v) => !v)}
                className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-obsidian-rule/40 transition-colors cursor-pointer"
              >
                <div>
                  <strong className="block text-sm sm:text-base font-extrabold text-on-ink">
                    A동·B동 1·2층 14개 전문 코너 상세 보기
                  </strong>
                  <span className="block text-xs text-on-ink/65 mt-0.5">
                    모바일, 키친핏·장리폼, 초대형 TV, 창호·중문·안마의자
                  </span>
                </div>
                <ChevronDownIcon
                  className={`w-5 h-5 text-on-ink/70 shrink-0 transition-transform ${allZonesOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {allZonesOpen && (
                <div className="p-5 sm:p-6 border-t border-obsidian-rule space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      role="tablist"
                      aria-label="A·B동 층별 선택"
                      className="flex flex-wrap gap-2"
                    >
                      {(
                        [
                          { b: 'A' as const, f: '1F' as const, label: 'A동 1층 (모바일·IT)' },
                          { b: 'A' as const, f: '2F' as const, label: 'A동 2층 (냉장·세탁·장리폼)' },
                          { b: 'B' as const, f: '1F' as const, label: 'B동 1층 (TV·에어컨·청소기)' },
                          { b: 'B' as const, f: '2F' as const, label: 'B동 2층 (창호·중문·안마)' },
                        ] as const
                      ).map((z) => {
                        const active = selectedBuilding === z.b && selectedFloor === z.f;
                        return (
                          <button
                            key={`${z.b}-${z.f}`}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => handleSelectZoneShortcut(z.b, z.f)}
                            className={`h-9 px-3.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-gold text-ink'
                                : 'bg-obsidian hover:bg-obsidian-rule text-on-ink/80'
                            }`}
                          >
                            {z.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="hidden sm:flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSelectBuilding(selectedBuilding === 'A' ? 'B' : 'A')}
                        className="h-8 px-3 rounded-lg bg-obsidian text-xs font-bold text-on-ink/80 hover:text-on-ink cursor-pointer whitespace-nowrap"
                      >
                        {selectedBuilding === 'A' ? 'B동으로 전환' : 'A동으로 전환'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectFloor(selectedFloor === '1F' ? '2F' : '1F')}
                        className="h-8 px-3 rounded-lg bg-obsidian text-xs font-bold text-on-ink/80 hover:text-on-ink cursor-pointer whitespace-nowrap"
                      >
                        {selectedFloor === '1F' ? '2층 보기' : '1층 보기'}
                      </button>
                    </div>
                  </div>

                  {/* Single Clean Active Corner Preview (No multi-photo clutter) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {currentFloorData.corners.map((corner) => {
                      const active = currentCornerData.id === corner.id;
                      return (
                        <button
                          key={corner.id}
                          type="button"
                          onClick={() => setSelectedCornerId(corner.id)}
                          className={`px-3.5 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-surface text-ink'
                              : 'bg-obsidian hover:bg-obsidian-rule/60 text-on-ink'
                          }`}
                        >
                          <span className="block text-xs font-extrabold whitespace-nowrap">{corner.shortTabTitle}</span>
                          <span
                            className={`block text-[11px] truncate mt-0.5 ${
                              active ? 'text-ink-2' : 'text-on-ink/60'
                            }`}
                          >
                            {corner.items[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl bg-obsidian p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                    <div className="lg:col-span-6 overflow-hidden rounded-xl aspect-[16/10] bg-obsidian-surface">
                      <img
                        src={currentCornerData.imageSlot}
                        alt={currentCornerData.cleanTitle}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="lg:col-span-6 space-y-3.5">
                      <div className="space-y-1">
                        <span className="text-xs font-extrabold text-gold">
                          {selectedBuilding}동 {selectedFloor} 실사 코너
                        </span>
                        <h4 className="text-lg sm:text-xl font-black text-on-ink">{currentCornerData.cleanTitle}</h4>
                        <p className="text-xs sm:text-sm text-on-ink/75 leading-relaxed break-keep">
                          {currentCornerData.description}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {currentCornerData.items.map((tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-1 rounded-lg bg-obsidian-surface text-xs font-semibold text-on-ink/90 whitespace-nowrap"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCornerBooking(selectedBuilding, selectedFloor, currentCornerData)}
                        className="w-full sm:w-auto h-11 px-5 rounded-xl bg-accent hover:bg-accent-hover text-accent-ink text-xs sm:text-sm font-black transition-colors cursor-pointer whitespace-nowrap"
                      >
                        이 코너 전담 마이스터 예약하기
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 5. SECTION 4: CORE BENEFITS & BOTTOM CONDITION ACCORDIONS */}
        <section
          id="benefitHubSection"
          aria-label="핵심 결합 혜택 및 상세 조건 안내"
          className="bg-paper py-14 sm:py-20 lg:py-24 scroll-mt-14"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="space-y-2">
              <h2 className="section-fluid-title font-black text-ink">
                한눈에 보는 3대 핵심 지원 혜택
              </h2>
              <p className="text-sm sm:text-base text-ink-2 break-keep">
                결합 최대 2,400만 원 지원부터 KT망 알뜰폰, 가전구독까지 핵심만 비교하세요.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="3대 핵심 혜택 선택"
              className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-surface border border-rule max-w-xl"
            >
              <button
                type="button"
                role="tab"
                aria-selected={benefitTab === 'hifreed'}
                onClick={() => setBenefitTab('hifreed')}
                className={`h-11 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                  benefitTab === 'hifreed' ? 'bg-ink text-on-ink' : 'text-ink-2 hover:text-ink'
                }`}
              >
                최대 2,400만 지원
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={benefitTab === 'mvno'}
                onClick={() => setBenefitTab('mvno')}
                className={`h-11 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                  benefitTab === 'mvno' ? 'bg-ink text-on-ink' : 'text-ink-2 hover:text-ink'
                }`}
              >
                KT망 월 4,900원~
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={benefitTab === 'subscription'}
                onClick={() => setBenefitTab('subscription')}
                className={`h-11 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                  benefitTab === 'subscription' ? 'bg-ink text-on-ink' : 'text-ink-2 hover:text-ink'
                }`}
              >
                가전구독 · 케어
              </button>
            </div>

            {benefitTab === 'hifreed' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 tabular-nums">
                  <div className="rounded-3xl bg-obsidian text-on-ink p-6 space-y-1.5">
                    <span className="text-xs font-extrabold text-gold">35개월 매월 현금 입금</span>
                    <strong className="block text-2xl sm:text-3xl font-black text-gold">최대 2,400만 원</strong>
                    <p className="text-xs text-on-ink/75 leading-relaxed break-keep">
                      75만 원부터 다구좌 결합 시 최대 2,400만 원까지 35개월간 매월 10일 현금 입금됩니다.
                    </p>
                  </div>
                  <div className="rounded-3xl bg-surface border border-rule p-6 space-y-1.5">
                    <span className="text-xs font-extrabold text-muted">브랜드 제한 없음</span>
                    <strong className="block text-2xl font-black text-ink">삼성, LG, 애플 전 품목</strong>
                    <p className="text-xs text-ink-2 leading-relaxed break-keep">
                      매장 내 모든 가전·모바일 단품 및 다품목 패키지 구매 시 자유롭게 결합 가능합니다.
                    </p>
                  </div>
                  <div className="rounded-3xl bg-surface border border-rule p-6 space-y-1.5">
                    <span className="text-xs font-extrabold text-positive">150회 만기 완납 시</span>
                    <strong className="block text-2xl font-black text-ink">원금 100% 환급</strong>
                    <p className="text-xs text-ink-2 leading-relaxed break-keep">
                      상조 미이용 150회 만기 완납 시 만기환급금 85% + 축하금 15% 합산 원금 전액 환급.
                    </p>
                  </div>
                </div>

                {/* Simulator Accordion */}
                <div className="rounded-2xl bg-surface border border-rule overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={hfCalcOpen}
                    onClick={() => setHfCalcOpen((v) => !v)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-field/50 transition-colors cursor-pointer"
                  >
                    <div>
                      <strong className="block text-sm sm:text-base font-extrabold text-ink">
                        하이프리드 구좌별 가전 지원금 · 만기 환급액 계산기
                      </strong>
                      <span className="block text-xs text-muted mt-0.5 tabular-nums">
                        현재 선택: {activeHfTier.name} {hfMultiplier > 1 ? `× ${hfMultiplier}개` : ''} (총{' '}
                        {simTotalSupport.toLocaleString('ko-KR')}만 원 지원)
                      </span>
                    </div>
                    <ChevronDownIcon
                      className={`w-5 h-5 text-muted shrink-0 transition-transform ${hfCalcOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {hfCalcOpen && (
                    <div className="px-5 pb-5 pt-3 border-t border-rule space-y-4">
                      <div className="space-y-2">
                        <span className="block text-xs font-bold text-ink-2">1. 기본 플랜 선택</span>
                        <div
                          role="radiogroup"
                          aria-label="하이프리드 플랜 선택"
                          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                        >
                          {HIFREED_TIERS.map((tier) => {
                            const active = tier.id === selectedHfId;
                            return (
                              <button
                                key={tier.id}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => setSelectedHfId(tier.id)}
                                className={`p-3 rounded-xl text-left transition-colors cursor-pointer tabular-nums ${
                                  active ? 'bg-ink text-on-ink' : 'bg-field hover:bg-field-hover text-ink'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                                  <span>{tier.accounts}</span>
                                  {tier.best && (
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                                        active ? 'bg-gold text-ink' : 'bg-accent-soft text-accent'
                                      }`}
                                    >
                                      인기
                                    </span>
                                  )}
                                </div>
                                <strong className="mt-1 block text-base font-black">총 {tier.supportManwon}만 원</strong>
                                <span
                                  className={`block text-[11px] mt-0.5 ${
                                    active ? 'text-on-ink/75' : 'text-muted'
                                  }`}
                                >
                                  {tier.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <span className="block text-xs font-bold text-ink-2">
                          2. 다구좌 조합 시뮬레이션 (최대 8개 결합 가능)
                        </span>
                        <div className="grid grid-cols-4 gap-2">
                          {[1, 2, 4, 8].map((mult) => (
                            <button
                              key={mult}
                              type="button"
                              onClick={() => setHfMultiplier(mult)}
                              className={`h-10 rounded-xl text-xs font-bold transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                                hfMultiplier === mult
                                  ? 'bg-ink text-on-ink'
                                  : 'bg-field hover:bg-field-hover text-ink-2'
                              }`}
                            >
                              {mult === 1 ? '기본 1개' : mult === 8 ? '최대 8개' : `${mult}개 조합`}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-2xl bg-paper p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                        <div>
                          <span className="block text-[11px] font-bold text-accent">총 가전 지원금</span>
                          <strong className="mt-0.5 block text-lg sm:text-xl font-black text-accent">
                            <SpringNumberTicker value={simTotalSupport} />만 원
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[11px] font-medium text-muted">35개월 월 입금액</span>
                          <strong className="mt-0.5 block text-sm sm:text-base font-extrabold text-ink">
                            월 <SpringNumberTicker value={simMonthlySupport} />원
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[11px] font-medium text-muted">월 상조 적립회비</span>
                          <strong className="mt-0.5 block text-sm sm:text-base font-extrabold text-ink">
                            월 <SpringNumberTicker value={simMonthlyFee} />원
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[11px] font-bold text-positive">150회 만기 100% 환급</span>
                          <strong className="mt-0.5 block text-sm sm:text-base font-extrabold text-positive">
                            <SpringNumberTicker value={simMaturityRefund} />만 원
                          </strong>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setShowAllHfTable((prev) => !prev)}
                          className="h-10 px-3.5 rounded-xl bg-field hover:bg-field-hover text-xs font-bold text-ink transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {showAllHfTable ? '4개 플랜 비교표 접기' : '4개 플랜 비교표 보기'}
                        </button>
                        <button
                          type="button"
                          onClick={handleHiFreedBooking}
                          className="h-10 px-5 rounded-xl bg-ink hover:bg-ink-hover text-on-ink text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap tabular-nums"
                        >
                          총 {simTotalSupport.toLocaleString('ko-KR')}만 원 지원 상담 예약
                        </button>
                      </div>

                      {showAllHfTable && (
                        <div className="rounded-xl bg-paper p-3 space-y-2 text-xs tabular-nums">
                          {HIFREED_TIERS.map((t) => (
                            <div
                              key={t.id}
                              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-surface"
                            >
                              <strong className="font-bold text-ink">
                                {t.name} ({t.accounts})
                              </strong>
                              <span className="text-ink-2">월 회비 {t.monthlyFeeWon.toLocaleString('ko-KR')}원</span>
                              <span className="font-bold text-accent">
                                월 {t.monthlySupportWon.toLocaleString('ko-KR')}원 (총 {t.supportManwon}만 원 지원)
                              </span>
                              <span className="font-bold text-positive">
                                만기 {t.refundManwon.toLocaleString('ko-KR')}만 원 환급
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {benefitTab === 'mvno' && (
              <div className="rounded-3xl bg-surface border border-rule p-5 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg sm:text-xl font-black text-ink">
                      하이마트 공식 KT망 알뜰요금제 5종
                    </h3>
                    <p className="text-xs sm:text-sm text-ink-2 mt-0.5">
                      자급제 구매 시 또는 쓰던 폰 그대로 유심·이심 즉시 개통 상담이 가능합니다.
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-field text-xs font-extrabold text-ink whitespace-nowrap">
                    KT 통신망 동일 품질
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 tabular-nums">
                  {KT_MVNO_PLANS_LIST.map((plan) => {
                    const active = activeMvnoPlan === plan.key;
                    return (
                      <button
                        key={plan.key}
                        type="button"
                        onClick={() => setActiveMvnoPlan(plan.key)}
                        className={`p-3.5 rounded-2xl text-left transition-colors cursor-pointer ${
                          active ? 'bg-ink text-on-ink' : 'bg-paper hover:bg-field text-ink'
                        }`}
                      >
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            plan.isPopular
                              ? active
                                ? 'bg-gold text-ink'
                                : 'bg-accent-soft text-accent'
                              : active
                              ? 'bg-obsidian-surface text-on-ink'
                              : 'bg-surface text-ink-2'
                          }`}
                        >
                          {plan.badge}
                        </span>
                        <strong className="mt-1.5 block text-base font-black">{plan.fee}</strong>
                        <span className={`block text-[11px] mt-0.5 ${active ? 'text-on-ink/75' : 'text-muted'}`}>
                          {plan.network} {plan.data}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-2xl bg-paper p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                  <div className="lg:col-span-8 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-ink text-on-ink text-xs font-bold">
                        KT망 {activeMvnoInfo.network}
                      </span>
                      <strong className="text-base font-extrabold text-ink">{activeMvnoInfo.planName}</strong>
                      <span className="text-base font-black text-accent tabular-nums">{activeMvnoInfo.fee}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-ink-2">{activeMvnoInfo.tagline}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink font-semibold">
                      <span>데이터: {activeMvnoInfo.data} ({activeMvnoInfo.qos})</span>
                      <span>통화·문자: {activeMvnoInfo.call}</span>
                      <span>약정: {activeMvnoInfo.contractType}</span>
                    </div>
                    <p className="text-[11px] text-muted">{activeMvnoInfo.subFeeNotice}</p>
                  </div>
                  <div className="lg:col-span-4">
                    <button
                      type="button"
                      onClick={() => handleApplyMvnoFromHub(activeMvnoInfo.key)}
                      className="w-full h-11 px-4 rounded-xl bg-ink hover:bg-ink-hover text-on-ink text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {activeMvnoInfo.fee} 요금제 예약하기
                    </button>
                  </div>
                </div>
              </div>
            )}

            {benefitTab === 'subscription' && (
              <div className="rounded-3xl bg-surface border border-rule p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                <div className="lg:col-span-8 space-y-2.5">
                  <span className="inline-flex px-3 py-1 rounded-full bg-gold-soft text-xs font-extrabold text-gold-deep">
                    초기 비용 0원 · 사전예약 최대 지원금 38만 원
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-ink">
                    목돈 부담 없는 가전구독 &amp; 최대 5년 무상 A/S·정기 케어
                  </h3>
                  <p className="text-xs sm:text-sm text-ink-2 leading-relaxed break-keep">
                    삼성·LG·쿠쿠·로보락 인기 가전을 초기 비용 0원으로 구독하고 품목별 월 체감가를 전용 설계관에서 바로 비교하실 수 있습니다.
                  </p>
                </div>
                <div className="lg:col-span-4 flex flex-col gap-2">
                  <a
                    href={STORE_LINKS.subscriptionSimulator}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full h-11 px-4 rounded-xl bg-ink hover:bg-ink-hover text-on-ink text-xs sm:text-sm font-extrabold inline-flex items-center justify-center transition-colors whitespace-nowrap"
                  >
                    가전구독 월 체감가 전용관
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedServiceId('appliance');
                      setSelectedChecks((prev) => (prev.includes('가전 구독(케어)') ? prev : [...prev, '가전 구독(케어)']));
                      setBookingSubmitted(false);
                      scrollToForm();
                    }}
                    className="w-full h-11 px-4 rounded-xl bg-field hover:bg-field-hover text-ink text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    1:1 구독 상담 예약하기
                  </button>
                </div>
              </div>
            )}

            {/* BOTTOM ACCORDIONS: Detailed Conditions & Mandatory FTC Disclosures (Moved out of First Fold) */}
            <div id="conditionsAccordionSection" className="space-y-2.5 pt-2 scroll-mt-16">
              <div className="rounded-2xl bg-surface border border-rule overflow-hidden">
                <button
                  type="button"
                  aria-expanded={conditionsOpen}
                  onClick={() => setConditionsOpen((v) => !v)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-field/50 transition-colors cursor-pointer"
                >
                  <span className="text-xs sm:text-sm font-extrabold text-ink">
                    혜택 및 행사 적용 조건 상세 안내 (7품목 패키지, 제휴카드, 한정 수량 기준)
                  </span>
                  <ChevronDownIcon
                    className={`w-4 h-4 text-muted shrink-0 transition-transform ${conditionsOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {conditionsOpen && (
                  <ul className="px-5 pb-5 pt-2 border-t border-rule space-y-2 text-xs text-ink-2 leading-relaxed tabular-nums">
                    <li>
                      • 웨딩·이사·입주 가전 최대 58% 및 7품목 오픈 한정 패키지(기준 합산 1,711만 원 → 혜택 체감가 789만 원)는 제조사 프로모션, 지점 한정 수량(20세트 한정), 다품목 동시 구매 및 제휴카드 캐시백·청구할인(전월 실적 등 조건 충족 시), 하이프리드 결합 지원금 등을 모두 반영한 최대 체감 기준입니다.
                    </li>
                    <li>
                      • 행사 기간(2027. 1. 1 ~ 1. 10) 내 준비된 한정 수량 소진 시 조기 종료될 수 있으며, 행사 종료 후에는 당월 상시 다품목 특별지원 및 브랜드별 프로모션 기준으로 안내해 드립니다.
                    </li>
                    <li>
                      • 선택 품목·모델 사양·제휴카드 발급 및 전월 실적 구간에 따라 실제 적용 혜택가는 달라질 수 있으며, 매장 1:1 상담 시 고객님 조건에 맞는 투명한 비교 견적표를 제공해 드립니다.
                    </li>
                  </ul>
                )}
              </div>

              <div className="rounded-2xl bg-surface border border-rule overflow-hidden">
                <button
                  type="button"
                  aria-expanded={ftcExpanded}
                  onClick={() => setFtcExpanded((v) => !v)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-field/50 transition-colors cursor-pointer"
                >
                  <span className="text-xs sm:text-sm font-extrabold text-ink-2">
                    공정거래위원회 필수 고지 안내 (하이프리드 선불식 할부거래 별개 계약 및 150회 만기 환급 기준)
                  </span>
                  <ChevronDownIcon
                    className={`w-4 h-4 text-muted shrink-0 transition-transform ${ftcExpanded ? 'rotate-180' : ''}`}
                  />
                </button>
                {ftcExpanded && (
                  <ol className="px-5 pb-5 pt-2 border-t border-rule space-y-1.5 text-xs text-ink-2 leading-relaxed">
                    {HIFREED_FTC_NOTICES.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 6. SECTION 5: STORE LOCATION, FREE PARKING & CONCIERGE */}
        <section
          id="storeInfoSection"
          aria-label="매장 위치 및 무료 주차 안내"
          className="bg-surface border-t border-rule py-12 sm:py-16 scroll-mt-14"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="rounded-3xl bg-paper p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-black text-ink">롯데하이마트 경기광주점</h2>
                  <span className="px-3 py-0.5 rounded-full bg-surface text-xs font-extrabold text-ink-2">
                    A·B동 14관 메가스토어
                  </span>
                </div>
                <div className="text-xs sm:text-sm text-ink-2 space-y-1 tabular-nums">
                  <p>주소: 경기도 광주시 이배재로 8 (A·B동 전면 지상 대형 무료 주차장 완비)</p>
                  <p>
                    영업시간: 매일 10:00 ~ 20:00 (연중무휴) · 대표전화:{' '}
                    <a href={STORE_LINKS.phone} className="font-extrabold text-ink underline">
                      031-767-1044
                    </a>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
                <a
                  href={STORE_LINKS.naverMap}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackMetaEvent('FindLocation', { location: '푸터_길찾기' })}
                  className="h-11 px-4 rounded-xl bg-ink hover:bg-ink-hover text-on-ink text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <MapPinIcon className="w-3.5 h-3.5" />
                  <span>네이버 길안내</span>
                </a>
                <a
                  href={STORE_LINKS.kakaoChat}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackMetaEvent('Contact', { channel: '하단바_카톡문의' })}
                  className="h-11 px-4 rounded-xl bg-surface hover:bg-field border border-rule text-xs font-extrabold text-ink inline-flex items-center justify-center transition-colors whitespace-nowrap"
                >
                  카카오톡 상담
                </a>
                <a
                  href={STORE_LINKS.naverTalk}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackMetaEvent('Contact', { channel: '하단바_네이버톡톡' })}
                  className="h-11 px-4 rounded-xl bg-surface hover:bg-field border border-rule text-xs font-extrabold text-ink inline-flex items-center justify-center transition-colors whitespace-nowrap"
                >
                  네이버 톡톡
                </a>
                <a
                  href={STORE_LINKS.phone}
                  className="h-11 px-4 rounded-xl bg-surface hover:bg-field border border-rule text-xs font-extrabold text-ink inline-flex items-center justify-center tabular-nums transition-colors whitespace-nowrap"
                >
                  전화 문의
                </a>
              </div>
            </div>

            <footer className="pt-4 border-t border-rule flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={STORE_LINKS.naverBlog}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackMetaEvent('Contact', { channel: '푸터_네이버블로그' })}
                  className="px-3 py-1.5 rounded-lg bg-field hover:bg-field-hover font-semibold text-ink-2 transition-colors whitespace-nowrap"
                >
                  네이버 공식 블로그
                </a>
                <a
                  href={STORE_LINKS.instagram}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackMetaEvent('Contact', { channel: '푸터_인스타' })}
                  className="px-3 py-1.5 rounded-lg bg-field hover:bg-field-hover font-semibold text-ink-2 transition-colors whitespace-nowrap"
                >
                  인스타그램
                </a>
                <a
                  href={STORE_LINKS.facebook}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackMetaEvent('Contact', { channel: '푸터_페이스북' })}
                  className="px-3 py-1.5 rounded-lg bg-field hover:bg-field-hover font-semibold text-ink-2 transition-colors whitespace-nowrap"
                >
                  페이스북
                </a>
                <a
                  href={STORE_LINKS.kakaoChannel}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackMetaEvent('Contact', { channel: '푸터_카카오채널' })}
                  className="px-3 py-1.5 rounded-lg bg-field hover:bg-field-hover font-semibold text-ink-2 transition-colors whitespace-nowrap"
                >
                  카카오톡 채널
                </a>
                <button
                  type="button"
                  onClick={() => setIsPrivacyModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-field hover:bg-field-hover font-semibold text-ink-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  개인정보처리방침
                </button>
              </div>
              <p className="text-[11px] text-muted">
                안내 혜택은 당월 행사 일정 및 제휴카드 실적 조건에 따라 달라질 수 있습니다.
              </p>
            </footer>
          </div>
        </section>
      </main>

      {/* 7. SUB-OPTION SELECTION SHEET MODAL */}
      {modalCategory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${modalCategory.name} 세부 옵션 선택`}
          onClick={() => setModalCategory(null)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/60 p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-surface overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-rule flex items-start justify-between gap-3 shrink-0">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-field text-[11px] font-extrabold text-ink-2">
                  {modalCategory.domainTag}
                </span>
                <h3 className="mt-1 text-lg font-extrabold text-ink">{modalCategory.name} 세부 항목 선택</h3>
                <p className="text-xs text-muted mt-0.5 break-keep">{modalCategory.popupHeaderLead}</p>
              </div>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => setModalCategory(null)}
                className="w-9 h-9 rounded-xl bg-field hover:bg-field-hover flex items-center justify-center text-ink cursor-pointer shrink-0"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5">
              <div className="space-y-2">
                <span className="block text-xs font-bold text-ink-2">주요 상담 항목 (복수 선택 가능)</span>
                <div className="flex flex-wrap gap-2">
                  {modalCategory.mainOptions.map((item) => {
                    const checked = selectedChecks.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleCheckItem(item)}
                        className={`h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                          checked ? 'bg-ink text-on-ink' : 'bg-field hover:bg-field-hover text-ink'
                        }`}
                      >
                        {checked && <CheckIcon className="w-3.5 h-3.5" />}
                        <span>{item}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {modalCategory.additionalOptions && (
                <div className="space-y-2">
                  <span className="block text-xs font-bold text-ink-2">{modalCategory.additionalOptions.title}</span>
                  <div className="flex flex-wrap gap-2">
                    {modalCategory.additionalOptions.items.map((item) => {
                      const checked = selectedChecks.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleCheckItem(item)}
                          className={`h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                            checked ? 'bg-ink text-on-ink' : 'bg-field hover:bg-field-hover text-ink'
                          }`}
                        >
                          {checked && <CheckIcon className="w-3.5 h-3.5" />}
                          <span>{item}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {modalCategory.subOptionGroups &&
                modalCategory.subOptionGroups.map((subGroup, idx) => {
                  if (!selectedChecks.includes(subGroup.parentKey)) return null;

                  if (subGroup.parentKey === '알뜰요금제') {
                    const currentPlan =
                      KT_MVNO_PLANS_DATA[activeMvnoPlan] || KT_MVNO_PLANS_DATA['월 9,900원'];
                    return (
                      <div key={`${subGroup.parentKey}-${idx}`} className="rounded-2xl bg-paper p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-xs font-extrabold text-ink">KT망 알뜰폰 요금제 선택</strong>
                          <span className="text-[11px] text-muted">터치 시 상세 데이터·약정 표시</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 tabular-nums">
                          {subGroup.items.map((planKey) => {
                            const checked = selectedChecks.includes(planKey);
                            const info = KT_MVNO_PLANS_DATA[planKey];
                            return (
                              <button
                                key={planKey}
                                type="button"
                                onClick={() => handleMvnoPlanSelect(planKey, subGroup.items)}
                                className={`p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                                  checked ? 'bg-ink text-on-ink' : 'bg-surface hover:bg-field text-ink'
                                }`}
                              >
                                <strong className="block text-xs font-black">{planKey}</strong>
                                {info && (
                                  <span
                                    className={`block text-[10px] mt-0.5 ${
                                      checked ? 'text-on-ink/75' : 'text-muted'
                                    }`}
                                  >
                                    {info.badge}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                        {currentPlan && (
                          <div className="rounded-xl bg-surface p-3 space-y-1 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <strong className="font-extrabold text-ink">{currentPlan.planName}</strong>
                              <span className="font-black text-accent tabular-nums">{currentPlan.fee}</span>
                            </div>
                            <p className="text-ink-2">
                              {currentPlan.network} {currentPlan.data} ({currentPlan.qos}) · {currentPlan.call}
                            </p>
                            <p className="text-[11px] text-muted">{currentPlan.subFeeNotice}</p>
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div key={`${subGroup.parentKey}-${idx}`} className="rounded-2xl bg-paper p-4 space-y-2">
                      <span className="block text-xs font-bold text-ink">{subGroup.title}</span>
                      <div className="flex flex-wrap gap-2">
                        {subGroup.items.map((subItem) => {
                          const checked = selectedChecks.includes(subItem);
                          return (
                            <button
                              key={subItem}
                              type="button"
                              onClick={() => toggleCheckItem(subItem)}
                              className={`h-9 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                                checked ? 'bg-ink text-on-ink' : 'bg-surface hover:bg-field text-ink'
                              }`}
                            >
                              {checked && <CheckIcon className="w-3.5 h-3.5" />}
                              <span>{subItem}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </div>

            <div className="px-5 py-3.5 border-t border-rule flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setModalCategory(null)}
                className="h-11 px-4 rounded-xl bg-field hover:bg-field-hover text-xs font-bold text-ink cursor-pointer whitespace-nowrap"
              >
                닫기
              </button>
              <button
                type="button"
                onClick={handleProceedToBooking}
                className="flex-1 h-11 px-4 rounded-xl bg-accent hover:bg-accent-hover text-accent-ink text-sm font-extrabold cursor-pointer whitespace-nowrap tabular-nums"
              >
                {selectedChecks.length > 0
                  ? `${selectedChecks.length}개 항목 담고 예약으로 이동`
                  : '이 분야로 상담 예약하기'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. PRIVACY POLICY MODAL */}
      {isPrivacyModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="개인정보 수집 및 이용 안내"
          onClick={() => setIsPrivacyModalOpen(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/60 p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-surface overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-rule flex items-center justify-between">
              <h3 className="text-base font-extrabold text-ink">개인정보 수집 및 이용 안내</h3>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => setIsPrivacyModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-field flex items-center justify-center text-ink cursor-pointer"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-xs text-ink-2 leading-relaxed">
              <p>
                <strong className="text-ink">1. 수집 항목:</strong> 성함, 연락처(휴대폰 번호), 상담 선택 항목, 희망 상담 방식, 추가 요청사항
              </p>
              <p>
                <strong className="text-ink">2. 수집 목적:</strong> 롯데하이마트 경기광주점 1:1 맞춤 상담 예약 접수 및 견적·일정 안내
              </p>
              <p>
                <strong className="text-ink">3. 보유 및 이용 기간:</strong> 상담 완료일로부터 6개월 보관 후 안전하게 파기
              </p>
              <p>
                <strong className="text-ink">4. 동의 거부 권리:</strong> 동의를 거부하실 수 있으나, 미동의 시 온라인 예약 접수가 제한됩니다.
              </p>
            </div>
            <div className="px-5 py-3.5 border-t border-rule">
              <button
                type="button"
                onClick={() => setIsPrivacyModalOpen(false)}
                className="w-full h-11 rounded-xl bg-ink hover:bg-ink-hover text-on-ink text-xs font-bold cursor-pointer"
              >
                확인 완료
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. FIXED BOTTOM CTA BAR (<600px: >=70% Primary [1:1 상담 예약하기] + 3 Compact Icons | >=600px Fold Unfolded: Compact Floating Pill) */}
      {!isFormInView && !modalCategory && !isPrivacyModalOpen && !bookingSubmitted && (
        <>
          {/* Narrow Mobile & Fold Vertical (<600px): Full-width bar where main button takes >72% width */}
          <div
            role="region"
            aria-label="하단 빠른 상담 예약 바"
            className="min-[600px]:hidden fixed bottom-0 inset-x-0 z-30 bg-obsidian/96 border-t border-obsidian-rule px-2.5 pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))]"
          >
            <div className="grid grid-cols-12 items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  trackMetaEvent('InitiateCheckout', { content_name: '하단고정바_1대1상담예약' });
                  scrollToForm();
                }}
                className="col-span-9 h-12 px-3 rounded-xl bg-accent hover:bg-accent-hover text-accent-ink text-sm min-[360px]:text-[15px] font-black tracking-tight transition-colors cursor-pointer whitespace-nowrap"
              >
                1:1 상담 예약하기
              </button>

              <div className="col-span-3 grid grid-cols-3 gap-1">
                <a
                  href={STORE_LINKS.phone}
                  aria-label="전화 문의"
                  title="전화 문의"
                  onClick={() => trackMetaEvent('Contact', { channel: '고정바_전화' })}
                  className="h-12 rounded-lg bg-obsidian-surface hover:bg-obsidian-rule text-on-ink flex items-center justify-center transition-colors"
                >
                  <PhoneIcon className="w-3.5 h-3.5" />
                </a>
                <a
                  href={STORE_LINKS.kakaoChat}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="카카오톡 상담"
                  title="카카오톡 상담"
                  onClick={() => trackMetaEvent('Contact', { channel: '고정바_카카오' })}
                  className="h-12 rounded-lg bg-obsidian-surface hover:bg-obsidian-rule text-gold flex items-center justify-center transition-colors"
                >
                  <KakaoIcon className="w-3.5 h-3.5" />
                </a>
                <a
                  href={STORE_LINKS.naverMap}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="매장 길안내"
                  title="매장 길안내"
                  onClick={() => trackMetaEvent('FindLocation', { location: '고정바_길안내' })}
                  className="h-12 rounded-lg bg-obsidian-surface hover:bg-obsidian-rule text-on-ink flex items-center justify-center transition-colors"
                >
                  <MapPinIcon className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Unfolded Fold (>=600px) / Tablet / Desktop: Shrunk Floating Action Pill */}
          <div
            role="region"
            aria-label="플로팅 빠른 상담 예약"
            className="hidden min-[600px]:flex fixed bottom-5 right-5 z-30 items-center gap-1.5 p-1.5 rounded-full bg-obsidian/96 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => {
                trackMetaEvent('InitiateCheckout', { content_name: '플로팅바_1대1상담예약' });
                scrollToForm();
              }}
              className="h-11 px-5 rounded-full bg-accent hover:bg-accent-hover text-accent-ink text-sm font-black tracking-tight transition-colors cursor-pointer whitespace-nowrap"
            >
              1:1 상담 예약하기
            </button>
            <a
              href={STORE_LINKS.phone}
              aria-label="전화 문의"
              title="전화 문의"
              onClick={() => trackMetaEvent('Contact', { channel: '플로팅_전화' })}
              className="w-10 h-10 rounded-full bg-obsidian-surface hover:bg-obsidian-rule text-on-ink flex items-center justify-center transition-colors"
            >
              <PhoneIcon className="w-4 h-4" />
            </a>
            <a
              href={STORE_LINKS.kakaoChat}
              target="_blank"
              rel="noreferrer"
              aria-label="카카오톡 상담"
              title="카카오톡 상담"
              onClick={() => trackMetaEvent('Contact', { channel: '플로팅_카카오' })}
              className="w-10 h-10 rounded-full bg-obsidian-surface hover:bg-obsidian-rule text-gold flex items-center justify-center transition-colors"
            >
              <KakaoIcon className="w-4 h-4" />
            </a>
            <a
              href={STORE_LINKS.naverMap}
              target="_blank"
              rel="noreferrer"
              aria-label="매장 길안내"
              title="매장 길안내"
              onClick={() => trackMetaEvent('FindLocation', { location: '플로팅_길안내' })}
              className="w-10 h-10 rounded-full bg-obsidian-surface hover:bg-obsidian-rule text-on-ink flex items-center justify-center transition-colors"
            >
              <MapPinIcon className="w-4 h-4" />
            </a>
          </div>
        </>
      )}
    </div>
  );
}
