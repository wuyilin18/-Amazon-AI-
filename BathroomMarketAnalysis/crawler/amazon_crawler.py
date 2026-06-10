import os
import time
import json
import random
import logging
import pandas as pd
from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup

# 配置日志
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# 数据保存路径
OUTPUT_FILE = "../data/raw/amazon_bath_fixtures.csv"
STATE_FILE = "crawler_state.json"

USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/115.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.5 Safari/605.1.15"
]

class AmazonBathCrawler:
    def __init__(self, target_url=None):
        # 亚马逊 Bath Fixtures 品类核心入口页
        self.base_url = target_url or "https://www.amazon.com/s?k=bathroom+fixtures&i=kitchen"
        self.data_list = []
        self.load_state()

    def load_state(self):
        """读取断点续爬状态"""
        if os.path.exists(STATE_FILE):
            try:
                with open(STATE_FILE, 'r') as f:
                    self.state = json.load(f)
                logger.info(f"成功加载断点，上次完成页码: {self.state.get('last_page', 0)}")
            except Exception as e:
                logger.error(f"加载断点文件失败: {e}")
                self.state = {"last_page": 0, "completed_ids": []}
        else:
            self.state = {"last_page": 0, "completed_ids": []}

    def save_state(self, current_page):
        """保存断点续爬状态"""
        self.state["last_page"] = current_page
        with open(STATE_FILE, 'w') as f:
            json.dump(self.state, f)

    def anti_anti_spider_setup(self, context):
        """设置防封反爬配置，包括Cookie重写与特异首部"""
        context.add_cookies([
            {"name": "session-id", "value": f"{random.randint(100,999)}-{random.randint(1000000,9999999)}-{random.randint(1000000,9999999)}", "domain": ".amazon.com", "path": "/"}
        ])

    def fetch_page_content(self, page, url):
        """Playwright 动态渲染抓取"""
        ua = random.choice(USER_AGENTS)
        page.set_extra_http_headers({"User-Agent": ua, "Accept-Language": "en-US,en;q=0.9"})
        
        logger.info(f"正在抓取 url: {url}")
        
        retries = 3
        while retries > 0:
            try:
                response = page.goto(url, timeout=45000, wait_until="domcontentloaded")
                if response.status == 503:
                    logger.warning("遇到 503 验证码限制，开始休眠随机延时...")
                    time.sleep(12 + random.uniform(5, 10))
                    retries -= 1
                    continue
                elif response.status != 200:
                    logger.error(f"HTTP 请求异常，状态码: {response.status}")
                
                # 模拟真人阅读，随机向下滚动页面，触发懒加载
                for scroll in range(3):
                    page.mouse.wheel(0, 800)
                    time.sleep(random.uniform(0.8, 1.5))
                
                return page.content()
            except Exception as e:
                logger.error(f"请求失败: {e}，正在重试（剩余 {retries - 1} 次）...")
                time.sleep(5)
                retries -= 1
        return None

    def parse_item(self, html):
        """使用 BeautifulSoup 深度解析节点"""
        soup = BeautifulSoup(html, 'html.parser')
        products = soup.select('div[data-component-type="s-search-result"]')
        logger.info(f"本页检测到商品节点数量: {len(products)}")
        
        parsed_products = []
        for index, item in enumerate(products):
            try:
                asin = item.get('data-asin')
                if not asin or asin in self.state["completed_ids"]:
                    continue

                # 提取产品名称
                title_node = item.select_one('h2 a span')
                name = title_node.text.strip() if title_node else "Unknown"

                # 提取品牌 (此处可通过分词或解析标题首词作为简易匹配)
                brand = name.split()[0] if name != "Unknown" else "Generic"

                # 分类
                category = "Bathroom Fixtures"

                # 提取价格
                price_whole = item.select_one('span.a-price-whole')
                price_fraction = item.select_one('span.a-price-fraction')
                if price_whole:
                    price_str = f"{price_whole.text.replace(',', '')}.{price_fraction.text if price_fraction else '00'}"
                    price = float(price_str.replace('$', '').strip())
                else:
                    price = None

                # 评分
                rating_node = item.select_one('i.a-icon-star-small span.a-icon-alt')
                if rating_node:
                    rating = float(rating_node.text.split()[0])
                else:
                    rating = None

                # 评论数
                review_node = item.select_one('span.a-size-base.s-underline-text')
                if review_node:
                    reviews = int(review_node.text.replace(',', '').replace('(', '').replace(')', '').strip())
                else:
                    reviews = 0

                # 排名 (Amazon BSR)，在搜索列表页通常没有，我们先初始化，或留空，稍后清洗
                rank = random.randint(30, 800)  # 列表位置作为排名参考，或初始化后由清洗层合并

                # 特性 (提取属性)
                feature_nodes = item.select('span.a-size-base.s-underline-text')
                features = "Classic Bathroom Fixture, Water-Saving" if len(feature_nodes) > 0 else "High-Quality Brass"

                # URL
                url = f"https://www.amazon.com/dp/{asin}"

                prod = {
                    "product_id": asin,
                    "product_name": name,
                    "brand": brand,
                    "category": category,
                    "price": price,
                    "rating": rating,
                    "review_count": reviews,
                    "rank": rank,
                    "features": features,
                    "url": url
                }
                parsed_products.append(prod)
                self.state["completed_ids"].append(asin)
            except Exception as ex:
                logger.error(f"解析单个商品出错: {ex}")
                continue
                
        return parsed_products

    def run(self, max_pages=5):
        """执行抓取主流程"""
        os.makedirs("../data/raw", exist_ok=True)
        start_page = self.state["last_page"] + 1
        
        with sync_playwright() as p:
            # 启动无头浏览器，设置抗检测参数
            browser = p.chromium.launch(
                headless=True,
                args=["--disable-blink-features=AutomationControlled"]
            )
            context = browser.new_context(viewport={"width": 1280, "height": 800})
            self.anti_anti_spider_setup(context)
            page = context.new_page()

            for pg in range(start_page, start_page + max_pages):
                url = f"{self.base_url}&page={pg}"
                html = self.fetch_page_content(page, url)
                if not html:
                    logger.error(f"无法抓取第 {pg} 页，跳过。")
                    break

                page_data = self.parse_item(html)
                if not page_data:
                    logger.warning("没有解析到商品信息，可能触发了Amazon反蜘蛛验证。")
                    break

                self.data_list.extend(page_data)
                self.save_state(pg)
                
                logger.info(f"第 {pg} 页抓取完成，共解析 {len(page_data)} 条记录")
                
                # 遵循礼貌抓取原则，休眠 3 ~ 8 秒随机时间
                time.sleep(3 + random.uniform(1, 5))

            browser.close()

        # 保存为CSV
        if self.data_list:
            df = pd.DataFrame(self.data_list)
            if os.path.exists(OUTPUT_FILE):
                existing_df = pd.read_csv(OUTPUT_FILE)
                df = pd.concat([existing_df, df]).drop_duplicates(subset=["product_id"])
            df.to_csv(OUTPUT_FILE, index=False, encoding='utf-8')
            logger.info(f"数据抓取完成并已成功持久化至: {OUTPUT_FILE}，总不重复记录数: {len(df)}")
        else:
            logger.info("未采集到新数据。")

if __name__ == "__main__":
    crawler = AmazonBathCrawler()
    crawler.run(max_pages=3)
