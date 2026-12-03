import { useState } from 'react';

type IconName = 'leaf' | 'clock' | 'check' | 'info' | 'wind' | 'drop' | 'sun' | 'battery' | 'bolt' | 'arrow';
function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, React.ReactNode> = {
    leaf: <><path d="M20 3C10 2 3 7 5 14c2 7 14 7 15-11Z"/><path d="M3 21 15 9M8 16l-1-6m6 1 5 1"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/></>,
    wind: <><path d="M3 8h12a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h5a3 3 0 1 1-3 3"/></>,
    drop: <path d="M12 3S5 11 5 15a7 7 0 0 0 14 0c0-4-7-12-7-12Z"/>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></>,
    battery: <><rect x="2" y="6" width="18" height="12" rx="2"/><path d="M23 10v4M6 10v4m4-4v4m4-4v4"/></>,
    bolt: <path d="m13 2-9 12h7l-1 8 10-13h-8l1-7Z"/>,
    arrow: <path d="M5 12h14m-5-5 5 5-5 5"/>,
  };
  return <svg className={`${className} shrink-0`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const dateLabel = (date: Date) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'short' }).format(date);
const dayKey = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
const start = new Date();
start.setMinutes(0, 0, 0);
const forecast = Array.from({ length: 48 }, (_, i) => {
  const date = new Date(start.getTime() + (i + 1) * 3600000);
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', hourCycle: 'h23' }).format(date));
  const rain = hour >= 15 && hour <= 18;
  return {
    date, hour, rain,
    temp: +(14 + Math.sin((hour - 8) / 24 * Math.PI * 2) * 4).toFixed(1),
    wind: hour >= 8 && hour <= 11 ? 2.3 : +(1.4 + i % 7 * .6).toFixed(1),
    probability: rain ? 60 : hour >= 8 && hour <= 11 ? 10 : 20,
  };
});
const days = Array.from(new Set(forecast.map(f => dayKey(f.date))));
const safe = (f: typeof forecast[number]) => !f.rain && f.probability <= 30 && f.wind <= 5;
const candidateIndex = forecast.findIndex((f, i) => f.hour >= 8 && f.hour <= 9 && safe(f) && forecast[i + 1] && forecast[i + 1].hour === f.hour + 1 && safe(forecast[i + 1]));
const candidate = forecast[candidateIndex];
const pad = (n: number) => String(n).padStart(2, '0');
const focus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-700 focus-visible:ring-offset-2';

function SectionHeading({ number, title, note }: { number: string; title: string; note: string }) {
  return <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
    <h2 className="flex items-center gap-2.5 text-lg font-bold tracking-tight"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-100 text-xs font-semibold tabular-nums text-orange-800">{number}</span>{title}</h2>
    <span className="text-xs text-slate-600">{note}</span>
  </div>;
}

