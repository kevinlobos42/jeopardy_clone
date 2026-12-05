import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Download, Plus, Tv, Upload, X } from "lucide-react";
import type { Media } from "../../../shared/clueFile.ts";
import { MediaPreview } from "../../ui/Media.tsx";

export const inputClass =
  "w-full rounded-xl border border-line bg-ink px-3.5 py-2.5 text-[16px] text-text outline-none placeholder:text-[#7f88bd] focus:border-accent";

type SmallButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" };

export function SmallButton({ variant = "secondary", className = "", ...props }: SmallButtonProps) {
  const styles = {
    primary: "bg-accent text-ink font-bold hover:brightness-105",
    secondary: "bg-surface text-text border border-line font-semibold hover:bg-surface-2",
    danger: "bg-transparent text-bad border border-line font-semibold hover:bg-bad/10",
    ghost: "bg-transparent text-muted font-medium hover:text-text",
  }[variant];
  return (
    <button
      type="button"
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-3.5 text-[15px] transition hover:cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${styles} ${className}`}
      {...props}
    />
  );
}

export function IconButton({ label, children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex size-8 items-center justify-center rounded-lg text-muted transition hover:cursor-pointer hover:bg-surface-2 hover:text-text disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function FieldLabel({ htmlFor, children }: { htmlFor?: string; children: ReactNode }) {
  const className = "text-[14px] font-semibold uppercase tracking-[0.08em] text-muted";
  return htmlFor ? (
    <label htmlFor={htmlFor} className={className}>
      {children}
    </label>
  ) : (
    <span className={className}>{children}</span>
  );
}

// ---------- Icons (lucide-react, stroke = currentColor) ----------

const iconProps = { size: 18, strokeWidth: 2.2, "aria-hidden": true } as const;
export const PlusIcon = () => <Plus {...iconProps} />;
export const LeftIcon = () => <ChevronLeft {...iconProps} />;
export const RightIcon = () => <ChevronRight {...iconProps} />;
export const UpIcon = () => <ChevronUp {...iconProps} />;
export const DownIcon = () => <ChevronDown {...iconProps} />;
export const CloseIcon = () => <X {...iconProps} />;
export const DownloadIcon = () => <Download {...iconProps} />;
export const UploadIcon = () => <Upload {...iconProps} />;
export const TvIcon = () => <Tv {...iconProps} />;

// ---------- A media link field (clue file / answer file) ----------

const MEDIA_TYPES: Media["type"][] = ["image", "audio", "video"];

export function MediaField({
  id,
  label,
  media,
  onChange,
}: {
  id: string;
  label: string;
  media: Media | undefined;
  onChange: (media: Media | undefined) => void;
}) {
  if (!media) {
    return (
      <div className="flex flex-col gap-2">
        <FieldLabel>{label}</FieldLabel>
        <div className="flex flex-wrap gap-2">
          {MEDIA_TYPES.map((type) => (
            <SmallButton key={type} onClick={() => onChange({ type, src: "" })}>
              <PlusIcon /> {type === "image" ? "Image" : type === "audio" ? "Audio" : "Video"}
            </SmallButton>
          ))}
        </div>
      </div>
    );
  }
  const linkOk = media.src.trim().startsWith("/") || /^https?:\/\//.test(media.src.trim());
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel htmlFor={`${id}-src`}>{label}</FieldLabel>
      <div className="flex gap-2">
        <label htmlFor={`${id}-type`} className="sr-only">
          {label} type
        </label>
        <select
          id={`${id}-type`}
          value={media.type}
          onChange={(e) => onChange({ ...media, type: e.target.value as Media["type"] })}
          className="h-11 rounded-xl border border-line bg-ink px-2.5 text-[16px] text-text outline-none focus:border-accent"
        >
          {MEDIA_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        <input
          id={`${id}-src`}
          value={media.src}
          onChange={(e) => onChange({ ...media, src: e.target.value })}
          placeholder="https://… or /media/file.jpg"
          className={`${inputClass} h-11 py-0 text-[15px]`}
        />
        <SmallButton variant="danger" onClick={() => onChange(undefined)} className="h-11 shrink-0">
          Remove
        </SmallButton>
      </div>
      {media.src.trim() === "" ? (
        <span className="text-[14px] text-muted">Paste a link to the file itself, or a file in public/media like /media/photo.jpg.</span>
      ) : linkOk ? (
        <MediaPreview media={media} label={media.type} />
      ) : (
        <span className="text-[14px] text-bad">Links must start with / or http(s)://</span>
      )}
    </div>
  );
}
