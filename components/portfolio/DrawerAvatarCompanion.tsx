'use client';

import React, { useState, useEffect } from 'react';
import type { RoomId, PortfolioProject } from '@/lib/portfolio-data';
import {
  AVATAR_SPRITES,
  getAvatarMetaForCard,
  type AvatarPose,
  type CardPoseMeta,
} from '@/lib/avatar-companion-data';
import { MessageSquareQuote } from 'lucide-react';

interface DrawerAvatarCompanionProps {
  activeRoom: RoomId;
  activeCaseProject: PortfolioProject | null;
  activeCardId: string | null;
  onSelectCardId?: (cardId: string) => void;
}

export default function DrawerAvatarCompanion({
  activeRoom,
  activeCaseProject,
  activeCardId,
  onSelectCardId,
}: DrawerAvatarCompanionProps) {
  const meta: CardPoseMeta = getAvatarMetaForCard(
    activeRoom,
    activeCardId,
    activeCaseProject
  );

  const [activePose, setActivePose] = useState<AvatarPose>(meta.pose);
  const [displayedQuote, setDisplayedQuote] = useState<string>(meta.quote);
  const [easterEggActive, setEasterEggActive] = useState<boolean>(false);

  // Preload all sprites once on mount so pose swaps are instant
  useEffect(() => {
    Object.values(AVATAR_SPRITES).forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Sync pose and quote immediately when active card changes (no interval churn during scroll)
  useEffect(() => {
    if (easterEggActive) return;
    setActivePose(meta.pose);
    setDisplayedQuote(meta.quote);
  }, [meta.id, meta.pose, meta.quote, easterEggActive]);

  // Click Easter Egg reaction
  const handleAvatarClick = () => {
    setEasterEggActive(true);
    setActivePose('thumbsUp');
    setDisplayedQuote('“Semua deliverable, arsitektur sistem, dan metrik bisnis terverifikasi transparan!”');

    setTimeout(() => {
      setEasterEggActive(false);
      setActivePose(meta.pose);
      setDisplayedQuote(meta.quote);
    }, 2800);
  };

  const spriteSrc = AVATAR_SPRITES[activePose] || AVATAR_SPRITES.wave;

  return (
    <div
      aria-label="Panduan Rizal untuk showcase portofolio"
      className="drawer-avatar-companion hidden lg:flex flex-1 min-w-0 h-full relative items-end justify-center px-4 xl:px-8 pt-6 pb-0 pointer-events-none select-none overflow-hidden"
    >
      {/* Subtle Ambient Glow (radial gradient avoids heavy GPU blur filter) */}
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[380px] h-[380px] xl:w-[500px] xl:h-[500px] rounded-full pointer-events-none transition-opacity duration-300 opacity-35"
        style={{
          background: `radial-gradient(circle, ${meta.accentHex}44 0%, transparent 70%)`,
        }}
      />

      {/* Main Avatar Stage & Dialogue Anchor */}
      <div className="relative flex flex-col items-center justify-end max-w-[480px] w-full">
        {/* Floating Comic / VN Speech Bubble */}
        <div className="pointer-events-auto relative z-20 w-full max-w-[380px] xl:max-w-[420px] mb-2 xl:mb-3">
          <div className="relative p-3.5 rounded-xl bg-[#18191b] border border-[rgba(255,255,255,0.1)] shadow-[0_12px_24px_rgba(0,0,0,0.55)] space-y-2">
            {/* Header: Status Badge & Category */}
            <div className="flex items-center justify-between gap-2 border-b border-[rgba(255,255,255,0.06)] pb-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: meta.accentHex }}
                />
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#e8e8e9] font-medium truncate">
                  {meta.badge}
                </span>
              </div>

              <div className="flex items-center gap-1 text-[10px] font-mono text-[#77787c] shrink-0">
                <MessageSquareQuote className="w-3 h-3 text-[#f5d400]" />
                <span className="text-[#a7a7aa]">{meta.title}</span>
              </div>
            </div>

            {/* Spoken Quote / Commentary */}
            <div className="min-h-[48px] flex items-center">
              <p className="text-xs xl:text-[13px] text-[#e8e8e9] leading-snug font-sans" aria-live="polite">
                {displayedQuote}
              </p>
            </div>

            {/* Quick Jumps to Cards in this Room */}
            {meta.quickJumps && meta.quickJumps.length > 0 && (
              <div className="pt-1.5 border-t border-[rgba(255,255,255,0.06)] flex flex-wrap items-center gap-1">
                <span className="text-[10px] font-mono text-[#77787c]">Lompat:</span>
                {meta.quickJumps.map((jump) => {
                  const isActive = activeCardId === jump.id;
                  return (
                    <button
                      key={jump.id}
                      type="button"
                      onClick={() => onSelectCardId?.(jump.id)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#f5d400]/20 text-[#f5d400] border border-[#f5d400]/40 font-semibold'
                          : 'bg-[#202123] text-[#a7a7aa] hover:text-[#e8e8e9] hover:bg-[#28292b] border border-[rgba(255,255,255,0.08)]'
                      }`}
                    >
                      {jump.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Speech Bubble Tail pointing down towards Avatar head */}
            <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-[#18191b] border-r border-b border-[rgba(255,255,255,0.1)] rotate-45" />
          </div>
        </div>

        {/* The avatar holds still between lines and uses a restrained speaking gesture while the text is revealed. */}
        <div
          onClick={handleAvatarClick}
          title="Klik Rizal untuk reaksi interaktif!"
          className="pointer-events-auto relative z-10 cursor-pointer group select-none flex flex-col items-center -mb-2 xl:-mb-3"
        >
          {/* Enlarged Desktop Sprite Frame anchored to bottom-center */}
          <div className="relative w-[clamp(240px,46vh,440px)] max-w-full aspect-square flex items-end justify-center">
            <img
              src={spriteSrc}
              alt="Rizal Character Avatar"
              className="w-full h-full object-contain object-bottom origin-bottom filter drop-shadow-[0_20px_28px_rgba(0,0,0,0.8)] transition-transform duration-300 group-hover:scale-102"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