export default function App() {
  const [tab, setTab] = useState('작업 타이밍');
  const changeTab = (next: string) => {
    setTab(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const [maturity, setMaturity] = useState('성숙 확인');
  const [gas, setGas] = useState(1.14);
  const [selectedDay, setSelectedDay] = useState(candidate ? dayKey(candidate.date) : days[0]);
  const [showAll, setShowAll] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const highGas = gas >= 1.5;
  const ready = maturity === '성숙 확인' && !highGas && !!candidate;
  const status = highGas ? '현장 확인 우선' : maturity === '미성숙' ? '수거 보류' : maturity === '미확인' ? '현장 확인 우선' : candidate ? '사전 수거 검토' : '작업 후보 없음';
  const explanation = highGas ? '가스 신호가 높습니다. 바닥에 떨어진 열매가 있는지 먼저 확인하세요.' : maturity === '미확인' ? '열매 상태 확인 필요. 현장에서 성숙 여부를 먼저 확인해 주세요.' : maturity === '미성숙' ? '열매가 아직 미성숙 상태입니다. 성숙 확인 후 작업 시간을 검토하세요.' : candidate ? '열매를 턴 뒤 바로 수거할 수 있도록, 가장 이른 작업 구간을 제안합니다.' : '향후 48시간에 조건을 만족하는 구간이 없습니다.';
  const period = ready ? forecast.slice(candidateIndex, candidateIndex + 2) : [];
  const maxPop = period.length ? Math.max(...period.map(f => f.probability)) : null;
  const maxWind = period.length ? Math.max(...period.map(f => f.wind)) : null;
  const rows = forecast.filter(f => dayKey(f.date) === selectedDay);
  const compactRows = rows.filter(f => f.hour >= 7 && f.hour <= 12);
  const displayedRows = showAll ? rows : compactRows.length ? compactRows : rows.slice(0, 6);
  const isCandidate = (f: typeof forecast[number]) => ready && period.some(p => p.date.getTime() === f.date.getTime());
  const sensors: { name: string; value: string; unit: string; note: string; badge: string; icon: IconName }[] = [
    { name: '가스 신호', value: gas.toFixed(2), unit: '배', note: '평소 기준선 대비 상대값', badge: highGas ? '현장 확인 필요' : '확인 기준 1.5배 미만', icon: 'wind' },
    { name: '벨트 주변 온도', value: '14.2', unit: '°C', note: '주변 환경 참고값', badge: '성숙 판단에 사용하지 않음', icon: 'sun' },
    { name: '태양광 출력', value: '2.4', unit: 'W', note: '장치 전원 상태', badge: '태양광 발전량', icon: 'bolt' },
    { name: '배터리 잔량', value: '78', unit: '%', note: '장치 전원 상태', badge: '배터리 충전 수준', icon: 'battery' },
  ];

  return <div className="min-h-screen overflow-x-hidden bg-[#faf8f4] font-sans text-ink">
    <div className="app-shell">
    <header className="app-header">
      <a href="#" onClick={e => { e.preventDefault(); changeTab('작업 타이밍'); }} aria-label="BANKBELT 홈" className={`flex items-center gap-2.5 ${focus}`}>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ffcc48] text-[#563416]"><Icon name="leaf" className="h-5 w-5"/></span>
        <span className="text-xl font-extrabold tracking-tight">BANKBELT</span>
      </a>
      <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-800">시연 모드</span>
    </header>

    <main className="app-content">
      <div className="mb-5">
        <p className="mb-2 text-sm font-medium text-orange-800">교내 은행나무길</p>
        <h1 className="text-[26px] font-extrabold tracking-tight">{tab === '작업 타이밍' ? '수거 작업 타이밍' : tab}</h1>
      </div>

      {tab === '작업 타이밍' && <>
        <section className="overflow-hidden rounded-3xl border border-[#edc358] bg-[#ffda69] shadow-[0_8px_32px_-20px_#98601455]">
          <div className="grid lg:grid-cols-[1.4fr_1fr]">
            <div className="min-w-0 p-6 md:p-9">
              <div className="flex flex-wrap items-center gap-3"><span className="flex items-center gap-2 text-sm font-bold text-[#654013]"><Icon name="clock" className="h-5 w-5"/>추천 작업 시간</span><span className="rounded-full bg-[#fff9df] px-3 py-1.5 text-xs font-bold text-[#76400c]">{status}</span></div>
              <p className="mt-8 text-base font-semibold text-[#654013]">{ready ? dateLabel(candidate.date) : '현장 확인 후 다시 검토'}</p>
              <h2 aria-live="polite" className={`mt-1 font-extrabold tracking-[-.055em] tabular-nums ${ready ? 'text-[clamp(34px,9vw,47px)]' : 'text-3xl md:text-4xl'}`}>{ready ? `${pad(candidate.hour)}:00–${pad(candidate.hour + 2)}:00` : status}{ready && <span className="ml-3 align-middle text-sm font-medium tracking-normal text-[#654013]">KST</span>}</h2>
              <p className="mt-3 max-w-lg text-sm leading-6 text-[#654013]">{explanation}</p>
              <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[#d6ac45] pt-5 text-xs text-[#654013]"><span className="rounded-md bg-[#ffe8a2] px-2.5 py-1.5 font-semibold">48시간 내 가장 이른 구간</span><span>오전 08–11시 · 연속 2시간</span><span className="ml-auto">시연용 판단</span></div>
            </div>
            <div className="border-t border-[#edc358] bg-[#fffaf0] p-6 md:p-9 lg:border-t-0 lg:border-l">
              
              <h3 className="text-lg font-bold">작업 조건, 한눈에 확인</h3>
              <div className="mt-5 space-y-5">{[
                { icon: 'check', title: maturity === '성숙 확인' ? '열매 성숙 확인' : maturity === '미확인' ? '열매 상태 확인 필요' : '열매 미성숙', value: '현장 입력' },
                { icon: 'drop', title: ready ? '두 시간 모두 강수 예보 없음' : '강수 조건 재검토 대기', value: maxPop === null ? '—' : `최대 ${maxPop}%` },
                { icon: 'wind', title: ready ? '두 시간 모두 풍속 기준 충족' : '바람 조건 재검토 대기', value: maxWind === null ? '—' : `${maxWind} m/s` },
              ].map(r => <div key={r.title} className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ffedbf] text-orange-800"><Icon name={r.icon as IconName} className="h-5 w-5"/></span><span className="min-w-0 flex-1 text-sm font-medium">{r.title}</span><span className="text-xs font-semibold text-[#754719]">{r.value}</span></div>)}</div>
              <button onClick={() => { changeTab('판단 기준'); setRulesOpen(true); }} className={`mt-6 flex min-h-11 items-center gap-2 text-sm font-semibold text-orange-800 ${focus}`}>추천 판단 기준 보기<Icon name="arrow" className="h-4 w-4"/></button>
            </div>
          </div>
        </section>

        <section className="mb-9 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e9e3d9] bg-white px-5 py-4">
          <div className="min-w-0"><h3 className="text-sm font-semibold">열매 성숙 상태 <span className="ml-2 text-xs font-normal text-slate-600">담당자 확인</span></h3><p className="mt-1 text-sm text-slate-600">가스 신호만으로 성숙을 확정하지 않습니다. 작업 전 통행 여건도 확인하세요.</p></div>
          <div className="flex rounded-xl bg-[#f5f2ed] p-1" role="group" aria-label="열매 성숙 상태">{['성숙 확인', '미확인', '미성숙'].map(s => <button key={s} aria-pressed={maturity === s} onClick={() => setMaturity(s)} className={`min-h-11 rounded-lg px-3 text-sm ${focus} ${maturity === s ? 'bg-[#ffdf8b] font-bold text-[#633b13] shadow-sm' : 'text-slate-600'}`}>{s}</button>)}</div>
        </section>

        <section className="mb-8">
          <SectionHeading number="01" title="벨트 센서" note="센서 모의값 · 실제 장치 미연동"/>
          <div className="grid grid-cols-2 gap-3">{sensors.map((s, i) => <div key={s.name} className="min-w-0 rounded-2xl border border-[#e9e3d9] bg-white p-4 md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-medium text-slate-600">{s.name}</span><span className="rounded-lg bg-orange-50 p-2"><Icon name={s.icon} className="h-4 w-4 text-orange-800"/></span></div>
            <p className="mt-4 text-[32px] font-semibold leading-none tracking-tight tabular-nums">{s.value}<span className="ml-1.5 text-base font-normal text-slate-600">{s.unit}</span></p>
            <p className="mt-3 text-sm text-slate-600">{s.note}</p>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#f5efe4]"><div className={highGas && i === 0 ? 'h-full bg-red-700' : 'h-full bg-[#eaa329]'} style={{ width: `${i === 0 ? Math.min(gas / 2 * 100, 100) : i === 1 ? 14.2 / 40 * 100 : i === 2 ? 2.4 / 5 * 100 : 78}%` }}/></div>
            <p className="mt-2 text-xs text-slate-600">{s.badge}</p>
          </div>)}</div>
        </section>
      </>}

      {tab !== '판단 기준' && <section className="mb-6">
        <SectionHeading number={tab === '작업 타이밍' ? '02' : '01'} title="시간별 날씨" note="시연용 예보 · 한국 시간 (KST)"/>
        <div className="overflow-hidden rounded-2xl border border-[#e9e3d9] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9e3d9] px-5 py-3">
            <div role="tablist" aria-label="예보 날짜" className="flex flex-wrap gap-1">{days.map(d => <button role="tab" aria-selected={selectedDay === d} key={d} onClick={() => setSelectedDay(d)} className={`min-h-11 rounded-lg px-3 text-sm ${focus} ${selectedDay === d ? 'bg-[#ffedbf] font-semibold text-[#754719]' : 'text-slate-600'}`}>{dateLabel(forecast.find(f => dayKey(f.date) === d)!.date)}</button>)}</div>
            <button onClick={() => setShowAll(!showAll)} className={`flex min-h-11 items-center gap-2 text-sm text-slate-600 ${focus}`}>{showAll ? '주요 시간만 보기' : '선택 날짜 전체 보기'}<Icon name="arrow" className="h-4 w-4"/></button>
          </div>
          <div className="forecast-list"><table className="w-full text-left text-sm">
            <thead className="bg-[#faf8f4] text-slate-600"><tr>{['시간', '강수 예보', '기온', '풍속', '강수확률', '작업 구간'].map(h => <th key={h} className="px-5 py-3 text-sm font-normal">{h}</th>)}</tr></thead>
            <tbody>{displayedRows.map(f => <tr key={f.date.toISOString()} className={`border-t border-[#eee9e0] ${isCandidate(f) ? 'bg-[#fffbec]' : ''}`}>
              <td className="px-5 py-3.5 font-medium tabular-nums">{pad(f.hour)}:00</td>
              <td className="px-5 py-3.5"><span className="flex items-center gap-2"><Icon name={f.rain ? 'drop' : 'sun'} className={`h-4 w-4 ${f.rain ? 'text-[#527486]' : 'text-[#9a792f]'}`}/>{f.rain ? '비 예보' : '강수 없음'}</span></td>
              <td data-label="기온" className="tabular-nums">{f.temp}°C</td><td data-label="풍속" className="tabular-nums">{f.wind} m/s</td><td data-label="강수확률" className="tabular-nums">{f.probability}%</td>
              <td className="px-5 py-3.5">{isCandidate(f) ? <span className="rounded-full bg-[#ffe4a0] px-2.5 py-1 text-xs font-semibold text-[#754719]">추천 구간</span> : <span className="text-slate-600">—</span>}</td>
            </tr>)}</tbody>
          </table></div>
          <div className="flex items-start gap-2 border-t border-[#e7ebdf] px-5 py-3 text-xs leading-5 text-slate-600"><Icon name="info" className="mt-0.5 h-3.5 w-3.5"/>기상청 미연동 · 향후 48시간의 시연용 데이터이며, 실제 기상 상황을 나타내지 않습니다.</div>
        </div>
      </section>}

      <section className="rounded-2xl border border-[#e9e3d9] bg-[#f2eee7] px-5 py-3">
        <button aria-expanded={rulesOpen || tab === '판단 기준'} onClick={() => { if (tab === '판단 기준') changeTab('작업 타이밍'); setRulesOpen(!rulesOpen); }} className={`flex min-h-11 w-full items-center justify-between gap-4 text-left ${focus}`}>
          <span className="flex items-center gap-2 text-sm font-medium"><Icon name="info" className="h-4 w-4 text-orange-800"/>판단 기준과 데이터 안내</span><span className="text-xs text-slate-600">시연용 기준 <span className="ml-3 text-lg">{rulesOpen || tab === '판단 기준' ? '−' : '+'}</span></span>
        </button>
        {(rulesOpen || tab === '판단 기준') && <div className="grid gap-6 border-t border-[#dbe2ce] py-5 md:grid-cols-2">
          <div><h3 className="text-sm font-semibold">작업 후보 선정</h3><ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600"><li>열매 성숙 확인 후, 향후 48시간 중 08–11시를 검토합니다.</li><li>연속 두 시간 모두 강수 없음 · 강수확률 30% 이하 · 풍속 5 m/s 이하인 가장 이른 구간을 제안합니다.</li><li>미확인 시 현장 확인, 미성숙 시 수거를 보류합니다. 조건을 만족하는 구간이 없으면 작업 후보 없음으로 표시합니다.</li></ul></div>
          <div><h3 className="text-sm font-semibold">센서의 역할</h3><p className="mt-3 text-sm leading-6 text-slate-600">가스 신호가 기준선의 1.5배 이상이면 현장 확인을 우선합니다. 온도는 환경 참고값이며 태양광과 배터리는 장치 전원 상태입니다. 최종 작업은 열매와 통행 여건 확인 후 결정하세요.</p><label className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-600">가스 모의값 테스트<input aria-label="가스 모의값 테스트" type="range" min="1" max="2" step=".01" value={gas} onChange={e => setGas(+e.target.value)} className={`min-h-11 accent-orange-700 ${focus}`}/><strong className="text-orange-900">{gas.toFixed(2)}배</strong></label></div>
        </div>}
      </section>
      <footer className="mt-7 flex flex-wrap items-center justify-between gap-3 text-xs leading-5 text-slate-600"><span className="flex items-center gap-1.5"><Icon name="leaf" className="h-3.5 w-3.5"/>bank belt · 한 번에 털고, 바로 수거하기</span><span>실제 센서·기상청 미연동 · 입력 상태는 현재 화면에서만 유지</span></footer>
    </main>

    <nav className="app-nav" aria-label="주 메뉴">
      {([
        ['작업 타이밍', 'clock'], ['날씨 예보', 'sun'], ['판단 기준', 'info'],
      ] as const).map(([label, icon]) => (
        <button key={label} type="button" onClick={() => changeTab(label)}
          aria-current={tab === label ? 'page' : undefined} className={focus}>
          <Icon name={icon} className="h-5 w-5" />
          {label}
        </button>
      ))}
    </nav>
    </div>
  </div>;
}
