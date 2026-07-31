import Image from "next/image";

/**
 * Arte-direção do hero: composição panorâmica no desktop e enquadramento
 * vertical no celular. Dois <Image> com CSS — o navegador só baixa a versão
 * visível quando `sizes` + CSS display estão corretos; priorizamos as duas
 * com `priority` só na mobile (LCP) e carregamento condicional via CSS.
 */
export default function HeroMedia() {
  return (
    <>
      <Image
        src="/images/lago-jardim-vertical.jpg"
        alt="Casa à beira do lago que recebe o Body&Fit Day Sunset, com jardim, deck de madeira e palmeiras"
        fill
        priority
        quality={88}
        sizes="100vw"
        className="object-cover object-center md:hidden"
      />
      <Image
        src="/images/lago-deck-panoramico.jpg"
        alt="Casa à beira do lago que recebe o Body&Fit Day Sunset, com jardim, deck de madeira e palmeiras"
        fill
        priority
        quality={88}
        sizes="100vw"
        className="hidden object-cover object-center md:block"
      />
    </>
  );
}
