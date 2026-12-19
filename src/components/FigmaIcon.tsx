import Image from "next/image";
export default function FigmaIcon({ name, size = 16 }: { name: string; size?: number }) {
  return <Image unoptimized className="figma-icon" src={"/figma/icons/" + name + ".svg"} width={size} height={size} alt="" aria-hidden="true" />;
}
