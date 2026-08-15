import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
            supabaseResponse = NextResponse.next({
              request,
            })
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options)
            )
          },
        },
      }
    )

    const {
      data: { user },
    } = await supabase.auth.getUser()

    const path = request.nextUrl.pathname

    // 1. Если пользователь УЖЕ АВТОРИЗОВАН, но пытается зайти на /login или /register,
    // автоматически перенаправляем его на /researchers (пропускаем логин)
    if (user && (path.startsWith('/login') || path.startsWith('/register'))) {
      const url = request.nextUrl.clone()
      url.pathname = '/researchers'
      return NextResponse.redirect(url)
    }

    // 2. Если пользователь НЕ АВТОРИЗОВАН и пытается зайти на защищенные страницы,
    // отправляем его на /login
    if (
      !user &&
      !path.startsWith('/login') &&
      !path.startsWith('/auth') &&
      !path.startsWith('/register') &&
      path !== '/'
    ) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      return NextResponse.redirect(url)
    }

    return supabaseResponse
  } catch (error) {
    console.error('Middleware error:', error)
    // Если что-то пошло не так с Supabase — не роняем весь сайт,
    // просто пропускаем запрос дальше без проверки авторизации.
    return supabaseResponse
  }
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}