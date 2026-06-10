import os
import random
import pandas as pd
from datetime import datetime, timedelta

# 配置参数
RAW_SALES_FILE = "../data/raw/sales_data_raw.csv"

# 自有10个SKU信息
SKUS = [
    {"sku": "BT-SHW-01", "name": "极奢12寸双功能恒温雨淋花洒", "category": "Shower Fixtures", "base_price": 199.99, "weight": 0.18},
    {"sku": "BT-SHW-02", "name": "智能数显多功能手持花洒套装", "category": "Shower Fixtures", "base_price": 89.99, "weight": 0.12},
    {"sku": "BT-FAC-03", "name": "哑光黑瀑布式单孔冷热水龙头", "category": "Bathroom Faucets", "base_price": 59.99, "weight": 0.15},
    {"sku": "BT-FAC-04", "name": "拉丝金红外感应智能触控龙头", "category": "Bathroom Faucets", "base_price": 139.99, "weight": 0.08},
    {"sku": "BT-ACC-05", "name": "简约太空铝黑色卫浴五件套", "category": "Bathroom Accessories", "base_price": 39.99, "weight": 0.14},
    {"sku": "BT-MIR-06", "name": "智能LED防雾背光浴室圆镜", "category": "Bathroom Mirrors", "base_price": 129.99, "weight": 0.11},
    {"sku": "BT-TOI-07", "name": "全功能即热智能加热马桶一键智控机", "category": "Toilets & Bidets", "base_price": 599.99, "weight": 0.06},
    {"sku": "BT-ORG-08", "name": "水槽下双层防锈伸缩收纳置物架", "category": "Bathroom Storage", "base_price": 24.99, "weight": 0.10},
    {"sku": "BT-LED-09", "name": "智能APP律动卫浴RGB防水氛围灯带", "category": "Bathroom Accessories", "base_price": 19.99, "weight": 0.04},
    {"sku": "BT-CAB-10", "name": "壁挂式实木多格防潮储物浴室柜", "category": "Bathroom Storage", "base_price": 169.99, "weight": 0.02}
]

REGIONS = ["华东地区", "华南地区", "华北地区", "西部地区"]
REGION_WEIGHTS = [0.45, 0.30, 0.15, 0.10]

CUSTOMER_TYPES = ["B2C", "B2B"]
CUST_WEIGHTS = [0.75, 0.25]

def generate_sales_data(target_records=350):
    start_date = datetime(2026, 5, 10)
    data = []
    
    # 随机种子，确保规律重现
    random.seed(101)
    
    current_records = 0
    day_offset = 0
    
    while current_records < target_records or day_offset < 30:
        current_date = start_date + timedelta(days=day_offset % 30)
        date_str = current_date.strftime("%Y-%m-%d")
        
        weekday = current_date.weekday()
        is_weekend = weekday >= 5
        
        if is_weekend:
            daily_orders = random.randint(13, 22)
        else:
            daily_orders = random.randint(7, 13)
            
        for _ in range(daily_orders):
            if current_records >= target_records and day_offset >= 30:
                break
                
            sku_choice = random.choices(SKUS, weights=[s["weight"] for s in SKUS], k=1)[0]
            region = random.choices(REGIONS, weights=REGION_WEIGHTS, k=1)[0]
            cust_type = random.choices(CUSTOMER_TYPES, weights=CUST_WEIGHTS, k=1)[0]
            
            if cust_type == "B2B":
                if is_weekend:
                    quantity = random.randint(5, 12)
                else:
                    quantity = random.randint(12, 45)
            else:
                quantity = random.randint(1, 3)
                if is_weekend:
                    quantity += random.randint(0, 2)
                    
            price_variation = random.uniform(0.95, 1.05)
            unit_price = sku_choice["base_price"] * price_variation
            if cust_type == "B2B":
                unit_price *= 0.85
                
            revenue = round(unit_price * quantity, 2)
            
            dirty_flag = random.random()
            loop_cnt = 2 if dirty_flag < 0.015 else 1
            
            for _ in range(loop_cnt):
                record = {
                    "date": date_str,
                    "sku": sku_choice["sku"],
                    "product_name": sku_choice["name"],
                    "category": sku_choice["category"],
                    "sales_quantity": quantity,
                    "revenue": None if dirty_flag > 0.985 else revenue,
                    "region": region,
                    "customer_type": None if (dirty_flag > 0.97 and dirty_flag <= 0.985) else cust_type
                }
                data.append(record)
                current_records += 1
                
        day_offset += 1
        
    os.makedirs("../data/raw", exist_ok=True)
    df = pd.DataFrame(data)
    df.to_csv(RAW_SALES_FILE, index=False, encoding='utf-8-sig')
    print(f"数据生成至: {RAW_SALES_FILE}，行数: {len(df)}")

if __name__ == "__main__":
    generate_sales_data(350)
