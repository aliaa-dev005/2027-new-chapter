import React, {useMemo} from 'react';
import {motion} from 'framer-motion';
import {Flower2, Sprout} from 'lucide-react';
import type {AppState, ThemeWorld} from '../types';
import {getCurrentWeekKey} from '../store/useAppStore';

interface ChapterGardenProps {
  state: AppState;
  theme: ThemeWorld;
}

interface BloomNode {
  id: string;
  x: number;
  stemHeight: number;
  kind: 'tulip' | 'lotus' | 'daisy' | 'sunflower' | 'sprout';
  color: string;
  label: string;
  isFruit: boolean;
}

export const ChapterGarden: React.FC<ChapterGardenProps> = ({state, theme}) => {
  const isAr = state.language === 'ar';

  const {blooms, consistentWeeksCount} = useMemo(() => {
    // Count distinct consistent weeks (at least 2 active logged days in a week)
    const weekCounts: Record<string, number> = {};
    Object.keys(state.dailyHabits || {}).forEach((iso) => {
      const h = state.dailyHabits[iso];
      if (!h) return;
      const active =
        h.water > 0 ||
        h.quranPages > 0 ||
        h.steps > 0 ||
        (h.supplements?.length ?? 0) > 0 ||
        Object.values(h.custom || {}).some((v) => v > 0);
      if (!active) return;
      const wk = getCurrentWeekKey(iso);
      weekCounts[wk] = (weekCounts[wk] || 0) + 1;
    });
    const consistentWeeks = Object.entries(weekCounts)
      .filter(([, count]) => count >= 2)
      .map(([wk]) => wk)
      .sort();

    const palette = [
      theme.primary,
      theme.secondary,
      '#F472B6',
      '#FBBF24',
      '#34D399',
      '#A78BFA',
      '#38BDF8',
    ];
    const kinds: BloomNode['kind'][] = ['tulip', 'daisy', 'lotus', 'sunflower'];

    const nodes: BloomNode[] = [];
    consistentWeeks.slice(0, 14).forEach((wk, i) => {
      nodes.push({
        id: `wk-${wk}`,
        x: 60 + i * 54,
        stemHeight: 48 + (i % 3) * 18,
        kind: kinds[i % kinds.length],
        color: palette[i % palette.length],
        label: isAr ? `أسبوع التزام ${wk.slice(5)}` : `Consistent week ${wk.slice(5)}`,
        isFruit: false,
      });
    });

    (state.habitFruits || []).slice(0, 12).forEach((fr, i) => {
      const idx = nodes.length;
      nodes.push({
        id: `fr-${fr.id}`,
        x: 72 + (idx % 12) * 58,
        stemHeight: 62 + (i % 3) * 16,
        kind: i % 2 === 0 ? 'lotus' : 'sunflower',
        color: palette[(i + 1) % palette.length],
        label: `${fr.habitLabel}: ${fr.text.slice(0, 32)}`,
        isFruit: true,
      });
    });

    // Ensure garden always shows at least 3 gentle starter sprouts so it feels inviting on Day 1
    if (nodes.length === 0) {
      nodes.push(
        {id: 'seed-1', x: 180, stemHeight: 34, kind: 'sprout', color: '#4ADE80', label: isAr ? 'بذرة البداية الأولى' : 'First seed', isFruit: false},
        {id: 'seed-2', x: 360, stemHeight: 44, kind: 'sprout', color: theme.primary, label: isAr ? 'أول أسبوع التزام سيفتح زهرة!' : 'Consistent week blooms a flower', isFruit: false},
        {id: 'seed-3', x: 540, stemHeight: 32, kind: 'sprout', color: '#34D399', label: isAr ? 'ثمرة عادة أسبوعية' : 'Weekly habit fruit', isFruit: false}
      );
    }

    // Spread gracefully across SVG width 720
    const count = nodes.length;
    const spacing = count > 1 ? 580 / (count - 1) : 0;
    const spread = nodes.map((n, i) => ({
      ...n,
      x: count === 1 ? 360 : 70 + i * spacing,
    }));

    return {blooms: spread, consistentWeeksCount: consistentWeeks.length};
  }, [state.dailyHabits, state.habitFruits, theme.primary, theme.secondary, isAr]);

  const totalBlooms = consistentWeeksCount + state.habitFruits.length;

  return (
    <motion.section
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      className="glass-card rounded-3xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
            style={{
              background: `linear-gradient(135deg, ${theme.primary}, #10B981)`,
              color: '#FFFFFF',
            }}
          >
            <Flower2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">
              {isAr ? 'حديقة الشابتر 🌱' : '2027 Chapter Garden 🌱'}
            </h2>
            <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? 'كل أسبوع التزام أو ثمرة عادة تُنبت زهرة جديدة بألوان ثيمك — بلا أي ذبول أبداً.'
                : 'Every consistent week & Habit Fruit blooms a permanent flower in your theme colors.'}
            </p>
          </div>
        </div>
        <div className="text-xs font-semibold tabular-nums" style={{color: theme.primary}}>
          {totalBlooms} {isAr ? 'زهرة متفتحة' : 'blooms'} · {consistentWeeksCount} {isAr ? 'أسبوع' : 'wks'}
        </div>
      </div>

      {/* Peaceful Living Meadow SVG */}
      <div
        className="relative w-full h-52 sm:h-60 rounded-2xl overflow-hidden"
        style={{
          background: theme.isDark
            ? 'linear-gradient(180deg, #0F172A 0%, #1E293B 58%, #064E3B 100%)'
            : 'linear-gradient(180deg, #E0F2FE 0%, #F0FDF4 62%, #DCFCE7 100%)',
          border: '1px solid var(--theme-hairline)',
        }}
      >
        <svg viewBox="0 0 720 220" className="w-full h-full" preserveAspectRatio="xMidYMax slice">
          {/* Sun / Moon orb */}
          <circle
            cx="630"
            cy="46"
            r="26"
            fill={theme.isDark ? '#FEF3C7' : '#FDE047'}
            opacity={theme.isDark ? 0.85 : 0.72}
          />
          {theme.isDark &&
            [80, 160, 260, 380, 490, 560, 680].map((sx, i) => (
              <circle key={i} cx={sx} cy={22 + (i % 3) * 18} r={i % 2 === 0 ? 1.8 : 1.2} fill="#FFFFFF" opacity="0.7" />
            ))}

          {/* Rolling Hills */}
          <path d="M0,178 Q180,140 360,170 T720,158 L720,220 L0,220 Z" fill={theme.isDark ? '#065F46' : '#86EFAC'} opacity="0.75" />
          <path d="M0,192 Q220,162 460,188 T720,176 L720,220 L0,220 Z" fill={theme.isDark ? '#047857' : '#4ADE80'} opacity="0.88" />

          {/* Blooming Flowers & Sprouts */}
          {blooms.map((node, idx) => {
            const baseY = 194 - (idx % 2) * 8;
            const topY = baseY - node.stemHeight;
            return (
              <g key={node.id}>
                <title>{node.label}</title>
                {/* Stem */}
                <path
                  d={`M ${node.x} ${baseY} Q ${node.x + (idx % 2 === 0 ? 6 : -6)} ${baseY - node.stemHeight / 2} ${node.x} ${topY}`}
                  fill="none"
                  stroke={theme.isDark ? '#34D399' : '#15803D'}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                {/* Leaves */}
                <ellipse
                  cx={node.x - 8}
                  cy={baseY - node.stemHeight * 0.4}
                  rx="8"
                  ry="4"
                  fill={theme.isDark ? '#10B981' : '#16A34A'}
                  transform={`rotate(-28 ${node.x - 8} ${baseY - node.stemHeight * 0.4})`}
                />
                <ellipse
                  cx={node.x + 8}
                  cy={baseY - node.stemHeight * 0.5}
                  rx="7"
                  ry="3.6"
                  fill={theme.isDark ? '#10B981' : '#22C55E'}
                  transform={`rotate(26 ${node.x + 8} ${baseY - node.stemHeight * 0.5})`}
                />

                {/* Blossom Head */}
                {node.kind === 'sprout' ? (
                  <g transform={`translate(${node.x}, ${topY})`}>
                    <ellipse cx="-7" cy="-3" rx="8" ry="4.5" fill={node.color} transform="rotate(-24)" />
                    <ellipse cx="7" cy="-3" rx="8" ry="4.5" fill={node.color} transform="rotate(24)" />
                  </g>
                ) : node.kind === 'tulip' ? (
                  <g transform={`translate(${node.x}, ${topY})`}>
                    <path d="M-11,-2 Q-11,-17 0,-19 Q11,-17 11,-2 Q0,8 -11,-2 Z" fill={node.color} />
                    <path d="M-6,-4 Q0,-22 6,-4" fill="#FFFFFF" opacity="0.28" />
                  </g>
                ) : node.kind === 'lotus' ? (
                  <g transform={`translate(${node.x}, ${topY})`}>
                    {[-38, -19, 0, 19, 38].map((ang) => (
                      <ellipse
                        key={ang}
                        cx="0"
                        cy="-9"
                        rx="5.5"
                        ry="12"
                        fill={node.color}
                        opacity={ang === 0 ? 1 : 0.85}
                        transform={`rotate(${ang})`}
                      />
                    ))}
                    <circle cx="0" cy="-2" r="4" fill="#FDE047" />
                  </g>
                ) : (
                  <g transform={`translate(${node.x}, ${topY})`}>
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((ang) => (
                      <ellipse
                        key={ang}
                        cx="0"
                        cy="-10"
                        rx="4.2"
                        ry="7.5"
                        fill={node.kind === 'sunflower' ? '#FBBF24' : node.color}
                        transform={`rotate(${ang})`}
                      />
                    ))}
                    <circle cx="0" cy="0" r="6" fill={node.kind === 'sunflower' ? '#78350F' : '#FDE047'} />
                  </g>
                )}

                {node.isFruit && (
                  <circle cx={node.x + 11} cy={topY - 12} r="3" fill="#FFFFFF" opacity="0.85" />
                )}
              </g>
            );
          })}
        </svg>

        {totalBlooms === 0 && (
          <div className="absolute bottom-3 inset-x-0 flex justify-center">
            <div
              className="px-3.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-1.5"
              style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
            >
              <Sprout className="w-3.5 h-3.5 text-emerald-500" />
              <span>
                {isAr
                  ? 'أكمل يومين في هذا الأسبوع أو سجّل «ثمرة عادة» لتتفتح أول زهرة'
                  : 'Log 2 days this week or a Habit Fruit to bloom your first flower'}
              </span>
            </div>
          </div>
        )}
      </div>
    </motion.section>
  );
};
