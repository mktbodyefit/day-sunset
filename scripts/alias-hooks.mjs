/**
 * Resolve o alias "@/..." do tsconfig quando os módulos rodam direto no Node
 * (scripts de verificação). O bundler do Next faz isso sozinho; o Node não.
 */
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const target = new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href;
    return nextResolve(target, context);
  }
  return nextResolve(specifier, context);
}
