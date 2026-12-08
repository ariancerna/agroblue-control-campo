import Image from "next/image";

/** Foto del cultivo junto al formulario. En celulares y tablets no se muestra. */
export function BrandPanel() {
  return (
    <section className="relative hidden shrink-0 overflow-hidden bg-login-shade lg:block lg:w-2/5">
      <Image
        src="/login/arandanos-cultivo.jpg"
        alt=""
        fill
        priority
        sizes="40vw"
        className="object-cover object-center"
      />
      {/* Solo oscurece el tercio inferior, para que el texto se lea sobre la foto. */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-login-shade/65 to-transparent"
      />
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1.5 px-10 pb-8">
        <p className="text-[15px] leading-[22px] font-medium text-login-text-inverse">Fundo Villa Alegre — Virú, La Libertad</p>
        <p className="text-[12px] leading-4 text-login-text-inverse/70">© 2026 Agro Blue Perú S.A.C.</p>
      </div>
    </section>
  );
}
