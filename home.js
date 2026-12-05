const cheerio = createCheerio()

// 来自群友“tou tie”
const UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'

let appConfig = {
    ver: 20260224,
    title: '肉视频',
    site: 'https://rou.video',
}

// 模拟 $fetch 的简单版本，使用 native fetch
async function $fetch(options) {
    const { headers, url } = options
    let response = await fetch(url)
    if (headers) {
        for (const [key, value] of Object.entries(headers)) {
            response.headers.set(key, value)
        }
    }
    return {
        data: await response.text(),
    }
}

async function getConfig() {
    // 尝试从首页获取配置
    let config = appConfig
    try {
        const url = 'https://rou.video'
        const { data } = await $fetch({
            headers: {
                'User-Agent': UA,
            },
            url: url,
        })

        const $ = cheerio.load(data)

        const title = $('head title').text()
        const ver = $('script').filter((_, el) => el.textContent.includes('rou.video')).attr('data-ver') || '20260224'

        return jsonify({
            title: title,
            ver: ver,
            site: appConfig.site,
        })
    } catch (error) {
        console.error('获取配置失败:', error)
        return jsonify({ error: error.message })
    }
}

async function getHome() {
    try {
        const url = 'https://rou.video'
        const { data } = await $fetch({
            headers: {
                'User-Agent': UA,
            },
            url: url,
        })

        const $ = cheerio.load(data)

        // 获取分类
        const tabs = []
        $('a[href*="/t/"]').each((_, el) => {
            const href = $(el).attr('href')
            const name = $(el).text().trim()
            if (href && name) {
                tabs.push({
                    name: name,
                    url: href,
                })
            }
        })

        // 获取首页视频列表
        const cards = []
        // rou.video 首页链接格式为 /v/xxx
        $('a[href^="/v/"]').each((_, el) => {
            const href = $(el).attr('href')
            if (href) {
                const title = $(el).text().trim()
                // 尝试获取封面图片，可能是 img 标签的 src
                const cover = $(el).find('img').attr('src') || $(el).find('picture img').attr('src')
                if (title && cover) {
                    cards.push({
                        vod_id: href,
                        vod_name: title,
                        vod_pic: cover,
                        vod_remarks: '',
                        ext: {
                            url: 'https://rou.video' + href,
                        },
                    })
                }
            }
        })

        return jsonify({
            config: {
                title: appConfig.title,
                ver: appConfig.ver,
                tabs: tabs,
            },
            videos: cards,
        })
    } catch (error) {
        console.error('获取首页失败:', error)
        return jsonify({ error: error.message })
    }
}
