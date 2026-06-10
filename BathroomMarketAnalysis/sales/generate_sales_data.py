import os
import random
import csv
from datetime import datetime, timedelta

# 10款核心销售SKU定义，带有各自的定价、类目、基础热度和销售属性权重
PRODUCTS = [
    {"sku": "BT-SHW-01", "name": "极奢12寸双功能恒温雨淋花洒", "category": "Shower Fixtures", "price": 199.99, "weight": 0.15},
    {"sku": "BT-SHW-02", "name": "智能数显多功能手持花洒套装", "category": "Shower Fixtures", "price": 89.99, "weight": 0.12},
    {"sku": "BT-FAC-03", "name": "哑光黑瀑布式单孔冷热水龙头", "category": "Bathroom Faucets", "price": 59.99, "weight": 0.14},
    {"sku": "BT-FAC-04", "name": "拉丝金红外感应智能触控龙头", "category": "Bathroom Faucets", "price": 139.99, "weight": 0.08},
    {"sku": "BT-ACC-05", "name": "简约太空铝黑色卫浴五件套", "category": "Bathroom Accessories", "price": 39.99, "weight": 0.10},
    {"sku": "BT-MIR-06", "name": "智能LED防雾背光浴室圆镜", "category": "Bathroom Mirrors", "price": 129.99, "weight": 0.11},
    {"sku": "BT-TOI-07", "name": "全功能即热智能加热马桶一键智控机", "category": "Toilets & Bidets", "price": 599.99, "weight": 0.13},
    {"sku": "BT-ORG-08", "name": "水槽下双层防锈伸缩收纳置物架", "category": "Bathroom Storage", "price": 24.99, "weight": 0.07},
    {"sku": "BT-LED-09", "name": "智能APP律动卫浴RGB防水氛围灯带", "category": "Bathroom Accessories", "price": 19.99, "weight": 0.05},
    {"sku": "BT-CAB-10", "name": "壁挂式实木多格防潮储物浴室柜", "category": "Bathroom Storage", "price": 169.99, "weight": 0.05}
]

# 四大核心分销区域权重
REGIONS = {
    "华东地区": 0.40,  # 开发商、零售占比最高
    "华南地区": 0.35,  # 供应链自产与家装热土
    "华北地区": 0.15,
    "西部地区": 0.10
}

def generate_sales_data(output_path="../data/raw/sales_data_raw.csv"):
    random.seed(42)  # 固定随机数种子，确保生成的数据分布一致且可重现
    
    start_date = datetime(2026, 5, 11)  # 30天起止日期：2026-05-11至2026-06-09
    end_date = datetime(2026, 6, 9)
    days_range = (end_date - start_date).days + 1
    
    records = []
    transaction_counter = 100001 # 自动递增交易ID
    
    print("启动高商业拟真度自营交易数据生成引擎...")
    
    for day_offset in range(days_range):
        current_date = start_date + timedelta(days=day_offset)
        date_str = current_date.strftime("%Y-%m-%d")
        is_weekend = current_date.weekday() in [5, 6] # 周六、周日
        
        # 1. 拟真销售规律：周末零售订单明显激增，工作日大宗工程采购偏高
        # B2C (零售客户) 订单数量基准
        b2c_base_count = random.randint(10, 15) if is_weekend else random.randint(5, 8)
        # B2B (集采工程客户) 订单数量基准
        b2b_base_count = random.randint(1, 2) if not is_weekend else random.choice([0, 0, 1])
        
        # --- B2C 零售订单模拟 ---
        for _ in range(b2c_base_count):
            sku_item = random.choices(PRODUCTS, weights=[p["weight"] for p in PRODUCTS], k=1)[0]
            region = random.choices(list(REGIONS.keys()), weights=list(REGIONS.values()), k=1)[0]
            
            # B2C 数量一般极少 (1-2件)
            qty = random.choices([1, 2, 3], weights=[0.85, 0.12, 0.03], k=1)[0]
            unit_price = sku_item["price"]
            
            # 引入销售脏数据微瑕质控流：1%概率出现系统录入价格缺失，考验清洗模块的补全算法
            if random.random() < 0.015:
                avg_price_leak = ""
                revenue = ""
            else:
                avg_price_leak = str(unit_price)
                revenue = str(round(unit_price * qty, 2))
                
            transaction_id = f"TX-B2C-{transaction_counter}"
            transaction_counter += 1
            
            records.append({
                "transaction_id": transaction_id,
                "date": date_str,
                "sku": sku_item["sku"],
                "product_name": sku_item["name"],
                "category": sku_item["category"],
                "customer_type": "B2C",
                "sales_quantity": qty,
                "unit_price": avg_price_leak,
                "revenue": revenue,
                "region": region
            })
            
        # --- B2B 大宗批发订单模拟 ---
        for _ in range(b2b_base_count):
            sku_item = random.choices(PRODUCTS, weights=[p["weight"] for p in PRODUCTS], k=1)[0]
            region = random.choices(list(REGIONS.keys()), weights=list(REGIONS.values()), k=1)[0]
            
            # B2B大宗采购数量较多 (10-30件)
            qty = random.randint(10, 30)
            
            # B2B采购享受大宗专属 15% 商业折扣 (85折)
            unit_price = round(sku_item["price"] * 0.85, 2)
            revenue = round(unit_price * qty, 2)
            
            transaction_id = f"TX-B2B-{transaction_counter}"
            transaction_counter += 1
            
            # 引入脏值模拟：0.5%概率由于系统漏传或极端申报导致销售数量出现极大异常(超正常范围5倍以上的填报错误)
            if random.random() < 0.005:
                qty = qty * 15 # 例如数量直接变成几百件的录入事故
                revenue = round(unit_price * qty, 2)
                
            records.append({
                "transaction_id": transaction_id,
                "date": date_str,
                "sku": sku_item["sku"],
                "product_name": sku_item["name"],
                "category": sku_item["category"],
                "customer_type": "B2B",
                "sales_quantity": qty,
                "unit_price": str(unit_price),
                "revenue": str(revenue),
                "region": region
            })
            
    # 打乱销售交易序列，完美还原真实的交易发生时间轴
    random.shuffle(records)
    
    # 建立输出文件夹
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    
    # 写入 CSV 原始销售流
    headers = ["transaction_id", "date", "sku", "product_name", "category", "customer_type", "sales_quantity", "unit_price", "revenue", "region"]
    with open(output_path, "w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=headers)
        writer.writeheader()
        writer.writerows(records)
        
    print(f"成功导出高拟真原始账流水张数: {len(records)} 条 -> 存储于 {output_path}")
    return records

if __name__ == "__main__":
    generate_sales_data()
