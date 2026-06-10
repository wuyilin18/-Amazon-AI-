import os
import pandas as pd
import numpy as np

RAW_SALES_FILE = "../data/raw/sales_data_raw.csv"
RAW_AMAZON_FILE = "../data/raw/amazon_bath_fixtures.csv"
CLEAN_SALES_FILE = "../data/processed/clean_sales.csv"

def clean_internal_sales():
    """内部销售账目数据的清洗"""
    print("开始清洗内部销售数据...")
    if not os.path.exists(RAW_SALES_FILE):
        print(f"未找到原始销售文件: {RAW_SALES_FILE}，将跳过。")
        return
        
    df = pd.read_csv(RAW_SALES_FILE)
    initial_rows = len(df)
    
    # 1. 重复项处理：去除完全重复的误账
    df = df.drop_duplicates()
    dedup_rows = len(df)
    print(f"-> 重复记录过滤完成。过滤多余账目 {initial_rows - dedup_rows} 行")
    
    # 2. 补漏缺失财务值 (若 revenue 丢失而销售量 quantity 存在):
    sku_prices = {
        "BT-SHW-01": 199.99, "BT-SHW-02": 89.99, "BT-FAC-03": 59.99, "BT-FAC-04": 139.99,
        "BT-ACC-05": 39.99, "BT-MIR-06": 129.99, "BT-TOI-07": 599.99, "BT-ORG-08": 24.99,
        "BT-LED-09": 19.99, "BT-CAB-10": 169.99
    }
    
    def fill_revenue(row):
        if pd.isna(row['revenue']):
            base = sku_prices.get(row['sku'], 50.0)
            discount = 0.85 if row['customer_type'] == "B2B" else 1.0
            return round(base * row['sales_quantity'] * discount, 2)
        return row['revenue']
        
    df['revenue'] = df.apply(fill_revenue, axis=1)
    
    # 3. 客户类型空值清洗填充
    df['customer_type'] = df['customer_type'].fillna('B2C')
    
    # 4. 销售量Z-Score过滤
    q_mean = df['sales_quantity'].mean()
    q_std = df['sales_quantity'].std()
    df = df[((df['sales_quantity'] - q_mean) / q_std).abs() <= 5]
    
    os.makedirs("../data/processed", exist_ok=True)
    df.to_csv(CLEAN_SALES_FILE, index=False, encoding='utf-8-sig')
    print(f"-> 销售数据已保存至: {CLEAN_SALES_FILE}，有效条数: {len(df)}")

def clean_amazon_data():
    """亚马逊爬虫数据的清洗"""
    print("开始清洗Amazon市场数据...")
    if not os.path.exists(RAW_AMAZON_FILE):
        # 创建临时数据集
        mock_raw = pd.DataFrame([
            {"product_id": "B08FJ8SJK2", "product_name": "SR SUNRISE 12寸壁挂恒温淋浴", "brand": "SR SUNRISE", "category": "Shower Fixtures", "price": 189.99, "rating": 4.7, "review_count": 4500, "rank": 54, "features": "12寸大面板,恒温", "url": ""},
            {"product_id": "B01N2L5WJK", "product_name": "Moen Engage 磁吸三功能高压花洒", "brand": "Moen", "category": "Shower Fixtures", "price": np.nan, "rating": 4.6, "review_count": 8900, "rank": 18, "features": "Magnetix", "url": ""},
            {"product_id": "B08LLKG93S", "product_name": "Keonjinn背光LED防雾镜", "brand": "Keonjinn", "category": "Bathroom Mirrors", "price": 139.99, "rating": np.nan, "review_count": 250, "rank": 32, "features": "LED防雾", "url": ""},
            {"product_id": "B01N2PLN9K", "product_name": "TOTO Washlet C5 智能马桶盖垫", "brand": "TOTO", "category": "Toilets & Bidets", "price": 429.00, "rating": 4.7, "review_count": 5800, "rank": 8, "features": "加热座圈", "url": ""},
            {"product_id": "B08F919KK9", "product_name": "KES 防锈太空铝毛巾环(2个装)", "brand": "KES", "category": "Bathroom Accessories", "price": 29.99, "rating": 4.5, "review_count": 2900, "rank": 62, "features": "3M自贴", "url": ""},
            {"product_id": "B08F919KK9", "product_name": "KES 防锈太空铝毛巾环(2个装)", "brand": "KES", "category": "Bathroom Accessories", "price": 29.99, "rating": 4.5, "review_count": 2900, "rank": 62, "features": "3M自贴", "url": ""}
        ])
    else:
        mock_raw = pd.read_csv(RAW_AMAZON_FILE)
        
    initial_len = len(mock_raw)
    mock_raw = mock_raw.drop_duplicates(subset=["product_id"])
    cat_price_mean = mock_raw.groupby('category')['price'].transform('mean')
    mock_raw['price'] = mock_raw['price'].fillna(cat_price_mean)
    mock_raw['price'] = mock_raw['price'].fillna(59.99)
    mock_raw['rating'] = mock_raw['rating'].fillna(4.4)
    mock_raw['product_name'] = mock_raw['product_name'].str.strip()
    
    os.makedirs("../data/processed", exist_ok=True)
    mock_raw.to_csv("../data/processed/clean_amazon.csv", index=False, encoding='utf-8')
    print(f"-> 亚马逊数据加工完成。去重: {initial_len - len(mock_raw)} 行。")

if __name__ == "__main__":
    clean_internal_sales()
    clean_amazon_data()
