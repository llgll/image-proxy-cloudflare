addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request))
})

async function handleRequest(request) {
  const url = new URL(request.url);
  const targetUrl = url.searchParams.get('url');

  // 检查是否提供了 url 参数
  if (!targetUrl) {
    return new Response('Missing "url" parameter', { status: 400 });
  }

  try {
    // 验证并解析目标URL
    const parsedTarget = new URL(targetUrl);

    // 协议限制（只允许 http/https）
    if (!['http:', 'https:'].includes(parsedTarget.protocol)) {
      return new Response('Invalid URL protocol. Only HTTP/HTTPS allowed.', { status: 400 });
    }

    // 构造请求头，模拟正常浏览器行为，避免被图床屏蔽
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
      'Accept-Encoding': 'gzip, deflate, br',
      'Accept-Language': 'en-US,en;q=0.9',
      // 注意：不设置或伪造 Referer 头，防止防盗链机制拦截
      'Referer': '', // 或者设置为图床允许的域名
    };

    // 发起请求获取图片
    const response = await fetch(targetUrl, {
      method: 'GET',
      headers: headers,
      cf: {
        cacheEverything: true,
        cacheTtl: 3600, // 缓存1小时
      },
    });

    // 检查响应是否成功，并且确实是图片类型
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
      return new Response(`Failed to fetch image or invalid content type: ${response.status}`, {
        status: response.status,
      });
    }

    // 获取原始内容类型
    const contentType = response.headers.get('content-type') || 'image/octet-stream';

    // 设置响应头
    const newHeaders = new Headers(response.headers);
    newHeaders.set('Cache-Control', 'public, max-age=31536000'); // 缓存一年
    newHeaders.set('Access-Control-Allow-Origin', '*');
    newHeaders.delete('Set-Cookie'); // 移除可能存在的 Set-Cookie 头

    // 返回图片数据
    return new Response(response.body, {
      status: response.status,
      headers: newHeaders,
    });

  } catch (err) {
    console.error(err); // 记录错误日志
    return new Response(`Error: ${err.message}`, { status: 500 });
  }
}
