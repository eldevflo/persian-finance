import type { ReactNode } from "react";

interface Props {
  mascotSrc: string;
  mascotAlt: string;
  bubbleText: string;
  bubbleSubtext?: string;
  /** Height of the studio stage. Defaults to 46vh. */
  stageHeight?: string;
  children: ReactNode;
}

/**
 * Auth page shell: purple studio world with tangerine panel + Dyno mascot,
 * sliding up into a white form card below.
 */
export default function MascotStage({
  mascotSrc,
  mascotAlt,
  bubbleText,
  bubbleSubtext,
  stageHeight = "46vh",
  children,
}: Props) {
  return (
    <div dir="rtl" lang="fa" className="min-h-screen bg-background flex justify-center">
      <div className="relative w-full max-w-md min-h-screen flex flex-col">
        {/* Studio stage */}
        <div className="dyno-stage flex-shrink-0" style={{ height: stageHeight }}>
          <div className="dyno-stage-panel" aria-hidden="true" />
          <img src={mascotSrc} alt={mascotAlt} className="dyno-mascot" />
          <div className="dyno-bubble" aria-hidden="true">
            {bubbleText}
            {bubbleSubtext && <small>{bubbleSubtext}</small>}
          </div>
        </div>

        {/* Form card — overlaps the stage by 1.5rem */}
        <div className="relative z-10 -mt-6 flex flex-1 flex-col gap-5 rounded-t-[2.5rem] bg-card px-6 pb-10 pt-8 shadow-lg">
          {children}
        </div>
      </div>
    </div>
  );
}
