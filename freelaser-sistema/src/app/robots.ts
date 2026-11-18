import type { MetadataRoute } from "next";

const AI_BOTS = [
  "GPTBot", "ChatGPT-User", "OAI-SearchBot", "ClaudeBot", "Claude-Web", "anthropic-ai", "Google-Extended",
  "CCBot", "PerplexityBot", "Perplexity-User", "Bytespider", "Amazonbot", "Applebot-Extended", "meta-externalagent",
  "FacebookBot", "Diffbot", "cohere-ai", "Omgilibot", "ImagesiftBot", "Timpibot", "YouBot", "DeepSeekBot",
];

export default function robots(): MetadataRoute.Robots {
  const base = process.env.APP_URL || "http://localhost:3000";
  return {
    rules: [
      // robôs que coletam conteúdo para treinar IA: bloqueados no site todo
      { userAgent: AI_BOTS, disallow: "/" },
      { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/conta", "/loja", "/carrinho", "/checkout", "/pedido", "/entrar", "/cadastro"] },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
