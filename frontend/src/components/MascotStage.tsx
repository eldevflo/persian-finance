import type { ReactNode } from "react";

interface Props {
  mascotSrc: string;
  mascotAlt: string;
  bubbleText: string;
  bubbleSubtext?: string;
  /** Height of the playful stage. Defaults to 46vh. */
  stageHeight?: string;
  children: ReactNode;
}

/**
 * Auth page shell: a soft, playful "Confetti Sky" — pastel gradient with
 * drifting blobs and floating coins/confetti, and a transparent cutout of
 * Moneo gently bobbing above a soft shadow. A white form card slides up below.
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
    <div
      dir="rtl"
      lang="fa"
      className="min-h-screen bg-background flex justify-center"
    >
      <div className="relative w-full max-w-md min-h-screen flex flex-col">
        {/* Confetti Sky stage */}
        <div className="dyno-stage flex-shrink-0" style={{ height: stageHeight }}>
          {/* soft drifting blobs */}
          <span className="dyno-blob dyno-blob--1" />
          <span className="dyno-blob dyno-blob--2" />
          <span className="dyno-blob dyno-blob--3" />

          {/* dashed arc */}
          <span className="dyno-arc" />

          {/* floating playful decorations */}
          <svg
            aria-hidden="true"
            className="dyno-deco dyno-deco--1"
            width="34"
            height="34"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle cx="12" cy="12" r="10" fill="#FFC53D" />
            <circle cx="12" cy="12" r="7" fill="#FFD873" />
            <path
              d="M12 8v8M9.5 10.5h3.2a1.5 1.5 0 010 3H10m0 0h3.2"
              stroke="#C8821A"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
          <svg
            aria-hidden="true"
            className="dyno-deco dyno-deco--2"
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path
              d="M12 2l2.2 6.6L21 9l-5 4 1.8 7L12 16l-5.8 4L8 13 3 9l6.8-.4z"
              fill="#D452E8"
              opacity="0.85"
            />
          </svg>
          <svg
            aria-hidden="true"
            className="dyno-deco dyno-deco--3"
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle cx="12" cy="12" r="10" fill="#FF7A1A" />
            <circle cx="12" cy="12" r="7" fill="#FF9A4D" />
          </svg>
          <svg
            aria-hidden="true"
            className="dyno-deco dyno-deco--4"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path
              d="M12 3v18M3 12h18"
              stroke="#7A47E8"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>

          {/* confetti dots + triangle */}
          <span className="dyno-dot dyno-dot--1" />
          <span className="dyno-dot dyno-dot--2" />
          <span className="dyno-dot dyno-dot--3" />
          <span className="dyno-tri" />

          {/* speech bubble */}
          <div className="dyno-bubble" aria-hidden="true">
            {bubbleText}
            {bubbleSubtext && <small>{bubbleSubtext}</small>}
          </div>

          {/* transparent cutout mascot, floating above a soft shadow */}
          <div className="dyno-mascot-wrap">
            <img src={mascotSrc} alt={mascotAlt} className="dyno-mascot" />
            <span className="dyno-mascot-shadow" />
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
