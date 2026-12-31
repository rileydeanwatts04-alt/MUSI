export default function Avatar({ src, name, className = "h-10 w-10" }: { src?: string; name: string; className?: string }) {
  return src ? <img src={src} alt={name} className={`${className} shrink-0 rounded-full object-cover ring-2 ring-purple/60`} />
    : <span className={`${className} grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-purple to-teal font-bold text-black`}>{name[0]}</span>;
}
