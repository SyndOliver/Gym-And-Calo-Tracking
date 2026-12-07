import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getProfile, PROFILES } from "@/lib/profile";
import {
  Dumbbell,
  TrendingUp,
  ArrowRight,
  PlayCircle,
  Utensils,
  HeartPulse,
  CalendarDays,
} from "lucide-react";
import {
  formatRelativeDay,
  formatLongDuration,
  getMuscleGroupInfo,
  calculateVolume,
} from "@/lib/utils";
import StartWorkoutButtons from "@/components/StartWorkoutButtons";
import ResumeWorkoutBanner from "@/components/ResumeWorkoutBanner";

export const dynamic = "force-dynamic";


async function getDashboardData() {
  const profile = await getProfile();
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  weekStart.setHours(0, 0, 0, 0);

  const [active, recent, templates, weekWorkouts, totalCount] = await Promise.all([
    prisma.workout.findFirst({
      where: { profile, finishedAt: null },
      orderBy: { startedAt: "desc" },
    }),
    prisma.workout.findMany({
      where: { profile, finishedAt: { not: null } },
      orderBy: { startedAt: "desc" },
      take: 5,
      include: { exercises: { include: { exercise: true, sets: true } } },
    }),
    prisma.template.findMany({
      where: { profile },
      orderBy: { createdAt: "asc" },
      take: 6,
      include: { _count: { select: { exercises: true } } },
    }),
    prisma.workout.findMany({
      where: { profile, startedAt: { gte: weekStart }, finishedAt: { not: null } },
      include: { exercises: { include: { sets: true } } },
    }),
    prisma.workout.count({ where: { profile, finishedAt: { not: null } } }),
  ]);

  const weekVolume = weekWorkouts.reduce(
    (sum, w) =>
      sum +
      w.exercises.reduce(
        (s, we) =>
          s + we.sets.reduce((ss, set) => ss + calculateVolume(set.reps, set.weight), 0),
        0
      ),
    0
  );

  return {
    profile,
    active,
    recent,
    templates,
    weekVolume,
    totalCount,
  };
}

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return "Chào buổi sáng";
  if (h < 14) return "Chào buổi trưa";
  if (h < 18) return "Chào buổi chiều";
  return "Chào buổi tối";
}

export default function HomePage() {
  return <HomeContent />;
}

async function HomeContent() {
  const data = await getDashboardData();
  const profileName = PROFILES.find(({ id }) => id === data.profile)?.label;

  return (
    <div className="space-y-5 animate-fade-in">
      <header className="grid gap-5 rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/15 via-card to-card p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
        <div>
          <p className="mb-2 text-sm font-medium text-primary">{greeting()}, {profileName}!</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Hôm nay tập gì?</h1>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">Ghi buổi tập, lên lịch và theo dõi bữa ăn của bạn.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/food" className="btn btn-primary"><Utensils className="h-4 w-4" /> Ghi bữa ăn</Link>
          <Link href="/calendar" className="btn btn-secondary"><CalendarDays className="h-4 w-4" /> Lịch</Link>
        </div>
      </header>

      {data.active && <ResumeWorkoutBanner workout={data.active} />}


      {/* Stats grid */}
      <section className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <StatCard
          icon={<TrendingUp className="h-4 w-4" />}
          label="Khối lượng tập"
          value={data.weekVolume.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}
          unit="kg / tuần"
          accent="from-purple-500/20 to-fuchsia-500/10"
          iconColor="text-purple-400"
        />
        <StatCard
          icon={<Dumbbell className="h-4 w-4" />}
          label="Tổng buổi"
          value={`${data.totalCount}`}
          unit="đã tập"
          accent="from-emerald-500/20 to-green-500/10"
          iconColor="text-emerald-400"
        />
      </section>

      {/* Quick start */}
      {!data.active && (
        <section className="card space-y-3 !p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Bắt đầu tập</h2>
            <Link
              href="/templates"
              className="text-xs font-medium text-primary hover:underline"
            >
              Xem tất cả →
            </Link>
          </div>
          <StartWorkoutButtons templates={data.templates} />
        </section>
      )}

      <Link href="/body" className="card flex items-center gap-3 hover:border-primary/40">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><HeartPulse className="h-5 w-5" /></span>
        <span className="flex-1">
          <span className="block font-semibold">Chỉ số cơ thể</span>
          <span className="block text-sm text-muted">Theo dõi cân nặng và số đo</span>
        </span>
        <ArrowRight className="h-4 w-4 text-muted" />
      </Link>

      {/* Recent workouts */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-base font-semibold">Buổi tập gần đây</h2>
          <Link
            href="/stats"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Thống kê <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        {data.recent.length === 0 ? (
          <EmptyRecent />
        ) : (
          <div className="space-y-2">
            {data.recent.map((w) => {
              const totalSets = w.exercises.reduce((s, e) => s + e.sets.length, 0);
              const totalVolume = w.exercises.reduce(
                (s, e) =>
                  s +
                  e.sets.reduce((ss, set) => ss + calculateVolume(set.reps, set.weight), 0),
                0
              );
              const groups = Array.from(
                new Set(w.exercises.map((e) => e.exercise.muscleGroup))
              );
              return (
                <Link
                  key={w.id}
                  href={`/workout/${w.id}`}
                  className="card tappable flex items-center justify-between hover:border-primary/40 hover:bg-card-hover/60"
                >
                  <div className="space-y-1.5 min-w-0">
                    <span className="font-semibold truncate block">{w.name}</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {groups.slice(0, 4).map((g) => {
                        const info = getMuscleGroupInfo(g);
                        return (
                          <span key={g} className={`chip ${info.color}`}>
                            <span>{info.emoji}</span> {info.label}
                          </span>
                        );
                      })}
                    </div>
                    <p className="text-xs text-muted">
                      {formatRelativeDay(w.startedAt)} •{" "}
                      {w.durationSec ? formatLongDuration(w.durationSec) : "—"} •{" "}
                      {totalSets} sets •{" "}
                      <span className="text-foreground/70">
                        {totalVolume.toLocaleString("vi-VN")} kg
                      </span>
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted shrink-0 ml-2" />
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  unit,
  accent,
  iconColor,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit?: string;
  accent: string;
  iconColor: string;
}) {
  return (
    <div className="card relative overflow-hidden !p-3.5 group">
      <div
        className={`absolute -right-4 -top-4 h-16 w-16 rounded-full bg-gradient-to-br ${accent} blur-2xl opacity-60 transition-opacity group-hover:opacity-100`}
      />
      <div className="relative">
        <div className={`mb-1 inline-flex items-center gap-1.5 text-xs ${iconColor}`}>
          {icon}
          <span className="text-muted font-medium">{label}</span>
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-xl font-bold tabular sm:text-2xl">{value}</span>
          {unit && <span className="text-xs text-muted">{unit}</span>}
        </div>
      </div>
    </div>
  );
}

function EmptyRecent() {
  return (
    <div className="card flex flex-col items-center text-center py-10 gap-3">
      <div className="relative">
        <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl" />
        <PlayCircle className="relative h-12 w-12 text-primary" />
      </div>
      <div className="space-y-1">
        <p className="font-semibold">Chưa có buổi tập nào</p>
        <p className="text-xs text-muted max-w-xs">
          Bắt đầu một buổi tập để ghi lại số hiệp, số lần và mức tạ.
        </p>
      </div>
    </div>
  );
}
