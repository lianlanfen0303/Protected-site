import { NextResponse } from 'next/server';

export function middleware(req) {
  const url = req.nextUrl;

  // 允许访问的密码列表，从环境变量 ACCESS_CODES 读取（英文逗号分隔）
  const validCodes = (process.env.ACCESS_CODES || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  // 还没配置密码时默认放行，方便先测试部署是否正常
  if (validCodes.length === 0) {
    return NextResponse.next();
  }

  const cookieCode = req.cookies.get('site_pass')?.value;
  const queryCode = url.searchParams.get('code');

  if (cookieCode && validCodes.includes(cookieCode)) {
    return NextResponse.next();
  }

  if (queryCode && validCodes.includes(queryCode)) {
    const res = NextResponse.redirect(new URL(url.pathname, req.url));
    res.cookies.set('site_pass', queryCode, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  }

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ACCESS</title>
  <style>
    body { font-family: sans-serif; background: #f4f5f7; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }
    .box { background: #fff; padding: 28px; border-radius: 10px; box-shadow: 0 4px 16px rgba(0,0,0,0.08); width: 90%; max-width: 340px; text-align: center; }
    input { width: 100%; box-sizing: border-box; padding: 10px; margin: 14px 0; border: 1px solid #ccc; border-radius: 6px; font-size: 16px; text-align: center; }
    button { width: 100%; padding: 10px; background: #111; color: #fff; border: none; border-radius: 6px; font-size: 16px; cursor: pointer; }
  </style>
</head>
<body>
  <div class="box">
    <h3>Key in your password</h3>
    <form method="GET">
      <input type="text" name="code" placeholder="Enter password" required />
      <button type="submit">Run</button>
    </form>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    status: 401,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
}
