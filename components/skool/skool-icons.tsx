// Skool's own composer glyphs, copied path-for-path from the live DOM so the
// toolbar matches pixel-for-pixel instead of approximating with Lucide icons.

type IconProps = { size?: number; className?: string };

export function ClipIcon({ size = 17, className }: IconProps) {
  return (
    <svg viewBox="0 0 22 40" width={size} height={size} fill="currentColor" className={className} aria-hidden="true">
      <path d="M22 29C22 31.9174 20.8411 34.7153 18.7782 36.7782C16.7153 38.8411 13.9174 40 11 40C8.08262 40 5.28472 38.8411 3.22182 36.7782C1.15892 34.7153 0 31.9174 0 29L0 8C0 5.87827 0.842854 3.84344 2.34315 2.34315C3.84344 0.842856 5.87827 0 8 0C10.1217 0 12.1566 0.842856 13.6569 2.34315C15.1571 3.84344 16 5.87827 16 8L16 25C16 26.3261 15.4732 27.5979 14.5355 28.5355C13.5979 29.4732 12.3261 30 11 30C9.67392 30 8.40215 29.4732 7.46447 28.5355C6.52678 27.5979 6 26.3261 6 25L6 10H9V25C9 25.5304 9.21071 26.0391 9.58579 26.4142C9.96086 26.7893 10.4696 27 11 27C11.5304 27 12.0391 26.7893 12.4142 26.4142C12.7893 26.0391 13 25.5304 13 25V8C13 7.34339 12.8707 6.69321 12.6194 6.08658C12.3681 5.47995 11.9998 4.92876 11.5355 4.46447C11.0712 4.00017 10.52 3.63188 9.91342 3.3806C9.30679 3.12933 8.65661 3 8 3C7.34339 3 6.69321 3.12933 6.08658 3.3806C5.47995 3.63188 4.92876 4.00017 4.46447 4.46447C4.00017 4.92876 3.63188 5.47995 3.3806 6.08658C3.12933 6.69321 3 7.34339 3 8L3 29C3 31.1217 3.84285 33.1566 5.34315 34.6569C6.84344 36.1571 8.87827 37 11 37C13.1217 37 15.1566 36.1571 16.6569 34.6569C18.1571 33.1566 19 31.1217 19 29L19 10H22L22 29Z" />
    </svg>
  );
}

export function LinkIcon({ size = 17, className }: IconProps) {
  return (
    <svg viewBox="0 0 40 20" width={size} height={size} fill="currentColor" className={className} aria-hidden="true">
      <path d="M3.8 10C3.8 6.58 6.58 3.8 10 3.8H18V0H10C4.48 0 0 4.48 0 10C0 15.52 4.48 20 10 20H18V16.2H10C6.58 16.2 3.8 13.42 3.8 10ZM12 12H28V8H12V12ZM30 0H22V3.8H30C33.42 3.8 36.2 6.58 36.2 10C36.2 13.42 33.42 16.2 30 16.2H22V20H30C35.52 20 40 15.52 40 10C40 4.48 35.52 0 30 0Z" />
    </svg>
  );
}

export function VideoIcon({ size = 17, className }: IconProps) {
  return (
    <svg viewBox="0 0 40 30" width={size} height={size} fill="currentColor" className={className} aria-hidden="true">
      <path d="M16 25V7L28 16L16 25ZM36 0.8C34.8 0.4 27.4 0 20 0C12.6 0 5.2 0.38 4 0.76C0.88 1.8 0 8.8 0 16C0 23.18 0.88 30.2 4 31.22C5.2 31.62 12.6 32 20 32C27.4 32 34.8 31.62 36 31.22C39.12 30.2 40 23.18 40 16C40 8.8 39.12 1.82 36 0.8Z" />
    </svg>
  );
}

export function PollIcon({ size = 17, className }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} stroke="currentColor" className={className} aria-hidden="true">
      <rect x="8" y="11" width="4" height="8" strokeWidth="2" fill="transparent" />
      <rect x="1" y="7" width="4" height="12" strokeWidth="2" fill="transparent" />
      <rect x="15" y="1" width="4" height="18" strokeWidth="2" fill="transparent" />
    </svg>
  );
}

export function EmojiIcon({ size = 17, className }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} fill="currentColor" className={className} aria-hidden="true">
      <path d="M5 11C5 12.3261 5.52678 13.5979 6.46447 14.5355C7.40215 15.4732 8.67392 16 10 16C11.3261 16 12.5979 15.4732 13.5355 14.5355C14.4732 13.5979 15 12.3261 15 11L10 11H5Z" />
      <circle cx="6.5" cy="7.5" r="1.5" />
      <circle cx="13.5" cy="7.5" r="1.5" />
      <path d="M20 10C20 15.5228 15.5228 20 10 20C4.47715 20 0 15.5228 0 10C0 4.47715 4.47715 0 10 0C15.5228 0 20 4.47715 20 10ZM2 10C2 14.4183 5.58172 18 10 18C14.4183 18 18 14.4183 18 10C18 5.58172 14.4183 2 10 2C5.58172 2 2 5.58172 2 10Z" />
    </svg>
  );
}

export function GifIcon({ size = 40, className }: IconProps) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} fill="currentColor" className={className} aria-hidden="true">
      <path d="M19.1673 15H21.6673V25H19.1673V15ZM15.0007 15H10.0007C9.00065 15 8.33398 15.8333 8.33398 16.6667V23.3333C8.33398 24.1667 9.00065 25 10.0007 25H15.0007C16.0007 25 16.6673 24.1667 16.6673 23.3333V20H14.1673V22.5H10.834V17.5H16.6673V16.6667C16.6673 15.8333 16.0007 15 15.0007 15ZM31.6673 17.5V15H24.1673V25H26.6673V21.6667H30.0007V19.1667H26.6673V17.5H31.6673Z" />
    </svg>
  );
}

export function ChevronIcon({ size = 10, className }: IconProps) {
  return (
    <svg viewBox="0 0 40 25" width={size} height={size} fill="currentColor" className={className} aria-hidden="true">
      <path d="M4.20503 0.498479C4.47811 0.223462 4.92268 0.222676 5.19673 0.496727L19.505 14.805C19.7784 15.0784 20.2216 15.0784 20.495 14.805L34.8033 0.496728C35.0773 0.222677 35.5219 0.223462 35.795 0.498479L39.5085 4.23836C39.7802 4.51201 39.7795 4.95388 39.5068 5.22656L20.495 24.2384C20.2216 24.5117 19.7784 24.5117 19.505 24.2384L0.49323 5.22656C0.220545 4.95388 0.219764 4.51201 0.491483 4.23836L4.20503 0.498479Z" />
    </svg>
  );
}
