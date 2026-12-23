import React from 'react';
import { Check } from 'lucide-react';
import { getInitials } from '../data';
import type { DisplayCharacter } from '../types/voting';

interface CharacterCardProps {
  character: DisplayCharacter;
  rank: 1 | 2 | 3 | null;
  disabled?: boolean;
  onToggle: (characterName: string) => void;
}

const RANK_STYLES: Record<
  1 | 2 | 3,
  {
    label: string;
    border: string;
    badgeBg: string;
    badgeText: string;
    ring: string;
  }
> = {
  1: {
    label: '1º',
    border: 'border-amber-400/80',
    badgeBg: 'bg-amber-400',
    badgeText: 'text-[#090B10]',
    ring: 'shadow-[0_0_24px_-6px_rgba(251,191,36,0.45)]',
  },
  2: {
    label: '2º',
    border: 'border-slate-300/80',
    badgeBg: 'bg-slate-200',
    badgeText: 'text-[#090B10]',
    ring: 'shadow-[0_0_20px_-6px_rgba(203,213,225,0.3)]',
  },
  3: {
    label: '3º',
    border: 'border-orange-500/80',
    badgeBg: 'bg-orange-500',
    badgeText: 'text-[#090B10]',
    ring: 'shadow-[0_0_20px_-6px_rgba(249,115,22,0.35)]',
  },
};

export const CharacterCard: React.FC<CharacterCardProps> = ({
  character,
  rank,
  disabled = false,
  onToggle,
}) => {
  const rankStyle = rank ? RANK_STYLES[rank] : null;
  const initials = getInitials(character.name);
  const isBlocked = disabled && rank === null;

  return (
    <button
      type="button"
      onClick={() => onToggle(character.name)}
      disabled={isBlocked}
      aria-pressed={rank !== null}
      aria-label={
        rank
          ? `${character.name}, selecionado em ${rank}º lugar. Clique para remover.`
          : `Selecionar ${character.name}`
      }
      className={[
        'group relative flex w-full items-center gap-3.5 rounded-xl border p-3.5 text-left transition-all duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400',
        rankStyle
          ? `bg-[#191F2E] ${rankStyle.border} ${rankStyle.ring}`
          : isBlocked
            ? 'cursor-not-allowed border-[#1B2232] bg-[#11151F]/60 opacity-45'
            : 'border-[#222A3D] bg-[#131722] hover:-translate-y-0.5 hover:border-[#37435F] hover:bg-[#191F2E]',
      ].join(' ')}
    >
      {/* Stylized Element/Region Initials Avatar */}
      <div
        className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-white/10 font-display text-base font-bold tracking-tight text-white transition-transform duration-150 group-hover:scale-[1.03]"
        style={{
          background: `linear-gradient(135deg, ${character.bgFrom} 0%, ${character.bgTo} 100%)`,
          boxShadow: rank ? `inset 0 0 0 1px ${character.color}66` : undefined,
        }}
      >
        {/* Subtle geometric accent notch using element/region color */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M0 10V0h10M48 38v10H38"
            stroke={character.color}
            strokeWidth="2"
          />
          <circle
            cx="24"
            cy="24"
            r="17"
            stroke={character.color}
            strokeWidth="0.75"
            strokeDasharray="3 4"
            opacity="0.45"
          />
        </svg>
        <span className="relative z-10" style={{ color: '#F8FAFC' }}>
          {initials}
        </span>
      </div>

      {/* Character Info — clean unboxed metadata */}
      <div className="min-w-0 flex-1 pr-2">
        <div className="truncate font-display text-[15px] font-semibold tracking-[0.01em] text-slate-100">
          {character.name}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-400">
          <span style={{ color: character.color }} className="font-medium">
            {character.categoryLabel}
          </span>
          {character.rarityLabel && (
            <>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="tabular-nums text-slate-300">
                {character.rarityLabel}
              </span>
            </>
          )}
          {character.roleHint && (
            <>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="truncate text-slate-500">
                {character.roleHint}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Rank Badge (1º / 2º / 3º) or Subtle Selection Cue */}
      {rankStyle ? (
        <div
          className={`flex h-9 min-w-[2.5rem] shrink-0 items-center justify-center gap-0.5 rounded-lg px-2 font-mono text-sm font-bold tabular-nums ${rankStyle.badgeBg} ${rankStyle.badgeText}`}
        >
          <span>{rankStyle.label}</span>
        </div>
      ) : (
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-slate-500 transition-colors ${
            isBlocked ? '' : 'group-hover:border-amber-400/50 group-hover:text-amber-300'
          }`}
          aria-hidden="true"
        >
          <Check className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
      )}
    </button>
  );
};
