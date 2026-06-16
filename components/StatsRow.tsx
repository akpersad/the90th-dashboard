import { ChannelStats } from "@/types";
import { formatNumber } from "@/lib/format";

interface StatsRowProps {
  stats: ChannelStats | null;
  loading: boolean;
}

interface StatCard {
  label: string;
  value: string;
  subLabel: string;
}

function buildCards(stats: ChannelStats): StatCard[] {
  return [
    {
      label: "Subscribers",
      value: formatNumber(stats.subscriberCount),
      subLabel: "of 1,000 needed",
    },
    {
      label: "Total Views",
      value: formatNumber(stats.totalViewCount),
      subLabel: "lifetime channel",
    },
    {
      label: "Videos Published",
      value: formatNumber(stats.videoCount),
      subLabel: "Shorts uploaded",
    },
    {
      label: "Avg Views / Short",
      value: formatNumber(stats.avgViewsPerShort),
      subLabel: "across all uploads",
    },
  ];
}

const LABELS = ["Subscribers", "Total Views", "Videos Published", "Avg Views / Short"];

export default function StatsRow({ stats, loading }: StatsRowProps) {
  const cards = stats && !loading ? buildCards(stats) : null;

  return (
    <section aria-label="Channel statistics" aria-busy={loading}>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {(cards ?? LABELS.map((label) => ({ label, value: "", subLabel: "" }))).map(
          (card) => (
            <div
              key={card.label}
              className="rounded-xl border border-gray-800 bg-gray-900 p-5"
            >
              <p className="mb-1 text-xs uppercase tracking-widest text-gray-400">
                {card.label}
              </p>
              {cards ? (
                <>
                  <p className="text-3xl font-bold tabular-nums text-white">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">{card.subLabel}</p>
                </>
              ) : (
                <>
                  <div className="h-9 w-20 animate-pulse rounded bg-gray-800" />
                  <div className="mt-2 h-3 w-24 animate-pulse rounded bg-gray-800" />
                </>
              )}
            </div>
          ),
        )}
      </div>
    </section>
  );
}
