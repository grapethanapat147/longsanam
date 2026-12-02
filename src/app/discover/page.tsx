import type { Metadata } from 'next';
import Link from 'next/link';
import { t } from '@/i18n';
import { loadDiscoverSessions, loadOpenTournaments, loadSports } from '@/lib/queries';
import { AppShell } from '@/components/shell';
import { SessionCardLink } from '@/components/session-card';
import { TournamentCardLink } from '@/components/tournament-card';
import { EmptyState, PageHeader, ButtonLink } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import {
  DAY_FILTERS,
  PERIOD_FILTERS,
  dayRange,
  matchesPeriod,
  parseDayFilter,
  parsePeriodFilter,
} from '@/lib/domain/discover-time';

export const metadata: Metadata = { title: t.nav.discover };

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ sport?: string; type?: string; day?: string; period?: string }>;
}) {
  const params = await searchParams;
  const { sport, type } = params;
  const day = parseDayFilter(params.day);
  const period = parsePeriodFilter(params.period);
  const range = day ? dayRange(day, new Date()) : undefined;

  // แท็บเป็น allowlist — ค่าที่ไม่รู้จักตกกลับมาที่ "นัด" แทนที่จะได้หน้าว่าง
  const showTournaments = type === 'tournaments';

  const [{ sessions: loaded, counts }, sports, tournaments] = await Promise.all([
    loadDiscoverSessions({ sport, ...range }),
    loadSports(),
    showTournaments ? loadOpenTournaments() : Promise.resolve([]),
  ]);

  // ช่วงเวลาของวันกรองใน PostgREST ไม่ได้ (ต้องรู้ชั่วโมงตามเวลาไทย) เลยกรองหลังโหลด
  const sessions = period
    ? loaded.filter((x) => matchesPeriod(x.starts_at, x.ends_at, period))
    : loaded;
  const isFiltered = Boolean(day || period);

  /** ลิงก์ตัวกรองที่เปลี่ยนแค่ค่าเดียว ค่าอื่นที่เลือกไว้ยังอยู่ */
  const filterHref = (patch: { day?: string; period?: string }): string => {
    const next = new URLSearchParams();
    if (sport) next.set('sport', sport);
    const nextDay = 'day' in patch ? patch.day : day;
    const nextPeriod = 'period' in patch ? patch.period : period;
    if (nextDay) next.set('day', nextDay);
    if (nextPeriod) next.set('period', nextPeriod);
    const query = next.toString();
    return query ? `/discover?${query}` : '/discover';
  };

  return (
    <AppShell>
      <PageHeader
        /* ป้ายเมนูยังเป็น "หานัด" เหมือนเดิม แต่หัวข้อบนหน้าต้องตรงกับแท็บที่เปิดอยู่
           ไม่งั้นหัวข้อบอกว่าหานัด แล้วคำอธิบายใต้หัวข้อบอกว่าทัวร์นาเมนต์ */
        title={showTournaments ? 'หาทัวร์นาเมนต์' : t.nav.discover}
        description={
          showTournaments
            ? 'ทัวร์นาเมนต์ที่ยังเปิดรับสมัครก๊วน'
            : 'นัดที่กำลังเปิดรับผู้เล่นในช่วงนี้'
        }
        action={
          <ButtonLink href={showTournaments ? '/app/tournaments/new' : '/organizer/new'}>
            {showTournaments ? t.tournaments.create : t.nav.create}
          </ButtonLink>
        }
      />

      <nav className="mb-5 flex flex-wrap gap-2" aria-label="เลือกสิ่งที่จะหา">
        <FilterChip href="/discover" active={!showTournaments} label={t.nav.discover} />
        <FilterChip
          href="/discover?type=tournaments"
          active={showTournaments}
          label={t.nav.tournaments}
        />
      </nav>

      {/* เหลือกีฬาเดียว ตัวกรองก็ไม่มีอะไรให้กรอง — "ทั้งหมด" กับ "แบดมินตัน"
          หมายถึงชุดเดียวกันเป๊ะ ซ่อนไปทั้งแถบดีกว่าปล่อยให้เป็นปุ่มหลอก (LSN-0033) */}
      {sports.length > 1 ? (
        <nav className="mb-5 flex flex-wrap gap-2" aria-label="กรองตามกีฬา">
          <FilterChip href="/discover" active={!sport} label="ทั้งหมด" />
          {sports.map((s) => (
            <FilterChip
              key={s.id}
              href={`/discover?sport=${s.slug}`}
              active={sport === s.slug}
              label={`${s.emoji} ${s.name_th}`}
            />
          ))}
        </nav>
      ) : null}

      {/* แกนของหน้านี้คือ "ว่างช่วงนี้ มีนัดไหนขาดคน" — เวลามาก่อนอย่างอื่น (LSN-0052) */}
      {showTournaments ? null : (
        <div className="mb-5 space-y-2">
          <nav className="flex flex-wrap gap-2" aria-label="เลือกวัน">
            <FilterChip href={filterHref({ day: undefined })} active={!day} label="ทุกวัน" />
            {DAY_FILTERS.map((x) => (
              <FilterChip
                key={x.value}
                href={filterHref({ day: x.value })}
                active={day === x.value}
                label={x.label}
              />
            ))}
          </nav>
          <nav className="flex flex-wrap gap-2" aria-label="เลือกช่วงเวลา">
            <FilterChip
              href={filterHref({ period: undefined })}
              active={!period}
              label="ทุกช่วง"
            />
            {PERIOD_FILTERS.map((x) => (
              <FilterChip
                key={x.value}
                href={filterHref({ period: x.value })}
                active={period === x.value}
                label={x.label}
              />
            ))}
          </nav>
        </div>
      )}

      {showTournaments ? (
        tournaments.length === 0 ? (
          <EmptyState
            icon="🏆"
            title="ยังไม่มีทัวร์นาเมนต์ที่เปิดรับสมัคร"
            description="เปิดของก๊วนคุณเองได้เลย แล้วส่งลิงก์ชวนก๊วนอื่นเข้ามาแข่ง"
            action={
              <ButtonLink href="/app/tournaments/new">{t.tournaments.create}</ButtonLink>
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {tournaments.map((x, index) => (
              <TournamentCardLink key={x.publicCode} x={x} index={index} />
            ))}
          </div>
        )
      ) : sessions.length === 0 ? (
        <EmptyState
          icon="🔍"
          title={isFiltered ? 'ช่วงนี้ยังไม่มีนัดที่ขาดคน' : t.session.noSessions}
          description={
            isFiltered
              ? 'ลองเลือกวันหรือช่วงเวลาอื่น หรือตั้งนัดช่วงที่คุณว่างแล้วส่งลิงก์ชวนคน'
              : 'ลองเปลี่ยนกีฬาที่กรอง หรือเริ่มตั้งนัดของคุณเอง แล้วชวนเพื่อนเข้ามา'
          }
          action={<ButtonLink href="/organizer/new">{t.nav.create}</ButtonLink>}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sessions.map((session, index) => (
            <SessionCardLink
              key={session.id}
              session={session}
              counts={counts.get(session.id)}
              index={index}
            />
          ))}
        </div>
      )}
    </AppShell>
  );
}

function FilterChip({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      className={cn(
        'rounded-full px-3 py-1.5 text-sm font-medium transition focus-ring',
        active
          ? 'bg-brand-600 text-on-brand'
          : 'border border-ink-300 bg-white text-ink-700 hover:bg-ink-50',
      )}
    >
      {label}
    </Link>
  );
}
