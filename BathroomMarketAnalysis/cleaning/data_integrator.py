import os
import pandas as pd

CLEAN_SALES_FILE = "../data/processed/clean_sales.csv"
CLEAN_AMAZON_FILE = "../data/processed/clean_amazon.csv"
INTEGRATED_FILE = "../data/processed/clean_data.csv"

def integrate_datasets():
    print("开始整合Amazon卫浴品类数据与内部销售账目...")
    
    if not os.path.exists(CLEAN_SALES_FILE) or not os.path.exists(CLEAN_AMAZON_FILE):
        print("错误：请先运行 data_cleaner.py 产生 processed 干净基础数据表！")
        return
        
    df_sales = pd.read_csv(CLEAN_SALES_FILE)
    df_amazon = pd.read_csv(CLEAN_AMAZON_FILE)
    
    market_metrics = df_amazon.groupby('category').agg(
        market_avg_price=('price', 'mean'),
        market_avg_rating=('rating', 'mean'),
        market_competitors_count=('product_id', 'count')
    ).reset_index()
    
    internal_sku_summary = df_sales.groupby(['sku', 'product_name', 'category']).agg(
        internal_revenue=('revenue', 'sum'),
        internal_quantity=('sales_quantity', 'sum')
    ).reset_index()
    
    internal_sku_summary['internal_avg_unit_price'] = (
        internal_sku_summary['internal_revenue'] / internal_sku_summary['internal_quantity']
    ).round(2)
    
    sku_integrated = pd.merge(internal_sku_summary, market_metrics, on='category', how='left')
    sku_integrated['price_competitiveness'] = (
        sku_integrated['internal_avg_unit_price'] / sku_integrated['market_avg_price']
    ).round(3)
    
    integrated_broad_table = pd.merge(df_sales, market_metrics, on='category', how='left')
    
    os.makedirs("../data/processed", exist_ok=True)
    integrated_broad_table.to_csv(INTEGRATED_FILE, index=False, encoding='utf-8-sig')
    sku_integrated.to_csv("../data/processed/sku_integrated_analysis.csv", index=False, encoding='utf-8-sig')
    
    print(f"数据整合交叉关联分析建宽表成功！")
    print(f"-> 整合深度分析宽表: {INTEGRATED_FILE}")

if __name__ == "__main__":
    integrate_datasets()
