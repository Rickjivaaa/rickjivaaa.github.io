import { waLink } from "@/lib/format";
import { InstagramIcon, WhatsAppIcon } from "./social-icons";

export function FloatingSocial({ whatsapp, message, instagram }: { whatsapp: string; message: string; instagram: string }) {
  return (
    <div className="fixed right-3 bottom-3 z-40 flex flex-col gap-2 sm:right-6 sm:bottom-6 sm:gap-3">
      <a
        href={instagram}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Abrir o Instagram da Freelaser"
        className="pulse grid size-11 place-items-center sm:size-13 rounded-full text-white shadow-lg transition-transform hover:scale-110"
        style={{ background: "linear-gradient(45deg,#f09433,#dc2743 50%,#bc1888)", ["--ring" as string]: "#dc2743" }}
      >
        <InstagramIcon className="size-5 sm:size-6" />
      </a>
      <a
        href={waLink(whatsapp, message)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Conversar com a Freelaser no WhatsApp"
        className="pulse grid size-12 place-items-center sm:size-14 rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-110"
      >
        <WhatsAppIcon className="size-6 sm:size-7" />
      </a>
    </div>
  );
}
