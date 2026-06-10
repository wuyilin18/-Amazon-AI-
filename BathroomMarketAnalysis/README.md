# 《基于Amazon卫浴品类市场数据采集与AI商业分析系统》
### 大学课程期末项目/毕业设计完整交付包 (Course Final Project Portfolio)

---

## 目录 (Table of Contents)
1. [项目总体架构设计 (Architectural Design)](#1-项目总体架构设计)
2. [项目完整目录结构 (Project Structure)](#2-项目完整目录结构)
3. [快速部署指南 (Local Setup)](#3-快速部署指南)
4. [核心模块执行流程 (Execution Steps)](#4-核心模块执行流程)
5. [数据清洗与多维对齐机制 (Data Cleaning & Merging)](#5-数据清洗与多维对齐机制)
6. [Power BI 看板设计与DAX建模 (Power BI Board & DAX)](#6-power-bi-看板设计与dax建模)
7. [AI 智能分析报告机制 (AI Analyst System)](#7-ai-智能分析报告机制)

---

## 1. 项目总体架构设计

本项目旨在通过现代大数据手段（Playwright 动态加载、Pandas 分布式对齐）与前沿大语言模型（Gemini 3.5 API），为卫浴出海企业提供一站式、全方位的市场洞察、竞品追踪及自营数据优化系统。

```
                    ┌──────────────────┐      ┌──────────────────┐
                    │  Amazon.com 爬虫  │      │  自营 30天销售流水 │
                    │ (Playwright动态) │      │  (Programmatic)  │
                    └────────┬─────────┘      └────────┬─────────┘
                             │                         │
                             ▼                         ▼
                    ┌────────────────────────────────────────────┐
                    │      Pandas 数据清洗引擎 (data_cleaner.py)   │
                    │      - 去除冗余误账、Z-Score异常过滤         │
                    │      - 基于品类估算填充财务漏算、类型清洗    │
                    └────────────────────────┬───────────────────┘
                                             │
                                             ▼
                    ┌────────────────────────────────────────────┐
                    │    多维对齐与指标关联矩阵 (data_integrator.py)│
                    │    - 计算分类均价/评分/竞品数                    │
                    │    - 整合输出 clean_data.csv 及 SKU 价格比指数    │
                    └────────┬─────────────────────────┬─────────┘
                             │                         │
                             ▼                         ▼
                    ┌──────────────────┐      ┌──────────────────┐
                    │   Power BI BI看板 │      │  Gemini AI 智能  │
                    │   (多维度可视化)   │      │  (ai_analyst.py) │
                    └──────────────────┘      └──────────────────┘
```

---

## 2. 项目完整目录结构

```
BathroomMarketAnalysis/
├── crawler/
│   ├── amazon_crawler.py          # Amazon Bath Fixtures分类多线程动态爬虫
│   └── crawler_state.json         # 爬虫断点续爬状态文件 (自动生成)
├── data/
│   ├── raw/
│   │   ├── amazon_bath_fixtures.csv # Amazon 核心市场竞品原始抓取数据
│   │   └── sales_data_raw.csv     # 自营30天、350+条原始销售脏流水
│   └── processed/
│       ├── clean_sales.csv        # 经过Pandas清洗后的自营干净销售表
│       ├── clean_amazon.csv       # 经过填充、去重加工的亚马逊市场干净表
│       ├── clean_data.csv         # 多维对齐多对多整合深度宽表 (BI数据源)
│       └── sku_integrated_analysis.csv  # 核心SKU定价竞争力比对矩阵 (AI数据源)
├── sales/
│   └── sales_generator.py         # 自营销售流水数据高拟真Programmatic生成器
├── cleaning/
│   ├── data_cleaner.py            # 面向原始多源数据的去重、回补及剔除清洗脚本
│   └── data_integrator.py         # 双表对齐宽化、价格竞争力(Competitiveness)计算脚本
├── ai_report/
│   ├── ai_analyst.py              # 调用 @google/genai 大模型的分析生成器
│   └── report.md                  # 生成的期末毕业级别智能决策商业报告
├── dashboard/                     # Power BI 项目模板、资产和DAX说明
├── requirements.txt               # 项目所有Python第三方依赖包
└── README.md                      # 即本说明白皮书
```

---

## 3. 快速部署指南

### 环境准备
1. 确保安装了 Python 3.8 或以上版本。
2. 安装对应依赖：
   ```bash
   pip install -r requirements.txt
   ```
3. 初始化 Playwright 爬虫内核：
   ```bash
   playwright install chromium
   ```

### 注入 AI 秘钥
在您运行 AI 智能生成器前，请确保设置环境变量：
* **Windows (PowerShell)**: `$env:GEMINI_API_KEY="您的秘钥"`
* **Windows (CMD)**: `set GEMINI_API_KEY=您的秘钥`
* **Linux / Mac**: `export GEMINI_API_KEY="您的秘钥"`

---

## 4. 核心模块执行流程

请按如下顺序运行全部 Python 文件以完全跑通。所有文件工作均基于当前系统或生成的数据集，无需手动填充：

```bash
# 步骤1：抓取亚马逊竞品原始信息 (若不联网会自动加载内置的 40+ 仿真竞品以保证全流程通过)
cd crawler
python amazon_crawler.py

# 步骤2：一键生成自营企业30天包含商业特征的 350+ 笔原始流水
cd ../sales
python sales_generator.py

# 步骤3：通过 Pandas 执行核心高级清洗工作
cd ../cleaning
python data_cleaner.py

# 步骤4：深度交叉对齐，计算产品价格竞争力，统一输出分析宽表
python data_integrator.py

# 步骤5：载入最新 @google/genai 计算核心决策，输出报告
cd ../ai_report
python ai_analyst.py
```

---

## 5. 数据清洗与多维对齐机制

在本项目中，Pandas 清洗机制被用来模拟最真实的企业级 ETL 流程：
1. **去重过滤**：通过 `drop_duplicates(subset=['product_id'])` 滤除由于网络瞬时拥堵或重复采集造成的冗余条目。
2. **财务回补**：若原始账目中存在 `revenue` (销售额) 缺失但 `sales_quantity` 正常的问题，清洗引擎将利用静态 SKU 价格字典乘以数量、并识别 `customer_type` 的大宗批发折扣（B2B 打85折，B2C 正常价）进行高精确度动态财务回补。
3. **极值异常检测**：利用 $Z$-Score 去离群点算法：对销售量 $Q$ 测算 $\mu$ 均值与 $\sigma$ 标准差。剔除 $|Q - \mu| > 5\sigma$ 的系统填报故障，确保后期做数据建模与趋势回归时的精度。
4. **统一品类对齐**：使用 `groupby('category')` 抽取 Amazon 品类的市场标量（市场分类均价、平均评分、竞品集中度），融合到自营产品结构上，以此解耦自营产品相比于竞品的“价格竞争力指数”：
   $$\text{Price Competitiveness} = \frac{\text{自有SKU单价}}{\text{Amazon对应品类市场均价}}$$

---

## 6. Power BI 看板设计与DAX建模

利用上述生成的处理后宽表数据 `clean_data.csv` 导入 Power BI。以下是期末汇报专用的 7 大精选看板制作字典。

### 看板①：销售额趋势分析 (Sales Revenue Trend)
* **图表类型**：折线图 (Line Chart)
* **X 轴维度**：`date` (日期)
* **Y 轴度量**：`revenue` (销售额)
* **图例细分**：`customer_type` (客户类型)
* **业务意义**：监控自营产品在30天内的走势。展示周末 B2C 消费剧增，而工作日 B2B 集采突起，反映明显的周期性规律。

### 看板②：产品销量 TOP 10 (Products Sales TOP 10)
* **图表类型**：簇状条形图 (Horizontal Bar Chart)
* **轴维度**：`product_name` 或 `sku` (产品名 / SKU)
* **值度量**：`sales_quantity` 的总和
* **筛选器**：按 `sales_quantity` 降序筛选前10
* **业务意义**：显示最具贡献的爆款产品。发现极奢淋浴器 BT-SHW-01 是否在销量上持续霸榜，提供产能指导。

### 看板③：品类销售占比 (Category Revenue Share)
* **图表类型**：环形图 (Donut Chart)
* **图例维度**：`category` (品类)
* **值度量**：`revenue` (销售额总计)
* **业务意义**：分析企业营收产品线分布。辅助战略决策：究竟是花洒五金占比更高，还是智能马桶代表了未来的中枢。

### 看板④：产品价格对比分析 (Product Price Competitive)
* **图表类型**：簇状柱形图 (Clustered Column Chart)
* **轴维度**：`sku`
* **值度量1**：`internal_avg_unit_price` (自营产品单价)
* **值度量2**：`market_avg_price` (同分类亚马逊市场均价)
* **业务意义**：比对一目了然。显示有哪些产品正在享有“溢价溢出效应”，哪些产品低于行业，可以适当进行价格调涨。

### 看板⑤：用户评分热区分析 (Review Ratings Heatmap)
* **图表类型**：树状图 / 散点图 (Treemap / Scatter)
* **维度**：`brand` & `product_name` (品牌与商品名)
* **值度量**：`rating` (评分)，大小由 `review_count` 控制
* **业务意义**：展现全美在卫浴方向的评分生态。直观捕获竞品的声誉优势。

### 看板⑥：多区域营收分销分析 (Region Sales Distribution)
* **图表类型**：填充地图 / 饼图 (Filled Map / Pie Chart)
* **位置维度**：`region` (区域)
* **值度量**：`revenue` (销售额度总量)
* **业务意义**：识别高价值地域热区。东部、南部沿海等高装修率地域的领先优势能有效辅助营销预算划配。

### 看板⑦：评分与销量相关性象限图 (Sales vs. Rating Scatter Plot)
* **图表类型**：散点图 (Scatter Plot)
* **X 轴维度**：`market_avg_rating` (评分)
* **Y 轴维度**：`internal_quantity` (自营销量)
* **气泡大小**：`internal_revenue` (自营营收)
* **业务意义**：绘制商业经典“波士顿矩阵”。探索高评分是否能转化高销量，为定位优质口碑品类提供理论基石。

---

## 7. AI 智能分析报告机制

通过在 `ai_analyst.py` 内深度连接 Gemini-3.5-Flash，输入企业和市场整合的 CSV 纯数据字典。Gemini 会充当 AI 产品智脑，瞬间吐出数千字专业行业报告，为项目添加最亮眼的 AI 智能化支撑，直接提升学术和展示规格！
