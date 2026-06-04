"use client";

type DocuChatLogoProps = {
  size?: number;
};

export default function DocuChatLogo({ size = 36 }: DocuChatLogoProps) {
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <div className="absolute inset-0 rounded-lg bg-blue-600 shadow-[0_10px_24px_rgba(37,99,235,0.32)]" />
      <div className="absolute left-[24%] top-[16%] h-[64%] w-[52%] rounded-[3px] bg-white shadow-sm">
        <div className="absolute right-0 top-0 h-[18%] w-[26%] rounded-bl-[3px] bg-blue-200" />
        <div className="absolute left-[18%] top-[28%] h-[6%] w-[56%] rounded-full bg-blue-500" />
        <div className="absolute left-[18%] top-[44%] h-[6%] w-[44%] rounded-full bg-blue-400" />
        <div className="absolute left-[18%] top-[60%] h-[6%] w-[50%] rounded-full bg-blue-300" />
      </div>
      <div className="absolute bottom-[12%] right-[10%] flex h-[42%] w-[42%] items-center justify-center rounded-full bg-emerald-400 ring-[3px] ring-blue-600">
        <div className="h-[38%] w-[38%] rounded-full border-[2px] border-blue-950" />
      </div>
    </div>
  );
}
