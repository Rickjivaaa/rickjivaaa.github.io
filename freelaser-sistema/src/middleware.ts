import { NextResponse, type NextRequest } from "next/server";

// Barreira rápida: sem cookie de sessão nem tenta carregar a página.
// A verificação real (sessão válida e papel) acontece no servidor em cada página/ação.
const PROTECTED = ["/conta", "/loja", "/carrinho", "/checkout", "/pedido", "/admin"];

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/")) && !req.cookies.get("fl_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/entrar";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/conta/:path*", "/loja/:path*", "/carrinho", "/checkout/:path*", "/pedido/:path*", "/admin/:path*"] };
