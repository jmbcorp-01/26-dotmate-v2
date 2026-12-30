import type { CcpKind, Lang, Action } from "./data";

// 현장 태블릿 문구. 작업자가 고른 언어로 보이고, 기록은 항상 한국어 일지로 남습니다.
type Dict = {
  who: string;
  change: string;
  now: string;
  next: string;
  limit: string;
  enter: string;
  save: string;
  ok: string;
  bad: string;
  pick: string;
  recheck: string;
  saveAction: string;
  done: string;
  late: (m: number) => string;
  inMin: (m: number) => string;
  fe: string;
  sus: string;
  detected: string;
  missed: string;
  photo: string;
  allDone: string;
  savedAs: string;
  ccp: Record<CcpKind, string>;
  lim?: Record<CcpKind, string>;
  act: Record<Action, string>;
};

export const LANGS: { id: Lang; label: string }[] = [
  { id: "ko", label: "한국어" },
  { id: "vi", label: "Tiếng Việt" },
  { id: "ne", label: "नेपाली" },
  { id: "en", label: "English" },
];

export const T: Record<Lang, Dict> = {
  ko: {
    who: "누가 기록하나요?",
    change: "작업자 바꾸기",
    now: "지금 할 점검",
    next: "다음 점검",
    limit: "기준",
    enter: "측정값을 누르세요",
    save: "기록",
    ok: "기준 충족",
    bad: "기준을 벗어났습니다",
    pick: "어떻게 조치했나요?",
    recheck: "조치 후 다시 잰 값",
    saveAction: "조치 기록",
    done: "오늘 기록",
    late: (m) => `${m}분 지남`,
    inMin: (m) => `${m}분 뒤`,
    fe: "철 시편 Fe 2.0",
    sus: "스테인리스 시편 SUS 2.5",
    detected: "검출됨",
    missed: "통과됨",
    photo: "사진 남기기",
    allDone: "지금은 할 점검이 없습니다",
    savedAs: "일지에 기록되었습니다",
    ccp: { wash: "세척·소독 농도", heat: "가열 중심온도", cool: "냉각 중심온도", metal: "금속검출기 시편 확인", fridge: "원료 냉장고 온도" },
    act: { reheat: "다시 가열", discard: "폐기", hold: "따로 보관(보류)", adjust: "농도 다시 맞춤" },
  },
  vi: {
    who: "Ai đang ghi?",
    change: "Đổi người",
    now: "Cần kiểm tra ngay",
    next: "Tiếp theo",
    limit: "Tiêu chuẩn",
    enter: "Nhập số đo",
    save: "Ghi lại",
    ok: "Đạt tiêu chuẩn",
    bad: "Không đạt tiêu chuẩn",
    pick: "Đã xử lý thế nào?",
    recheck: "Số đo lại sau khi xử lý",
    saveAction: "Ghi xử lý",
    done: "Đã ghi hôm nay",
    late: (m) => `Trễ ${m} phút`,
    inMin: (m) => `Còn ${m} phút`,
    fe: "Mẫu sắt Fe 2.0",
    sus: "Mẫu inox SUS 2.5",
    detected: "Phát hiện",
    missed: "Không phát hiện",
    photo: "Chụp ảnh",
    allDone: "Hiện không có việc kiểm tra",
    savedAs: "Đã lưu vào sổ",
    ccp: { wash: "Nồng độ khử trùng", heat: "Nhiệt độ tâm khi nấu", cool: "Nhiệt độ tâm khi làm nguội", metal: "Kiểm tra máy dò kim loại", fridge: "Nhiệt độ tủ lạnh nguyên liệu" },
    lim: { wash: "Clo 50~100ppm, ngâm từ 5 phút", heat: "Tâm sản phẩm từ 85.0℃, giữ 1 phút", cool: "Trong 2 giờ, tâm xuống 15.0℃ trở xuống", metal: "Phát hiện cả mẫu Fe 2.0mm và SUS 2.5mm", fridge: "Giữ 0~10℃" },
    act: { reheat: "Nấu lại", discard: "Bỏ đi", hold: "Để riêng (tạm giữ)", adjust: "Pha lại nồng độ" },
  },
  ne: {
    who: "कसले लेख्दै हुनुहुन्छ?",
    change: "मान्छे बदल्नुहोस्",
    now: "अहिले जाँच गर्नुहोस्",
    next: "अर्को",
    limit: "मापदण्ड",
    enter: "नाप थिच्नुहोस्",
    save: "लेख्नुहोस्",
    ok: "मापदण्ड पुग्यो",
    bad: "मापदण्ड पुगेन",
    pick: "के गर्नुभयो?",
    recheck: "फेरि नापेको मान",
    saveAction: "कदम लेख्नुहोस्",
    done: "आजको रेकर्ड",
    late: (m) => `${m} मिनेट ढिलो`,
    inMin: (m) => `${m} मिनेटपछि`,
    fe: "फलाम नमूना Fe 2.0",
    sus: "स्टिल नमूना SUS 2.5",
    detected: "पत्ता लाग्यो",
    missed: "पत्ता लागेन",
    photo: "फोटो खिच्नुहोस्",
    allDone: "अहिले कुनै जाँच छैन",
    savedAs: "रेकर्डमा सुरक्षित भयो",
    ccp: { wash: "सफा गर्ने औषधिको मात्रा", heat: "पकाउँदा भित्री तापक्रम", cool: "चिसो पार्दा भित्री तापक्रम", metal: "धातु पत्ता लगाउने मेसिन जाँच", fridge: "कच्चा सामग्री फ्रिज तापक्रम" },
    lim: { wash: "क्लोरिन 50~100ppm, ५ मिनेटभन्दा बढी", heat: "भित्री तापक्रम 85.0℃ वा माथि, १ मिनेट", cool: "२ घण्टाभित्र 15.0℃ वा तल", metal: "Fe 2.0mm र SUS 2.5mm दुवै पत्ता लाग्नुपर्छ", fridge: "0~10℃ राख्नुहोस्" },
    act: { reheat: "फेरि पकाउने", discard: "फ्याँक्ने", hold: "छुट्टै राख्ने", adjust: "मात्रा मिलाउने" },
  },
  en: {
    who: "Who is recording?",
    change: "Switch worker",
    now: "Check now",
    next: "Next",
    limit: "Limit",
    enter: "Tap the reading",
    save: "Record",
    ok: "Within limit",
    bad: "Out of limit",
    pick: "What did you do?",
    recheck: "Reading after action",
    saveAction: "Record action",
    done: "Recorded today",
    late: (m) => `${m} min late`,
    inMin: (m) => `in ${m} min`,
    fe: "Iron test piece Fe 2.0",
    sus: "Steel test piece SUS 2.5",
    detected: "Detected",
    missed: "Not detected",
    photo: "Add photo",
    allDone: "No checks due right now",
    savedAs: "Saved to the log",
    ccp: { wash: "Sanitizer strength", heat: "Cooking core temp", cool: "Cooling core temp", metal: "Metal detector test", fridge: "Raw material fridge" },
    lim: { wash: "Chlorine 50–100 ppm, soak 5 min+", heat: "Core 85.0℃ or higher for 1 min", cool: "Core 15.0℃ or lower within 2 h", metal: "Both Fe 2.0 mm and SUS 2.5 mm detected", fridge: "Keep 0–10℃" },
    act: { reheat: "Reheat", discard: "Discard", hold: "Hold aside", adjust: "Re-mix sanitizer" },
  },
};

export const ACT_KO: Record<Action, string> = T.ko.act;
