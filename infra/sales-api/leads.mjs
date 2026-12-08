// 홈페이지·제안 링크로 들어온 문의(리드). 접수는 홈페이지 접수 함수(infra/diagnosis-form)가 저장하고,
// 여기서는 관리자 화면의 받은편지함(/leads)이 읽고 고치고, 영업 건으로 바꿉니다.
// 리드: pk=LEAD sk=<id>
//   kind: diagnosis | consult | meeting | request | review
//   source: 인바운드 | 아웃바운드(제안 링크, companyId 있음)
//   status: LEAD_STATUS 중 하나
//   route: "" | 온라인 | 대면  (대표가 고르는 응대 방식)
export const LEAD_STATUS = ["새 문의", "답장함", "미팅 확정", "영업 건 전환", "보류", "종료"];
export const LEAD_ROUTES = ["온라인", "대면"];

export function makeLeadRoutes({ db, TABLE, HttpError, GetCommand, PutCommand, DeleteCommand, queryAll, strip, now, newId, str, getCompany, putCompany, addActivity, INDUSTRIES }) {
  const key = (id) => ({ pk: "LEAD", sk: id });
  const get = async (id) => {
    const r = await db.send(new GetCommand({ TableName: TABLE, Key: key(id) }));
    if (!r.Item) throw new HttpError(404, "not_found");
    return r.Item;
  };
  const put = (item) => db.send(new PutCommand({ TableName: TABLE, Item: { ...item, updatedAt: now() } }));

  // 리드 → 기업·담당자·영업 건. 제안 링크로 온 고객은 이미 기업이 있으니 담당자와 활동만 더합니다.
  async function convert(lead, b, user) {
    let companyId = lead.companyId || str(b.companyId, 40);
    let company;
    if (companyId) company = await getCompany(companyId);
    else {
      const industry = INDUSTRIES.includes(b.industry) ? b.industry : INDUSTRIES.includes(lead.selfcheck?.industry) ? lead.selfcheck.industry : "기타";
      company = await putCompany({ name: lead.company || `${lead.name}님`, industry, source: `홈페이지 문의 (${lead.kind})` }, user);
      companyId = company.id;
    }
    const contacts = await queryAll({ KeyConditionExpression: "pk = :p AND begins_with(sk, :s)", ExpressionAttributeValues: { ":p": `CO#${companyId}`, ":s": "CONTACT#" } });
    if (!contacts.some((c) => c.sk?.startsWith("CONTACT#") && c.email && c.email === lead.email)) {
      const cid = newId();
      await db.send(
        new PutCommand({
          TableName: TABLE,
          Item: {
            pk: `CO#${companyId}`,
            sk: `CONTACT#${cid}`,
            id: cid,
            companyId,
            name: lead.name,
            phone: lead.phone || undefined,
            email: lead.email,
            consent: false, // 문의 응대 동의만 받았음. 마케팅 수신 동의는 따로 받아야 합니다.
            memo: "홈페이지 문의로 등록",
            createdAt: now(),
            updatedAt: now(),
          },
        }),
      );
    }
    let dealId = "";
    const deals = (await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "DEAL" } })).filter((d) => d.companyId === companyId && d.stage !== "보류");
    if (!deals.length) {
      dealId = newId();
      await db.send(
        new PutCommand({
          TableName: TABLE,
          Item: {
            pk: "DEAL",
            sk: dealId,
            id: dealId,
            title: str(b.title, 100) || `${company.name} ${lead.kind === "meeting" ? "대표 미팅" : "문의"}`,
            companyId,
            companyName: company.name,
            stage: "신규 문의",
            nextAction: lead.route === "대면" ? "대면 미팅 일정 확정" : "첫 답장",
            createdAt: now(),
            updatedAt: now(),
          },
        }),
      );
    } else dealId = deals[0].id;
    await addActivity(companyId, { type: "문의 접수", body: `홈페이지 문의를 영업 건으로 등록: ${(lead.message || "").slice(0, 300)}` }, user);
    const item = { ...lead, companyId, companyName: company.name, dealId, status: "영업 건 전환" };
    await put(item);
    return strip(item);
  }

  return async function leadRoutes(method, seg, b, user) {
    if (seg.length === 1 && method === "GET") {
      const items = await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "LEAD" } });
      items.sort((a, c) => (a.createdAt < c.createdAt ? 1 : -1));
      return { items: items.map(strip) };
    }
    const id = str(seg[1], 40) || "-";
    if (seg.length === 2 && method === "GET") return strip(await get(id));
    if (seg.length === 2 && method === "PUT") {
      const prev = await get(id);
      const next = {
        status: LEAD_STATUS.includes(b.status) ? b.status : prev.status,
        route: b.route === "" || LEAD_ROUTES.includes(b.route) ? b.route : prev.route,
        memo: b.memo !== undefined ? str(b.memo, 3000) || "" : prev.memo,
        meetingAt: b.meetingAt !== undefined ? str(b.meetingAt, 40) || "" : prev.meetingAt,
      };
      const item = { ...prev, ...next };
      await put(item);
      if (prev.companyId && next.status !== prev.status) {
        await addActivity(prev.companyId, { type: "메모", body: `문의 상태: ${prev.status} → ${next.status}` }, user);
      }
      return strip(item);
    }
    if (seg.length === 3 && seg[2] === "convert" && method === "POST") return convert(await get(id), b, user);
    if (seg.length === 2 && method === "DELETE") {
      await db.send(new DeleteCommand({ TableName: TABLE, Key: key(id) }));
      return { ok: true };
    }
    throw new HttpError(404, "not_found");
  };
}
